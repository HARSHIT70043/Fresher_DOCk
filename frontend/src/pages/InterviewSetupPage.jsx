import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Database,
  History,
  Layers,
  Mic,
  Play,
  Sparkles,
} from 'lucide-react';
import { fetchResumes } from '../store/resumeSlice';
import {
  clearInterviewError,
  fetchInterviewHistory,
  processResumeForInterview,
  startInterviewSession,
  updateInterviewConfig,
} from '../store/interviewSlice';

const INTERVIEW_MODES = [
  {
    id: 'resume',
    label: 'Resume-Based',
    desc: 'Personalized questions grounded in your skills, projects, internships, and achievements.',
  },
  {
    id: 'technical',
    label: 'Technical Stack',
    desc: 'DSA, OS, DBMS, OOP, and stack-specific depth tailored to your listed technologies.',
  },
  {
    id: 'project',
    label: 'Project Deep-Dive',
    desc: 'Architecture, DB schema, auth, scalability, challenges, and trade-offs from your projects.',
  },
  {
    id: 'hr',
    label: 'HR & Behavioral',
    desc: 'Role motivation, teamwork, leadership, and situational questions with resume context.',
  },
  {
    id: 'job_description',
    label: 'Job Description Match',
    desc: 'Compares your Pinecone resume context against a target Job Description.',
  },
];

export default function InterviewSetupPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: resumes } = useSelector((state) => state.resumes);
  const {
    config,
    indexingStatus,
    indexingLoading,
    sessionHistory,
    loading,
    error,
  } = useSelector((state) => state.interview);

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

  const handleIndexResume = async () => {
    if (!config.resume_id) return;
    await dispatch(processResumeForInterview(config.resume_id));
    dispatch(fetchResumes());
  };

  const handleStart = async (e) => {
    e.preventDefault();
    const res = await dispatch(startInterviewSession(config));
    if (!res.error && res.payload?.id) {
      navigate(`/interviews/room/${res.payload.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
            LangChain + Pinecone + Groq
          </span>
          <h1 className="mt-2 text-2xl font-bold">AI Mock Interview Studio</h1>
          <p className="mt-1 text-sm text-slate-300">
            Personalized one-question-at-a-time mock interviews powered by semantic retrieval from your resume.
          </p>
        </div>
        <img
          src="/images/ai-interviewer.png"
          alt="AI Interview Mentor"
          className="hidden h-24 w-36 rounded-2xl border border-white/15 object-cover shadow-lg sm:block"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          You do not have any resumes yet.{' '}
          <Link to="/resumes" className="font-bold underline">
            Create or upload a resume first
          </Link>{' '}
          so the AI interviewer can index your profile in Pinecone.
        </div>
      ) : (
        <form
          onSubmit={handleStart}
          className="grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            {/* Resume Selector & Pinecone Status */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-500">
                  1. Select Resume
                </label>
                <button
                  type="button"
                  onClick={handleIndexResume}
                  disabled={indexingLoading || !config.resume_id}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                >
                  <Database className="h-3.5 w-3.5" />
                  {indexingLoading ? 'Indexing vectors...' : 'Process & Index in Pinecone'}
                </button>
              </div>
              <select
                value={config.resume_id}
                onChange={(e) =>
                  dispatch(updateInterviewConfig({ resume_id: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.indexed_chunk_count || 0} Pinecone chunks)
                  </option>
                ))}
              </select>
              {indexingStatus && indexingStatus.resume_id === config.resume_id && (
                <p className="mt-1.5 text-xs text-emerald-700">
                  Indexed {indexingStatus.chunk_count} chunks across sections:{' '}
                  {indexingStatus.sections_indexed.join(', ')}.
                </p>
              )}
            </div>

            {/* Interview Mode */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
                2. Interview Mode
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {INTERVIEW_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => dispatch(updateInterviewConfig({ mode: m.id }))}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      config.mode === m.id
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-200'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{m.label}</p>
                    <p className="mt-1 text-xs text-slate-600">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Target Role & Optional JD */}
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  3. Target Job Role *
                </label>
                <input
                  required
                  value={config.target_role}
                  onChange={(e) =>
                    dispatch(updateInterviewConfig({ target_role: e.target.value }))
                  }
                  placeholder="e.g., Full-Stack Software Engineer"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  4. Job Description {config.mode === 'job_description' ? '*' : '(Optional)'}
                </label>
                <textarea
                  rows={4}
                  required={config.mode === 'job_description'}
                  value={config.job_description}
                  onChange={(e) =>
                    dispatch(updateInterviewConfig({ job_description: e.target.value }))
                  }
                  placeholder="Paste target job description requirements to tailor questions..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Right Configuration Panel */}
          <div className="flex flex-col justify-between space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Session Parameters</h2>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Layers className="h-3.5 w-3.5" /> Difficulty Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => dispatch(updateInterviewConfig({ difficulty: lvl }))}
                      className={`rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                        config.difficulty === lvl
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Duration
                </label>
                <select
                  value={config.duration_minutes}
                  onChange={(e) =>
                    dispatch(
                      updateInterviewConfig({ duration_minutes: Number(e.target.value) })
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  {[15, 30, 45, 60].map((min) => (
                    <option key={min} value={min}>
                      {min} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Mic className="h-3.5 w-3.5" /> Number of Questions
                </label>
                <select
                  value={config.total_questions}
                  onChange={(e) =>
                    dispatch(
                      updateInterviewConfig({ total_questions: Number(e.target.value) })
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  {[5, 10, 15, 20].map((cnt) => (
                    <option key={cnt} value={cnt}>
                      {cnt} questions
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !config.resume_id}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              {loading ? 'Preparing AI Interview...' : 'Start Personalized Interview'}
            </button>
          </div>
        </form>
      )}

      {/* Session History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-bold text-slate-900">Interview History</h2>
        </div>

        {sessionHistory.length === 0 ? (
          <p className="text-sm text-slate-500">No interview sessions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Target Role</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessionHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {item.target_role}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">
                      {item.mode?.replace('_', ' ')}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">{item.difficulty}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          item.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : item.status === 'paused'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-800">
                      {Number(item.overall_score || 0).toFixed(1)} / 10
                    </td>
                    <td className="py-3 text-right">
                      {item.status === 'completed' ? (
                        <Link
                          to={`/interviews/report/${item.id}`}
                          className="font-semibold text-indigo-600 hover:underline"
                        >
                          View Report
                        </Link>
                      ) : (
                        <Link
                          to={`/interviews/room/${item.id}`}
                          className="font-semibold text-emerald-600 hover:underline"
                        >
                          Continue Session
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
  );
}
