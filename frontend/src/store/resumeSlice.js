import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import resumeService from '../services/resumeService';
import { extractErrorMessage } from '../services/api';

export const fetchResumes = createAsyncThunk(
  'resumes/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await resumeService.listResumes();
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const createResume = createAsyncThunk(
  'resumes/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await resumeService.createResume(payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const updateResume = createAsyncThunk(
  'resumes/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return await resumeService.updateResume(id, payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const uploadResumeFile = createAsyncThunk(
  'resumes/upload',
  async ({ file, title }, { rejectWithValue }) => {
    try {
      return await resumeService.uploadResume(file, title);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const deleteResume = createAsyncThunk(
  'resumes/delete',
  async (id, { rejectWithValue }) => {
    try {
      await resumeService.deleteResume(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const analyzeResume = createAsyncThunk(
  'resumes/analyze',
  async (payload, { rejectWithValue }) => {
    try {
      return await resumeService.analyzeResume(payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchAnalyses = createAsyncThunk(
  'resumes/fetchAnalyses',
  async (_, { rejectWithValue }) => {
    try {
      return await resumeService.listAnalyses();
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const resumeSlice = createSlice({
  name: 'resumes',
  initialState: {
    items: [],
    analyses: [],
    latestAnalysis: null,
    analyzerPrefill: {
      jobTitle: '',
      jobDescription: '',
      jobId: null,
    },
    loading: false,
    saving: false,
    analyzing: false,
    error: null,
  },
  reducers: {
    clearResumeError(state) {
      state.error = null;
    },
    setAnalyzerPrefill(state, action) {
      state.analyzerPrefill = {
        jobTitle: action.payload.jobTitle || '',
        jobDescription: action.payload.jobDescription || '',
        jobId: action.payload.jobId || null,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchResumes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResumes.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchResumes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createResume.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createResume.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createResume.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateResume.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateResume.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateResume.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(uploadResumeFile.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(uploadResumeFile.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(uploadResumeFile.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteResume.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload);
      })
      .addCase(deleteResume.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(analyzeResume.pending, (state) => {
        state.analyzing = true;
        state.error = null;
      })
      .addCase(analyzeResume.fulfilled, (state, action) => {
        state.analyzing = false;
        state.latestAnalysis = action.payload;
        state.analyses.unshift(action.payload);
      })
      .addCase(analyzeResume.rejected, (state, action) => {
        state.analyzing = false;
        state.error = action.payload;
      })
      .addCase(fetchAnalyses.fulfilled, (state, action) => {
        state.analyses = action.payload;
      });
  },
});

export const { clearResumeError, setAnalyzerPrefill } = resumeSlice.actions;
export default resumeSlice.reducer;
