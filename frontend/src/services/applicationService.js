import api from './api';

const applicationService = {
  async listApplications() {
    const { data } = await api.get('/api/applications');
    return data;
  },
  async createApplication(payload) {
    const { data } = await api.post('/api/applications', payload);
    return data;
  },
  async updateApplication(id, payload) {
    const { data } = await api.put(`/api/applications/${id}`, payload);
    return data;
  },
  async deleteApplication(id) {
    const { data } = await api.delete(`/api/applications/${id}`);
    return data;
  },
};

export default applicationService;
