import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Columns3, Mic, Plus, Table2, Trash2 } from 'lucide-react';
import {
  clearApplicationError,
  createApplication,
  deleteApplication,
  fetchApplications,
  updateApplication,
} from '../store/applicationSlice';
import { updateInterviewConfig } from '../store/interviewSlice';
import { useToast } from '../components/ToastProvider';

const PIPELINE_STAGES = [
  { value: 'applied', label: 'Applied', dot: 'bg-[#A1A1AA]' },
  { value: 'under_review', label: 'Under Review', dot: 'bg-amber-400' },
  { value: 'assessment', label: 'Assessment', dot: 'bg-sky-400' },
  { value: 'interviewing', label: 'Interview', dot: 'bg-[#D4FF72]' },
  { value: 'offer', label: 'Offer', dot: 'bg-emerald-400' },
  { value: 'rejected', label: 'Rejected', dot: 'bg-rose-400' },
];

export default function ApplicationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { items: applications, error } = useSelector((state) => state.applications);

  const [viewMode, setViewMode] = useState('kanban'); // kanban | table
  const [filterStage, setFilterStage] = useState('all');
  const [form, setForm] = useState({
    company: '',
    role: '',
    status: 'applied',
    location: '',
    notes: '',
  });

  useEffect(() => {
    dispatch(fetchApplications());
    return () => dispatch(clearApplicationError());
  }, [dispatch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    dispatch(clearApplicationError());
    const res = await dispatch(createApplication(form));
    if (!res.error) {
      showToast(`Added ${form.role} at ${form.company}.`);
      setForm({ company: '', role: '', status: 'applied', location: '', notes: '' });
    }
  };

  const handleStageChange = async (app, nextStatus) => {
    const res = await dispatch(
      updateApplication({ id: app.id, payload: { status: nextStatus } })
    );
    if (!res.error) {
      const label =
        PIPELINE_STAGES.find((s) => s.value === nextStatus)?.label || nextStatus;
      showToast(`Moved ${app.company} to ${label}.`);
    }
  };

  const handlePracticeRole = (app) => {
    dispatch(
      updateInterviewConfig({
        mode: 'resume',
        target_role: app.role,
      })
    );
    navigate('/interviews');
  };

  const trackedApps = applications.filter((a) => a.status !== 'saved');
  const filteredApps =
    filterStage === 'all'
      ? trackedApps
      : trackedApps.filter((a) => a.status === filterStage);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Application Tracker
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Track applications across Applied, Under Review, Assessment, Interview, Offer, and Rejected.
          </p>
        </div>

        <div className="flex rounded-lg border border-[#262626] bg-[#111111] p-0.5 self-start">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'kanban'
                ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                : 'text-[#858585] hover:text-[#F5F5F5]'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'table'
                ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                : 'text-[#858585] hover:text-[#F5F5F5]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Stage Counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        <button
          type="button"
          onClick={() => setFilterStage('all')}
          className={`rounded-xl border p-3 text-left transition ${
            filterStage === 'all'
              ? 'border-[#D4FF72]/50 bg-[#171717]'
              : 'border-[#262626] bg-[#141414] hover:border-[#363636]'
          }`}
        >
          <p className="text-[11px] text-[#858585]">All Active</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#F5F5F5]">
            {trackedApps.length}
          </p>
        </button>

        {PIPELINE_STAGES.map((stage) => {
          const count = trackedApps.filter((a) => a.status === stage.value).length;
          return (
            <button
              key={stage.value}
              type="button"
              onClick={() => setFilterStage(stage.value)}
              className={`rounded-xl border p-3 text-left transition ${
                filterStage === stage.value
                  ? 'border-[#D4FF72]/50 bg-[#171717]'
                  : 'border-[#262626] bg-[#141414] hover:border-[#363636]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] text-[#858585]">
                <span className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                <span className="truncate">{stage.label}</span>
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-[#F5F5F5]">{count}</p>
            </button>
          );
        })}
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#262626] bg-[#141414] p-3 md:grid-cols-12"
      >
        <input
          required
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
          placeholder="Company name"
          className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5] md:col-span-3"
        />
        <input
          required
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          placeholder="Position / Role"
          className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5] md:col-span-3"
        />
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5] md:col-span-2"
        >
          {PIPELINE_STAGES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Notes / OA link / Referral"
          className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5] md:col-span-2"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D4FF72] px-3 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] md:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Entry
        </button>
      </form>

      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {PIPELINE_STAGES.filter(
            (st) => filterStage === 'all' || st.value === filterStage
          ).map((stage) => {
            const stageItems = trackedApps.filter((a) => a.status === stage.value);
            return (
              <div
                key={stage.value}
                className="flex flex-col rounded-xl border border-[#262626] bg-[#111111]"
              >
                <div className="flex items-center justify-between border-b border-[#262626] px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
                    <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                    {stage.label}
                  </div>
                  <span className="font-mono text-[11px] text-[#858585]">
                    {stageItems.length}
                  </span>
                </div>

                <div className="space-y-2 p-2.5">
                  {stageItems.length === 0 ? (
                    <p className="py-6 text-center text-[11px] text-[#52525B]">
                      No applications
                    </p>
                  ) : (
                    stageItems.map((app) => (
                      <div
                        key={app.id}
                        className="space-y-2 rounded-lg border border-[#262626] bg-[#151515] p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F5F5F5]">
                              {app.company}
                            </p>
                            <p className="truncate text-[11px] text-[#A1A1AA]">{app.role}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => dispatch(deleteApplication(app.id))}
                            className="text-[#858585] hover:text-rose-400"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {app.notes && (
                          <p className="line-clamp-2 text-[11px] text-[#858585]">
                            {app.notes}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 border-t border-[#262626] pt-2">
                          <select
                            value={app.status}
                            onChange={(e) => handleStageChange(app, e.target.value)}
                            className="rounded border border-[#262626] bg-[#0D0D0D] px-2 py-1 text-[11px] text-[#F5F5F5]"
                          >
                            {PIPELINE_STAGES.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-[#858585]">
                              {app.applied_date}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePracticeRole(app)}
                              className="rounded border border-[#262626] p-1 text-[#A1A1AA] hover:text-[#D4FF72]"
                              title="Practice Interview"
                            >
                              <Mic className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#262626] bg-[#141414]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#262626] bg-[#111111] text-[11px] font-medium uppercase tracking-wider text-[#858585]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Applied Date</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#858585]">
                    No applications tracked in this stage.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-[#181818]">
                    <td className="px-4 py-3 font-medium text-[#F5F5F5]">{app.company}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{app.role}</td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        onChange={(e) => handleStageChange(app, e.target.value)}
                        className="rounded border border-[#262626] bg-[#0D0D0D] px-2 py-1 text-[11px] text-[#F5F5F5]"
                      >
                        {PIPELINE_STAGES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#858585]">
                      {app.applied_date || '—'}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[#858585]">
                      {app.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePracticeRole(app)}
                          className="rounded border border-[#262626] px-2 py-1 text-[11px] text-[#A1A1AA] hover:text-[#D4FF72]"
                        >
                          Prep
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch(deleteApplication(app.id))}
                          className="rounded p-1 text-[#858585] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
