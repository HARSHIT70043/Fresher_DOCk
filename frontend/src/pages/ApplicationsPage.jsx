import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Mic, Plus, Trash2 } from 'lucide-react';
import {
  clearApplicationError,
  createApplication,
  deleteApplication,
  fetchApplications,
  updateApplication,
} from '../store/applicationSlice';
import { updateInterviewConfig } from '../store/interviewSlice';

const STATUS_OPTIONS = [
  { value: 'saved', label: 'Saved', badge: 'bg-slate-100 text-slate-700' },
  { value: 'applied', label: 'Applied', badge: 'bg-indigo-100 text-indigo-700' },
  { value: 'interviewing', label: 'Interviewing', badge: 'bg-amber-100 text-amber-800' },
  { value: 'offer', label: 'Offer', badge: 'bg-emerald-100 text-emerald-700' },
  { value: 'rejected', label: 'Rejected', badge: 'bg-rose-100 text-rose-700' },
];

export default function ApplicationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: applications, error } = useSelector((state) => state.applications);
  const [filterStatus, setFilterStatus] = useState('all');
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
      setForm({ company: '', role: '', status: 'applied', location: '', notes: '' });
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

  const filteredApps =
    filterStatus === 'all'
      ? applications
      : applications.filter((a) => a.status === filterStatus);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Application Tracker</h1>
        <p className="text-sm text-slate-600">
          Manage your active job pipeline from Saved to Offer and launch tailored interview prep.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`rounded-2xl border p-3.5 text-left transition ${
            filterStatus === 'all'
              ? 'border-indigo-600 bg-indigo-50/70'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <p className="text-xs font-semibold text-slate-500">All</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{applications.length}</p>
        </button>
        {STATUS_OPTIONS.map((opt) => {
          const count = applications.filter((a) => a.status === opt.value).length;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilterStatus(opt.value)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                filterStatus === opt.value
                  ? 'border-indigo-600 bg-indigo-50/70'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500">{opt.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{count}</p>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-5"
      >
        <input
          required
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
          placeholder="Company"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          placeholder="Target Role"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Notes / Next step"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Application
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Company</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Applied Date</th>
              <th className="px-5 py-3">Notes</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredApps.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                  No applications in this stage yet.
                </td>
              </tr>
            ) : (
              filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{app.company}</td>
                  <td className="px-5 py-3.5 text-slate-700">{app.role}</td>
                  <td className="px-5 py-3.5">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        dispatch(
                          updateApplication({
                            id: app.id,
                            payload: { status: e.target.value },
                          })
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3.5 text-slate-500">{app.applied_date}</td>
                  <td className="px-5 py-3.5 text-slate-600">{app.notes || '—'}</td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePracticeRole(app)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        title="Practice AI Mock Interview"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        Prep
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch(deleteApplication(app.id))}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
