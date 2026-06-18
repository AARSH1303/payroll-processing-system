import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle, Clock, Plus, X, Loader2, Calendar } from 'lucide-react';
import { employeeApi } from '@/api/employeeApi';
import { useAuthStore } from '@/store/authStore';
import type { Employee, LeaveRecord, LeaveStatus } from '@/types';
import { format, differenceInCalendarDays, addDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

const LEAVE_TYPES = ['sick','casual','earned','maternity','unpaid'] as const;
const STATUS_COLOR: Record<LeaveStatus, string> = {
  pending: 'badge-yellow', approved: 'badge-green', rejected: 'badge-red',
};

// Mock leave data
const MOCK_LEAVES: LeaveRecord[] = [
  { id:'1', employee_id:'a1b2c3d4-0001-0001-0001-000000000001', employee_name:'Arjun Mehta',
    leave_type:'sick', from_date:'2026-03-05', to_date:'2026-03-06', status:'approved',
    reason:'Fever', created_at:'2026-03-04', days:2 },
  { id:'2', employee_id:'a1b2c3d4-0002-0002-0002-000000000002', employee_name:'Sneha Patel',
    leave_type:'casual', from_date:'2026-03-14', to_date:'2026-03-14', status:'pending',
    reason:'Personal work', created_at:'2026-03-10', days:1 },
  { id:'3', employee_id:'a1b2c3d4-0006-0006-0006-000000000006', employee_name:'Ananya Iyer',
    leave_type:'earned', from_date:'2026-02-24', to_date:'2026-02-28', status:'approved',
    reason:'Vacation', created_at:'2026-02-20', days:5 },
  { id:'4', employee_id:'a1b2c3d4-0008-0008-0008-000000000008', employee_name:'Divya Nair',
    leave_type:'maternity', from_date:'2026-04-01', to_date:'2026-06-30', status:'pending',
    reason:'Maternity leave', created_at:'2026-03-01', days:91 },
];

// ── Leave Request Modal ───────────────────────────────
const schema = z.object({
  leave_type: z.enum(LEAVE_TYPES),
  from_date:  z.string().min(1,'Required'),
  to_date:    z.string().min(1,'Required'),
  reason:     z.string().optional(),
}).refine((d) => new Date(d.to_date) >= new Date(d.from_date), {
  message:'End date must be after start date', path:['to_date'],
});
type FormData = z.infer<typeof schema>;

function LeaveRequestModal({ onClose }: { onClose:() => void }) {
  const { register, handleSubmit, formState:{ errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { leave_type:'casual', from_date: format(new Date(),'yyyy-MM-dd'), to_date: format(new Date(),'yyyy-MM-dd') },
  });

  const onSubmit = (data: FormData) => {
    toast.success('Leave request submitted!');
    onClose();
    console.log('Leave request:', data);
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box p-6 max-w-md">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Request Leave</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X size={18}/></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Leave Type</label>
            <select {...register('leave_type')} className="select capitalize">
              {LEAVE_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">From Date</label>
              <input {...register('from_date')} type="date" className="input"/>
              {errors.from_date && <p className="text-red-500 text-xs mt-1">{errors.from_date.message}</p>}
            </div>
            <div>
              <label className="label">To Date</label>
              <input {...register('to_date')} type="date" className="input"/>
              {errors.to_date && <p className="text-red-500 text-xs mt-1">{errors.to_date.message}</p>}
            </div>
          </div>
          <div>
            <label className="label">Reason (optional)</label>
            <textarea {...register('reason')} className="input h-20 resize-none" placeholder="Brief reason…"/>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Calendar mini view ────────────────────────────────
function LeaveCalendar({ leaves }: { leaves: LeaveRecord[] }) {
  const today = new Date();
  const days  = eachDayOfInterval({ start: startOfMonth(today), end: endOfMonth(today) });

  const isLeaveDay = (date: Date) =>
    leaves.filter(l => l.status === 'approved').some(l =>
      date >= new Date(l.from_date) && date <= new Date(l.to_date)
    );

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center mt-2">
        {['S','M','T','W','T','F','S'].map((d,i) => (
          <div key={i} className="text-xs font-bold text-slate-400 py-1">{d}</div>
        ))}
        {Array.from({ length: days[0].getDay() }).map((_,i) => <div key={`e${i}`}/>)}
        {days.map((day) => {
          const onLeave = isLeaveDay(day);
          const isToday = format(day,'yyyy-MM-dd') === format(today,'yyyy-MM-dd');
          return (
            <div key={day.toISOString()} className={`
              aspect-square flex items-center justify-center rounded-lg text-xs font-medium
              ${isToday  ? 'bg-primary-600 text-white' : ''}
              ${onLeave  ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300' : ''}
              ${!isToday && !onLeave ? 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700' : ''}
            `}>
              {format(day,'d')}
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 mt-3 text-xs">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-primary-600 inline-block"/> Today</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block"/> On Leave</span>
      </div>
    </div>
  );
}

export default function LeavePage() {
  const [showModal, setShowModal] = useState(false);
  const [leaves,    setLeaves]    = useState<LeaveRecord[]>(MOCK_LEAVES);
  const { user }                  = useAuthStore();
  const isHR = user?.role === 'admin' || user?.role === 'hr';

  const updateStatus = (id: string, status: LeaveStatus) => {
    setLeaves((prev) => prev.map((l) => l.id === id ? { ...l, status } : l));
    toast.success(`Leave ${status}`);
  };

  const LEAVE_BALANCE = [
    { type:'Sick',      used:2, total:12 },
    { type:'Casual',    used:1, total:12 },
    { type:'Earned',    used:5, total:18 },
    { type:'Maternity', used:0, total:180 },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: request form + balance */}
        <div className="space-y-4">
          <button onClick={() => setShowModal(true)} className="btn-primary w-full justify-center">
            <Plus size={16}/> Request Leave
          </button>

          {/* Balance card */}
          <div className="card p-4">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-3 text-sm">Leave Balance</h3>
            <div className="space-y-3">
              {LEAVE_BALANCE.map((b) => (
                <div key={b.type}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-400">{b.type}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{b.total - b.used} / {b.total}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
                    <div
                      className="bg-primary-500 h-1.5 rounded-full"
                      style={{ width: `${((b.total-b.used)/b.total)*100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mini calendar */}
          <div className="card p-4">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1 text-sm flex items-center gap-2">
              <Calendar size={15}/> Team Calendar — {format(new Date(),'MMMM yyyy')}
            </h3>
            <LeaveCalendar leaves={leaves}/>
          </div>
        </div>

        {/* Right: Leave table */}
        <div className="lg:col-span-2 card">
          <div className="px-5 py-4 border-b dark:border-slate-700">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {isHR ? 'All Leave Requests' : 'My Leave Requests'}
            </h3>
          </div>
          <div className="table-container">
            <table className="table">
              <thead><tr>
                <th>Employee</th><th>Type</th><th>From</th><th>To</th>
                <th>Days</th><th>Status</th>{isHR && <th>Action</th>}
              </tr></thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="font-medium">{l.employee_name}</td>
                    <td><span className="capitalize">{l.leave_type}</span></td>
                    <td>{format(new Date(l.from_date),'dd MMM')}</td>
                    <td>{format(new Date(l.to_date),'dd MMM yyyy')}</td>
                    <td>{l.days}</td>
                    <td><span className={STATUS_COLOR[l.status]}>{l.status}</span></td>
                    {isHR && (
                      <td>
                        {l.status === 'pending' && (
                          <div className="flex gap-1">
                            <button onClick={() => updateStatus(l.id,'approved')}
                              className="btn-ghost p-1 text-emerald-600"><CheckCircle2 size={16}/></button>
                            <button onClick={() => updateStatus(l.id,'rejected')}
                              className="btn-ghost p-1 text-red-500"><XCircle size={16}/></button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && <LeaveRequestModal onClose={() => setShowModal(false)}/>}
    </div>
  );
}
