import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import applicationService from '../services/applicationService';
import { extractErrorMessage } from '../services/api';

export const fetchApplications = createAsyncThunk(
  'applications/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await applicationService.listApplications();
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const createApplication = createAsyncThunk(
  'applications/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await applicationService.createApplication(payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const updateApplication = createAsyncThunk(
  'applications/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return await applicationService.updateApplication(id, payload);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const deleteApplication = createAsyncThunk(
  'applications/delete',
  async (id, { rejectWithValue }) => {
    try {
      await applicationService.deleteApplication(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const applicationSlice = createSlice({
  name: 'applications',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearApplicationError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchApplications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchApplications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchApplications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createApplication.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(createApplication.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(updateApplication.fulfilled, (state, action) => {
        const idx = state.items.findIndex((a) => a.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateApplication.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteApplication.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a.id !== action.payload);
      })
      .addCase(deleteApplication.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearApplicationError } = applicationSlice.actions;
export default applicationSlice.reducer;
