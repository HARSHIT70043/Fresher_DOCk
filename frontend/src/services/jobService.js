import api from './api';

const jobService = {
  async listJobs(query = '') {
    const { data } = await api.get('/api/jobs', { params: { q: query } });
    return data;
  },
  async discoverJobs({
    q = '',
    location = '',
    source = 'all',
    remote_only = false,
    page = 1,
    limit = 12,
    refresh = false,
  } = {}) {
    const { data } = await api.get('/api/jobs/discover', {
      params: { q, location, source, remote_only, page, limit, refresh },
    });
    return data;
  },
  async createJob(payload) {
    const { data } = await api.post('/api/jobs', payload);
    return data;
  },
  async deleteJob(id) {
    const { data } = await api.delete(`/api/jobs/${id}`);
    return data;
  },
};

export default jobService;
