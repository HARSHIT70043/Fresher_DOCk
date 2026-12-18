import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import resumeReducer from './resumeSlice';
import jobReducer from './jobSlice';
import applicationReducer from './applicationSlice';
import interviewReducer from './interviewSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    resumes: resumeReducer,
    jobs: jobReducer,
    applications: applicationReducer,
    interview: interviewReducer,
  },
});

export default store;
