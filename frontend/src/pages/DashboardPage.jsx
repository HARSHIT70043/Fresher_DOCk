import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Award, Briefcase, FileText, Kanban, Mic, Search } from 'lucide-react';
import { fetchResumes, fetchAnalyses } from '../store/resumeSlice';
import { fetchApplications } from '../store/applicationSlice';
import { fetchInterviewHistory } from '../store/interviewSlice';

const STATUS_COLORS = {
  saved: '#94a3b8',
  applied: '#6366f1',
  interviewing: '#f59e0b',
  offer: '#10b981',
  rejected: '#ef4444',
};

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: resumes, analyses } = useSelector((state) => state.resumes);
  const { items: applications } = useSelector((state) => state.applications);
  const { sessionHistory } = useSelector((state) => state.interview);

  useEffect(() => {
    dispatch(fetchResumes());
    dispatch(fetchAnalyses());
    dispatch(fetchApplications());
    dispatch(fetchInterviewHistory());
  }, [dispatch]);

  const completedInterviews = sessionHistory.filter((s) => s.status === 'completed');
  const avgInterviewScore = completedInterviews.length
    ? (
        completedInterviews.reduce((acc, s) => acc + (s.overall_score || 0), 0) /
        completedInterviews.length
      ).toFixed(1)
    : '0.0';

  const statusCounts = ['saved', 'applied', 'interviewing', 'offer', 'rejected'].map(
    (status) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: applications.filter((a) => a.status === status).length,
      color: STATUS_COLORS[status],
    })
  );

  const interviewTrend = [...completedInterviews]
    .slice(0, 8)
    .reverse()
    .map((s, idx) => ({
      name: `Session ${idx + 1}`,
      score: Number(s.overall_score || 0),
      role: s.target_role,
    }));

  const atsChartData = [...analyses]
    .slice(0, 6)
    .reverse()
    .map((a) => ({
      name: a.job_title.slice(0, 18),
      match: a.match_score,
    }));

  return (
    <div className="space-y-6">
      {/* Hero Banner with Job Seeker Illustration */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur">
              Career Command Center • {user?.target_role || 'Job Seeker Mode'}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {user?.name || 'Candidate'}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-indigo-100">
              Your complete job search workspace: craft tailored resumes, analyze job descriptions, track every application, and sharpen your answers with RAG-powered AI mock interviews.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                to="/interviews"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-950 shadow transition hover:bg-indigo-50"
              >
                <Mic className="h-4 w-4 text-indigo-600" />
                Start Mock Interview
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Search className="h-4 w-4" />
                Discover Jobs
              </Link>
              <Link
                to="/resumes"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <FileText className="h-4 w-4" />
                Build Resume
              </Link>
              <Link
                to="/applications"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Kanban className="h-4 w-4" />
                Track Pipeline
              </Link>
            </div>
          </div>

          <div className="hidden justify-end lg:flex">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/95 p-1.5 shadow-2xl">
              <img
                src="/images/job-seeker-hero.png"
                alt="Candidate discovering jobs and reviewing resume matches"
                className="h-44 w-72 rounded-xl object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Resumes Built</span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{resumes.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {resumes.filter((r) => r.indexed_chunk_count > 0).length} indexed in Pinecone
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tracked Applications</span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{applications.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {applications.filter((a) => a.status === 'interviewing').length} active interviews
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Mock Interviews</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Mic className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{sessionHistory.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {completedInterviews.length} completed sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Avg Interview Score</span>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-600">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {avgInterviewScore}
            <span className="text-base font-normal text-slate-400"> / 10</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Across completed evaluations</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Mock Interview Score Progression
          </h2>
          {interviewTrend.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              Complete a mock interview to see score trends.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={interviewTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Application Pipeline Breakdown
          </h2>
          {applications.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              Add job applications to visualize your pipeline.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusCounts.filter((s) => s.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {statusCounts
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Recent ATS Resume Match Scores
          </h2>
          {atsChartData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-slate-400">
              Run an AI Resume Analysis against a Job Description to see match scores.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={atsChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="match" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
