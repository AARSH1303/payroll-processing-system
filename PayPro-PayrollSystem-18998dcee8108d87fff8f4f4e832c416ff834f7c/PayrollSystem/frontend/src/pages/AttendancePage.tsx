import { useState } from 'react';
import { format, getDaysInMonth, startOfMonth, getDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, CheckCircle2, XCircle, Minus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { employeeApi } from '@/api/employeeApi';
import type { Employee } from '@/types';

type DayStatus = 'present' | 'absent' | 'half' | 'weekend' | 'holiday' | null;
const STATUS_STYLE: Record<string, string> = {
  present: 'bg-emerald-500 text-white',
  absent:  'bg-red-400 text-white',
  half:    'bg-amber-400 text-white',
  weekend: 'bg-slate-100 dark:bg-slate-700/50 text-slate-400',
  holiday: 'bg-purple-400 text-white',
};

// Generate random demo attendance
function genAttendance(year: number, month: number): Record<number, DayStatus> {
  const days  = getDaysInMonth(new Date(year, month-1));
  const first = getDay(startOfMonth(new Date(year, month-1)));
  const result: Record<number, DayStatus> = {};
  for (let d=1; d<=days; d++) {
    const dow = (first + d - 1) % 7;
    if (dow === 0 || dow === 6) { result[d] = 'weekend'; continue; }
    const r = Math.random();
    result[d] = r > 0.85 ? 'absent' : r > 0.75 ? 'half' : 'present';
  }
  return result;
}

const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS   = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function AttendancePage() {
  const now   = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()+1);
  const [selectedEmp, setSelectedEmp] = useState('');

  const { data } = useQuery({ queryKey:['employees'], queryFn: employeeApi.list });
  const employees: Employee[] = data?.employees ?? [];

  const attendance = genAttendance(year, month);
  const days       = getDaysInMonth(new Date(year, month-1));
  const firstDay   = getDay(startOfMonth(new Date(year, month-1)));

  // Count stats
  const counts = Object.values(attendance).reduce(
    (acc, s) => { if (s && s !== 'weekend') acc[s] = (acc[s]||0)+1; return acc; },
    {} as Record<string, number>
  );

  const prevMonth = () => { if(month===1){setMonth(12);setYear(y=>y-1)}else setMonth(m=>m-1); };
  const nextMonth = () => { if(month===12){setMonth(1);setYear(y=>y+1)}else setMonth(m=>m+1); };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="card p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="btn-ghost p-2"><ChevronLeft size={18}/></button>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white w-44 text-center">
            {MONTHS[month-1]} {year}
          </h2>
          <button onClick={nextMonth} className="btn-ghost p-2"><ChevronRight size={18}/></button>
        </div>
        <select
          className="select w-56"
          value={selectedEmp}
          onChange={(e) => setSelectedEmp(e.target.value)}
        >
          <option value="">All Employees</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label:'Present', value: counts['present']??0, icon: CheckCircle2, cls:'text-emerald-600' },
          { label:'Absent',  value: counts['absent'] ??0, icon: XCircle,      cls:'text-red-500' },
          { label:'Half Day',value: counts['half']   ??0, icon: Minus,        cls:'text-amber-500' },
          { label:'Working Days', value: Object.values(attendance).filter(s=>s!=='weekend').length,
            icon: Clock, cls:'text-primary-600' },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center gap-2 mb-1">
              <s.icon size={15} className={s.cls}/>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Heatmap Calendar */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Attendance Heatmap</h3>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 mb-4 text-xs">
          {Object.entries({ Present:'bg-emerald-500', Absent:'bg-red-400', 'Half Day':'bg-amber-400', Weekend:'bg-slate-200 dark:bg-slate-700', Holiday:'bg-purple-400' }).map(([l,c]) => (
            <span key={l} className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-sm ${c}`}/>
              {l}
            </span>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-xs font-bold text-slate-400 py-1">{d}</div>
          ))}
          {Array.from({ length: firstDay }).map((_,i) => <div key={`p${i}`}/>)}
          {Array.from({ length: days }).map((_,i) => {
            const day = i+1;
            const st  = attendance[day];
            const isToday = year===now.getFullYear() && month===now.getMonth()+1 && day===now.getDate();
            return (
              <div
                key={day}
                className={`
                  aspect-square flex items-center justify-center rounded-lg text-xs font-semibold
                  cursor-pointer transition-all hover:scale-110
                  ${st ? STATUS_STYLE[st] : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}
                  ${isToday ? 'ring-2 ring-primary-400 ring-offset-1' : ''}
                `}
                title={`${day} ${MONTHS[month-1]}: ${st ?? 'no data'}`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      {/* Hours summary table */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Daily Hours Summary</h3>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Date</th><th>Day</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Status</th></tr></thead>
            <tbody>
              {Array.from({ length: Math.min(days,10) }).map((_,i) => {
                const day = i+1;
                const st  = attendance[day];
                const dow = (firstDay + i) % 7;
                if (st === 'weekend') return null;
                return (
                  <tr key={day}>
                    <td>{format(new Date(year,month-1,day),'dd MMM yyyy')}</td>
                    <td>{WEEKDAYS[dow]}</td>
                    <td>{st === 'absent' ? '—' : '09:15 AM'}</td>
                    <td>{st === 'absent' ? '—' : st==='half' ? '01:00 PM' : '06:30 PM'}</td>
                    <td>{st === 'absent' ? 0 : st === 'half' ? 4 : 9.25}</td>
                    <td><span className={
                      st==='present' ? 'badge-green' : st==='absent' ? 'badge-red' : 'badge-yellow'
                    }>{st}</span></td>
                  </tr>
                );
              }).filter(Boolean)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
