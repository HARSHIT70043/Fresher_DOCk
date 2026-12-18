import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Mic,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { clearAuthError, loginUser } from '../store/authSlice';

const LIVE_STATUS_MESSAGES = [
  'Scanning live jobs across 5+ boards...',
  'Indexing resume sections in Pinecone...',
  'Generating adaptive Groq interview prompts...',
  'Evaluating answers with 0–10 rubric...',
];

export default function LoginPage() {
  const dispatch = useDispatch();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    const timer = setInterval(() => {
      setStatusIndex((i) => (i + 1) % LIVE_STATUS_MESSAGES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = (values) => {
    dispatch(clearAuthError());
    dispatch(loginUser(values));
  };

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      {/* Subtle animated grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.35) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Animated drifting aurora blobs */}
      <div className="animate-blob-drift pointer-events-none absolute -left-32 -top-28 h-[420px] w-[420px] rounded-full bg-indigo-600/30 blur-3xl" />
      <div className="animate-blob-drift-reverse pointer-events-none absolute -bottom-32 -right-28 h-[420px] w-[420px] rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="animate-float-slow pointer-events-none absolute left-1/2 top-10 h-48 w-48 -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl" />

      <div
        onMouseMove={handleCardMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-white/95 shadow-[0_30px_90px_-15px_rgba(79,70,229,0.5)] backdrop-blur-xl lg:grid-cols-12"
      >
        {/* Left Animated Showcase */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-10 text-white lg:col-span-6 lg:flex">
          {/* Interactive spotlight following cursor */}
          {spotlight.active && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(99,102,241,0.22), transparent 65%)`,
              }}
            />
          )}

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Job Dock • AI Career Copilot
            </div>

            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white">
              Discover jobs faster.
              <span className="block bg-gradient-to-r from-indigo-300 via-violet-200 to-emerald-300 bg-clip-text text-transparent">
                Ace every interview.
              </span>
            </h2>

            {/* Animated rotating live status pill */}
            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-indigo-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400 animate-pulse" />
              <span key={statusIndex} className="animate-fade-up font-medium">
                {LIVE_STATUS_MESSAGES[statusIndex]}
              </span>
            </div>
          </div>

          {/* Center Illustrated Hero with Floating Badges & Scan Beam */}
          <div className="relative z-10 my-7">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur">
              <img
                src="/images/job-seeker-hero.png"
                alt="Candidate discovering jobs and preparing with AI"
                className="h-56 w-full rounded-xl object-cover"
              />
              {/* Subtle vertical scan light sweep */}
              <div className="animate-scan-beam pointer-events-none absolute inset-x-2 top-0 h-16 bg-gradient-to-b from-transparent via-indigo-400/20 to-transparent" />
            </div>

            {/* Floating animated metric pills */}
            <div className="animate-float-slow absolute -right-3 -top-4 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span>94% ATS Match</span>
            </div>

            <div className="animate-float-delayed absolute -bottom-3 -left-3 flex items-center gap-2 rounded-2xl border border-indigo-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
              <Mic className="h-4 w-4 text-indigo-300" />
              <span>Voice AI Mock Coach</span>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-indigo-300" />
              5 Free Job Boards
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Pinecone Vector RAG
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Groq Whisper + LLM
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="relative flex flex-col justify-center bg-white p-8 sm:p-12 lg:col-span-6">
          <div
            className="animate-fade-up mb-8 flex items-center gap-3"
            style={{ animationDelay: '40ms' }}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30 transition-transform duration-300 hover:scale-105">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Welcome back
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Sign in to continue your career & interview prep
              </p>
            </div>
          </div>

          {error && (
            <div className="animate-fade-up mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="animate-fade-up" style={{ animationDelay: '110ms' }}>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <div className="group relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type="email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="you@example.com"
                  {...register('email', { required: 'Email is required' })}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '180ms' }}>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Password
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-11 text-sm text-slate-900 transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="Enter your password"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="animate-fade-up pt-1" style={{ animationDelay: '250ms' }}>
              <button
                type="submit"
                disabled={loading}
                className="btn-shimmer group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60"
              >
                <span className="btn-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to Workspace</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div
            className="animate-fade-up mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-600"
            style={{ animationDelay: '320ms' }}
          >
            New to Job Dock?{' '}
            <Link
              to="/register"
              className="font-bold text-indigo-600 transition hover:text-indigo-700 hover:underline"
            >
              Create a free account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
