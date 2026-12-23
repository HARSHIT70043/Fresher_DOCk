import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, ExternalLink, Mic, Search, Trash2 } from 'lucide-react';
import {
  deleteApplication,
  fetchApplications,
  updateApplication,
} from '../store/applicationSlice';
import { updateInterviewConfig } from '../store/interviewSlice';
import { useToast } from '../components/ToastProvider';

export default function SavedJobsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { items: applications, loading } = useSelector((state) => state.applications);

  useEffect(() => {
    dispatch(fetchApplications());
  }, [dispatch]);

  const savedJobs = applications.filter((a) => a.status === 'saved');

  const handleApply = async (item) => {
    const urlMatch = (item.notes || '').match(/https?:\/\/\S+/);
    if (urlMatch) {
      window.open(urlMatch[0], '_blank', 'noopener,noreferrer');
    }
    const res = await dispatch(
      updateApplication({
        id: item.id,
        payload: { status: 'applied' },
      })
    );
    if (!res.error) {
      showToast(`Moved "${item.role}" at ${item.company} to Applied.`);
    }
  };

  const handleRemove = async (item) => {
    const res = await dispatch(deleteApplication(item.id));
    if (!res.error) {
      showToast(`Removed "${item.role}" from Saved Jobs.`, 'info');
    }
  };

  const handlePrep = (item) => {
    dispatch(
      updateInterviewConfig({
        mode: 'resume',
        target_role: item.role,
      })
    );
    navigate('/interviews');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Saved Jobs
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Opportunities bookmarked from Job Discovery ready for you to apply.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]"
        >
          <Search className="h-3.5 w-3.5 text-[#D4FF72]" />
          Discover More Jobs
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 animate-pulse rounded-xl border border-[#262626] bg-[#141414]"
            />
          ))}
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-10 text-center">
          <Bookmark className="mx-auto h-6 w-6 text-[#858585]" />
          <p className="mt-3 text-sm font-medium text-[#F5F5F5]">No saved jobs yet</p>
          <p className="mt-1 text-xs text-[#858585]">
            Bookmark internships or fresher openings in Job Discovery to review them here.
          </p>
          <Link
            to="/jobs"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-3.5 py-2 text-xs font-semibold text-[#090909]"
          >
            Explore Opportunities
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#262626] bg-[#141414]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#262626] bg-[#111111] text-[11px] font-medium uppercase tracking-wider text-[#858585]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Job Title</th>
                <th className="px-4 py-3">Location / Comp</th>
                <th className="px-4 py-3">Date Saved</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {savedJobs.map((item) => (
                <tr key={item.id} className="hover:bg-[#181818]">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#111111] font-mono text-xs font-semibold text-[#F5F5F5]">
                        {(item.company || 'C').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-[#F5F5F5]">{item.company}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[#E5E5E5]">{item.role}</td>
                  <td className="px-4 py-3.5 text-[#858585]">
                    {item.location || 'Remote'}
                    {item.salary ? ` · ${item.salary}` : ''}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[#858585]">
                    {item.applied_date || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrep(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
                      >
                        <Mic className="h-3 w-3" /> Prep
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApply(item)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#D4FF72] px-2.5 py-1 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b]"
                      >
                        Apply <ExternalLink className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        title="Remove from saved list"
                        className="rounded-md border border-[#262626] p-1.5 text-[#858585] hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
