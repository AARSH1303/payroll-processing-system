import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, CreditCard, Calendar,
  ClipboardCheck, BarChart3, Settings, LogOut,
  Banknote, ChevronRight, Building2
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import type { UserRole } from '@/types';

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',   roles: ['admin','hr'] },
  { to: '/employees',  icon: Users,           label: 'Employees',   roles: ['admin','hr'] },
  { to: '/payroll',    icon: CreditCard,      label: 'Payroll',     roles: ['admin','hr'] },
  { to: '/leaves',     icon: Calendar,        label: 'Leaves',      roles: ['admin','hr','employee'] },
  { to: '/attendance', icon: ClipboardCheck,  label: 'Attendance',  roles: ['admin','hr'] },
  { to: '/reports',    icon: BarChart3,       label: 'Reports',     roles: ['admin','hr'] },
  { to: '/settings',   icon: Settings,        label: 'Settings',    roles: ['admin'] },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const role = user?.role ?? 'employee';

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="fixed left-0 top-0 h-full w-60 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 flex flex-col z-40 shadow-sm">

      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100 dark:border-slate-800">
        <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-md">
          <Banknote className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-bold text-slate-900 dark:text-white text-sm leading-tight">PayrollPro</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">{role}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.filter((n) => n.roles.includes(role)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => isActive ? 'nav-link-active' : 'nav-link'}
          >
            <item.icon className="w-4.5 h-4.5 flex-shrink-0" size={18} />
            <span>{item.label}</span>
            <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" size={14} />
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 pb-4 space-y-1 border-t border-slate-100 dark:border-slate-800 pt-3">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {user?.username?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user?.username}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="nav-link w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 dark:text-red-400">
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
