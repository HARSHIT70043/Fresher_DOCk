import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, GraduationCap, User } from 'lucide-react';
import { updateUserProfile } from '../store/authSlice';
import { fetchResumes } from '../store/resumeSlice';
import { useToast } from '../components/ToastProvider';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { user, savingProfile, error } = useSelector((state) => state.auth);
  const { items: resumes } = useSelector((state) => state.resumes);

  const [form, setForm] = useState({
    name: '',
    target_role: '',
    college: '',
    degree: '',
    graduation_year: '',
    skills_text: '',
    preferred_locations_text: '',
    preferred_job_types: ['Internship', 'Full-time'],
    bio: '',
  });

  useEffect(() => {
    dispatch(fetchResumes());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        target_role: user.target_role || '',
        college: user.college || '',
        degree: user.degree || '',
        graduation_year: user.graduation_year || '',
        skills_text: (user.skills || []).join(', '),
        preferred_locations_text: (user.preferred_locations || []).join(', '),
        preferred_job_types: user.preferred_job_types || ['Internship', 'Full-time'],
        bio: user.bio || '',
      });
    }
  }, [user]);

  const toggleJobType = (type) => {
    setForm((prev) => {
      const exists = prev.preferred_job_types.includes(type);
      return {
        ...prev,
        preferred_job_types: exists
          ? prev.preferred_job_types.filter((t) => t !== type)
          : [...prev.preferred_job_types, type],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await dispatch(
      updateUserProfile({
        name: form.name,
        target_role: form.target_role,
        college: form.college,
        degree: form.degree,
        graduation_year: form.graduation_year,
        bio: form.bio,
        skills: form.skills_text
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferred_locations: form.preferred_locations_text
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean),
        preferred_job_types: form.preferred_job_types,
      })
    );
    if (!res.error) {
      showToast('Profile saved.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#262626] pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
          Profile
        </h1>
        <p className="mt-1 text-[13px] text-[#858585]">
          Manage your student profile, academic details, core skills, and career preferences.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-xl border border-[#262626] bg-[#141414] p-5 lg:col-span-8"
        >
          {/* Basic Info */}
          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              <User className="h-3.5 w-3.5 text-[#D4FF72]" />
              Profile Information
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#858585]">Full Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#858585]">Email</label>
                <input
                  disabled
                  value={user?.email || ''}
                  className="w-full rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-xs text-[#858585]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#858585]">Target Role</label>
                <input
                  value={form.target_role}
                  onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                  placeholder="e.g., Software Development Engineer — Fresher"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#858585]">Short Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Final-year CS student focused on backend APIs and distributed systems..."
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
            </div>
          </div>

          {/* Education */}
          <div className="space-y-3 border-t border-[#262626] pt-4">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              <GraduationCap className="h-3.5 w-3.5 text-[#D4FF72]" />
              Education Details
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[#858585]">College / University</label>
                <input
                  value={form.college}
                  onChange={(e) => setForm({ ...form, college: e.target.value })}
                  placeholder="NIT / IIT / State University"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#858585]">Degree &amp; Branch</label>
                <input
                  value={form.degree}
                  onChange={(e) => setForm({ ...form, degree: e.target.value })}
                  placeholder="B.Tech CSE"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#858585]">Graduation Year</label>
                <input
                  value={form.graduation_year}
                  onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
                  placeholder="2026"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
            </div>
          </div>

          {/* Skills & Career Preferences */}
          <div className="space-y-3 border-t border-[#262626] pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Skills &amp; Career Preferences
            </h2>
            <div>
              <label className="mb-1 block text-xs text-[#858585]">
                Core Skills (comma-separated)
              </label>
              <input
                value={form.skills_text}
                onChange={(e) => setForm({ ...form, skills_text: e.target.value })}
                placeholder="Java, Python, React, SQL, Data Structures"
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#858585]">
                Preferred Locations (comma-separated)
              </label>
              <input
                value={form.preferred_locations_text}
                onChange={(e) =>
                  setForm({ ...form, preferred_locations_text: e.target.value })
                }
                placeholder="Bengaluru, Hyderabad, Pune, Remote"
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#858585]">
                Opportunity Types
              </label>
              <div className="flex flex-wrap gap-2">
                {['Internship', 'Full-time', 'Part-time', 'Remote'].map((type) => {
                  const active = form.preferred_job_types.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleJobType(type)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[#D4FF72]/50 bg-[#D4FF72]/10 text-[#D4FF72]'
                          : 'border-[#262626] bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-[#262626] pt-4">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-[#D4FF72] px-5 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Right Resume Summary Column */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F5]">
                <FileText className="h-4 w-4 text-[#D4FF72]" />
                Your Resumes
              </h2>
              <Link
                to="/resumes"
                className="inline-flex items-center gap-1 text-xs text-[#D4FF72] hover:underline"
              >
                Manage <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {resumes.length === 0 ? (
              <p className="mt-3 text-xs text-[#858585]">
                No resumes created yet. Open Resume Builder to create or upload one.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-[#262626] bg-[#111111] p-3"
                  >
                    <p className="text-xs font-medium text-[#F5F5F5]">{r.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#858585]">
                      {r.technical_skills?.length || 0} skills ·{' '}
                      {r.indexed_chunk_count > 0 ? 'Indexed' : 'Not indexed'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
