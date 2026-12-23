import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, X } from 'lucide-react';
import { clearAuthError, loginUser } from '../store/authSlice';
import authService from '../services/authService';
import { extractErrorMessage } from '../services/api';
import Logo from '../components/Logo';
import ProductPreviewFrame from '../components/ProductPreviewFrame';
import { useToast } from '../components/ToastProvider';

export default function LoginPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState({ type: '', text: '' });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = (values) => {
    dispatch(clearAuthError());
    dispatch(loginUser(values));
  };

  const handleGoogleContinue = () => {
    showToast(
      'Google OAuth is not configured in this environment. Sign in with email and password.',
      'info'
    );
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotLoading(true);
    setForgotFeedback({ type: '', text: '' });
    try {
      const res = await authService.forgotPassword(forgotEmail.trim());
      setForgotFeedback({
        type: 'success',
        text: res?.message || 'Reset instructions sent if the account exists.',
      });
    } catch (err) {
      setForgotFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Unable to send password reset email.'),
      });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5]">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left Auth Column */}
        <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-5 lg:border-r lg:border-[#262626] lg:py-10">
          <div className="flex items-center justify-between">
            <Link to="/">
              <Logo />
            </Link>
            <Link
              to="/"
              className="text-xs font-medium text-[#858585] transition hover:text-[#F5F5F5]"
            >
              Back to site
            </Link>
          </div>

          <div className="my-auto py-8">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F5F5F5]">
              Your next opportunity starts here.
            </h1>
            <p className="mt-1.5 text-[13px] text-[#858585]">
              Sign in to manage your job search, resume, and interview prep.
            </p>

            {error && (
              <div className="mt-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleContinue}
              className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#262626] bg-[#141414] px-4 py-2.5 text-[13px] font-medium text-[#F5F5F5] transition hover:border-[#363636] hover:bg-[#1A1A1A]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#262626]" />
              <span className="font-mono text-[11px] uppercase text-[#858585]">or</span>
              <div className="h-px flex-1 bg-[#262626]" />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                  Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@college.edu"
                  className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#52525B] transition focus:border-[#D4FF72]/70 focus:outline-none"
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#A1A1AA]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotFeedback({ type: '', text: '' });
                    }}
                    className="text-xs font-medium text-[#858585] transition hover:text-[#D4FF72]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 pr-10 text-sm text-[#F5F5F5] placeholder-[#52525B] transition focus:border-[#D4FF72]/70 focus:outline-none"
                    {...register('password', { required: 'Password is required' })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2 rounded p-1 text-[#858585] hover:text-[#F5F5F5]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4FF72] py-2.5 text-[13px] font-semibold text-[#090909] transition hover:bg-[#c5f55b] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#858585]">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-medium text-[#F5F5F5] underline decoration-[#262626] underline-offset-4 hover:text-[#D4FF72]"
              >
                Sign up
              </Link>
            </p>
          </div>

          <p className="text-[11px] text-[#858585]">
            FresherDock · Career workspace for students &amp; graduates
          </p>
        </div>

        {/* Right Realistic Product Dashboard Preview */}
        <div className="hidden flex-col justify-center bg-[#0D0D0D] px-10 py-12 lg:col-span-7 lg:flex">
          <div className="mb-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#858585]">
              Workspace Preview
            </p>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Track live internships, edit your resume, and practice interviews from one dark workspace.
            </p>
          </div>
          <ProductPreviewFrame />
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#262626] bg-[#141414] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F5F5]">Reset password</h2>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded p-1 text-[#858585] hover:text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[13px] text-[#858585]">
              Enter your registered email address to receive password reset instructions.
            </p>

            {forgotFeedback.text && (
              <div
                className={`mt-4 rounded-lg border px-3 py-2 text-xs ${
                  forgotFeedback.type === 'error'
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-[#D4FF72]/40 bg-[#D4FF72]/10 text-[#D4FF72]'
                }`}
              >
                {forgotFeedback.text}
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="mt-4 space-y-4">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="name@college.edu"
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#52525B] focus:border-[#D4FF72]/70 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="rounded-lg border border-[#262626] px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="rounded-lg bg-[#D4FF72] px-4 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
                >
                  {forgotLoading ? 'Sending...' : 'Send reset link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
