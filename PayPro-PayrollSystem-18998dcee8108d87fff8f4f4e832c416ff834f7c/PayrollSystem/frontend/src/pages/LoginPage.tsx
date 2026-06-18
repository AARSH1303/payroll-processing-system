import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { Banknote, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import type { AuthUser } from '@/types';

const schema = z.object({
  username: z.string().min(2, 'Username is required'),
  password: z.string().min(4, 'Password is required'),
  remember_me: z.boolean().optional(),
});
type FormData = z.infer<typeof schema>;

// Demo users (replace with real auth endpoint when backend has /api/auth/login)
const DEMO_USERS: Record<string, AuthUser & { password: string }> = {
  admin:      { id:'1', username:'admin',      role:'admin',    password:'Admin@123', name:'Admin User' },
  hr_manager: { id:'2', username:'hr_manager', role:'hr',       password:'HR@123',    name:'HR Manager' },
  employee:   { id:'3', username:'employee',   role:'employee', password:'emp123',    name:'John Doe'   },
};

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const { login }  = useAuthStore();
  const navigate   = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: 'admin', password: 'Admin@123', remember_me: false },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800)); // simulate API

    const match = DEMO_USERS[data.username];
    if (!match || match.password !== data.password) {
      toast.error('Invalid credentials');
      setLoading(false);
      return;
    }

    const { password: _, ...user } = match;
    login('demo-jwt-token', user);
    toast.success(`Welcome back, ${user.name}!`);

    if (user.role === 'employee') navigate('/leaves');
    else navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-950 via-slate-900 to-slate-800 flex items-center justify-center p-4">
      {/* Glowing orbs */}
      <div className="absolute top-20 left-20 w-72 h-72 bg-primary-600/20 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-2xl items-center justify-center shadow-xl mb-4">
            <Banknote className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white">PayrollPro</h1>
          <p className="text-slate-400 text-sm mt-1">HR & Payroll Management System</p>
        </div>

        {/* Card */}
        <div className="bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-2xl p-8">
          <h2 className="text-xl font-bold text-white mb-6">Sign in to your account</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="label text-slate-400">Username</label>
              <input
                {...register('username')}
                className="input bg-slate-700/50 border-slate-600 text-white placeholder-slate-500 focus:ring-primary-400"
                placeholder="admin"
              />
              {errors.username && <p className="text-red-400 text-xs mt-1">{errors.username.message}</p>}
            </div>

            <div>
              <label className="label text-slate-400">Password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPass ? 'text' : 'password'}
                  className="input bg-slate-700/50 border-slate-600 text-white placeholder-slate-500 focus:ring-primary-400 pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  {...register('remember_me')}
                  type="checkbox"
                  className="w-4 h-4 rounded accent-primary-500"
                />
                <span className="text-sm text-slate-400">Remember me</span>
              </label>
              <button type="button" className="text-sm text-primary-400 hover:text-primary-300 transition-colors">
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-base font-semibold"
            >
              {loading ? <><Loader2 className="animate-spin" size={18} /> Signing in…</> : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-4 bg-slate-700/40 rounded-xl border border-slate-600/40">
            <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Demo Accounts</p>
            <div className="space-y-1 text-xs text-slate-300">
              <p><span className="text-primary-400 font-mono">admin</span> / Admin@123 → Admin Dashboard</p>
              <p><span className="text-primary-400 font-mono">hr_manager</span> / HR@123 → HR View</p>
              <p><span className="text-primary-400 font-mono">employee</span> / emp123 → Employee View</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
