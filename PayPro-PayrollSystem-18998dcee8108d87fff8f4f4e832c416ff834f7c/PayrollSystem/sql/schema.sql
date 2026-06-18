-- =============================================================
--  Payroll Processing System — PostgreSQL Schema
--  Generated: 2026-03-14
-- =============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- 1. ENUMS
-- =============================================================
DO $$ BEGIN
    CREATE TYPE employee_type_enum AS ENUM ('fulltime', 'parttime', 'contract');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE employee_status_enum AS ENUM ('active', 'inactive', 'terminated');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE component_type_enum AS ENUM ('earning', 'deduction');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE payroll_status_enum AS ENUM ('pending', 'processing', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE leave_type_enum AS ENUM ('sick', 'casual', 'earned', 'maternity', 'unpaid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE leave_status_enum AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('admin', 'hr', 'employee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =============================================================
-- 2. DEPARTMENTS
-- =============================================================
CREATE TABLE IF NOT EXISTS departments (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL UNIQUE,
    manager_name VARCHAR(100),
    budget       NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (budget >= 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 3. EMPLOYEES
-- =============================================================
CREATE TABLE IF NOT EXISTS employees (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    emp_code        VARCHAR(20) NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(200) NOT NULL UNIQUE,
    phone           VARCHAR(15),
    employee_type   employee_type_enum NOT NULL,
    department_id   INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    basic_salary    NUMERIC(12, 2) DEFAULT 0.00 CHECK (basic_salary >= 0),
    hourly_rate     NUMERIC(10, 2) DEFAULT 0.00 CHECK (hourly_rate >= 0),
    bonus           NUMERIC(12, 2) DEFAULT 0.00 CHECK (bonus >= 0),
    contract_amount NUMERIC(12, 2) DEFAULT 0.00 CHECK (contract_amount >= 0),
    contract_end_date DATE,
    join_date       DATE NOT NULL DEFAULT CURRENT_DATE,
    status          employee_status_enum NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_employees_updated_at ON employees;
CREATE TRIGGER trg_employees_updated_at
    BEFORE UPDATE ON employees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================
-- 4. SALARY COMPONENTS
-- =============================================================
CREATE TABLE IF NOT EXISTS salary_components (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    type        component_type_enum NOT NULL,
    is_taxable  BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT
);

-- =============================================================
-- 5. PAYROLL RUNS
-- =============================================================
CREATE TABLE IF NOT EXISTS payroll_runs (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    month        INT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year         INT NOT NULL CHECK (year >= 2000),
    run_date     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    run_by       VARCHAR(100),
    status       payroll_status_enum NOT NULL DEFAULT 'pending',
    total_amount NUMERIC(15, 2) DEFAULT 0.00,
    notes        TEXT,
    CONSTRAINT uq_payroll_run_month_year UNIQUE (month, year)
);

-- =============================================================
-- 6. PAYSLIPS
-- =============================================================
CREATE TABLE IF NOT EXISTS payslips (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id       UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    payroll_run_id    UUID NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
    basic_salary      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    hra               NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    bonus             NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    gross_salary      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    pf_deduction      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tax_deduction     NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tds_deduction     NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    other_deductions  NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_salary        NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    working_days      INT NOT NULL DEFAULT 30,
    leaves_taken      INT NOT NULL DEFAULT 0,
    hours_worked      NUMERIC(6, 2) DEFAULT 0.00,
    generated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payslip_emp_run UNIQUE (employee_id, payroll_run_id)
);

-- =============================================================
-- 7. LEAVE RECORDS
-- =============================================================
CREATE TABLE IF NOT EXISTS leave_records (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type  leave_type_enum NOT NULL,
    from_date   DATE NOT NULL,
    to_date     DATE NOT NULL,
    reason      TEXT,
    status      leave_status_enum NOT NULL DEFAULT 'pending',
    approved_by VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_leave_dates CHECK (to_date >= from_date)
);

-- =============================================================
-- 8. ATTENDANCE
-- =============================================================
CREATE TABLE IF NOT EXISTS attendance (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id  UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date         DATE NOT NULL,
    check_in     TIME,
    check_out    TIME,
    hours_worked NUMERIC(5, 2) GENERATED ALWAYS AS (
        CASE
            WHEN check_in IS NOT NULL AND check_out IS NOT NULL
            THEN EXTRACT(EPOCH FROM (check_out - check_in)) / 3600.0
            ELSE 0
        END
    ) STORED,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attendance_emp_date UNIQUE (employee_id, date)
);

-- =============================================================
-- 9. USERS
-- =============================================================
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username      VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          user_role_enum NOT NULL DEFAULT 'employee',
    employee_id   UUID REFERENCES employees(id) ON DELETE SET NULL,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    last_login    TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 10. INDEXES
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_employees_department_id ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_employees_status        ON employees(status);
CREATE INDEX IF NOT EXISTS idx_employees_type          ON employees(employee_type);
CREATE INDEX IF NOT EXISTS idx_payslips_employee_id    ON payslips(employee_id);
CREATE INDEX IF NOT EXISTS idx_payslips_payroll_run_id ON payslips(payroll_run_id);
CREATE INDEX IF NOT EXISTS idx_payroll_runs_month_year ON payroll_runs(month, year);
CREATE INDEX IF NOT EXISTS idx_leave_records_emp_id    ON leave_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id  ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date         ON attendance(date);

-- =============================================================
-- 11. VIEWS
-- =============================================================

-- Monthly Payroll Summary View
CREATE OR REPLACE VIEW monthly_payroll_summary AS
SELECT
    pr.year,
    pr.month,
    pr.run_date,
    pr.status,
    COUNT(ps.id)                  AS employee_count,
    SUM(ps.gross_salary)          AS total_gross,
    SUM(ps.pf_deduction)          AS total_pf,
    SUM(ps.tax_deduction)         AS total_tax,
    SUM(ps.tds_deduction)         AS total_tds,
    SUM(ps.net_salary)            AS total_net,
    AVG(ps.net_salary)            AS avg_net_salary
FROM payroll_runs pr
LEFT JOIN payslips ps ON ps.payroll_run_id = pr.id
GROUP BY pr.id, pr.year, pr.month, pr.run_date, pr.status
ORDER BY pr.year DESC, pr.month DESC;

-- Department Cost View
CREATE OR REPLACE VIEW department_cost_view AS
SELECT
    d.id              AS department_id,
    d.name            AS department_name,
    d.manager_name,
    d.budget,
    COUNT(e.id)       AS headcount,
    SUM(CASE WHEN e.employee_type = 'fulltime'  THEN e.basic_salary ELSE 0 END) AS total_basic,
    SUM(CASE WHEN e.employee_type = 'fulltime'  THEN e.basic_salary * 0.40 ELSE 0 END) AS total_hra,
    SUM(CASE WHEN e.employee_type = 'fulltime'  THEN e.basic_salary * 0.12 ELSE 0 END) AS total_pf,
    SUM(CASE WHEN e.employee_type = 'contract'  THEN e.contract_amount ELSE 0 END) AS total_contract,
    SUM(CASE WHEN e.employee_type = 'parttime'  THEN e.hourly_rate ELSE 0 END) AS total_hourly_rate,
    d.budget - SUM(
        CASE e.employee_type
            WHEN 'fulltime' THEN e.basic_salary + (e.basic_salary * 0.40) + e.bonus
            WHEN 'parttime' THEN e.hourly_rate * 160
            WHEN 'contract' THEN e.contract_amount
            ELSE 0
        END
    ) AS budget_remaining
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id AND e.status = 'active'
GROUP BY d.id, d.name, d.manager_name, d.budget;

-- =============================================================
-- 12. STORED PROCEDURE: run_payroll(month, year)
-- =============================================================
CREATE OR REPLACE FUNCTION run_payroll(p_month INT, p_year INT)
RETURNS TEXT AS $$
DECLARE
    v_run_id       UUID;
    v_emp          RECORD;
    v_basic        NUMERIC(12,2);
    v_hra          NUMERIC(12,2);
    v_bonus        NUMERIC(12,2);
    v_gross        NUMERIC(12,2);
    v_pf           NUMERIC(12,2);
    v_tax          NUMERIC(12,2);
    v_tds          NUMERIC(12,2);
    v_net          NUMERIC(12,2);
    v_total        NUMERIC(15,2) := 0;
    v_count        INT := 0;
    v_taxable_inc  NUMERIC(12,2);
BEGIN
    -- Validate params
    IF p_month < 1 OR p_month > 12 THEN
        RAISE EXCEPTION 'Invalid month: %', p_month;
    END IF;

    -- Create or reuse payroll run
    INSERT INTO payroll_runs (month, year, status, run_by)
    VALUES (p_month, p_year, 'processing', 'system')
    ON CONFLICT (month, year)
    DO UPDATE SET status = 'processing', run_date = NOW()
    RETURNING id INTO v_run_id;

    -- Delete existing payslips for this run (re-run support)
    DELETE FROM payslips WHERE payroll_run_id = v_run_id;

    -- Process each active employee
    FOR v_emp IN
        SELECT * FROM employees WHERE status = 'active'
    LOOP
        v_basic := 0; v_hra := 0; v_bonus := 0;
        v_pf    := 0; v_tax  := 0; v_tds   := 0;

        IF v_emp.employee_type = 'fulltime' THEN
            v_basic := v_emp.basic_salary;
            v_hra   := v_basic * 0.40;
            v_bonus := COALESCE(v_emp.bonus, 0);
            v_pf    := v_basic * 0.12;
            v_gross := v_basic + v_hra + v_bonus;

            -- Tax slab (annual taxable = gross*12 - pf*12)
            v_taxable_inc := (v_gross * 12) - (v_pf * 12);
            IF v_taxable_inc <= 250000 THEN
                v_tax := 0;
            ELSIF v_taxable_inc <= 500000 THEN
                v_tax := ((v_taxable_inc - 250000) * 0.05) / 12;
            ELSIF v_taxable_inc <= 1000000 THEN
                v_tax := (12500 + (v_taxable_inc - 500000) * 0.20) / 12;
            ELSE
                v_tax := (112500 + (v_taxable_inc - 1000000) * 0.30) / 12;
            END IF;

        ELSIF v_emp.employee_type = 'parttime' THEN
            v_gross := v_emp.hourly_rate * 160; -- assume 160 hrs/month
            v_tax   := 0; v_pf := 0;

        ELSIF v_emp.employee_type = 'contract' THEN
            v_gross := COALESCE(v_emp.contract_amount, 0);
            v_tds   := v_gross * 0.10;
            v_tax   := 0; v_pf := 0;
        END IF;

        v_net := v_gross - v_pf - v_tax - v_tds;

        INSERT INTO payslips (
            employee_id, payroll_run_id,
            basic_salary, hra, bonus, gross_salary,
            pf_deduction, tax_deduction, tds_deduction,
            net_salary, working_days, leaves_taken
        ) VALUES (
            v_emp.id, v_run_id,
            v_basic, v_hra, v_bonus, v_gross,
            v_pf, v_tax, v_tds,
            v_net, 30, 0
        );

        v_total := v_total + v_net;
        v_count := v_count + 1;
    END LOOP;

    -- Mark payroll run completed
    UPDATE payroll_runs
    SET status = 'completed', total_amount = v_total
    WHERE id = v_run_id;

    RETURN format('Payroll completed for %s/%s. Employees processed: %s. Total payout: %s',
                  p_month, p_year, v_count, v_total);
END;
$$ LANGUAGE plpgsql;
