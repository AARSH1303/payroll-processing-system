import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Plus, Search, Filter, Pencil, Trash2, Eye,
  Upload, X, Loader2, UserCheck, UserX, Download
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Papa from 'papaparse';
import { employeeApi } from '@/api/employeeApi';
import type { Employee, EmployeeType, EmployeeStatus } from '@/types';
import { format } from 'date-fns';

// ── Zod Schema ────────────────────────────────────────
const schema = z.object({
  name:            z.string().min(2, 'Name required'),
  email:           z.string().email('Invalid email'),
  phone:           z.string().optional(),
  employee_type:   z.enum(['fulltime','parttime','contract'] as const),
  department_id:   z.coerce.number().min(1, 'Select department'),
  basic_salary:    z.coerce.number().min(0).optional(),
  hourly_rate:     z.coerce.number().min(0).optional(),
  bonus:           z.coerce.number().min(0).optional(),
  contract_amount: z.coerce.number().min(0).optional(),
  contract_end_date: z.string().optional(),
  join_date:       z.string().min(1, 'Join date required'),
});
type FormData = z.infer<typeof schema>;

const TYPE_BADGE: Record<EmployeeType, string> = {
  fulltime: 'badge-blue', parttime: 'badge-yellow', contract: 'badge-purple',
};
const STATUS_BADGE: Record<EmployeeStatus, string> = {
  active: 'badge-green', inactive: 'badge-yellow', terminated: 'badge-red',
};
const DEPTS = [
  { id:1, name:'Engineering' }, { id:2, name:'Human Resources' }, { id:3, name:'Finance' }
];

// ── Employee Form Modal ───────────────────────────────
function EmployeeModal({ employee, onClose }: { employee?: Employee; onClose: () => void }) {
  const qc      = useQueryClient();
  const isEdit  = !!employee?.id;

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: employee ? {
      name: employee.name, email: employee.email,
      phone: employee.phone, employee_type: employee.employee_type,
      department_id: employee.department_id,
      basic_salary: employee.basic_salary, hourly_rate: employee.hourly_rate,
      bonus: employee.bonus, contract_amount: employee.contract_amount,
      contract_end_date: employee.contract_end_date, join_date: employee.join_date,
    } : { employee_type: 'fulltime', join_date: format(new Date(), 'yyyy-MM-dd') },
  });

  const type = watch('employee_type');

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? employeeApi.update(employee!.id, data) : employeeApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast.success(isEdit ? 'Employee updated!' : 'Employee added!');
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isEdit ? 'Edit Employee' : 'Add Employee'}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1"><X size={18}/></button>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">

          {/* On edit: show current code as read-only badge. On add: auto-generated info. */}
          <div className="flex items-center gap-3">
            {isEdit ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Employee Code:</span>
                <span className="px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-sm font-mono font-semibold text-primary-600 dark:text-primary-400">
                  {employee!.emp_code}
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                🔢 Employee code will be auto-generated (e.g. EMP011, EMP012…)
              </p>
            )}
          </div>

          {/* Employee Type — full width on add, half on edit */}
          <div>
            <label className="label">Employee Type</label>
            <select {...register('employee_type')} className="select">
              <option value="fulltime">Full-Time</option>
              <option value="parttime">Part-Time</option>
              <option value="contract">Contract</option>
            </select>
          </div>

          <div>
            <label className="label">Full Name</label>
            <input {...register('name')} className="input" placeholder="Arjun Mehta" />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Email</label>
              <input {...register('email')} type="email" className="input" placeholder="arjun@co.com" />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">Phone</label>
              <input {...register('phone')} className="input" placeholder="9876543210" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Department</label>
              <select {...register('department_id')} className="select">
                <option value="">Select…</option>
                {DEPTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              {errors.department_id && <p className="text-red-500 text-xs mt-1">{errors.department_id.message}</p>}
            </div>
            <div>
              <label className="label">Join Date</label>
              <input {...register('join_date')} type="date" className="input" />
            </div>
          </div>

          {/* Conditional salary fields */}
          {type === 'fulltime' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Basic Salary (₹)</label>
                <input {...register('basic_salary')} type="number" className="input" placeholder="80000" />
              </div>
              <div>
                <label className="label">Bonus (₹)</label>
                <input {...register('bonus')} type="number" className="input" placeholder="10000" />
              </div>
            </div>
          )}
          {type === 'parttime' && (
            <div>
              <label className="label">Hourly Rate (₹)</label>
              <input {...register('hourly_rate')} type="number" className="input" placeholder="500" />
            </div>
          )}
          {type === 'contract' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Contract Amount (₹)</label>
                <input {...register('contract_amount')} type="number" className="input" placeholder="120000" />
              </div>
              <div>
                <label className="label">Contract End Date</label>
                <input {...register('contract_end_date')} type="date" className="input" />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary flex-1 justify-center">
              {mutation.isPending ? <><Loader2 className="animate-spin" size={16}/> Saving…</> : (isEdit ? 'Update' : 'Add Employee')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────
export default function EmployeesPage() {
  const [search,     setSearch]    = useState('');
  const [typeFilter, setTypeFilter]= useState<EmployeeType|''>('');
  const [showModal,  setShowModal] = useState(false);
  const [editEmp,    setEditEmp]   = useState<Employee | undefined>();
  const [page,       setPage]      = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc      = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: employeeApi.list,
  });

  const deleteMut = useMutation({
    mutationFn: employeeApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey:['employees'] }); toast.success('Employee terminated'); },
    onError: (e: Error) => toast.error(e.message),
  });

  const employees: Employee[] = data?.employees ?? [];
  const PER_PAGE = 10;

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch = !q || e.name.toLowerCase().includes(q) || e.emp_code.toLowerCase().includes(q) || e.email.toLowerCase().includes(q);
    const matchType   = !typeFilter || e.employee_type === typeFilter;
    return matchSearch && matchType;
  });
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paged      = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: (results) => {
        toast.success(`Parsed ${results.data.length} rows. Bulk import ready.`);
        console.table(results.data);
      },
    });
  };

  const exportCSV = () => {
    const csv = Papa.unparse(employees.map((e) => ({
      code: e.emp_code, name: e.name, email: e.email,
      type: e.employee_type, dept: e.department, salary: e.basic_salary,
    })));
    const blob = new Blob([csv], { type:'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'employees.csv'; a.click();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/>
            <input
              className="input pl-9"
              placeholder="Search name, code, email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="select w-36" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as EmployeeType|'')}>
            <option value="">All Types</option>
            <option value="fulltime">Full-Time</option>
            <option value="parttime">Part-Time</option>
            <option value="contract">Contract</option>
          </select>
        </div>

        <div className="flex gap-2 flex-shrink-0">
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={handleCSV} />
          <button onClick={exportCSV}         className="btn-secondary"><Download size={15}/> Export</button>
          <button onClick={() => fileRef.current?.click()} className="btn-secondary"><Upload size={15}/> Import</button>
          <button onClick={() => { setEditEmp(undefined); setShowModal(true); }} className="btn-primary">
            <Plus size={15}/> Add Employee
          </button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="flex gap-4 text-sm text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-900 dark:text-white">{filtered.length}</span> employees
        {typeFilter && <span>filtered by <span className="capitalize font-medium text-primary-600">{typeFilter}</span></span>}
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Employee</th><th>Type</th><th>Department</th><th>Salary</th><th>Join Date</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={7} className="text-center py-12">
                  <Loader2 className="animate-spin mx-auto text-primary-500" size={24}/>
                </td></tr>
              )}
              {!isLoading && paged.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">No employees found</td></tr>
              )}
              {paged.map((emp) => (
                <tr key={emp.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs font-bold">{emp.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{emp.name}</p>
                        <p className="text-xs text-slate-400">{emp.emp_code}</p>
                      </div>
                    </div>
                  </td>
                  <td><span className={TYPE_BADGE[emp.employee_type]}>{emp.employee_type}</span></td>
                  <td>{emp.department ?? '—'}</td>
                  <td>
                    {emp.employee_type === 'fulltime'  && `₹${(emp.basic_salary/1000).toFixed(0)}K`}
                    {emp.employee_type === 'parttime'  && `₹${emp.hourly_rate}/hr`}
                    {emp.employee_type === 'contract'  && `₹${(emp.contract_amount/1000).toFixed(0)}K`}
                  </td>
                  <td>{emp.join_date ? format(new Date(emp.join_date),'dd MMM yyyy') : '—'}</td>
                  <td><span className={STATUS_BADGE[emp.status]}>{emp.status}</span></td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Link to={`/employees/${emp.id}`} className="btn-ghost p-1.5 rounded-lg"><Eye size={15}/></Link>
                      <button onClick={() => { setEditEmp(emp); setShowModal(true); }} className="btn-ghost p-1.5 rounded-lg"><Pencil size={15}/></button>
                      <button
                        onClick={() => { if(confirm('Terminate this employee?')) deleteMut.mutate(emp.id); }}
                        className="btn-ghost p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      ><Trash2 size={15}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-700">
            <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-3 py-1.5 text-xs">Prev</button>
              <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="btn-secondary px-3 py-1.5 text-xs">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && <EmployeeModal employee={editEmp} onClose={() => setShowModal(false)} />}
    </div>
  );
}
