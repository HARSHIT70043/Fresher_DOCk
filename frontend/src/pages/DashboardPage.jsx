import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  ExternalLink,
  FileText,
  Mic,
  Search,
} from 'lucide-react';
import { fetchResumes } from '../store/resumeSlice';
import { fetchApplications } from '../store/applicationSlice';
import { fetchInterviewHistory } from '../store/interviewSlice';
import { discoverLiveJobs, fetchJobs } from '../store/jobSlice';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function computeResumeCompleteness(resumes) {
  if (!resumes || resumes.length === 0) return 0;
  const r = resumes[0];
  let score = 20; // base resume created
  if (r.personal_summary) score += 15;
  if ((r.technical_skills || []).length > 0) score += 20;
  if ((r.projects || []).length > 0) score += 20;
  if ((r.experience || []).length > 0 || (r.education || []).length > 0) score += 15;
  if (r.indexed_chunk_count > 0) score += 10;
  return Math.min(100, score);
}

const STATUS_BADGE = {
  saved: 'border-[#262626] bg-[#1A1A1A] text-[#A1A1AA]',
  applied: 'border-[#262626] bg-[#1A1A1A] text-[#F5F5F5]',
  under_review: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  assessment: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  interviewing: 'border-[#D4FF72]/40 bg-[#D4FF72]/10 text-[#D4FF72]',
  offer: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  rejected: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

const STATUS_LABELS = {
  saved: 'Saved',
  applied: 'Applied',
  under_review: 'Under Review',
  assessment: 'Assessment',
  interviewing: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: resumes } = useSelector((state) => state.resumes);
  const { items: applications } = useSelector((state) => state.applications);
  const { sessionHistory } = useSelector((state) => state.interview);
  const { items: customJobs, discovered } = useSelector((state) => state.jobs);

  useEffect(() => {
    dispatch(fetchResumes());
    dispatch(fetchApplications());
    dispatch(fetchInterviewHistory());
    dispatch(fetchJobs(''));
    dispatch(discoverLiveJobs({ q: user?.target_role || 'software', page: 1, limit: 5 }));
  }, [dispatch, user?.target_role]);

  const savedJobs = applications.filter((a) => a.status === 'saved');
  const submittedApps = applications.filter((a) => a.status !== 'saved');
  const scheduledInterviews = applications.filter((a) => a.status === 'interviewing');
  const resumeCompletion = computeResumeCompleteness(resumes);

  const completedInterviews = sessionHistory.filter((s) => s.status === 'completed');
  const avgInterviewScore = completedInterviews.length
    ? (
        completedInterviews.reduce((acc, s) => acc + (s.overall_score || 0), 0) /
        completedInterviews.length
      ).toFixed(1)
    : '0.0';

  const recommendedFeed =
    (discovered.items || []).length > 0 ? discovered.items.slice(0, 4) : customJobs.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header & Quick Access */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            {getGreeting()}, {user?.name || 'Candidate'}
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Here&apos;s your career activity at a glance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] transition hover:border-[#363636] hover:bg-[#1A1A1A]"
          >
            <Search className="h-3.5 w-3.5 text-[#D4FF72]" />
            Find Jobs
          </Link>
          <Link
            to="/interviews"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] transition hover:border-[#363636] hover:bg-[#1A1A1A]"
          >
            <Mic className="h-3.5 w-3.5 text-[#D4FF72]" />
            Practice Interview
          </Link>
          <Link
            to="/resumes"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-3 py-1.5 text-xs font-semibold text-[#090909] transition hover:bg-[#c5f55b]"
          >
            <FileText className="h-3.5 w-3.5" />
            Build Resume
          </Link>
        </div>
      </div>

      {/* Compact Metrics Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
          <div className="flex items-center justify-between text-xs text-[#858585]">
            <span>Applications Submitted</span>
            <Briefcase className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5]">
            {submittedApps.length}
          </p>
          <p className="mt-1 text-[11px] text-[#858585]">
            {applications.length} total tracked
          </p>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
          <div className="flex items-center justify-between text-xs text-[#858585]">
            <span>Interviews Scheduled</span>
            <Mic className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5]">
            {scheduledInterviews.length}
          </p>
          <p className="mt-1 text-[11px] text-[#858585]">
            {sessionHistory.length} mock sessions logged
          </p>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
          <div className="flex items-center justify-between text-xs text-[#858585]">
            <span>Saved Jobs</span>
            <Bookmark className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5]">
            {savedJobs.length}
          </p>
          <Link
            to="/saved-jobs"
            className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#D4FF72]"
          >
            Review saved list
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
          <div className="flex items-center justify-between text-xs text-[#858585]">
            <span>Resume Completion</span>
            <span className="font-mono text-[#D4FF72]">{resumeCompletion}%</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#262626]">
            <div
              className="animate-progress-enter h-full rounded-full bg-[#D4FF72]"
              style={{ width: `${resumeCompletion}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#858585]">
            {resumes.length > 0
              ? `${resumes.length} resume${resumes.length > 1 ? 's' : ''} in workspace`
              : 'Create your first resume'}
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recommended & Recently Added Jobs */}
        <div className="rounded-xl border border-[#262626] bg-[#141414] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">
              Recommended &amp; Recent Opportunities
            </h2>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] hover:text-[#D4FF72]"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {recommendedFeed.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#858585]">
              Loading live opportunities...
            </div>
          ) : (
            <div className="divide-y divide-[#262626]">
              {recommendedFeed.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#181818]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#1B1B1B] font-mono text-xs font-semibold text-[#F5F5F5]">
                      {(job.company || 'J').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#F5F5F5]">
                        {job.title}
                      </p>
                      <p className="truncate text-xs text-[#858585]">
                        {job.company} · {job.location}
                        {job.salary_range ? ` · ${job.salary_range}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden rounded border border-[#262626] bg-[#111111] px-2 py-0.5 text-[11px] text-[#A1A1AA] sm:inline-block">
                      {job.source || job.job_type}
                    </span>
                    {job.apply_url ? (
                      <a
                        href={job.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#262626] bg-[#1A1A1A] px-2.5 py-1 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]"
                      >
                        Apply <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        to="/jobs"
                        className="rounded-md border border-[#262626] bg-[#1A1A1A] px-2.5 py-1 text-xs font-medium text-[#F5F5F5]"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Interview Preparation Progress + Upcoming */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-[#262626] bg-[#141414]">
            <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#F5F5F5]">
                Interview Preparation Progress
              </h2>
              <Link
                to="/interviews"
                className="text-xs font-medium text-[#D4FF72] hover:underline"
              >
                New session
              </Link>
            </div>
            <div className="p-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-[#858585]">Average Score</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F5F5]">
                    {avgInterviewScore}
                    <span className="text-xs font-normal text-[#858585]"> / 10</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#858585]">Completed</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#F5F5F5]">
                    {completedInterviews.length}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#262626] pt-3">
                {sessionHistory.length === 0 ? (
                  <p className="text-xs text-[#858585]">
                    No mock interviews completed yet. Start a Technical, HR, or Resume session.
                  </p>
                ) : (
                  sessionHistory.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#F5F5F5]">
                          {s.target_role}
                        </p>
                        <p className="capitalize text-[11px] text-[#858585]">
                          {s.mode?.replace('_', ' ')} · {s.difficulty}
                        </p>
                      </div>
                      <Link
                        to={
                          s.status === 'completed'
                            ? `/interviews/report/${s.id}`
                            : `/interviews/room/${s.id}`
                        }
                        className="shrink-0 font-mono text-xs text-[#D4FF72] hover:underline"
                      >
                        {s.status === 'completed'
                          ? `${Number(s.overall_score || 0).toFixed(1)}/10`
                          : 'Resume'}
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Saved Opportunities Snapshot */}
          <div className="rounded-xl border border-[#262626] bg-[#141414]">
            <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#F5F5F5]">Saved Opportunities</h2>
              <Link
                to="/saved-jobs"
                className="text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
              >
                Manage
              </Link>
            </div>
            {savedJobs.length === 0 ? (
              <div className="p-4 text-xs text-[#858585]">
                No saved jobs yet. Bookmark listings from Job Discovery.
              </div>
            ) : (
              <div className="divide-y divide-[#262626]">
                {savedJobs.slice(0, 3).map((job) => (
                  <div key={job.id} className="flex items-center justify-between px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#F5F5F5]">{job.role}</p>
                      <p className="truncate text-[11px] text-[#858585]">{job.company}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#858585]">
                      {job.applied_date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Application Activity & Upcoming Interviews Table */}
      <div className="rounded-xl border border-[#262626] bg-[#141414]">
        <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
          <h2 className="text-sm font-semibold text-[#F5F5F5]">
            Recent Application Activity
          </h2>
          <Link
            to="/applications"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] hover:text-[#D4FF72]"
          >
            Open Tracker <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#262626] bg-[#111111] text-[11px] font-medium uppercase tracking-wider text-[#858585]">
              <tr>
                <th className="px-4 py-2.5">Company</th>
                <th className="px-4 py-2.5">Position</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#858585]">
                    No application activity yet. Start tracking from Job Discovery or Application Tracker.
                  </td>
                </tr>
              ) : (
                applications.slice(0, 6).map((app) => (
                  <tr key={app.id} className="hover:bg-[#181818]">
                    <td className="px-4 py-3 font-medium text-[#F5F5F5]">{app.company}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{app.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          STATUS_BADGE[app.status] || STATUS_BADGE.applied
                        }`}
                      >
                        {STATUS_LABELS[app.status] || app.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#858585]">
                      {app.applied_date || '—'}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[#858585]">
                      {app.notes || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
