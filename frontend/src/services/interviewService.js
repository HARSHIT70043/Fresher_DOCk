import api from './api';

const interviewService = {
  async processResume(resumeId) {
    const { data } = await api.post(`/api/interviews/process-resume/${resumeId}`);
    return data;
  },
  async startInterview(config) {
    const { data } = await api.post('/api/interviews/start', config);
    return data;
  },
  async listSessions() {
    const { data } = await api.get('/api/interviews/sessions');
    return data;
  },
  async getSession(sessionId) {
    const { data } = await api.get(`/api/interviews/sessions/${sessionId}`);
    return data;
  },
  async submitAnswer(sessionId, payload) {
    const { data } = await api.post(`/api/interviews/${sessionId}/answer`, payload);
    return data;
  },
  async nextQuestion(sessionId, payload = {}) {
    const { data } = await api.post(`/api/interviews/${sessionId}/next-question`, payload);
    return data;
  },
  async pauseInterview(sessionId, elapsedSeconds = null) {
    const { data } = await api.post(`/api/interviews/${sessionId}/pause`, {
      elapsed_seconds: elapsedSeconds,
    });
    return data;
  },
  async resumeInterview(sessionId) {
    const { data } = await api.post(`/api/interviews/${sessionId}/resume`);
    return data;
  },
  async endInterview(sessionId, elapsedSeconds = null) {
    const { data } = await api.post(`/api/interviews/${sessionId}/end`, {
      elapsed_seconds: elapsedSeconds,
    });
    return data;
  },
  async getReport(sessionId) {
    const { data } = await api.get(`/api/interviews/${sessionId}/report`);
    return data;
  },
  async getHistory() {
    const { data } = await api.get('/api/interviews/history');
    return data;
  },
  async transcribeAudio(audioBlob, filename = 'recording.wav') {
    const formData = new FormData();
    formData.append('file', audioBlob, filename);
    const { data } = await api.post('/api/interviews/transcribe', formData);
    return data;
  },
  async downloadReportPdf(sessionId) {
    const response = await api.get(`/api/interviews/${sessionId}/report/pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `interview_report_${sessionId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default interviewService;
