import api from './axios';

export const attendanceApi = {
  getMonthly: (employee_id: string, month: number, year: number) =>
    api.get('/attendance', { params: { employee_id, month, year } }).then((r) => r.data),

  mark: (data: { employee_id: string; date: string; check_in?: string; check_out?: string }) =>
    api.post('/attendance', data).then((r) => r.data),
};
