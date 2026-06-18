import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/common/ProtectedRoute';

import LoginPage       from '@/pages/LoginPage';
import DashboardPage   from '@/pages/DashboardPage';
import EmployeesPage   from '@/pages/EmployeesPage';
import EmployeeDetail  from '@/pages/EmployeeDetailPage';
import PayrollPage     from '@/pages/PayrollPage';
import LeavePage       from '@/pages/LeavePage';
import AttendancePage  from '@/pages/AttendancePage';
import ReportsPage     from '@/pages/ReportsPage';
import SettingsPage    from '@/pages/SettingsPage';

import '@/store/themeStore'; // apply persisted dark mode on load

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={
            <div className="min-h-screen flex items-center justify-center dark:bg-slate-900">
              <div className="text-center">
                <h1 className="text-5xl font-black text-primary-600 mb-3">403</h1>
                <p className="text-slate-600 dark:text-slate-400">You don't have permission to view this page.</p>
              </div>
            </div>
          } />

          {/* Protected — Admin / HR */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'hr']} />}>
            <Route element={<Layout />}>
              <Route path="/dashboard"        element={<DashboardPage />} />
              <Route path="/employees"        element={<EmployeesPage />} />
              <Route path="/employees/:id"    element={<EmployeeDetail />} />
              <Route path="/payroll"          element={<PayrollPage />} />
              <Route path="/attendance"       element={<AttendancePage />} />
              <Route path="/reports"          element={<ReportsPage />} />
              <Route path="/settings"         element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Protected — All Roles (Leaves) */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'hr', 'employee']} />}>
            <Route element={<Layout />}>
              <Route path="/leaves" element={<LeavePage />} />
            </Route>
          </Route>

          {/* Redirects */}
          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          className: 'dark:bg-slate-800 dark:text-white text-sm',
          style: { borderRadius: '12px', padding: '12px 16px' },
        }}
      />
    </QueryClientProvider>
  );
}
