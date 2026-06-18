import api from './axios';

// Mock login — backend currently does not have /api/auth/login yet.
// When C++ auth route is ready, this will work automatically.
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }).then((r) => r.data),

  me: () =>
    api.get('/auth/me').then((r) => r.data),
};
