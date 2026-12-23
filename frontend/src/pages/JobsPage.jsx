import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearJobError,
  createJob,
  deleteJob,
  discoverLiveJobs,
  fetchJobs,
} from '../store/jobSlice';
import {
  createApplication,
  deleteApplication,
  fetchApplications,
} from '../store/applicationSlice';
import { setAnalyzerPrefill } from '../store/resumeSlice';
import { updateInterviewConfig } from '../store/interviewSlice';
import { useToast } from '../components/ToastProvider';

export default function JobsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { items: savedCustomJobs, discovered, loading, discoverLoading, error } =
    useSelector((state) => state.jobs);
  const { items: applications } = useSelector((state) => state.applications);

  const [tab, setTab] = useState('live'); // live | custom
  const [query, setQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('all'); // all | internship | full-time | part-time
  const [workModeFilter, setWorkModeFilter] = useState('all'); // all | remote | office
  const [experienceFilter, setExperienceFilter] = useState('all'); // all | entry | mid | senior
  const [salaryOnly, setSalaryOnly] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [selectedJob, setSelectedJob] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: 'Remote',
    job_type: 'Full-time',
    experience_level: 'Entry-level',
    salary_range: '',
    required_skills: '',
    description: '',
    apply_url: '',
  });

  useEffect(() => {
    dispatch(fetchJobs(''));
    dispatch(fetchApplications());
    dispatch(discoverLiveJobs({ q: '', page: 1, limit: 20 }));
    return () => dispatch(clearJobError());
  }, [dispatch]);

  const savedByKey = useMemo(() => {
    const map = new Map();
    applications.forEach((a) => {
      if (a.status === 'saved') {
        map.set(`${a.company.toLowerCase()}::${a.role.toLowerCase()}`, a);
      }
    });
    return map;
  }, [applications]);

  const appliedByKey = useMemo(() => {
    const set = new Set();
    applications.forEach((a) => {
      if (a.status !== 'saved') {
        set.add(`${a.company.toLowerCase()}::${a.role.toLowerCase()}`);
      }
    });
    return set;
  }, [applications]);

  const runLiveScan = (overrides = {}) => {
    const next = {
      q: overrides.q !== undefined ? overrides.q : query,
      location: overrides.location !== undefined ? overrides.location : locationFilter,
      source: overrides.source !== undefined ? overrides.source : sourceFilter,
      remote_only:
        overrides.remote_only !== undefined
          ? overrides.remote_only
          : workModeFilter === 'remote',
      page: overrides.page !== undefined ? overrides.page : 1,
      limit: 20,
      refresh: Boolean(overrides.refresh),
    };
    setPage(next.page);
    dispatch(discoverLiveJobs(next));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (tab === 'live') {
      runLiveScan({ page: 1 });
    } else {
      dispatch(fetchJobs(query));
    }
  };

  const rawList = tab === 'live' ? discovered.items || [] : savedCustomJobs;

  const filteredJobs = useMemo(() => {
    return rawList.filter((job) => {
      if (
        companyFilter.trim() &&
        !(job.company || '').toLowerCase().includes(companyFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (jobTypeFilter !== 'all') {
        const jt = `${job.job_type || ''} ${job.title || ''}`.toLowerCase();
        if (jobTypeFilter === 'internship' && !jt.includes('intern')) return false;
        if (jobTypeFilter === 'full-time' && !jt.includes('full')) return false;
        if (jobTypeFilter === 'part-time' && !jt.includes('part')) return false;
      }
      if (workModeFilter === 'office') {
        const loc = (job.location || '').toLowerCase();
        if (job.is_remote && !loc.includes('hybrid') && !loc.includes('office')) {
          return false;
        }
      }
      if (experienceFilter !== 'all') {
        const exp = `${job.experience_level || ''} ${job.title || ''}`.toLowerCase();
        if (
          experienceFilter === 'entry' &&
          !(exp.includes('entry') || exp.includes('junior') || exp.includes('intern') || exp.includes('fresher') || exp.includes('any'))
        ) {
          return false;
        }
        if (experienceFilter === 'mid' && !exp.includes('mid')) return false;
        if (experienceFilter === 'senior' && !exp.includes('senior')) return false;
      }
      if (salaryOnly && !job.salary_range) return false;
      return true;
    });
  }, [rawList, companyFilter, jobTypeFilter, workModeFilter, experienceFilter, salaryOnly]);

  useEffect(() => {
    if (filteredJobs.length > 0 && (!selectedJob || !filteredJobs.some((j) => j.id === selectedJob.id))) {
      setSelectedJob(filteredJobs[0]);
    } else if (filteredJobs.length === 0) {
      setSelectedJob(null);
    }
  }, [filteredJobs, selectedJob]);

  const handleToggleSave = async (job) => {
    const key = `${(job.company || '').toLowerCase()}::${(job.title || '').toLowerCase()}`;
    const existingSaved = savedByKey.get(key);
    if (existingSaved) {
      const res = await dispatch(deleteApplication(existingSaved.id));
      if (!res.error) showToast(`Removed "${job.title}" from Saved Jobs.`, 'info');
      return;
    }
    const res = await dispatch(
      createApplication({
        company: job.company,
        role: job.title,
        status: 'saved',
        job_id: job.id,
        location: job.location,
        salary: job.salary_range || '',
        notes: job.apply_url || '',
      })
    );
    if (!res.error) showToast(`Saved "${job.title}" at ${job.company}.`);
  };

  const handleApplyAndTrack = async (job) => {
    if (job.apply_url) {
      window.open(job.apply_url, '_blank', 'noopener,noreferrer');
    }
    const key = `${(job.company || '').toLowerCase()}::${(job.title || '').toLowerCase()}`;
    if (!appliedByKey.has(key)) {
      await dispatch(
        createApplication({
          company: job.company,
          role: job.title,
          status: 'applied',
          job_id: job.id,
          location: job.location,
          salary: job.salary_range || '',
          notes: job.apply_url ? `Applied via ${job.source || 'FresherDock'}: ${job.apply_url}` : '',
        })
      );
      showToast(`Logged "${job.title}" as Applied in tracker.`);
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
      setShowAddModal(false);
      setTab('custom');
      showToast(`Added "${form.title}" at ${form.company}.`);
      setForm({
        title: '',
        company: '',
        location: 'Remote',
        job_type: 'Full-time',
        experience_level: 'Entry-level',
        salary_range: '',
        required_skills: '',
        description: '',
        apply_url: '',
      });
    }
  };

  const handleAnalyzeFit = (job) => {
    dispatch(
      setAnalyzerPrefill({
        jobTitle: `${job.title} — ${job.company}`,
        jobDescription: `${job.description}\n\nRequired Skills: ${(job.required_skills || []).join(', ')}`,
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
        job_description: `${job.title} at ${job.company}\n\n${job.description}\nRequired Skills: ${(job.required_skills || []).join(', ')}`,
      })
    );
    navigate('/interviews');
  };

  const isBusy = tab === 'live' ? discoverLoading : loading;

  return (
    <div className="space-y-5">
      {/* Top Heading */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Find your next opportunity.
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Search internships, fresher roles, and full-time openings across live job boards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#262626] bg-[#111111] p-0.5">
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                tab === 'live'
                  ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                  : 'text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              Live Listings ({discovered.total || 0})
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                tab === 'custom'
                  ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                  : 'text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              Curated &amp; Custom ({savedCustomJobs.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] transition hover:border-[#363636] hover:bg-[#1A1A1A]"
          >
            <Plus className="h-3.5 w-3.5 text-[#D4FF72]" />
            Post / Add Role
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#262626] bg-[#141414] p-3 md:grid-cols-12"
      >
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#858585]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Job title, role, or keywords..."
            className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F5F5F5] placeholder-[#52525B] focus:border-[#D4FF72]/70 focus:outline-none"
          />
        </div>
        <div className="relative md:col-span-3">
          <Briefcase className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#858585]" />
          <input
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            placeholder="Company name..."
            className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F5F5F5] placeholder-[#52525B] focus:border-[#D4FF72]/70 focus:outline-none"
          />
        </div>
        <div className="relative md:col-span-3">
          <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#858585]" />
          <input
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Location (Bengaluru, Remote, India)..."
            className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F5F5F5] placeholder-[#52525B] focus:border-[#D4FF72]/70 focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5 md:col-span-2">
          <button
            type="submit"
            disabled={isBusy}
            className="flex-1 rounded-lg bg-[#D4FF72] px-3 py-2 text-xs font-semibold text-[#090909] transition hover:bg-[#c5f55b] disabled:opacity-60"
          >
            {isBusy ? 'Searching...' : 'Search'}
          </button>
          {tab === 'live' && (
            <button
              type="button"
              onClick={() => runLiveScan({ page: 1, refresh: true })}
              title="Refresh live feed"
              className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${discoverLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </form>

      {/* Portal Quick Links */}
      {tab === 'live' && (discovered.portal_links || []).length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#262626] bg-[#111111] px-4 py-2.5 text-xs">
          <span className="text-[#858585]">
            Also search external portals for{' '}
            <span className="text-[#F5F5F5]">&quot;{query || 'fresher software'}&quot;</span>:
          </span>
          <div className="flex flex-wrap gap-2">
            {discovered.portal_links.map((p) => (
              <a
                key={p.platform}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[#262626] bg-[#151515] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] transition hover:border-[#363636] hover:text-[#F5F5F5]"
              >
                {p.platform}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Left Filter Panel + Main Results + Job Details Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Filter Panel */}
        <aside className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-4 lg:col-span-3 lg:self-start">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Filters
            </h2>
            <button
              type="button"
              onClick={() => {
                setJobTypeFilter('all');
                setWorkModeFilter('all');
                setExperienceFilter('all');
                setSalaryOnly(false);
                setSourceFilter('all');
                setCompanyFilter('');
              }}
              className="text-[11px] text-[#858585] hover:text-[#D4FF72]"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-[#858585]">
              Job Type
            </label>
            <div className="space-y-1 text-xs">
              {[
                ['all', 'All Types'],
                ['internship', 'Internship'],
                ['full-time', 'Full-time'],
                ['part-time', 'Part-time'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setJobTypeFilter(id)}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition ${
                    jobTypeFilter === id
                      ? 'bg-[#1F1F1F] font-medium text-[#F5F5F5]'
                      : 'text-[#858585] hover:bg-[#181818] hover:text-[#F5F5F5]'
                  }`}
                >
                  <span>{label}</span>
                  {jobTypeFilter === id && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF72]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#262626] pt-3">
            <label className="mb-1.5 block text-[11px] font-medium text-[#858585]">
              Work Mode
            </label>
            <div className="grid grid-cols-3 gap-1">
              {[
                ['all', 'All'],
                ['remote', 'Remote'],
                ['office', 'Office'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setWorkModeFilter(id);
                    if (tab === 'live') runLiveScan({ remote_only: id === 'remote', page: 1 });
                  }}
                  className={`rounded-md border py-1.5 text-[11px] font-medium transition ${
                    workModeFilter === id
                      ? 'border-[#D4FF72]/50 bg-[#D4FF72]/10 text-[#D4FF72]'
                      : 'border-[#262626] bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#262626] pt-3">
            <label className="mb-1.5 block text-[11px] font-medium text-[#858585]">
              Experience Level
            </label>
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:outline-none"
            >
              <option value="all">All Levels</option>
              <option value="entry">Fresher / Entry-level</option>
              <option value="mid">Mid-level</option>
              <option value="senior">Senior</option>
            </select>
          </div>

          {tab === 'live' && (
            <div className="border-t border-[#262626] pt-3">
              <label className="mb-1.5 block text-[11px] font-medium text-[#858585]">
                Source Board
              </label>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  runLiveScan({ source: e.target.value, page: 1 });
                }}
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:outline-none"
              >
                <option value="all">All Free Boards</option>
                <option value="remotive">Remotive</option>
                <option value="arbeitnow">Arbeitnow</option>
                <option value="jobicy">Jobicy</option>
                <option value="remoteok">RemoteOK</option>
                <option value="himalayas">Himalayas</option>
              </select>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 border-t border-[#262626] pt-3 text-xs text-[#A1A1AA]">
            <input
              type="checkbox"
              checked={salaryOnly}
              onChange={(e) => setSalaryOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#363636] bg-[#0D0D0D] accent-[#D4FF72]"
            />
            Has disclosed salary / stipend
          </label>
        </aside>

        {/* Main Results List */}
        <section className="space-y-2 lg:col-span-5">
          {isBusy ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl border border-[#262626] bg-[#141414]"
                />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="rounded-xl border border-[#262626] bg-[#141414] p-8 text-center text-xs text-[#858585]">
              No matching roles found. Adjust your search keywords or filters.
            </div>
          ) : (
            <div className="divide-y divide-[#262626] overflow-hidden rounded-xl border border-[#262626] bg-[#141414]">
              {filteredJobs.map((job) => {
                const key = `${(job.company || '').toLowerCase()}::${(job.title || '').toLowerCase()}`;
                const isSaved = savedByKey.has(key);
                const isApplied = appliedByKey.has(key);
                const isSelected = selectedJob?.id === job.id;

                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`cursor-pointer p-4 transition ${
                      isSelected
                        ? 'bg-[#1A1A1A]'
                        : 'hover:bg-[#171717]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#111111] font-mono text-xs font-semibold text-[#F5F5F5]">
                          {(job.company || 'J').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-medium text-[#F5F5F5]">
                            {job.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#A1A1AA]">
                            {job.company} · <span className="text-[#858585]">{job.location}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSave(job);
                        }}
                        title={isSaved ? 'Remove from Saved' : 'Save job'}
                        className={`rounded-md border p-1.5 transition ${
                          isSaved
                            ? 'border-[#D4FF72]/40 bg-[#D4FF72]/10 text-[#D4FF72]'
                            : 'border-[#262626] text-[#858585] hover:text-[#F5F5F5]'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[#858585]">
                      <span className="rounded border border-[#262626] bg-[#111111] px-2 py-0.5 text-[#A1A1AA]">
                        {job.job_type || 'Full-time'}
                      </span>
                      <span>{job.experience_level || 'Entry - Mid'}</span>
                      {job.salary_range && (
                        <span className="font-mono text-[#D4FF72]">{job.salary_range}</span>
                      )}
                      {isApplied && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                          Applied
                        </span>
                      )}
                      {job.posted_at && (
                        <span className="ml-auto font-mono text-[10px]">
                          {String(job.posted_at).slice(0, 10)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'live' && discovered.total_pages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#141414] px-3.5 py-2.5 text-xs">
              <span className="font-mono text-[#858585]">
                Page {discovered.page}/{discovered.total_pages}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1 || discoverLoading}
                  onClick={() => runLiveScan({ page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-md border border-[#262626] px-2.5 py-1 text-[#A1A1AA] hover:text-[#F5F5F5] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= discovered.total_pages || discoverLoading}
                  onClick={() => runLiveScan({ page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-md border border-[#262626] px-2.5 py-1 text-[#A1A1AA] hover:text-[#F5F5F5] disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Job Details Panel */}
        <aside className="lg:col-span-4">
          {selectedJob ? (
            <div className="sticky top-6 space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] uppercase text-[#858585]">
                    {selectedJob.source || 'FresherDock'}
                  </span>
                  <h2 className="mt-1 text-base font-semibold text-[#F5F5F5]">
                    {selectedJob.title}
                  </h2>
                  <p className="text-xs font-medium text-[#A1A1AA]">
                    {selectedJob.company} · {selectedJob.location}
                  </p>
                </div>
                {tab === 'custom' && !selectedJob.is_seeded && (
                  <button
                    type="button"
                    onClick={() => dispatch(deleteJob(selectedJob.id))}
                    className="rounded p-1 text-[#858585] hover:text-rose-400"
                    title="Delete custom job"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-y border-[#262626] py-3 text-xs">
                <span className="rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-[#A1A1AA]">
                  {selectedJob.job_type}
                </span>
                <span className="rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-[#A1A1AA]">
                  {selectedJob.experience_level}
                </span>
                {selectedJob.salary_range && (
                  <span className="rounded-md border border-[#D4FF72]/30 bg-[#D4FF72]/10 px-2.5 py-1 font-mono text-[#D4FF72]">
                    {selectedJob.salary_range}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyAndTrack(selectedJob)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D4FF72] px-3.5 py-2 text-xs font-semibold text-[#090909] transition hover:bg-[#c5f55b]"
                >
                  Apply Now
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSave(selectedJob)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {savedByKey.has(
                    `${(selectedJob.company || '').toLowerCase()}::${(selectedJob.title || '').toLowerCase()}`
                  )
                    ? 'Saved'
                    : 'Save'}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleAnalyzeFit(selectedJob)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Check Resume Fit
                </button>
                <button
                  type="button"
                  onClick={() => handlePracticeInterview(selectedJob)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Practice Interview
                </button>
              </div>

              {(selectedJob.required_skills || []).length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#858585]">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.required_skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#262626] bg-[#111111] px-2 py-0.5 text-[11px] text-[#A1A1AA]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#858585]">
                  Role Description
                </p>
                <p className="max-h-72 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#A1A1AA]">
                  {selectedJob.description || 'Open the source link via Apply Now for full details.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#262626] bg-[#141414] p-6 text-center text-xs text-[#858585]">
              Select a job row to inspect full details, skills, and application options.
            </div>
          )}
        </aside>
      </div>

      {/* Add Custom Job Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-lg space-y-3.5 rounded-xl border border-[#262626] bg-[#141414] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F5F5]">
                Add Custom Job Opportunity
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded p-1 text-[#858585] hover:text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              minLength={2}
              placeholder="Job Title (e.g., Backend Engineer Intern)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Company"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
              <input
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={form.job_type}
                onChange={(e) => setForm({ ...form, job_type: e.target.value })}
                className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 py-2 text-xs text-[#F5F5F5]"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Part-time">Part-time</option>
              </select>
              <input
                placeholder="Experience (e.g., Entry)"
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 py-2 text-xs text-[#F5F5F5]"
              />
              <input
                placeholder="Salary / Stipend"
                value={form.salary_range}
                onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-2.5 py-2 text-xs text-[#F5F5F5]"
              />
            </div>
            <input
              placeholder="Required Skills (comma-separated)"
              value={form.required_skills}
              onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
            <input
              placeholder="Application URL (optional)"
              value={form.apply_url}
              onChange={(e) => setForm({ ...form, apply_url: e.target.value })}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
            <textarea
              required
              minLength={10}
              rows={4}
              placeholder="Job Description (min 10 characters)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-[#262626] px-3.5 py-1.5 text-xs font-medium text-[#A1A1AA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#D4FF72] px-4 py-1.5 text-xs font-semibold text-[#090909]"
              >
                Save Opportunity
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
