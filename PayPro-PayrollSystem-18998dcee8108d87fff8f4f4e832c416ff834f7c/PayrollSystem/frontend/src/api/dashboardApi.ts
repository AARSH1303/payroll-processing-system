import api from './axios';

export const dashboardApi = {
  getStats: () =>
    api.get('/dashboard/stats').then((r) => r.data),

  getDeptSummary: () =>
    api.get('/reports/summary').then((r) => r.data),
};
