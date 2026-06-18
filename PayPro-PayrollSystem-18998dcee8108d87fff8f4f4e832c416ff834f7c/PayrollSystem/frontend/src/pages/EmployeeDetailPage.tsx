import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, Calendar, Briefcase, DollarSign, Loader2 } from 'lucide-react';
import { employeeApi } from '@/api/employeeApi';
import { payrollApi }  from '@/api/payrollApi';
import type { Employee, Payslip } from '@/types';
import { format } from 'date-fns';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: emp, isLoading } = useQuery<Employee>({
    queryKey: ['employee', id],
    queryFn:  () => employeeApi.getById(id!),
    enabled:  !!id,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="animate-spin text-primary-500" size={32}/>
    </div>
  );
  if (!emp) return (
    <div className="text-center py-20 text-slate-400">Employee not found</div>
  );

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n);

  const TYPE_BADGE: Record<string, string> = {
    fulltime:'badge-blue', parttime:'badge-yellow', contract:'badge-purple'
  };
  const STATUS_BADGE: Record<string, string> = {
    active:'badge-green', inactive:'badge-yellow', terminated:'badge-red'
  };

  // Compute salary details
  const hra  = emp.employee_type === 'fulltime' ? emp.basic_salary * 0.40 : 0;
  const pf   = emp.employee_type === 'fulltime' ? emp.basic_salary * 0.12 : 0;
  const gross = emp.employee_type === 'fulltime'
    ? emp.basic_salary + hra + emp.bonus
    : emp.employee_type === 'parttime'
    ? emp.hourly_rate * 160
    : emp.contract_amount;

  const MOCK_HISTORY = [
    { month:'February', year:2026, gross, pf, tax: pf * 1.5, net: gross - pf - pf*1.5, status:'completed' },
    { month:'January',  year:2026, gross, pf, tax: pf * 1.5, net: gross - pf - pf*1.5, status:'completed' },
    { month:'December', year:2025, gross, pf, tax: pf * 1.5, net: gross - pf - pf*1.5, status:'completed' },
  ];
  const LEAVE_BALANCE = [
    { type:'Sick (Remaining)',    value:'10 / 12' },
    { type:'Casual (Remaining)',  value:'11 / 12' },
    { type:'Earned (Remaining)',  value:'13 / 18' },
  ];

  return (
    <div className="space-y-5">
      {/* Back */}
      <Link to="/employees" className="btn-ghost inline-flex text-sm">
        <ArrowLeft size={16}/> Back to Employees
      </Link>

      {/* Profile card */}
      <div className="card p-6">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center flex-shrink-0 shadow-lg">
            <span className="text-white text-3xl font-black">{emp.name.charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{emp.name}</h2>
              <span className={TYPE_BADGE[emp.employee_type]}>{emp.employee_type}</span>
              <span className={STATUS_BADGE[emp.status]}>{emp.status}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{emp.emp_code} · {emp.department}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              <InfoItem icon={Mail}     label="Email"     value={emp.email} />
              <InfoItem icon={Phone}    label="Phone"     value={emp.phone ?? '—'} />
              <InfoItem icon={Calendar} label="Joined"    value={emp.join_date ? format(new Date(emp.join_date),'dd MMM yyyy') : '—'} />
              <InfoItem icon={Briefcase}label="Dept ID"   value={String(emp.department_id)} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Salary breakdown */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <DollarSign size={16} className="text-primary-500"/> Salary Breakdown
          </h3>
          <div className="space-y-2.5 text-sm">
            {emp.employee_type === 'fulltime' && (
              <>
                <Row label="Basic Salary"  value={fmt(emp.basic_salary)} />
                <Row label="HRA (40%)"     value={fmt(hra)}  />
                <Row label="Bonus"         value={fmt(emp.bonus)} />
                <Row label="Gross"         value={fmt(gross)} bold />
                <Row label="PF (12%)"      value={`-${fmt(pf)}`} red />
                <Row label="Est. Net"      value={fmt(gross - pf)} bold />
              </>
            )}
            {emp.employee_type === 'parttime' && (
              <>
                <Row label="Hourly Rate"   value={`₹${emp.hourly_rate}/hr`} />
                <Row label="Assumed Hours" value="160 /month" />
                <Row label="Monthly Pay"   value={fmt(gross)} bold />
              </>
            )}
            {emp.employee_type === 'contract' && (
              <>
                <Row label="Contract Amount" value={fmt(emp.contract_amount)} />
                <Row label="TDS (10%)"       value={`-${fmt(emp.contract_amount*0.1)}`} red />
                <Row label="Net Payout"      value={fmt(emp.contract_amount*0.9)} bold />
                {emp.contract_end_date && (
                  <Row label="Ends On" value={format(new Date(emp.contract_end_date),'dd MMM yyyy')} />
                )}
              </>
            )}
          </div>
        </div>

        {/* Leave Balance */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Leave Balance</h3>
          <div className="space-y-3">
            {LEAVE_BALANCE.map((b) => (
              <div key={b.type} className="flex justify-between items-center text-sm">
                <span className="text-slate-500 dark:text-slate-400">{b.type}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{b.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* YTD */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">YTD Summary (2026)</h3>
          <div className="space-y-3 text-sm">
            <Row label="Total Gross" value={fmt(gross * 2)} />
            <Row label="Total PF"    value={fmt(pf * 2)} red />
            <Row label="Total Tax"   value={fmt(pf * 1.5 * 2)} red />
            <Row label="Total Net"   value={fmt((gross - pf - pf*1.5) * 2)} bold />
          </div>
        </div>
      </div>

      {/* Salary history */}
      <div className="card">
        <div className="px-5 py-4 border-b dark:border-slate-700">
          <h3 className="font-semibold text-slate-900 dark:text-white">Payslip History</h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Period</th><th>Gross</th><th>PF</th><th>Tax</th><th>Net</th><th>Status</th></tr></thead>
            <tbody>
              {MOCK_HISTORY.map((h, i) => (
                <tr key={i}>
                  <td className="font-medium">{h.month} {h.year}</td>
                  <td>{fmt(h.gross)}</td>
                  <td className="text-red-500">-{fmt(h.pf)}</td>
                  <td className="text-red-500">-{fmt(h.tax)}</td>
                  <td className="font-semibold text-emerald-600 dark:text-emerald-400">{fmt(h.net)}</td>
                  <td><span className="badge-green">{h.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon:Icon, label, value }: { icon:React.ElementType; label:string; value:string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="w-7 h-7 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={13} className="text-slate-500 dark:text-slate-400"/>
      </div>
      <div>
        <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
        <p className="text-sm font-medium text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}

function Row({ label, value, bold, red }: { label:string; value:string; bold?:boolean; red?:boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`font-${bold?'bold':'medium'} ${red?'text-red-500':bold?'text-slate-900 dark:text-white':'text-slate-700 dark:text-slate-300'}`}>
        {value}
      </span>
    </div>
  );
}
