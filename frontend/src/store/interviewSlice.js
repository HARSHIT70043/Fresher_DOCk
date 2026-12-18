import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import interviewService from '../services/interviewService';
import { extractErrorMessage } from '../services/api';

export const processResumeForInterview = createAsyncThunk(
  'interview/processResume',
  async (resumeId, { rejectWithValue }) => {
    try {
      return await interviewService.processResume(resumeId);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to process resume vectors'));
    }
  }
);

export const startInterviewSession = createAsyncThunk(
  'interview/startSession',
  async (config, { rejectWithValue }) => {
    try {
      return await interviewService.startInterview(config);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to start interview session'));
    }
  }
);

export const fetchInterviewSession = createAsyncThunk(
  'interview/fetchSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      return await interviewService.getSession(sessionId);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to load interview session'));
    }
  }
);

export const submitInterviewAnswer = createAsyncThunk(
  'interview/submitAnswer',
  async ({ sessionId, answer_text, input_mode, elapsed_seconds }, { rejectWithValue }) => {
    try {
      return await interviewService.submitAnswer(sessionId, {
        answer_text,
        input_mode,
        elapsed_seconds,
      });
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to evaluate answer'));
    }
  }
);

export const requestNextQuestion = createAsyncThunk(
  'interview/nextQuestion',
  async ({ sessionId, topic_hint, elapsed_seconds }, { rejectWithValue }) => {
    try {
      return await interviewService.nextQuestion(sessionId, {
        topic_hint,
        elapsed_seconds,
      });
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to generate next question'));
    }
  }
);

export const pauseInterviewSession = createAsyncThunk(
  'interview/pauseSession',
  async ({ sessionId, elapsed_seconds }, { rejectWithValue }) => {
    try {
      return await interviewService.pauseInterview(sessionId, elapsed_seconds);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const resumeInterviewSession = createAsyncThunk(
  'interview/resumeSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      return await interviewService.resumeInterview(sessionId);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const endInterviewSession = createAsyncThunk(
  'interview/endSession',
  async ({ sessionId, elapsed_seconds }, { rejectWithValue }) => {
    try {
      return await interviewService.endInterview(sessionId, elapsed_seconds);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchInterviewReport = createAsyncThunk(
  'interview/fetchReport',
  async (sessionId, { rejectWithValue }) => {
    try {
      return await interviewService.getReport(sessionId);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchInterviewHistory = createAsyncThunk(
  'interview/fetchHistory',
  async (_, { rejectWithValue }) => {
    try {
      return await interviewService.getHistory();
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const computeProgress = (session) => {
  if (!session) return { answered: 0, total: 0, percent: 0 };
  const answered = (session.answers || []).length;
  const total = session.total_questions || 1;
  return {
    answered,
    total,
    percent: Math.min(100, Math.round((answered / total) * 100)),
  };
};

const interviewSlice = createSlice({
  name: 'interview',
  initialState: {
    config: {
      resume_id: '',
      mode: 'resume',
      target_role: 'Full-Stack Developer',
      job_description: '',
      difficulty: 'intermediate',
      duration_minutes: 30,
      total_questions: 10,
    },
    indexingStatus: null,
    indexingLoading: false,
    activeSession: null,
    currentQuestion: null,
    submittedAnswers: [],
    evaluationResult: null,
    progress: { answered: 0, total: 0, percent: 0 },
    timer: { elapsedSeconds: 0, isRunning: false },
    sessionHistory: [],
    finalReport: null,
    loading: false,
    submitting: false,
    error: null,
  },
  reducers: {
    updateInterviewConfig(state, action) {
      state.config = { ...state.config, ...action.payload };
    },
    tickTimer(state) {
      if (state.timer.isRunning) {
        state.timer.elapsedSeconds += 1;
      }
    },
    clearInterviewError(state) {
      state.error = null;
    },
    resetActiveInterview(state) {
      state.activeSession = null;
      state.currentQuestion = null;
      state.submittedAnswers = [];
      state.evaluationResult = null;
      state.progress = { answered: 0, total: 0, percent: 0 };
      state.timer = { elapsedSeconds: 0, isRunning: false };
      state.finalReport = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(processResumeForInterview.pending, (state) => {
        state.indexingLoading = true;
        state.error = null;
      })
      .addCase(processResumeForInterview.fulfilled, (state, action) => {
        state.indexingLoading = false;
        state.indexingStatus = action.payload;
      })
      .addCase(processResumeForInterview.rejected, (state, action) => {
        state.indexingLoading = false;
        state.error = action.payload;
      })
      .addCase(startInterviewSession.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.evaluationResult = null;
      })
      .addCase(startInterviewSession.fulfilled, (state, action) => {
        state.loading = false;
        state.activeSession = action.payload;
        state.currentQuestion = action.payload.current_question || null;
        state.submittedAnswers = action.payload.answers || [];
        state.progress = computeProgress(action.payload);
        state.timer = {
          elapsedSeconds: action.payload.elapsed_seconds || 0,
          isRunning: action.payload.status === 'in_progress',
        };
      })
      .addCase(startInterviewSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInterviewSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInterviewSession.fulfilled, (state, action) => {
        state.loading = false;
        const session = action.payload;
        state.activeSession = session;
        state.currentQuestion = session.current_question || null;
        state.submittedAnswers = session.answers || [];
        state.progress = computeProgress(session);
        state.timer = {
          elapsedSeconds: session.elapsed_seconds || 0,
          isRunning: session.status === 'in_progress',
        };
        const currentQNum = session.current_question?.question_number;
        const matchingEval = (session.evaluations || []).find(
          (e) => e.question_number === currentQNum
        );
        state.evaluationResult = matchingEval ? matchingEval.evaluation : null;
      })
      .addCase(fetchInterviewSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(submitInterviewAnswer.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(submitInterviewAnswer.fulfilled, (state, action) => {
        state.submitting = false;
        state.evaluationResult = action.payload.evaluation;
        state.activeSession = action.payload.session;
        state.submittedAnswers = action.payload.session.answers || [];
        state.progress = computeProgress(action.payload.session);
      })
      .addCase(submitInterviewAnswer.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      .addCase(requestNextQuestion.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(requestNextQuestion.fulfilled, (state, action) => {
        state.loading = false;
        state.activeSession = action.payload;
        state.currentQuestion = action.payload.current_question || null;
        state.evaluationResult = null;
        state.progress = computeProgress(action.payload);
      })
      .addCase(requestNextQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(pauseInterviewSession.fulfilled, (state, action) => {
        state.activeSession = action.payload;
        state.timer.isRunning = false;
      })
      .addCase(pauseInterviewSession.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(resumeInterviewSession.fulfilled, (state, action) => {
        state.activeSession = action.payload;
        state.timer.isRunning = true;
      })
      .addCase(resumeInterviewSession.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(endInterviewSession.pending, (state) => {
        state.loading = true;
      })
      .addCase(endInterviewSession.fulfilled, (state, action) => {
        state.loading = false;
        state.activeSession = action.payload;
        state.timer.isRunning = false;
        state.finalReport = action.payload.report || null;
      })
      .addCase(endInterviewSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInterviewReport.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInterviewReport.fulfilled, (state, action) => {
        state.loading = false;
        state.finalReport = action.payload;
      })
      .addCase(fetchInterviewReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInterviewHistory.fulfilled, (state, action) => {
        state.sessionHistory = action.payload;
      })
      .addCase(fetchInterviewHistory.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const {
  updateInterviewConfig,
  tickTimer,
  clearInterviewError,
  resetActiveInterview,
} = interviewSlice.actions;

export default interviewSlice.reducer;
