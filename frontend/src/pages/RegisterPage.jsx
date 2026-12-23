import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { clearAuthError, registerUser } from '../store/authSlice';
import Logo from '../components/Logo';
import ProductPreviewFrame from '../components/ProductPreviewFrame';
import { useToast } from '../components/ToastProvider';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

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
    dispatch(registerUser(values));
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5]">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left Registration Column */}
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
              Create your FresherDock account
            </h1>
            <p className="mt-1.5 text-[13px] text-[#858585]">
              Set up your career profile to discover jobs and prepare for interviews.
            </p>

            {error && (
              <div className="mt-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                showToast(
                  'Google OAuth is not configured in this environment. Register with email below.',
                  'info'
                )
              }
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
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#52525B] transition focus:border-[#D4FF72]/70 focus:outline-none"
                  {...register('name', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'At least 2 characters' },
                  })}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
                )}
              </div>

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
                <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                  Target Role
                </label>
                <input
                  type="text"
                  placeholder="Software Engineer Intern / Fresher"
                  className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#52525B] transition focus:border-[#D4FF72]/70 focus:outline-none"
                  {...register('target_role')}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 pr-10 text-sm text-[#F5F5F5] placeholder-[#52525B] transition focus:border-[#D4FF72]/70 focus:outline-none"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 8, message: 'Must be at least 8 characters' },
                    })}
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
                    Creating account...
                  </>
                ) : (
                  <>
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#858585]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-[#F5F5F5] underline decoration-[#262626] underline-offset-4 hover:text-[#D4FF72]"
              >
                Sign in
              </Link>
            </p>
          </div>

          <p className="text-[11px] text-[#858585]">
            FresherDock · Built for students &amp; entry-level engineers
          </p>
        </div>

        {/* Right Realistic Product Dashboard Preview */}
        <div className="hidden flex-col justify-center bg-[#0D0D0D] px-10 py-12 lg:col-span-7 lg:flex">
          <div className="mb-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#858585]">
              Inside FresherDock
            </p>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              One structured workspace for discovering opportunities, building resumes, and practicing interviews.
            </p>
          </div>
          <ProductPreviewFrame />
        </div>
      </div>
    </div>
  );
}
