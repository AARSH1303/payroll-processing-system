import api from './axios';
import type { Employee, EmployeeFormData, EmployeeFilters } from '@/types';

export const employeeApi = {
  list: (filters?: EmployeeFilters) =>
    api.get('/employees', { params: filters }).then((r) => r.data),

  getById: (id: string) =>
    api.get<Employee>(`/employees/${id}`).then((r) => r.data),

  create: (data: EmployeeFormData) =>
    api.post<Employee>('/employees', data).then((r) => r.data),

  update: (id: string, data: Partial<EmployeeFormData>) =>
    api.put<Employee>(`/employees/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/employees/${id}`).then((r) => r.data),
};
