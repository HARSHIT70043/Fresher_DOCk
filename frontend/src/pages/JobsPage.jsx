import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Globe,
  MapPin,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  clearJobError,
  createJob,
  deleteJob,
  discoverLiveJobs,
  fetchJobs,
} from '../store/jobSlice';
import { createApplication } from '../store/applicationSlice';
import { setAnalyzerPrefill } from '../store/resumeSlice';
import { updateInterviewConfig } from '../store/interviewSlice';

const SOURCE_TABS = [
  { id: 'all', label: 'All Free APIs' },
  { id: 'remotive', label: 'Remotive' },
  { id: 'arbeitnow', label: 'Arbeitnow' },
  { id: 'jobicy', label: 'Jobicy' },
  { id: 'remoteok', label: 'RemoteOK' },
  { id: 'himalayas', label: 'Himalayas' },
];

export default function JobsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: savedJobs, discovered, loading, discoverLoading, error } = useSelector(
    (state) => state.jobs
  );

  const [viewMode, setViewMode] = useState('live'); // live | saved
  const [query, setQuery] = useState('python');
  const [locationFilter, setLocationFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [expandedJobId, setExpandedJobId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: 'Remote',
    job_type: 'Full-time',
    experience_level: 'Mid-level',
    salary_range: '',
    required_skills: '',
    description: '',
  });

  useEffect(() => {
    dispatch(fetchJobs(''));
    dispatch(discoverLiveJobs({ q: 'python', page: 1, limit: 12 }));
    return () => dispatch(clearJobError());
  }, [dispatch]);

  const runLiveScan = (opts = {}) => {
    const nextParams = {
      q: opts.q !== undefined ? opts.q : query,
      location: opts.location !== undefined ? opts.location : locationFilter,
      source: opts.source !== undefined ? opts.source : sourceFilter,
      remote_only: opts.remote_only !== undefined ? opts.remote_only : remoteOnly,
      page: opts.page !== undefined ? opts.page : 1,
      limit: 12,
      refresh: Boolean(opts.refresh),
    };
    setPage(nextParams.page);
    dispatch(discoverLiveJobs(nextParams));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (viewMode === 'live') {
      runLiveScan({ page: 1 });
    } else {
      dispatch(fetchJobs(query));
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    dispatch(clearJobError());
    const res = await dispatch(
      createJob({
        ...form,
        required_skills: form.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
    );
    if (!res.error) {
      setShowModal(false);
      setViewMode('saved');
      setToast(`Added "${form.title}" at ${form.company}.`);
      setForm({
        title: '',
        company: '',
        location: 'Remote',
        job_type: 'Full-time',
        experience_level: 'Mid-level',
        salary_range: '',
        required_skills: '',
        description: '',
      });
    }
  };

  const handleTrackJob = async (job) => {
    const res = await dispatch(
      createApplication({
        company: job.company,
        role: job.title,
        status: 'saved',
        job_id: job.id,
        location: job.location,
        salary: job.salary_range || '',
        notes: job.apply_url ? `Source: ${job.source || 'Job Dock'} | ${job.apply_url}` : '',
      })
    );
    if (!res.error) {
      setToast(`Saved "${job.title}" at ${job.company} to Application Tracker.`);
    }
  };

  const handleAnalyzeResume = (job) => {
    dispatch(
      setAnalyzerPrefill({
        jobTitle: `${job.title} — ${job.company}`,
        jobDescription: `${job.description}\n\nRequired Skills: ${(
          job.required_skills || []
        ).join(', ')}`,
        jobId: job.id,
      })
    );
    navigate('/resumes?tab=analyzer');
  };

  const handlePracticeInterview = (job) => {
    dispatch(
      updateInterviewConfig({
        mode: 'job_description',
        target_role: job.title,
        job_description: `${job.title} at ${job.company}\n\n${job.description}\nRequired Skills: ${(
          job.required_skills || []
        ).join(', ')}`,
      })
    );
    navigate('/interviews');
  };

  const displayedJobs = viewMode === 'live' ? discovered.items || [] : savedJobs;
  const isBusy = viewMode === 'live' ? discoverLoading : loading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Discovery</h1>
          <p className="text-sm text-slate-600">
            Scan live listings across free-tier job platforms, launch LinkedIn/Naukri searches, and practice JD mock interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('live')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === 'live'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Multi-Board Scan ({discovered.total || 0})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('saved')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === 'saved'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Saved & Custom ({savedJobs.length})
            </button>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Custom Job
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{toast}</span>
          <button onClick={() => setToast('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Multi-Source Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Role, skill, or keyword (e.g., python, react, fastapi, ai)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="relative md:col-span-4">
            <MapPin className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Location (e.g., India, Remote, USA, Europe)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex gap-2 md:col-span-3">
            <button
              type="submit"
              disabled={isBusy}
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {isBusy ? 'Scanning...' : 'Scan Jobs'}
            </button>
            {viewMode === 'live' && (
              <button
                type="button"
                onClick={() => runLiveScan({ page: 1, refresh: true })}
                disabled={discoverLoading}
                title="Bypass cache and refresh live listings"
                className="rounded-xl border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${discoverLoading ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>
        </div>

        {viewMode === 'live' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {SOURCE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSourceFilter(tab.id);
                    runLiveScan({ source: tab.id, page: 1 });
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    sourceFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => {
                  const nextVal = e.target.checked;
                  setRemoteOnly(nextVal);
                  runLiveScan({ remote_only: nextVal, page: 1 });
                }}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Remote only
            </label>
          </div>
        )}
      </form>

      {/* External Portal Deep-Link Bar (LinkedIn, Naukri, Indeed, Wellfound) */}
      {viewMode === 'live' && discovered.portal_links?.length > 0 && (
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
              <Globe className="h-4 w-4 text-indigo-600" />
              One-Click Portal Scan for "{query || 'software engineer'}"
              {locationFilter ? ` in ${locationFilter}` : ''}
            </div>
            {discovered.sources_scanned?.length > 0 && (
              <span className="text-xs text-slate-500">
                Live APIs scanned: {discovered.sources_scanned.join(', ')}{' '}
                {discovered.cached ? '(cached)' : '(fresh)'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {discovered.portal_links.map((portal) => (
              <a
                key={portal.platform}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <div>
                  <p className="text-sm font-bold">{portal.platform}</p>
                  <p className="text-[11px] font-normal text-slate-500">{portal.badge}</p>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      )}

      {isBusy ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : displayedJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No jobs matched your filters. Try broadening your keyword or clearing the location filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {displayedJobs.map((job) => {
            const isExpanded = expandedJobId === job.id;
            return (
              <div
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                        <p className="text-sm font-semibold text-indigo-600">{job.company}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {job.source || 'Job Dock'}
                      </span>
                      {viewMode === 'saved' && !job.is_seeded && (
                        <button
                          type="button"
                          onClick={() => dispatch(deleteJob(job.id))}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" /> {job.job_type}
                    </span>
                    {job.salary_range && (
                      <span className="font-semibold text-emerald-700">
                        {job.salary_range}
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-3 text-sm leading-relaxed text-slate-600 ${
                      isExpanded ? '' : 'line-clamp-3'
                    }`}
                  >
                    {job.description || 'Click Apply External to view the full listing on the source portal.'}
                  </p>
                  {job.description && job.description.length > 180 && (
                    <button
                      type="button"
                      onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      {isExpanded ? (
                        <>
                          Show less <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          Read full description <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(job.required_skills || []).map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          setQuery(skill);
                          if (viewMode === 'live') runLiveScan({ q: skill, page: 1 });
                          else dispatch(fetchJobs(skill));
                        }}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-100 hover:text-indigo-700"
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {job.apply_url && (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Apply <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTrackJob(job)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Save to Tracker
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnalyzeResume(job)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Analyze Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePracticeInterview(job)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    JD Interview
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {viewMode === 'live' && discovered.total_pages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
          <span className="text-xs font-medium text-slate-600">
            Page {discovered.page} of {discovered.total_pages} ({discovered.total} jobs found)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || discoverLoading}
              onClick={() => runLiveScan({ page: page - 1 })}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= discovered.total_pages || discoverLoading}
              onClick={() => runLiveScan({ page: page + 1 })}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Add Custom Job Description</h2>
            <input
              required
              minLength={2}
              placeholder="Job Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Company"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Salary Range (optional)"
                value={form.salary_range}
                onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                placeholder="Experience Level"
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Required Skills (comma-separated)"
              value={form.required_skills}
              onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <textarea
              required
              minLength={10}
              rows={4}
              placeholder="Full Job Description (min 10 characters)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Save Job
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
