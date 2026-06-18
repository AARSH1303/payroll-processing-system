import api from './axios';
import type { LeaveFormData } from '@/types';

// NOTE: Leave endpoints are not in the C++ backend yet — these are prepared
// for future extension. They call placeholder routes.
export const leaveApi = {
  list: (params?: { employee_id?: string; status?: string }) =>
    api.get('/leaves', { params }).then((r) => r.data),

  create: (data: LeaveFormData) =>
    api.post('/leaves', data).then((r) => r.data),

  approve: (id: string) =>
    api.put(`/leaves/${id}/approve`).then((r) => r.data),

  reject: (id: string) =>
    api.put(`/leaves/${id}/reject`).then((r) => r.data),

  getBalance: (employee_id: string) =>
    api.get(`/leaves/balance/${employee_id}`).then((r) => r.data),
};
