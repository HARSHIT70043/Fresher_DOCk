import { useState } from 'react';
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
  User,
} from 'lucide-react';
import { clearAuthError, registerUser } from '../store/authSlice';

export default function RegisterPage() {
  const dispatch = useDispatch();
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.35) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="animate-blob-drift pointer-events-none absolute -left-32 -top-28 h-[420px] w-[420px] rounded-full bg-indigo-600/30 blur-3xl" />
      <div className="animate-blob-drift-reverse pointer-events-none absolute -bottom-32 -right-28 h-[420px] w-[420px] rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-white/95 shadow-[0_30px_90px_-15px_rgba(79,70,229,0.5)] backdrop-blur-xl lg:grid-cols-12">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-10 text-white lg:col-span-6 lg:flex">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Your AI Career Copilot
            </div>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
              Turn your resume into
              <span className="block bg-gradient-to-r from-indigo-300 via-violet-200 to-emerald-300 bg-clip-text text-transparent">
                interview offers.
              </span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Build ATS resumes, scan live jobs, track applications, and run personalized AI mock interviews grounded in your projects.
            </p>
          </div>

          <div className="relative my-7">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur">
              <img
                src="/images/job-seeker-hero.png"
                alt="Job seeker preparing resume and searching jobs"
                className="h-56 w-full rounded-xl object-cover"
              />
              <div className="animate-scan-beam pointer-events-none absolute inset-x-2 top-0 h-16 bg-gradient-to-b from-transparent via-indigo-400/20 to-transparent" />
            </div>

            <div className="animate-float-slow absolute -right-3 -top-4 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span>AI ATS Analyzer</span>
            </div>

            <div className="animate-float-delayed absolute -bottom-3 -left-3 flex items-center gap-2 rounded-2xl border border-indigo-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
              <Mic className="h-4 w-4 text-indigo-300" />
              <span>5 Interview Modes</span>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Resume Builder, PDF/DOCX Upload & AI ATS Analyzer
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Pinecone RAG + Groq Adaptive Interviews
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-center bg-white p-8 sm:p-12 lg:col-span-6">
          <div className="animate-fade-up mb-7 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30 transition-transform duration-300 hover:scale-105">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Create Account
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Start your AI-powered job search & interview prep
              </p>
            </div>
          </div>

          {error && (
            <div className="animate-fade-up mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="animate-fade-up" style={{ animationDelay: '70ms' }}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Full Name
              </label>
              <div className="group relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type="text"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="Alex Rivera"
                  {...register('name', { required: 'Full name is required', minLength: 2 })}
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
              )}
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '130ms' }}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email
              </label>
              <div className="group relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type="email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="alex@example.com"
                  {...register('email', { required: 'Email is required' })}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '190ms' }}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Target Role
              </label>
              <div className="group relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type="text"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="Full-Stack Software Engineer"
                  {...register('target_role')}
                />
              </div>
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '250ms' }}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Password
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-11 text-sm transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
                  placeholder="Minimum 8 characters"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Must be at least 8 characters' },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <div className="animate-fade-up pt-1" style={{ animationDelay: '300ms' }}>
              <button
                type="submit"
                disabled={loading}
                className="btn-shimmer group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60"
              >
                <span className="btn-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div
            className="animate-fade-up mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600"
            style={{ animationDelay: '360ms' }}
          >
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-indigo-600 transition hover:text-indigo-700 hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
