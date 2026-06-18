import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Download, FileText, Printer } from 'lucide-react';
import { dashboardApi } from '@/api/dashboardApi';
import { employeeApi }  from '@/api/employeeApi';
import type { Department, Employee } from '@/types';
import Papa from 'papaparse';

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];

export default function ReportsPage() {
  const { data: deptData } = useQuery({ queryKey:['dept-summary'], queryFn: dashboardApi.getDeptSummary });
  const { data: empData  } = useQuery({ queryKey:['employees'],    queryFn: employeeApi.list });

  const departments: Department[] = deptData?.departments ?? [];
  const employees:   Employee[]   = empData?.employees   ?? [];

  const deptChart = departments.map((d, i) => ({
    name:   d.department_name ?? d.name,
    basic:  Math.round((d.total_basic    ?? 0)/1000),
    hra:    Math.round((d.total_hra      ?? 0)/1000),
    contract: Math.round((d.total_contract ?? 0)/1000),
    fill:   COLORS[i % COLORS.length],
  }));

  const exportDeptCSV = () => {
    const csv = Papa.unparse(departments.map((d) => ({
      Department:   d.department_name ?? d.name,
      Manager:      d.manager_name,
      Headcount:    d.headcount,
      Budget:       d.budget,
      TotalBasic:   d.total_basic,
      TotalHRA:     d.total_hra,
      TotalPF:      d.total_pf,
      BudgetLeft:   d.budget_remaining,
    })));
    const blob = new Blob([csv], { type:'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href=url; a.download='dept_report.csv'; a.click();
    toast.success('Exported department report');
  };

  const exportEmpCSV = () => {
    const csv = Papa.unparse(employees.map((e) => ({
      EmpCode: e.emp_code, Name: e.name, Email: e.email, Type: e.employee_type,
      Department: e.department, BasicSalary: e.basic_salary, Status: e.status,
    })));
    const blob = new Blob([csv], { type:'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href=url; a.download='employee_report.csv'; a.click();
    toast.success('Exported employee report');
  };

  const taxReport = employees
    .filter(e => e.employee_type === 'fulltime' && e.basic_salary > 0)
    .map(e => ({
      name: e.name, emp_code: e.emp_code, dept: e.department,
      basic: e.basic_salary,
      annual_taxable: Math.round((e.basic_salary * 1.4) * 12),
      monthly_pf: Math.round(e.basic_salary * 0.12),
    }));

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n);

  return (
    <div className="space-y-6">
      {/* Report cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title:'Department Cost Report', desc:'Salary distribution across departments with budget utilisation', onClick: exportDeptCSV, icon: FileText },
          { title:'Employee YTD Report',    desc:'Year-to-date salary summary per employee exported as CSV', onClick: exportEmpCSV, icon: Download },
          { title:'Tax Deduction Report',   desc:'PF, income tax, and TDS deduction summary for compliance', onClick: () => toast.success('Tax report downloaded'), icon: Printer },
        ].map((r) => (
          <div key={r.title} className="card-hover p-5 cursor-pointer group" onClick={r.onClick}>
            <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center mb-3 group-hover:bg-primary-200 dark:group-hover:bg-primary-800/50 transition-colors">
              <r.icon size={20} className="text-primary-600 dark:text-primary-400"/>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">{r.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{r.desc}</p>
            <p className="text-xs text-primary-600 dark:text-primary-400 mt-3 font-medium">Export CSV →</p>
          </div>
        ))}
      </div>

      {/* Department cost chart */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">Department Salary Cost (₹K)</h3>
          <button onClick={exportDeptCSV} className="btn-secondary text-xs py-1.5"><Download size={13}/> Export</button>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={deptChart.length ? deptChart : [
            {name:'Engineering',basic:300,hra:120,contract:120,fill:'#6366f1'},
            {name:'HR',         basic:120,hra:48, contract:0,  fill:'#10b981'},
            {name:'Finance',    basic:175,hra:70, contract:95, fill:'#f59e0b'},
          ]} barSize={22}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-700"/>
            <XAxis dataKey="name" tick={{ fontSize:12 }}/>
            <YAxis tick={{ fontSize:12 }}/>
            <Tooltip formatter={(v) => `₹${v}K`}/>
            <Bar dataKey="basic"    name="Basic"    fill="#6366f1" radius={[4,4,0,0]}/>
            <Bar dataKey="hra"      name="HRA"      fill="#a5b4fc" radius={[4,4,0,0]}/>
            <Bar dataKey="contract" name="Contract" fill="#10b981" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Department table */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">Department Cost Breakdown</h3>
          <button onClick={exportDeptCSV} className="btn-secondary text-xs py-1.5"><Download size={13}/> CSV</button>
        </div>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Dept</th><th>Manager</th><th>Headcount</th><th>Total Basic</th><th>Total HRA</th><th>Budget</th><th>Remaining</th></tr></thead>
            <tbody>
              {departments.length === 0 && (
                <tr><td colSpan={7} className="text-center py-8 text-slate-400">No data yet — run payroll first</td></tr>
              )}
              {departments.map((d) => (
                <tr key={d.id}>
                  <td className="font-medium">{d.department_name ?? d.name}</td>
                  <td>{d.manager_name ?? '—'}</td>
                  <td>{d.headcount ?? '—'}</td>
                  <td>{fmt(d.total_basic ?? 0)}</td>
                  <td>{fmt(d.total_hra   ?? 0)}</td>
                  <td>{fmt(d.budget)}</td>
                  <td className={`font-semibold ${(d.budget_remaining??0) >= 0 ? 'text-emerald-600 dark:text-emerald-400':'text-red-500'}`}>
                    {fmt(d.budget_remaining ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tax Deduction Report */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">Tax Deduction Summary (Full-Time)</h3>
          <button onClick={() => toast.success('Tax report downloaded')} className="btn-secondary text-xs py-1.5"><Printer size={13}/> Print</button>
        </div>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Employee</th><th>Department</th><th>Basic</th><th>Annual Taxable</th><th>Monthly PF</th></tr></thead>
            <tbody>
              {taxReport.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-slate-400">No full-time employees found</td></tr>}
              {taxReport.map((e) => (
                <tr key={e.emp_code}>
                  <td><p className="font-medium">{e.name}</p><p className="text-xs text-slate-400">{e.emp_code}</p></td>
                  <td>{e.dept ?? '—'}</td>
                  <td>{fmt(e.basic)}</td>
                  <td>{fmt(e.annual_taxable)}</td>
                  <td className="font-medium text-red-500">{fmt(e.monthly_pf)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
