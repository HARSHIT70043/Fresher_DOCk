import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import jobService from '../services/jobService';
import { extractErrorMessage } from '../services/api';

export const fetchJobs = createAsyncThunk(
  'jobs/fetchAll',
  async (query = '', { rejectWithValue }) => {
    try {
      return await jobService.listJobs(query);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const discoverLiveJobs = createAsyncThunk(
  'jobs/discoverLive',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await jobService.discoverJobs(params);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to scan live job listings'));
    }
  }
);

export const createJob = createAsyncThunk(
  'jobs/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await jobService.createJob(payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const deleteJob = createAsyncThunk(
  'jobs/delete',
  async (id, { rejectWithValue }) => {
    try {
      await jobService.deleteJob(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const jobSlice = createSlice({
  name: 'jobs',
  initialState: {
    items: [],
    discovered: {
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      total_pages: 1,
      sources_scanned: [],
      cached: false,
      portal_links: [],
    },
    loading: false,
    discoverLoading: false,
    error: null,
  },
  reducers: {
    clearJobError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchJobs.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchJobs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(discoverLiveJobs.pending, (state) => {
        state.discoverLoading = true;
        state.error = null;
      })
      .addCase(discoverLiveJobs.fulfilled, (state, action) => {
        state.discoverLoading = false;
        state.discovered = action.payload;
      })
      .addCase(discoverLiveJobs.rejected, (state, action) => {
        state.discoverLoading = false;
        state.error = action.payload;
      })
      .addCase(createJob.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(createJob.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteJob.fulfilled, (state, action) => {
        state.items = state.items.filter((j) => j.id !== action.payload);
      })
      .addCase(deleteJob.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearJobError } = jobSlice.actions;
export default jobSlice.reducer;
