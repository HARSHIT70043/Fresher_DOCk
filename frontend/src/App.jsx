import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { ToastProvider } from './components/ToastProvider';
import ApplicationsPage from './pages/ApplicationsPage';
import DashboardPage from './pages/DashboardPage';
import InterviewPrepPage from './pages/InterviewPrepPage';
import InterviewReportPage from './pages/InterviewReportPage';
import InterviewRoomPage from './pages/InterviewRoomPage';
import InterviewSetupPage from './pages/InterviewSetupPage';
import JobsPage from './pages/JobsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import ResumeBuilderPage from './pages/ResumeBuilderPage';
import SavedJobsPage from './pages/SavedJobsPage';
import SettingsPage from './pages/SettingsPage';
import { fetchCurrentUser } from './store/authSlice';

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/resumes" element={<ResumeBuilderPage />} />
              <Route path="/saved-jobs" element={<SavedJobsPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/interviews" element={<InterviewSetupPage />} />
              <Route path="/interviews/room/:sessionId" element={<InterviewRoomPage />} />
              <Route path="/interviews/report/:sessionId" element={<InterviewReportPage />} />
              <Route path="/prep" element={<InterviewPrepPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
