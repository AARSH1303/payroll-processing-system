require('dotenv').config({ path: '../.env' });
const express      = require('express');
const { Pool }     = require('pg');
const cors         = require('cors');
const { v4: uuid } = require('uuid');
const jwt          = require('jsonwebtoken');
const bcrypt       = require('bcrypt');

const app        = express();
const PORT       = process.env.SERVER_PORT || 8080;
const JWT_SECRET = 'payrollpro-secret-key';

// ── DB pool ───────────────────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'payroll_db',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'avirat',
});

pool.connect()
  .then(() => console.log(`✅ PostgreSQL connected: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`))
  .catch(e => console.error('❌ DB connect failed:', e.message));

// ── Middleware ────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());

const authMiddleware = (req, res, next) => {
  const h = req.headers.authorization;
  if (h?.startsWith('Bearer ')) {
    try { req.user = jwt.verify(h.slice(7), JWT_SECRET); } catch (_) {}
  }
  next();
};
app.use(authMiddleware);

// ── Auto-generate employee code ────────────────────
async function generateEmpCode() {
  // Extract the highest numeric suffix from existing codes like EMP001, EMP012, etc.
  const r = await pool.query(
    `SELECT emp_code FROM employees
     WHERE emp_code ~ '^EMP[0-9]+$'
     ORDER BY CAST(SUBSTRING(emp_code FROM 4) AS INT) DESC
     LIMIT 1`
  );
  if (!r.rows.length) return 'EMP001';
  const lastNum = parseInt(r.rows[0].emp_code.replace('EMP', ''), 10);
  return 'EMP' + String(lastNum + 1).padStart(3, '0');
}

const dbErr = (res, err, ctx='') => {
  console.error(`DB Error [${ctx}]:`, err.message);
  res.status(500).json({ success:false, error: err.message });
};

// ═══════════════════════════════════════════════════════
// HEALTH
// ═══════════════════════════════════════════════════════
app.get('/api/health', async (req, res) => {
  try {
    const r = await pool.query('SELECT version()');
    res.json({ status:'ok', database:'connected', port:PORT, pg: r.rows[0].version.split(' ')[1] });
  } catch(e) { res.status(503).json({ status:'error', error:e.message }); }
});

// ═══════════════════════════════════════════════════════
// AUTH  — POST /api/auth/login
// ═══════════════════════════════════════════════════════
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const r = await pool.query(
      `SELECT u.id, u.username, u.password_hash, u.role, u.employee_id, u.is_active, e.name
       FROM users u LEFT JOIN employees e ON e.id = u.employee_id
       WHERE u.username = $1`, [username]
    );
    if (!r.rows.length) return res.status(401).json({ error:'Invalid credentials' });
    const user = r.rows[0];
    if (!user.is_active) return res.status(401).json({ error:'Account deactivated' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error:'Invalid credentials' });

    const token = jwt.sign({ id:user.id, username:user.username, role:user.role }, JWT_SECRET, { expiresIn:'8h' });
    res.json({ token, user:{ id:user.id, username:user.username, role:user.role, name:user.name, employee_id:user.employee_id }});
  } catch(e) { dbErr(res,e,'auth/login'); }
});

// ═══════════════════════════════════════════════════════
// EMPLOYEES
// ═══════════════════════════════════════════════════════
const EMP_COLS = `
  e.id, e.emp_code, e.name, e.email, e.phone, e.employee_type, e.department_id,
  e.basic_salary, e.hourly_rate, e.bonus, e.contract_amount, e.contract_end_date,
  e.join_date, e.status, e.created_at, e.updated_at,
  d.name AS department`;

// GET all
app.get('/api/employees', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT ${EMP_COLS}
       FROM employees e LEFT JOIN departments d ON d.id=e.department_id
       WHERE e.status != 'terminated'
       ORDER BY e.name`
    );
    res.json({ success:true, count:r.rows.length, employees:r.rows });
  } catch(e) { dbErr(res,e,'GET /employees'); }
});

// GET by id
app.get('/api/employees/:id', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT ${EMP_COLS}
       FROM employees e LEFT JOIN departments d ON d.id=e.department_id
       WHERE e.id=$1 AND e.status != 'terminated'`,
      [req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error:'Employee not found' });
    res.json(r.rows[0]);
  } catch(e) { dbErr(res,e,'GET /employees/:id'); }
});

// POST create
app.post('/api/employees', async (req, res) => {
  const {
    name, email, phone, employee_type, department_id,
    basic_salary=0, hourly_rate=0, bonus=0, contract_amount=0,
    contract_end_date, join_date, status='active'
  } = req.body;

  if (!name || !email || !employee_type || !department_id || !join_date)
    return res.status(400).json({ error:'Required: name, email, employee_type, department_id, join_date' });

  try {
    // Auto-generate next employee code
    const emp_code = await generateEmpCode();

    // Check email unique only
    const dup = await pool.query(
      `SELECT id FROM employees WHERE email=$1 AND status != 'terminated'`,
      [email]
    );
    if (dup.rows.length) return res.status(409).json({ error:'Email already registered' });

    const r = await pool.query(
      `INSERT INTO employees
        (emp_code, name, email, phone, employee_type, department_id,
         basic_salary, hourly_rate, bonus, contract_amount, contract_end_date, join_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [emp_code, name, email, phone||null, employee_type, department_id,
       basic_salary, hourly_rate, bonus, contract_amount,
       contract_end_date||null, join_date, status]
    );
    res.status(201).json({ success:true, employee:r.rows[0], message:`Employee ${emp_code} created successfully` });
  } catch(e) { dbErr(res,e,'POST /employees'); }
});

// PUT update
app.put('/api/employees/:id', async (req, res) => {
  const {
    name, email, phone, employee_type, department_id,
    basic_salary, hourly_rate, bonus, contract_amount,
    contract_end_date, join_date, status
  } = req.body;
  try {
    const r = await pool.query(
      `UPDATE employees SET
        name              = COALESCE($1, name),
        email             = COALESCE($2, email),
        phone             = COALESCE($3, phone),
        employee_type     = COALESCE($4::employee_type_enum, employee_type),
        department_id     = COALESCE($5, department_id),
        basic_salary      = COALESCE($6, basic_salary),
        hourly_rate       = COALESCE($7, hourly_rate),
        bonus             = COALESCE($8, bonus),
        contract_amount   = COALESCE($9, contract_amount),
        contract_end_date = COALESCE($10, contract_end_date),
        join_date         = COALESCE($11, join_date),
        status            = COALESCE($12::employee_status_enum, status)
       WHERE id=$13 AND status != 'terminated' RETURNING *`,
      [name, email, phone, employee_type, department_id,
       basic_salary, hourly_rate, bonus, contract_amount,
       contract_end_date, join_date, status, req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error:'Employee not found' });
    res.json({ success:true, employee:r.rows[0], message:'Updated' });
  } catch(e) { dbErr(res,e,'PUT /employees/:id'); }
});

// DELETE (soft — set status=terminated)
app.delete('/api/employees/:id', async (req, res) => {
  try {
    const r = await pool.query(
      `UPDATE employees SET status='terminated' WHERE id=$1 AND status != 'terminated' RETURNING id`,
      [req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error:'Employee not found' });
    res.json({ success:true, message:'Employee terminated' });
  } catch(e) { dbErr(res,e,'DELETE /employees/:id'); }
});

// ═══════════════════════════════════════════════════════
// PAYROLL
// ═══════════════════════════════════════════════════════
// GET list of runs
app.get('/api/payroll', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT * FROM payroll_runs ORDER BY year DESC, month DESC`
    );
    res.json({ success:true, runs:r.rows });
  } catch(e) { dbErr(res,e,'GET /payroll'); }
});

// POST run payroll
app.post('/api/payroll/run', async (req, res) => {
  const { month, year } = req.body;
  if (!month || !year) return res.status(400).json({ error:'month and year required' });
  if (month<1||month>12) return res.status(400).json({ error:'month must be 1-12' });
  try {
    const r = await pool.query('SELECT run_payroll($1::int, $2::int) AS msg', [month, year]);
    const runRow = await pool.query(
      'SELECT * FROM payroll_runs WHERE month=$1 AND year=$2 ORDER BY run_date DESC LIMIT 1',
      [month, year]
    );
    res.json({ success:true, message:r.rows[0].msg, run:runRow.rows[0] });
  } catch(e) { dbErr(res,e,'POST /payroll/run'); }
});

// GET payslip
app.get('/api/payroll/:employeeId/:month/:year', async (req, res) => {
  const { employeeId, month, year } = req.params;
  try {
    const r = await pool.query(
      `SELECT ps.*,
              e.name, e.emp_code, e.email, e.employee_type,
              d.name AS department,
              pr.month, pr.year, pr.run_date
       FROM payslips ps
       JOIN payroll_runs pr ON pr.id = ps.payroll_run_id
       JOIN employees    e  ON e.id  = ps.employee_id
       JOIN departments  d  ON d.id  = e.department_id
       WHERE ps.employee_id=$1 AND pr.month=$2 AND pr.year=$3
       ORDER BY pr.run_date DESC LIMIT 1`,
      [employeeId, month, year]
    );
    if (!r.rows.length) return res.status(404).json({ error:'Payslip not found' });
    const row = r.rows[0];
    res.json({
      payslip_id:    row.id,
      employee_id:   row.employee_id,
      emp_code:      row.emp_code,
      name:          row.name,
      email:         row.email,
      employee_type: row.employee_type,
      department:    row.department,
      month:         row.month,
      year:          row.year,
      run_date:      row.run_date,
      earnings: {
        basic_salary: +row.basic_salary,
        hra:          +row.hra,
        bonus:        +row.bonus,
        gross_salary: +row.gross_salary,
      },
      deductions: {
        pf:         +row.pf_deduction,
        income_tax: +row.tax_deduction,
        tds:        +row.tds_deduction,
        other:      +row.other_deductions,
      },
      net_salary:   +row.net_salary,
      working_days:  row.working_days,
      leaves_taken:  row.leaves_taken,
      hours_worked:  +(row.hours_worked||0),
      generated_at:  row.generated_at,
    });
  } catch(e) { dbErr(res,e,'GET /payroll/:id/:m/:y'); }
});

// ═══════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const hc = await pool.query(
      `SELECT status, count(*)::int AS cnt FROM employees GROUP BY status`
    );
    const counts = {};
    hc.rows.forEach(r => { counts[r.status]=r.cnt; });

    const latest = await pool.query(`
      SELECT pr.month, pr.year, pr.total_amount,
             count(ps.id)::int            AS employee_count,
             round(avg(ps.net_salary),2)  AS avg_net_salary,
             round(sum(ps.pf_deduction),2) AS total_pf,
             round(sum(ps.tax_deduction),2) AS total_tax
      FROM payroll_runs pr
      LEFT JOIN payslips ps ON ps.payroll_run_id = pr.id
      WHERE pr.status='completed'
      GROUP BY pr.id ORDER BY pr.year DESC, pr.month DESC LIMIT 1`
    );

    res.json({
      success:true,
      stats: {
        active_headcount:   counts['active']   ?? 0,
        inactive_headcount: counts['inactive'] ?? 0,
        total_headcount:    Object.values(counts).reduce((a,b)=>a+b,0),
        latest_payroll:     latest.rows[0] ?? null,
      }
    });
  } catch(e) { dbErr(res,e,'GET /dashboard/stats'); }
});

// ═══════════════════════════════════════════════════════
// REPORTS
// ═══════════════════════════════════════════════════════
app.get('/api/reports/summary', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT * FROM department_cost_view ORDER BY department_name`
    );
    res.json({ success:true, departments:r.rows });
  } catch(e) { dbErr(res,e,'GET /reports/summary'); }
});

// ═══════════════════════════════════════════════════════
// LEAVES  (stub — schema has leave_records)
// ═══════════════════════════════════════════════════════
app.get('/api/leaves', async (req, res) => {
  try {
    const { employee_id, status } = req.query;
    let q = `SELECT lr.*, e.name AS employee_name,
               (lr.to_date - lr.from_date + 1) AS days
             FROM leave_records lr JOIN employees e ON e.id=lr.employee_id
             WHERE 1=1`;
    const params = [];
    if (employee_id) { params.push(employee_id); q += ` AND lr.employee_id=$${params.length}`; }
    if (status)      { params.push(status);       q += ` AND lr.status=$${params.length}`; }
    q += ' ORDER BY lr.created_at DESC';
    const r = await pool.query(q, params);
    res.json({ success:true, leaves:r.rows });
  } catch(e) { dbErr(res,e,'GET /leaves'); }
});

app.post('/api/leaves', async (req, res) => {
  const { employee_id, leave_type, from_date, to_date, reason } = req.body;
  try {
    const r = await pool.query(
      `INSERT INTO leave_records (employee_id, leave_type, from_date, to_date, reason)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [employee_id, leave_type, from_date, to_date, reason||null]
    );
    res.status(201).json({ success:true, leave:r.rows[0] });
  } catch(e) { dbErr(res,e,'POST /leaves'); }
});

app.put('/api/leaves/:id/approve', async (req, res) => {
  try {
    const r = await pool.query(
      `UPDATE leave_records SET status='approved', approved_by=$1 WHERE id=$2 RETURNING *`,
      [req.user?.username||'hr', req.params.id]
    );
    res.json({ success:true, leave:r.rows[0] });
  } catch(e) { dbErr(res,e,'PUT /leaves/approve'); }
});

app.put('/api/leaves/:id/reject', async (req, res) => {
  try {
    const r = await pool.query(
      `UPDATE leave_records SET status='rejected', approved_by=$1 WHERE id=$2 RETURNING *`,
      [req.user?.username||'hr', req.params.id]
    );
    res.json({ success:true, leave:r.rows[0] });
  } catch(e) { dbErr(res,e,'PUT /leaves/reject'); }
});

// ═══════════════════════════════════════════════════════
// ATTENDANCE (stub)
// ═══════════════════════════════════════════════════════
app.get('/api/attendance', async (req, res) => {
  const { employee_id, month, year } = req.query;
  try {
    let q = `SELECT * FROM attendance WHERE 1=1`;
    const p = [];
    if (employee_id) { p.push(employee_id); q+=` AND employee_id=$${p.length}`; }
    if (month&&year) { p.push(month,year); q+=` AND EXTRACT(MONTH FROM date)=$${p.length-1} AND EXTRACT(YEAR FROM date)=$${p.length}`; }
    q += ' ORDER BY date';
    const r = await pool.query(q,p);
    res.json({ success:true, records:r.rows });
  } catch(e) { dbErr(res,e,'GET /attendance'); }
});

// ═══════════════════════════════════════════════════════
// START
// ═══════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`\n🚀 PayrollPro API → http://localhost:${PORT}`);
  console.log(`   Health  : http://localhost:${PORT}/api/health`);
  console.log(`   Employees: http://localhost:${PORT}/api/employees\n`);
});
