import api from './axios';

export const payrollApi = {
  runPayroll: (month: number, year: number) =>
    api.post('/payroll/run', { month, year }).then((r) => r.data),

  list: () =>
    api.get('/payroll').then((r) => r.data),

  getPayslip: (employeeId: string, month: number, year: number) =>
    api.get(`/payroll/${employeeId}/${month}/${year}`).then((r) => r.data),
};
