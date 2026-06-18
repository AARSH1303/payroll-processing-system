import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  Users, DollarSign, Clock, TrendingUp,
  ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle
} from 'lucide-react';
import { dashboardApi } from '@/api/dashboardApi';
import { payrollApi }   from '@/api/payrollApi';
import type { Department, PayrollRun } from '@/types';
import { format } from 'date-fns';

// ── Mock data (supplements live API) ────────────────
const MONTHLY_TREND = [
  { month:'Oct', total:580000, emp:18 }, { month:'Nov', total:610000, emp:19 },
  { month:'Dec', total:640000, emp:20 }, { month:'Jan', total:620000, emp:20 },
  { month:'Feb', total:650000, emp:21 }, { month:'Mar', total:675000, emp:22 },
];
const EMP_TYPE_DATA = [
  { name:'Full-Time', value:15, fill:'#6366f1' },
  { name:'Part-Time', value:4,  fill:'#f59e0b' },
  { name:'Contract',  value:3,  fill:'#10b981' },
];
const STATUS_COLORS: Record<string, string> = {
  completed: 'badge-green', processing: 'badge-yellow',
  pending: 'badge-blue', failed: 'badge-red',
};
const MONTH_NAMES = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ── KPI Card ─────────────────────────────────────────
function KPICard({ label, value, sub, icon: Icon, color, trend, trendUp }: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; color: string;
  trend?: string; trendUp?: boolean;
}) {
  return (
    <div className="kpi-card">
      <div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{label}</p>
        <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{value}</p>
        {sub && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>}
        {trend && (
          <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trendUp ? 'text-emerald-600':'text-red-500'}`}>
            {trendUp ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>}
            {trend}
          </div>
        )}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white"/>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────
export default function DashboardPage() {
  const { data: statsData } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.getStats,
  });
  const { data: deptData } = useQuery({
    queryKey: ['dept-summary'],
    queryFn: dashboardApi.getDeptSummary,
  });
  const { data: payrollData } = useQuery({
    queryKey: ['payroll-runs'],
    queryFn: payrollApi.list,
  });

  const stats       = statsData?.stats;
  const departments: Department[] = deptData?.departments ?? [];
  const runs: PayrollRun[]        = payrollData?.runs      ?? [];

  const deptChartData = departments.map((d) => ({
    name: d.department_name ?? d.name,
    basic: Math.round((d.total_basic ?? 0) / 1000),
    hra:   Math.round((d.total_hra   ?? 0) / 1000),
  }));

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          label="Total Employees" icon={Users} color="bg-primary-600"
          value={String(stats?.total_headcount ?? 22)}
          sub={`${stats?.active_headcount ?? 20} active`}
          trend="+2 this month" trendUp
        />
        <KPICard
          label="Monthly Payroll" icon={DollarSign} color="bg-emerald-600"
          value={fmt(stats?.latest_payroll?.total_amount ?? 675000)}
          sub={`${MONTH_NAMES[stats?.latest_payroll?.month ?? 3]} ${stats?.latest_payroll?.year ?? 2026}`}
          trend="+3.8% vs last month" trendUp
        />
        <KPICard
          label="Avg Net Salary" icon={TrendingUp} color="bg-amber-500"
          value={fmt(stats?.latest_payroll?.avg_net_salary ?? 78000)}
          trend="Stable" trendUp
        />
        <KPICard
          label="Pending Leaves" icon={Clock} color="bg-violet-600"
          value="4"
          sub="awaiting approval"
          trend="2 this week" trendUp={false}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bar chart — Department salary */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Department-wise Salary (₹K)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={deptChartData.length ? deptChartData : [
              {name:'Engineering', basic:300, hra:120},
              {name:'HR',          basic:120, hra:48},
              {name:'Finance',     basic:175, hra:70},
            ]} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-700" />
              <XAxis dataKey="name" tick={{ fontSize:12 }} />
              <YAxis tick={{ fontSize:12 }} />
              <Tooltip formatter={(v) => `₹${v}K`} />
              <Legend />
              <Bar dataKey="basic" name="Basic"  fill="#6366f1" radius={[4,4,0,0]} />
              <Bar dataKey="hra"   name="HRA"    fill="#a5b4fc" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart — Employee types */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Employee Breakdown</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={EMP_TYPE_DATA} cx="50%" cy="50%" innerRadius={58} outerRadius={90}
                   paddingAngle={3} dataKey="value">
                {EMP_TYPE_DATA.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [`${v} employees`, n]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line chart — Monthly trend */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Monthly Payroll Trend (Last 6 Months)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={MONTHLY_TREND}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-700" />
            <XAxis dataKey="month" tick={{ fontSize:12 }} />
            <YAxis tick={{ fontSize:12 }} tickFormatter={(v) => `₹${v/1000}K`} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Line type="monotone" dataKey="total" name="Total Payout" stroke="#6366f1"
                  strokeWidth={2.5} dot={{ fill:'#6366f1', r:4 }} activeDot={{ r:6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Recent payroll runs */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Recent Payroll Runs</h3>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Period</th><th>Run Date</th><th>Employees</th>
                <th>Total Payout</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {runs.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-slate-400">No payroll runs yet</td></tr>
              )}
              {runs.map((r) => (
                <tr key={r.id}>
                  <td><span className="font-medium">{MONTH_NAMES[r.month]} {r.year}</span></td>
                  <td>{format(new Date(r.run_date), 'dd MMM yyyy')}</td>
                  <td>—</td>
                  <td className="font-semibold text-emerald-700 dark:text-emerald-400">{fmt(r.total_amount)}</td>
                  <td><span className={STATUS_COLORS[r.status] ?? 'badge-gray'}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
