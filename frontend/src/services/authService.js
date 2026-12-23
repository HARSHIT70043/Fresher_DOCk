import api from './api';

const authService = {
  async register(payload) {
    const { data } = await api.post('/api/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await api.post('/api/auth/login', payload);
    return data;
  },
  async logout() {
    const { data } = await api.post('/api/auth/logout');
    return data;
  },
  async getMe() {
    const { data } = await api.get('/api/auth/me');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/api/auth/profile', payload);
    return data;
  },
  async changePassword(payload) {
    const { data } = await api.post('/api/auth/change-password', payload);
    return data;
  },
  async forgotPassword(email) {
    const { data } = await api.post('/api/auth/forgot-password', { email });
    return data;
  },
};

export default authService;
