import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, KeyRound, LogOut } from 'lucide-react';
import { logoutUser, updateUserProfile } from '../store/authSlice';
import authService from '../services/authService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../components/ToastProvider';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, savingProfile } = useSelector((state) => state.auth);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [interviewReminders, setInterviewReminders] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setEmailAlerts(user.email_alerts ?? true);
      setInterviewReminders(user.interview_reminders ?? true);
    }
  }, [user]);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    const res = await dispatch(
      updateUserProfile({
        email_alerts: emailAlerts,
        interview_reminders: interviewReminders,
      })
    );
    if (!res.error) {
      showToast('Notification settings saved.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwLoading(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      showToast(res?.message || 'Password updated.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to change password.'), 'error');
    } finally {
      setPwLoading(false);
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-[#262626] pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
          Account Settings
        </h1>
        <p className="mt-1 text-[13px] text-[#858585]">
          Manage your security, notifications, and active session.
        </p>
      </div>

      {/* Notification Preferences */}
      <form
        onSubmit={handleSavePreferences}
        className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F5]">
          <Bell className="h-4 w-4 text-[#D4FF72]" />
          Preferences
        </h2>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#262626] bg-[#111111] px-4 py-3">
          <div>
            <p className="text-xs font-medium text-[#F5F5F5]">Job alert digests</p>
            <p className="text-[11px] text-[#858585]">
              Receive notifications for matching fresher openings and internships.
            </p>
          </div>
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.target.checked)}
            className="h-4 w-4 accent-[#D4FF72]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#262626] bg-[#111111] px-4 py-3">
          <div>
            <p className="text-xs font-medium text-[#F5F5F5]">Interview preparation reminders</p>
            <p className="text-[11px] text-[#858585]">
              Track scheduled practice cadence and weekly score check-ins.
            </p>
          </div>
          <input
            type="checkbox"
            checked={interviewReminders}
            onChange={(e) => setInterviewReminders(e.target.checked)}
            className="h-4 w-4 accent-[#D4FF72]"
          />
        </label>

        <button
          type="submit"
          disabled={savingProfile}
          className="rounded-lg bg-[#D4FF72] px-4 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
        >
          {savingProfile ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Security / Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F5]">
          <KeyRound className="h-4 w-4 text-[#D4FF72]" />
          Change Password
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[#858585]">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#858585]">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pwLoading}
          className="rounded-lg border border-[#262626] bg-[#1A1A1A] px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#363636] disabled:opacity-60"
        >
          {pwLoading ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Session */}
      <div className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#141414] p-5">
        <div>
          <p className="text-xs font-semibold text-[#F5F5F5]">Active Session</p>
          <p className="mt-0.5 text-[11px] text-[#858585]">
            Signed in as {user?.email} via HTTP-only JWT cookie.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );
}
