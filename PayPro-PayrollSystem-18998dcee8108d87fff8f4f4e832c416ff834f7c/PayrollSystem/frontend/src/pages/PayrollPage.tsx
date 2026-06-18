import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Play, FileText, CheckCircle2, XCircle, Clock,
  ChevronRight, Loader2, Printer, Download
} from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { payrollApi }    from '@/api/payrollApi';
import { employeeApi }   from '@/api/employeeApi';
import type { PayrollRun, Payslip, Employee } from '@/types';
import { format } from 'date-fns';
import { useRef } from 'react';

const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
const STATUS_ICON: Record<string, React.ElementType> = {
  completed: CheckCircle2, processing: Clock, pending: Clock, failed: XCircle,
};
const STATUS_COLOR: Record<string, string> = {
  completed: 'badge-green', processing: 'badge-yellow', pending:'badge-blue', failed:'badge-red'
};

// ── Payslip Viewer ────────────────────────────────────
function PayslipViewer({ payslip, onClose }: { payslip: Payslip; onClose: () => void }) {
  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: printRef });

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR' }).format(n);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box max-w-2xl p-0">
        {/* Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-slate-700">
          <h2 className="font-bold text-slate-900 dark:text-white">Payslip</h2>
          <div className="flex gap-2">
            <button onClick={() => handlePrint()} className="btn-secondary text-xs py-1.5"><Printer size={14}/> Print</button>
            <button onClick={onClose} className="btn-ghost p-1.5"><XCircle size={16}/></button>
          </div>
        </div>

        {/* Printable content */}
        <div ref={printRef} className="p-6 space-y-5">
          {/* Header */}
          <div className="flex justify-between">
            <div>
              <h1 className="text-xl font-black text-primary-600">PayrollPro</h1>
              <p className="text-xs text-slate-500">Payroll Processing System</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-slate-700 dark:text-white">PAYSLIP</p>
              <p className="text-xs text-slate-500">{MONTHS[payslip.month-1]} {payslip.year}</p>
            </div>
          </div>

          {/* Employee info */}
          <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-slate-500 text-xs">Name</span><p className="font-semibold text-slate-900 dark:text-white">{payslip.name}</p></div>
            <div><span className="text-slate-500 text-xs">Emp Code</span><p className="font-semibold text-slate-900 dark:text-white">{payslip.emp_code}</p></div>
            <div><span className="text-slate-500 text-xs">Department</span><p className="font-semibold text-slate-900 dark:text-white">{payslip.department}</p></div>
            <div><span className="text-slate-500 text-xs">Type</span><p className="font-semibold capitalize text-slate-900 dark:text-white">{payslip.employee_type}</p></div>
            <div><span className="text-slate-500 text-xs">Working Days</span><p className="font-semibold text-slate-900 dark:text-white">{payslip.working_days}</p></div>
            <div><span className="text-slate-500 text-xs">Leaves Taken</span><p className="font-semibold text-slate-900 dark:text-white">{payslip.leaves_taken}</p></div>
          </div>

          {/* Earnings & Deductions */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-600 mb-2">Earnings</h3>
              <table className="w-full text-sm">
                <tbody className="space-y-1">
                  {[['Basic Salary', payslip.earnings.basic_salary],
                    ['HRA',          payslip.earnings.hra],
                    ['Bonus',        payslip.earnings.bonus],
                  ].map(([k,v]) => (
                    <tr key={k as string}>
                      <td className="py-1 text-slate-500">{k as string}</td>
                      <td className="py-1 text-right font-medium text-slate-800 dark:text-white">{fmt(v as number)}</td>
                    </tr>
                  ))}
                  <tr className="border-t dark:border-slate-700 font-bold text-emerald-700 dark:text-emerald-400">
                    <td className="py-1.5">Gross</td>
                    <td className="py-1.5 text-right">{fmt(payslip.earnings.gross_salary)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-red-500 mb-2">Deductions</h3>
              <table className="w-full text-sm">
                <tbody>
                  {[['Provident Fund',  payslip.deductions.pf],
                    ['Income Tax',      payslip.deductions.income_tax],
                    ['TDS',             payslip.deductions.tds],
                    ['Other',           payslip.deductions.other],
                  ].map(([k,v]) => (
                    <tr key={k as string}>
                      <td className="py-1 text-slate-500">{k as string}</td>
                      <td className="py-1 text-right font-medium text-slate-800 dark:text-white">{fmt(v as number)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Net salary */}
          <div className="bg-primary-600 text-white rounded-xl p-4 flex justify-between items-center">
            <p className="font-semibold text-lg">Net Salary</p>
            <p className="text-2xl font-extrabold">{fmt(payslip.net_salary)}</p>
          </div>

          <p className="text-center text-xs text-slate-400">Generated on {format(new Date(payslip.generated_at),'dd MMM yyyy HH:mm')}</p>
        </div>
      </div>
    </div>
  );
}

// ── Run Payroll Wizard ────────────────────────────────
const runSchema = z.object({
  month: z.coerce.number().min(1).max(12),
  year:  z.coerce.number().min(2020),
});
type RunForm = z.infer<typeof runSchema>;

function RunPayrollWizard({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<'form'|'confirmed'>('form');
  const { register, handleSubmit, watch } = useForm<RunForm>({
    defaultValues: { month: new Date().getMonth()+1, year: new Date().getFullYear() },
  });
  const form = watch();

  const mut = useMutation({
    mutationFn: ({ month, year }: RunForm) => payrollApi.runPayroll(month, year),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey:['payroll-runs'] });
      toast.success(data.message ?? 'Payroll processed!');
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box p-6 max-w-md">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-5">Run Monthly Payroll</h2>

        {step === 'form' ? (
          <form onSubmit={handleSubmit(() => setStep('confirmed'))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Month</label>
                <select {...register('month')} className="select">
                  {MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Year</label>
                <input {...register('year')} type="number" className="input" min={2020} />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" className="btn-primary flex-1 justify-center">
                Preview <ChevronRight size={16}/>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-xl p-4">
              <p className="text-amber-800 dark:text-amber-300 font-semibold text-sm">⚠️ Confirm Payroll Run</p>
              <p className="text-amber-700 dark:text-amber-400 text-xs mt-1">
                This will process salaries for all active employees for <strong>{MONTHS[form.month-1]} {form.year}</strong>.
                This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep('form')} className="btn-secondary flex-1">Back</button>
              <button
                onClick={() => mut.mutate(form)}
                disabled={mut.isPending}
                className="btn-primary flex-1 justify-center bg-emerald-600 hover:bg-emerald-700"
              >
                {mut.isPending ? <><Loader2 className="animate-spin" size={16}/> Processing…</> : '✓ Run Payroll'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────
export default function PayrollPage() {
  const [showRun,     setShowRun]    = useState(false);
  const [payslip,     setPayslip]    = useState<Payslip|null>(null);
  const [selectedEmp, setSelectedEmp] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()+1);
  const [selectedYear,  setSelectedYear]  = useState(new Date().getFullYear());

  const { data: runsData, isLoading } = useQuery({
    queryKey: ['payroll-runs'],
    queryFn: payrollApi.list,
  });
  const { data: empData } = useQuery({
    queryKey: ['employees'],
    queryFn: employeeApi.list,
  });

  const runs: PayrollRun[]   = runsData?.runs ?? [];
  const employees: Employee[] = empData?.employees ?? [];

  const loadPayslip = async () => {
    if (!selectedEmp) { toast.error('Select an employee'); return; }
    try {
      const ps = await payrollApi.getPayslip(selectedEmp, selectedMonth, selectedYear);
      if (!ps) { toast.error('Payslip not found'); return; }
      setPayslip(ps);
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-5">
      {/* Payslip lookup */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Payslip Viewer</h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="min-w-[220px]">
            <label className="label">Employee</label>
            <select className="select" value={selectedEmp} onChange={(e) => setSelectedEmp(e.target.value)}>
              <option value="">Select employee…</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.emp_code})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Month</label>
            <select className="select" value={selectedMonth} onChange={(e) => setSelectedMonth(+e.target.value)}>
              {MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Year</label>
            <input type="number" className="input w-24" value={selectedYear} onChange={(e) => setSelectedYear(+e.target.value)} />
          </div>
          <button onClick={loadPayslip} className="btn-primary">
            <FileText size={16}/> View Payslip
          </button>
        </div>
      </div>

      {/* Run payroll button */}
      <div className="flex justify-end">
        <button onClick={() => setShowRun(true)} className="btn-success">
          <Play size={16} fill="currentColor"/> Run Payroll
        </button>
      </div>

      {/* History table */}
      <div className="card">
        <div className="px-5 py-4 border-b dark:border-slate-700 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-white">Payroll History</h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Period</th><th>Run Date</th><th>Run By</th><th>Total Payout</th><th>Status</th></tr></thead>
            <tbody>
              {isLoading && <tr><td colSpan={5} className="text-center py-10"><Loader2 className="animate-spin mx-auto text-primary-500" size={22}/></td></tr>}
              {!isLoading && runs.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-slate-400">No payroll runs found</td></tr>}
              {runs.map((r) => {
                const Icon = STATUS_ICON[r.status];
                return (
                  <tr key={r.id}>
                    <td className="font-medium">{MONTHS[r.month-1]} {r.year}</td>
                    <td>{format(new Date(r.run_date),'dd MMM yyyy HH:mm')}</td>
                    <td>{r.run_by ?? '—'}</td>
                    <td className="font-semibold text-emerald-700 dark:text-emerald-400">
                      ₹{(r.total_amount/1000).toFixed(1)}K
                    </td>
                    <td>
                      <span className={`${STATUS_COLOR[r.status]} flex items-center gap-1 w-fit`}>
                        <Icon size={12}/> {r.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showRun && <RunPayrollWizard onClose={() => setShowRun(false)} />}
      {payslip  && <PayslipViewer payslip={payslip} onClose={() => setPayslip(null)} />}
    </div>
  );
}
