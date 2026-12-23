import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Database, History, Layers, Mic, Play } from 'lucide-react';
import { fetchResumes } from '../store/resumeSlice';
import {
  clearInterviewError,
  fetchInterviewHistory,
  processResumeForInterview,
  startInterviewSession,
  updateInterviewConfig,
} from '../store/interviewSlice';
import { useToast } from '../components/ToastProvider';

const CATEGORIES = [
  {
    id: 'technical',
    backendMode: 'technical',
    label: 'Technical',
    desc: 'CS fundamentals, web frameworks, databases, and API architecture from your resume.',
  },
  {
    id: 'dsa',
    backendMode: 'technical',
    label: 'DSA & Problem Solving',
    desc: 'Arrays, trees, graphs, dynamic programming, time/space complexity, and coding trade-offs.',
    hintJD: 'Focus strictly on Data Structures, Algorithms, time/space complexity analysis, and problem solving.',
  },
  {
    id: 'hr',
    backendMode: 'hr',
    label: 'HR Interview',
    desc: 'Introductions, role motivation, strengths, weaknesses, and campus-to-corporate readiness.',
  },
  {
    id: 'behavioral',
    backendMode: 'hr',
    label: 'Behavioral',
    desc: 'STAR-format teamwork, conflict resolution, ownership, and project delivery questions.',
    hintJD: 'Focus on behavioral STAR-method scenarios: teamwork, tight deadlines, debugging conflicts, and ownership.',
  },
  {
    id: 'resume',
    backendMode: 'resume',
    label: 'Resume-Based',
    desc: 'Comprehensive walkthrough grounded in your resume skills, projects, and internships.',
  },
  {
    id: 'project',
    backendMode: 'project',
    label: 'Project Deep-Dive',
    desc: 'Architecture, schema design, authentication, security, and scaling trade-offs.',
  },
  {
    id: 'job_description',
    backendMode: 'job_description',
    label: 'Job Description',
    desc: 'Tailored interview comparing your resume against a specific role description.',
  },
];

export default function InterviewSetupPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { items: resumes } = useSelector((state) => state.resumes);
  const { config, indexingLoading, sessionHistory, loading, error } = useSelector(
    (state) => state.interview
  );

  const [selectedCategory, setSelectedCategory] = useState(config.mode || 'technical');

  useEffect(() => {
    dispatch(fetchResumes());
    dispatch(fetchInterviewHistory());
    dispatch(clearInterviewError());
  }, [dispatch]);

  useEffect(() => {
    if (
      resumes.length > 0 &&
      (!config.resume_id || !resumes.some((r) => r.id === config.resume_id))
    ) {
      dispatch(updateInterviewConfig({ resume_id: resumes[0].id }));
    }
  }, [resumes, config.resume_id, dispatch]);

  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat.id);
    dispatch(
      updateInterviewConfig({
        mode: cat.backendMode,
        job_description: cat.hintJD
          ? cat.hintJD
          : cat.backendMode === 'job_description'
          ? config.job_description
          : '',
      })
    );
  };

  const handleIndexResume = async () => {
    if (!config.resume_id) return;
    const res = await dispatch(processResumeForInterview(config.resume_id));
    if (!res.error) {
      dispatch(fetchResumes());
      showToast(`Indexed ${res.payload.chunk_count} resume chunks.`);
    }
  };

  const handleStart = async (e) => {
    e.preventDefault();
    const res = await dispatch(startInterviewSession(config));
    if (!res.error && res.payload?.id) {
      navigate(`/interviews/room/${res.payload.id}`);
    }
  };

  const completedSessions = sessionHistory.filter((s) => s.status === 'completed');
  const avgScore = completedSessions.length
    ? (
        completedSessions.reduce((acc, s) => acc + Number(s.overall_score || 0), 0) /
        completedSessions.length
      ).toFixed(1)
    : '0.0';

  const chartData = [...completedSessions]
    .slice(0, 8)
    .reverse()
    .map((s, idx) => ({
      session: `#${idx + 1}`,
      score: Number(s.overall_score || 0),
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Prepare. Practice. Improve.
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Start a structured mock interview tailored to your role, experience level, and resume.
          </p>
        </div>
        <Link
          to="/prep"
          className="rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
        >
          View Prep Guide &amp; Weak Areas
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-6 text-xs text-[#A1A1AA]">
          No resume found in your workspace.{' '}
          <Link to="/resumes" className="font-semibold text-[#D4FF72] underline">
            Create or upload a resume first
          </Link>{' '}
          so interview questions can reference your actual projects and skills.
        </div>
      ) : (
        <form onSubmit={handleStart} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Configuration */}
          <div className="space-y-5 rounded-xl border border-[#262626] bg-[#141414] p-5 lg:col-span-8">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  1. Candidate Resume
                </label>
                <button
                  type="button"
                  onClick={handleIndexResume}
                  disabled={indexingLoading || !config.resume_id}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4FF72] hover:underline disabled:opacity-50"
                >
                  <Database className="h-3.5 w-3.5" />
                  {indexingLoading ? 'Indexing...' : 'Sync Resume Index'}
                </button>
              </div>
              <select
                value={config.resume_id}
                onChange={(e) =>
                  dispatch(updateInterviewConfig({ resume_id: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.indexed_chunk_count || 0} indexed chunks)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                2. Interview Category
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat)}
                      className={`rounded-lg border p-3 text-left transition ${
                        active
                          ? 'border-[#D4FF72]/60 bg-[#1A1A1A]'
                          : 'border-[#262626] bg-[#111111] hover:border-[#363636]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#F5F5F5]">
                          {cat.label}
                        </span>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF72]" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#858585]">
                        {cat.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#858585]">Target Job Role *</label>
                <input
                  required
                  value={config.target_role}
                  onChange={(e) =>
                    dispatch(updateInterviewConfig({ target_role: e.target.value }))
                  }
                  placeholder="e.g., Software Development Engineer — Fresher"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              {config.mode === 'job_description' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#858585]">
                    Job Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={config.job_description}
                    onChange={(e) =>
                      dispatch(updateInterviewConfig({ job_description: e.target.value }))
                    }
                    placeholder="Paste the job description..."
                    className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Session Controls */}
          <div className="flex flex-col justify-between space-y-5 rounded-xl border border-[#262626] bg-[#141414] p-5 lg:col-span-4">
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-[#F5F5F5]">Session Setup</h2>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#858585]">
                  <Layers className="h-3.5 w-3.5" /> Difficulty / Experience Level
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    ['beginner', 'Fresher'],
                    ['intermediate', 'Standard'],
                    ['advanced', 'Hard'],
                  ].map(([lvl, label]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => dispatch(updateInterviewConfig({ difficulty: lvl }))}
                      className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                        config.difficulty === lvl
                          ? 'border-[#D4FF72]/60 bg-[#D4FF72]/10 text-[#D4FF72]'
                          : 'border-[#262626] bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs text-[#858585]">
                  <Clock className="h-3.5 w-3.5" /> Duration
                </label>
                <select
                  value={config.duration_minutes}
                  onChange={(e) =>
                    dispatch(
                      updateInterviewConfig({ duration_minutes: Number(e.target.value) })
                    )
                  }
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                >
                  {[15, 30, 45, 60].map((min) => (
                    <option key={min} value={min}>
                      {min} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs text-[#858585]">
                  <Mic className="h-3.5 w-3.5" /> Question Count
                </label>
                <select
                  value={config.total_questions}
                  onChange={(e) =>
                    dispatch(
                      updateInterviewConfig({ total_questions: Number(e.target.value) })
                    )
                  }
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                >
                  {[5, 10, 15, 20].map((cnt) => (
                    <option key={cnt} value={cnt}>
                      {cnt} questions
                    </option>
                  ))}
                </select>
              </div>

              {/* Compact Performance Summary */}
              <div className="rounded-lg border border-[#262626] bg-[#111111] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#858585]">Practice Avg</span>
                  <span className="font-mono font-semibold text-[#D4FF72]">
                    {avgScore} / 10
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#858585]">
                  {completedSessions.length} completed · {sessionHistory.length} total sessions
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !config.resume_id}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4FF72] py-2.5 text-xs font-semibold text-[#090909] transition hover:bg-[#c5f55b] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {loading ? 'Starting Session...' : 'Start Interview'}
            </button>
          </div>
        </form>
      )}

      {/* Performance History & Previous Sessions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5 lg:col-span-5">
          <h2 className="mb-3 text-sm font-semibold text-[#F5F5F5]">
            Performance History
          </h2>
          {chartData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-[#858585]">
              Complete an interview session to see score progression.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="session" stroke="#858585" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} stroke="#858585" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    borderColor: '#262626',
                    color: '#F5F5F5',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill="#D4FF72" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#262626] px-4 py-3">
            <History className="h-4 w-4 text-[#858585]" />
            <h2 className="text-sm font-semibold text-[#F5F5F5]">
              Previous Interview Sessions
            </h2>
          </div>
          {sessionHistory.length === 0 ? (
            <p className="p-5 text-xs text-[#858585]">No interview sessions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#262626] bg-[#111111] text-[11px] uppercase tracking-wider text-[#858585]">
                  <tr>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {sessionHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-[#181818]">
                      <td className="px-4 py-3 font-medium text-[#F5F5F5]">
                        {item.target_role}
                      </td>
                      <td className="px-4 py-3 capitalize text-[#A1A1AA]">
                        {item.mode?.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-medium capitalize ${
                            item.status === 'completed'
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : item.status === 'paused'
                              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                              : 'border-[#D4FF72]/40 bg-[#D4FF72]/10 text-[#D4FF72]'
                          }`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#F5F5F5]">
                        {Number(item.overall_score || 0).toFixed(1)}/10
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.status === 'completed' ? (
                          <Link
                            to={`/interviews/report/${item.id}`}
                            className="font-medium text-[#D4FF72] hover:underline"
                          >
                            Report
                          </Link>
                        ) : (
                          <Link
                            to={`/interviews/room/${item.id}`}
                            className="font-medium text-[#F5F5F5] hover:text-[#D4FF72]"
                          >
                            Resume
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
