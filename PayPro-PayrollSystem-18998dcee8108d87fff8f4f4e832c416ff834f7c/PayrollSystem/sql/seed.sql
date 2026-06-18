-- =============================================================
--  Payroll Processing System — Seed Data
--  Generated: 2026-03-14
-- =============================================================

-- ---------------------------------------------------------------
-- 1. Departments
-- ---------------------------------------------------------------
INSERT INTO departments (name, manager_name, budget) VALUES
    ('Engineering',    'Rajesh Kumar',  5000000.00),
    ('Human Resources','Priya Sharma',  1500000.00),
    ('Finance',        'Amit Verma',    2000000.00)
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------------------------
-- 2. Salary Components
-- ---------------------------------------------------------------
INSERT INTO salary_components (name, type, is_taxable, description) VALUES
    ('Basic Salary',           'earning',   TRUE,  'Fixed base pay'),
    ('House Rent Allowance',   'earning',   TRUE,  '40% of basic'),
    ('Bonus',                  'earning',   TRUE,  'Performance bonus'),
    ('Provident Fund',         'deduction', FALSE, 'Employee PF - 12% of basic'),
    ('Income Tax (TDS)',       'deduction', FALSE, 'Monthly tax deducted at source'),
    ('Professional Tax',       'deduction', FALSE, 'State professional tax'),
    ('Contract TDS',           'deduction', FALSE, '10% TDS on contract amount')
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------------------------
-- 3. Employees  (using fixed UUIDs for referencing in payslips)
-- ---------------------------------------------------------------
DO $$
DECLARE
    dept_eng INT; dept_hr INT; dept_fin INT;
BEGIN
    SELECT id INTO dept_eng FROM departments WHERE name = 'Engineering';
    SELECT id INTO dept_hr  FROM departments WHERE name = 'Human Resources';
    SELECT id INTO dept_fin FROM departments WHERE name = 'Finance';

    -- Full-time Engineering
    INSERT INTO employees (id, emp_code, name, email, phone, employee_type, department_id,
                           basic_salary, bonus, join_date, status) VALUES
        ('a1b2c3d4-0001-0001-0001-000000000001', 'EMP001', 'Arjun Mehta',
         'arjun.mehta@company.com', '9876543210', 'fulltime', dept_eng,
         90000.00, 15000.00, '2022-01-15', 'active'),
        ('a1b2c3d4-0002-0002-0002-000000000002', 'EMP002', 'Sneha Patel',
         'sneha.patel@company.com', '9876543211', 'fulltime', dept_eng,
         75000.00, 10000.00, '2021-06-01', 'active'),
        ('a1b2c3d4-0003-0003-0003-000000000003', 'EMP003', 'Vikram Singh',
         'vikram.singh@company.com', '9876543212', 'fulltime', dept_eng,
         110000.00, 20000.00, '2020-03-10', 'active'),

    -- Part-time Engineering
        ('a1b2c3d4-0004-0004-0004-000000000004', 'EMP004', 'Riya Desai',
         'riya.desai@company.com', '9876543213', 'parttime', dept_eng,
         0.00, 0.00, '2023-08-01', 'active'),

    -- Contract Engineering
        ('a1b2c3d4-0005-0005-0005-000000000005', 'EMP005', 'Karan Tiwari',
         'karan.tiwari@company.com', '9876543214', 'contract', dept_eng,
         0.00, 0.00, '2024-01-01', 'active'),

    -- Full-time HR
        ('a1b2c3d4-0006-0006-0006-000000000006', 'EMP006', 'Ananya Iyer',
         'ananya.iyer@company.com', '9876543215', 'fulltime', dept_hr,
         60000.00, 8000.00, '2022-09-15', 'active'),
        ('a1b2c3d4-0007-0007-0007-000000000007', 'EMP007', 'Rohan Gupta',
         'rohan.gupta@company.com', '9876543216', 'parttime', dept_hr,
         0.00, 0.00, '2023-03-01', 'active'),

    -- Finance
        ('a1b2c3d4-0008-0008-0008-000000000008', 'EMP008', 'Divya Nair',
         'divya.nair@company.com', '9876543217', 'fulltime', dept_fin,
         85000.00, 12000.00, '2021-11-20', 'active'),
        ('a1b2c3d4-0009-0009-0009-000000000009', 'EMP009', 'Suresh Rao',
         'suresh.rao@company.com', '9876543218', 'contract', dept_fin,
         0.00, 0.00, '2024-06-01', 'active'),
        ('a1b2c3d4-0010-0010-0010-000000000010', 'EMP010', 'Meera Joshi',
         'meera.joshi@company.com', '9876543219', 'fulltime', dept_fin,
         70000.00, 9000.00, '2023-01-10', 'active')
    ON CONFLICT (emp_code) DO NOTHING;

    -- Set hourly_rate for part-time
    UPDATE employees SET hourly_rate = 500.00
    WHERE emp_code IN ('EMP004', 'EMP007');

    -- Set contract amounts
    UPDATE employees SET contract_amount = 120000.00, contract_end_date = '2026-12-31'
    WHERE emp_code = 'EMP005';
    UPDATE employees SET contract_amount = 95000.00, contract_end_date = '2026-09-30'
    WHERE emp_code = 'EMP009';
END $$;

-- ---------------------------------------------------------------
-- 4. Admin User (password: Admin@123 — bcrypt hashed)
-- ---------------------------------------------------------------
INSERT INTO users (username, password_hash, role) VALUES
    ('admin', crypt('Admin@123', gen_salt('bf')), 'admin'),
    ('hr_manager', crypt('HR@123', gen_salt('bf')), 'hr')
ON CONFLICT (username) DO NOTHING;

-- ---------------------------------------------------------------
-- 5. Sample Payroll Run (March 2026)
-- ---------------------------------------------------------------
SELECT run_payroll(3, 2026);

-- ---------------------------------------------------------------
-- 6. Sample Leave Records
-- ---------------------------------------------------------------
INSERT INTO leave_records (employee_id, leave_type, from_date, to_date, status, reason) VALUES
    ('a1b2c3d4-0001-0001-0001-000000000001', 'sick',   '2026-03-05', '2026-03-06', 'approved', 'Fever'),
    ('a1b2c3d4-0002-0002-0002-000000000002', 'casual', '2026-03-14', '2026-03-14', 'approved', 'Personal work'),
    ('a1b2c3d4-0006-0006-0006-000000000006', 'earned', '2026-02-24', '2026-02-28', 'approved', 'Vacation')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------
-- 7. Sample Attendance (last 3 days)
-- ---------------------------------------------------------------
INSERT INTO attendance (employee_id, date, check_in, check_out) VALUES
    ('a1b2c3d4-0001-0001-0001-000000000001', '2026-03-12', '09:00', '18:00'),
    ('a1b2c3d4-0001-0001-0001-000000000001', '2026-03-13', '09:15', '18:30'),
    ('a1b2c3d4-0002-0002-0002-000000000002', '2026-03-12', '09:30', '17:30'),
    ('a1b2c3d4-0004-0004-0004-000000000004', '2026-03-12', '10:00', '14:00'),
    ('a1b2c3d4-0004-0004-0004-000000000004', '2026-03-13', '10:00', '16:00')
ON CONFLICT (employee_id, date) DO NOTHING;
