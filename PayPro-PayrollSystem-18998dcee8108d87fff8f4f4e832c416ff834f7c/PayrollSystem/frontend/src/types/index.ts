// ============================================================
//  Shared TypeScript types for the Payroll Frontend
// ============================================================

// ── Auth ──────────────────────────────────────────────────────
export type UserRole = 'admin' | 'hr' | 'employee';

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
  employee_id?: string;
  name?: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
  remember_me?: boolean;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

// ── Employee ──────────────────────────────────────────────────
export type EmployeeType   = 'fulltime' | 'parttime' | 'contract';
export type EmployeeStatus = 'active' | 'inactive' | 'terminated';

export interface Employee {
  id: string;
  emp_code: string;
  name: string;
  email: string;
  phone?: string;
  employee_type: EmployeeType;
  department_id: number;
  department?: string;
  basic_salary: number;
  hourly_rate: number;
  bonus: number;
  contract_amount: number;
  contract_end_date?: string;
  join_date: string;
  status: EmployeeStatus;
  created_at: string;
  // Computed (C++ model)
  net_salary?: number;
  hra?: number;
  pf?: number;
  monthly_tax?: number;
  tds?: number;
}

export interface EmployeeFormData {
  emp_code: string;
  name: string;
  email: string;
  phone?: string;
  employee_type: EmployeeType;
  department_id: number;
  basic_salary?: number;
  hourly_rate?: number;
  bonus?: number;
  contract_amount?: number;
  contract_end_date?: string;
  join_date: string;
  status?: EmployeeStatus;
}

// ── Department ────────────────────────────────────────────────
export interface Department {
  id: number;
  name: string;
  manager_name?: string;
  budget: number;
  headcount?: number;
  total_basic?: number;
  total_hra?: number;
  total_pf?: number;
  total_contract?: number;
  budget_remaining?: number;
  created_at?: string;
}

// ── Payroll ───────────────────────────────────────────────────
export type PayrollStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface PayrollRun {
  id: string;
  month: number;
  year: number;
  run_date: string;
  run_by?: string;
  status: PayrollStatus;
  total_amount: number;
}

export interface Payslip {
  payslip_id: string;
  employee_id: string;
  emp_code: string;
  name: string;
  email: string;
  employee_type: EmployeeType;
  department: string;
  month: number;
  year: number;
  run_date: string;
  earnings: {
    basic_salary: number;
    hra: number;
    bonus: number;
    gross_salary: number;
  };
  deductions: {
    pf: number;
    income_tax: number;
    tds: number;
    other: number;
  };
  net_salary: number;
  working_days: number;
  leaves_taken: number;
  hours_worked: number;
  generated_at: string;
}

// ── Leave ─────────────────────────────────────────────────────
export type LeaveType   = 'sick' | 'casual' | 'earned' | 'maternity' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRecord {
  id: string;
  employee_id: string;
  employee_name?: string;
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  reason?: string;
  status: LeaveStatus;
  approved_by?: string;
  created_at: string;
  days?: number;
}

export interface LeaveFormData {
  employee_id?: string;
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  reason?: string;
}

// ── Attendance ────────────────────────────────────────────────
export interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  check_in?: string;
  check_out?: string;
  hours_worked: number;
}

// ── Dashboard ─────────────────────────────────────────────────
export interface DashboardStats {
  active_headcount: number;
  inactive_headcount: number;
  total_headcount: number;
  latest_payroll: {
    month: number;
    year: number;
    total_amount: number;
    employee_count: number;
    avg_net_salary: number;
    total_pf: number;
    total_tax: number;
  } | null;
}

// ── Salary Component ──────────────────────────────────────────
export type ComponentType = 'earning' | 'deduction';

export interface SalaryComponent {
  id: number;
  name: string;
  type: ComponentType;
  is_taxable: boolean;
  description?: string;
}

// ── API generic wrappers ─────────────────────────────────────
export interface ApiListResponse<T> {
  success: boolean;
  count?: number;
  data?: T[];
  employees?: T[];
  runs?: T[];
  departments?: T[];
}

export interface ApiSingleResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

// ── Pagination / Filter ──────────────────────────────────────
export interface EmployeeFilters {
  search?: string;
  department_id?: number;
  employee_type?: EmployeeType;
  status?: EmployeeStatus;
  page?: number;
  per_page?: number;
}

// ── Chart data helpers ────────────────────────────────────────
export interface ChartDataPoint {
  name: string;
  value: number;
  fill?: string;
}

export interface MonthlyTrend {
  month: string;
  total: number;
  employees: number;
}

// ── Users ─────────────────────────────────────────────────────
export interface User {
  id: string;
  username: string;
  role: UserRole;
  employee_id?: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
}
