import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  isDark: boolean;
  toggle: () => void;
  setDark: (v: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      isDark: false,
      toggle: () =>
        set((s) => {
          const next = !s.isDark;
          document.documentElement.classList.toggle('dark', next);
          return { isDark: next };
        }),
      setDark: (v) => {
        document.documentElement.classList.toggle('dark', v);
        set({ isDark: v });
      },
    }),
    { name: 'payroll-theme' }
  )
);

// Apply persisted theme on first load
const stored = JSON.parse(localStorage.getItem('payroll-theme') || '{}');
if (stored?.state?.isDark) {
  document.documentElement.classList.add('dark');
}
