import { Sun, Moon, Bell, Search } from 'lucide-react';
import { useThemeStore } from '@/store/themeStore';
import { useLocation } from 'react-router-dom';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':  'Dashboard',
  '/employees':  'Employee Management',
  '/payroll':    'Payroll Management',
  '/leaves':     'Leave Management',
  '/attendance': 'Attendance',
  '/reports':    'Reports',
  '/settings':   'Settings',
};

export default function Header() {
  const { isDark, toggle } = useThemeStore();
  const location = useLocation();

  const title = Object.entries(PAGE_TITLES).find(
    ([path]) => location.pathname.startsWith(path)
  )?.[1] ?? 'Payroll System';

  return (
    <header className="fixed top-0 left-60 right-0 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-6 z-30">
      {/* Title */}
      <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Search (cosmetic) */}
        <button className="btn-ghost p-2 rounded-xl hidden md:flex">
          <Search size={18} />
        </button>

        {/* Notifications */}
        <button className="btn-ghost p-2 rounded-xl relative">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Dark mode toggle */}
        <button
          onClick={toggle}
          className="btn-ghost p-2 rounded-xl"
          aria-label="Toggle dark mode"
        >
          {isDark
            ? <Sun  size={18} className="text-amber-400" />
            : <Moon size={18} className="text-slate-600" />}
        </button>
      </div>
    </header>
  );
}
