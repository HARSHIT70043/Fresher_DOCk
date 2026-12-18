import api from './api';

const resumeService = {
  async listResumes() {
    const { data } = await api.get('/api/resumes');
    return data;
  },
  async createResume(payload) {
    const { data } = await api.post('/api/resumes', payload);
    return data;
  },
  async updateResume(id, payload) {
    const { data } = await api.put(`/api/resumes/${id}`, payload);
    return data;
  },
  async deleteResume(id) {
    const { data } = await api.delete(`/api/resumes/${id}`);
    return data;
  },
  async uploadResume(file, title) {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    const { data } = await api.post('/api/resumes/upload', formData);
    return data;
  },
  async downloadPdf(id, filename = 'resume.pdf') {
    const response = await api.get(`/api/resumes/${id}/pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  async analyzeResume(payload) {
    const { data } = await api.post('/api/analyses', payload);
    return data;
  },
  async listAnalyses() {
    const { data } = await api.get('/api/analyses');
    return data;
  },
};

export default resumeService;
