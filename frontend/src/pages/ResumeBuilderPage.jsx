import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  FileUp,
  Mic,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  analyzeResume,
  clearResumeError,
  createResume,
  deleteResume,
  fetchAnalyses,
  fetchResumes,
  updateResume,
  uploadResumeFile,
} from '../store/resumeSlice';
import { processResumeForInterview, updateInterviewConfig } from '../store/interviewSlice';
import resumeService from '../services/resumeService';
import { useToast } from '../components/ToastProvider';

const TEMPLATES = [
  { id: 'classic', label: 'Classic Fresher', desc: 'Clean academic & project hierarchy' },
  { id: 'minimal', label: 'Minimal Tech', desc: 'Compact engineering layout' },
  { id: 'executive', label: 'Graduate ATS', desc: 'High-contrast ATS-first layout' },
];

const emptyResumeForm = {
  title: '',
  personal_summary: '',
  full_name: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  skills_text: '',
  projects: [{ name: '', tech_stack: '', description: '', highlights: '' }],
  experience: [{ company: '', role: '', duration: '', description: '' }],
  education: [{ institution: '', degree: '', field_of_study: '', duration: '', gpa: '' }],
  certifications_text: '',
  achievements_text: '',
};

export default function ResumeBuilderPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    items: resumes,
    analyses,
    latestAnalysis,
    analyzerPrefill,
    saving,
    analyzing,
    error,
  } = useSelector((state) => state.resumes);
  const { indexingLoading } = useSelector((state) => state.interview);

  const initialTab = searchParams.get('tab') === 'analyzer' ? 'analyzer' : 'editor';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [template, setTemplate] = useState('classic');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyResumeForm);
  const [uploadTitle, setUploadTitle] = useState('');

  // ATS Analyzer state
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobTitle, setJobTitle] = useState(analyzerPrefill.jobTitle || '');
  const [jobDescription, setJobDescription] = useState(analyzerPrefill.jobDescription || '');

  useEffect(() => {
    dispatch(fetchResumes());
    dispatch(fetchAnalyses());
    return () => dispatch(clearResumeError());
  }, [dispatch]);

  useEffect(() => {
    if (searchParams.get('tab') === 'analyzer') {
      setActiveTab('analyzer');
    }
  }, [searchParams]);

  useEffect(() => {
    if (analyzerPrefill.jobTitle || analyzerPrefill.jobDescription) {
      setJobTitle(analyzerPrefill.jobTitle);
      setJobDescription(analyzerPrefill.jobDescription);
    }
  }, [analyzerPrefill]);

  useEffect(() => {
    if (
      resumes.length > 0 &&
      (!selectedResumeId || !resumes.some((r) => r.id === selectedResumeId))
    ) {
      setSelectedResumeId(resumes[0].id);
    } else if (resumes.length === 0 && selectedResumeId) {
      setSelectedResumeId('');
    }
  }, [resumes, selectedResumeId]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'analyzer' ? { tab: 'analyzer' } : {});
  };

  const loadIntoForm = (resume) => {
    setEditingId(resume.id);
    setForm({
      title: resume.title || '',
      personal_summary: resume.personal_summary || '',
      full_name: resume.contact?.full_name || '',
      email: resume.contact?.email || '',
      phone: resume.contact?.phone || '',
      location: resume.contact?.location || '',
      linkedin: resume.contact?.linkedin || '',
      github: resume.contact?.github || '',
      skills_text: (resume.technical_skills || []).join(', '),
      projects:
        resume.projects?.length > 0
          ? resume.projects.map((p) => ({
              name: p.name || '',
              tech_stack: (p.tech_stack || []).join(', '),
              description: p.description || '',
              highlights: (p.highlights || []).join('\n'),
            }))
          : [{ name: '', tech_stack: '', description: '', highlights: '' }],
      experience:
        resume.experience?.length > 0
          ? resume.experience.map((e) => ({
              company: e.company || '',
              role: e.role || '',
              duration: e.duration || '',
              description: e.description || '',
            }))
          : [{ company: '', role: '', duration: '', description: '' }],
      education:
        resume.education?.length > 0
          ? resume.education.map((ed) => ({
              institution: ed.institution || '',
              degree: ed.degree || '',
              field_of_study: ed.field_of_study || '',
              duration: ed.duration || '',
              gpa: ed.gpa || '',
            }))
          : [{ institution: '', degree: '', field_of_study: '', duration: '', gpa: '' }],
      certifications_text: (resume.certifications || []).join('\n'),
      achievements_text: (resume.achievements || []).join('\n'),
    });
    switchTab('editor');
  };

  const parsedSkills = useMemo(
    () =>
      form.skills_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [form.skills_text]
  );

  // Live ATS readiness score for the currently drafted resume
  const atsReadiness = useMemo(() => {
    let score = 0;
    if (form.full_name.trim() && form.email.trim()) score += 15;
    if (form.personal_summary.trim().length >= 30) score += 15;
    if (parsedSkills.length >= 4) score += 20;
    if (form.projects.some((p) => p.name.trim() && p.description.trim())) score += 25;
    if (form.education.some((e) => e.institution.trim())) score += 15;
    if (form.experience.some((ex) => ex.company.trim()) || form.certifications_text.trim()) {
      score += 10;
    }
    return Math.min(100, score);
  }, [form, parsedSkills]);

  const handleSaveResume = async (e) => {
    e.preventDefault();
    dispatch(clearResumeError());

    const payload = {
      title: form.title,
      personal_summary: form.personal_summary,
      contact: {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        linkedin: form.linkedin,
        github: form.github,
      },
      technical_skills: parsedSkills,
      projects: form.projects
        .filter((p) => p.name.trim() || p.description.trim())
        .map((p) => ({
          name: p.name.trim(),
          tech_stack: p.tech_stack
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          description: p.description.trim(),
          highlights: p.highlights
            .split('\n')
            .map((h) => h.trim())
            .filter(Boolean),
        })),
      experience: form.experience
        .filter((ex) => ex.company.trim() || ex.role.trim() || ex.description.trim())
        .map((ex) => ({
          company: ex.company.trim(),
          role: ex.role.trim(),
          duration: ex.duration.trim(),
          description: ex.description.trim(),
          highlights: [],
        })),
      education: form.education
        .filter((ed) => ed.institution.trim() || ed.degree.trim())
        .map((ed) => ({
          institution: ed.institution.trim(),
          degree: ed.degree.trim(),
          field_of_study: ed.field_of_study.trim(),
          duration: ed.duration.trim(),
          gpa: ed.gpa.trim(),
        })),
      certifications: form.certifications_text
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean),
      achievements: form.achievements_text
        .split('\n')
        .map((a) => a.trim())
        .filter(Boolean),
    };

    const res = editingId
      ? await dispatch(updateResume({ id: editingId, payload }))
      : await dispatch(createResume(payload));

    if (!res.error) {
      showToast(editingId ? 'Resume updated.' : 'Resume created.');
      setEditingId(res.payload?.id || null);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    dispatch(clearResumeError());
    const res = await dispatch(
      uploadResumeFile({ file, title: uploadTitle || undefined })
    );
    if (!res.error) {
      setUploadTitle('');
      showToast(`Uploaded and parsed ${file.name}.`);
    }
    e.target.value = '';
  };

  const handleIndexPinecone = async (resumeId) => {
    const res = await dispatch(processResumeForInterview(resumeId));
    if (!res.error) {
      dispatch(fetchResumes());
      showToast(`Indexed ${res.payload.chunk_count} chunks for interview retrieval.`);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedResumeId) return;
    dispatch(clearResumeError());
    await dispatch(
      analyzeResume({
        resume_id: selectedResumeId,
        job_title: jobTitle,
        job_description: jobDescription,
        job_id: analyzerPrefill.jobId || undefined,
      })
    );
  };

  const activeAnalysis = latestAnalysis || analyses[0];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Resume Builder
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Edit structured resumes with live document preview, ATS checks, and PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#262626] bg-[#111111] p-0.5">
            <button
              type="button"
              onClick={() => switchTab('editor')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'editor'
                  ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                  : 'text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              Document Editor
            </button>
            <button
              type="button"
              onClick={() => switchTab('analyzer')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'analyzer'
                  ? 'bg-[#1F1F1F] text-[#F5F5F5]'
                  : 'text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              ATS Compatibility
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(emptyResumeForm);
              switchTab('editor');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-3 py-1.5 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Resume
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Existing Resumes & Upload Row */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-dashed border-[#333333] bg-[#111111] p-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
              <FileUp className="h-4 w-4 text-[#D4FF72]" />
              Import PDF / DOCX
            </div>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Optional title..."
              className="mt-2.5 w-full rounded-lg border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
            />
          </div>
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#1A1A1A] py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]">
            <FileUp className="h-3.5 w-3.5" />
            {saving ? 'Uploading...' : 'Choose File'}
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileUpload}
              disabled={saving}
              className="hidden"
            />
          </label>
        </div>

        {resumes.map((resume) => (
          <div
            key={resume.id}
            className={`flex flex-col justify-between rounded-xl border p-4 transition ${
              editingId === resume.id
                ? 'border-[#D4FF72]/50 bg-[#171717]'
                : 'border-[#262626] bg-[#141414]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#F5F5F5]">
                    {resume.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#858585]">
                    {resume.source_type?.toUpperCase()} · {resume.technical_skills?.length || 0} skills
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    resume.indexed_chunk_count > 0
                      ? 'bg-[#D4FF72]/15 text-[#D4FF72]'
                      : 'bg-[#1F1F1F] text-[#858585]'
                  }`}
                >
                  {resume.indexed_chunk_count > 0 ? 'Indexed' : 'Draft'}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#262626] pt-2.5">
              <button
                type="button"
                onClick={() => loadIntoForm(resume)}
                className="rounded border border-[#262626] bg-[#111111] px-2 py-1 text-[11px] font-medium text-[#F5F5F5] hover:border-[#363636]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleIndexPinecone(resume.id)}
                disabled={indexingLoading}
                className="inline-flex items-center gap-1 rounded border border-[#262626] bg-[#111111] px-2 py-1 text-[11px] font-medium text-[#A1A1AA] hover:text-[#D4FF72]"
              >
                <Database className="h-3 w-3" />
                Index
              </button>
              <button
                type="button"
                onClick={() =>
                  resumeService.downloadPdf(resume.id, `${resume.title || 'resume'}.pdf`)
                }
                className="inline-flex items-center gap-1 rounded border border-[#262626] bg-[#111111] px-2 py-1 text-[11px] font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
              >
                <Download className="h-3 w-3" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch(updateInterviewConfig({ resume_id: resume.id }));
                  navigate('/interviews');
                }}
                className="inline-flex items-center gap-1 rounded border border-[#262626] bg-[#111111] px-2 py-1 text-[11px] font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
              >
                <Mic className="h-3 w-3" />
                Prep
              </button>
              <button
                type="button"
                onClick={() => dispatch(deleteResume(resume.id))}
                className="ml-auto rounded p-1 text-[#858585] hover:text-rose-400"
                title="Delete resume"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {activeTab === 'editor' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Practical Document Editor */}
          <form
            onSubmit={handleSaveResume}
            className="space-y-5 rounded-xl border border-[#262626] bg-[#141414] p-5 lg:col-span-7"
          >
            {/* Template Selector & ATS Readiness Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-4">
              <div>
                <p className="text-xs font-medium text-[#A1A1AA]">Resume Template</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplate(tpl.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        template === tpl.id
                          ? 'border-[#D4FF72]/60 bg-[#D4FF72]/10 text-[#D4FF72]'
                          : 'border-[#262626] bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-w-[160px]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#858585]">ATS Readiness</span>
                  <span className="font-mono font-semibold text-[#D4FF72]">
                    {atsReadiness}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#262626]">
                  <div
                    className="h-full rounded-full bg-[#D4FF72] transition-all"
                    style={{ width: `${atsReadiness}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Personal Information */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Personal Information
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Resume Title (e.g., SDE Fresher 2026) *"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
                <input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Full Name"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email Address"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone Number"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="City / Location"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
                <input
                  value={form.github}
                  onChange={(e) => setForm({ ...form, github: e.target.value })}
                  placeholder="GitHub / Portfolio URL"
                  className="rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <textarea
                rows={2}
                value={form.personal_summary}
                onChange={(e) => setForm({ ...form, personal_summary: e.target.value })}
                placeholder="Concise career summary..."
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            {/* Education */}
            <div className="space-y-2.5 border-t border-[#262626] pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Education
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      education: [
                        ...form.education,
                        { institution: '', degree: '', field_of_study: '', duration: '', gpa: '' },
                      ],
                    })
                  }
                  className="text-xs font-medium text-[#D4FF72] hover:underline"
                >
                  + Add Education
                </button>
              </div>
              {form.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-[#262626] bg-[#111111] p-3 sm:grid-cols-2"
                >
                  <input
                    value={edu.institution}
                    onChange={(e) => {
                      const next = [...form.education];
                      next[idx] = { ...next[idx], institution: e.target.value };
                      setForm({ ...form, education: next });
                    }}
                    placeholder="College / University"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={edu.degree}
                    onChange={(e) => {
                      const next = [...form.education];
                      next[idx] = { ...next[idx], degree: e.target.value };
                      setForm({ ...form, education: next });
                    }}
                    placeholder="Degree (e.g., B.Tech CSE)"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={edu.duration}
                    onChange={(e) => {
                      const next = [...form.education];
                      next[idx] = { ...next[idx], duration: e.target.value };
                      setForm({ ...form, education: next });
                    }}
                    placeholder="Duration (2022 - 2026)"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={edu.gpa}
                    onChange={(e) => {
                      const next = [...form.education];
                      next[idx] = { ...next[idx], gpa: e.target.value };
                      setForm({ ...form, education: next });
                    }}
                    placeholder="CGPA / Percentage"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                </div>
              ))}
            </div>

            {/* Experience */}
            <div className="space-y-2.5 border-t border-[#262626] pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Experience / Internships
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      experience: [
                        ...form.experience,
                        { company: '', role: '', duration: '', description: '' },
                      ],
                    })
                  }
                  className="text-xs font-medium text-[#D4FF72] hover:underline"
                >
                  + Add Experience
                </button>
              </div>
              {form.experience.map((exp, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-[#262626] bg-[#111111] p-3 sm:grid-cols-3"
                >
                  <input
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...next[idx], role: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Role"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...next[idx], company: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Company"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={exp.duration}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...next[idx], duration: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Duration"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <textarea
                    rows={2}
                    value={exp.description}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Key responsibilities & measurable impact..."
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5] sm:col-span-3"
                  />
                </div>
              ))}
            </div>

            {/* Projects */}
            <div className="space-y-2.5 border-t border-[#262626] pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Projects
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      projects: [
                        ...form.projects,
                        { name: '', tech_stack: '', description: '', highlights: '' },
                      ],
                    })
                  }
                  className="text-xs font-medium text-[#D4FF72] hover:underline"
                >
                  + Add Project
                </button>
              </div>
              {form.projects.map((proj, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-[#262626] bg-[#111111] p-3 sm:grid-cols-2"
                >
                  <input
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    placeholder="Project Name"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <input
                    value={proj.tech_stack}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], tech_stack: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    placeholder="Tech Stack (React, FastAPI, MongoDB)"
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
                  />
                  <textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    placeholder="Project summary & architecture..."
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5] sm:col-span-2"
                  />
                  <textarea
                    rows={2}
                    value={proj.highlights}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], highlights: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    placeholder="Bullet highlights (one per line)..."
                    className="rounded-md border border-[#262626] bg-[#090909] px-2.5 py-1.5 text-xs text-[#F5F5F5] sm:col-span-2"
                  />
                </div>
              ))}
            </div>

            {/* Skills, Certifications, Achievements */}
            <div className="space-y-3 border-t border-[#262626] pt-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Skills (comma-separated)
                </label>
                <input
                  value={form.skills_text}
                  onChange={(e) => setForm({ ...form, skills_text: e.target.value })}
                  placeholder="Python, JavaScript, React, FastAPI, SQL, MongoDB, Git"
                  className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#858585]">
                    Certifications (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={form.certifications_text}
                    onChange={(e) => setForm({ ...form, certifications_text: e.target.value })}
                    className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#858585]">
                    Achievements (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={form.achievements_text}
                    onChange={(e) => setForm({ ...form, achievements_text: e.target.value })}
                    className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#262626] pt-4">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#D4FF72] px-5 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Save Changes'
                  : 'Save Resume'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() =>
                    resumeService.downloadPdf(editingId, `${form.title || 'resume'}.pdf`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] px-3.5 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
              )}
            </div>
          </form>

          {/* Right Live Document Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-xl border border-[#262626] bg-[#111111] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
                  <FileText className="h-3.5 w-3.5" />
                  Live Preview · {TEMPLATES.find((t) => t.id === template)?.label}
                </span>
                {editingId && (
                  <button
                    type="button"
                    onClick={() =>
                      resumeService.downloadPdf(editingId, `${form.title || 'resume'}.pdf`)
                    }
                    className="text-xs font-medium text-[#D4FF72] hover:underline"
                  >
                    Download PDF
                  </button>
                )}
              </div>

              {/* Clean Paper Sheet Preview */}
              <div
                className={`min-h-[600px] rounded-lg bg-[#FAFAFA] p-6 text-[#18181B] shadow-sm ${
                  template === 'minimal' ? 'font-sans' : template === 'executive' ? 'tracking-tight' : ''
                }`}
              >
                <div
                  className={`border-b pb-3 ${
                    template === 'minimal' ? 'border-zinc-200' : 'border-zinc-800'
                  }`}
                >
                  <h3 className="text-lg font-bold text-zinc-950">
                    {form.full_name || form.title || 'Your Full Name'}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-zinc-600">
                    {[form.email, form.phone, form.location, form.github]
                      .filter(Boolean)
                      .join('  |  ') || 'email@college.edu  |  City, India  |  github.com/username'}
                  </p>
                </div>

                {form.personal_summary && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Summary
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-800">
                      {form.personal_summary}
                    </p>
                  </div>
                )}

                {parsedSkills.length > 0 && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Technical Skills
                    </h4>
                    <p className="mt-1 text-[11px] text-zinc-800">
                      {parsedSkills.join(' · ')}
                    </p>
                  </div>
                )}

                {form.education.some((e) => e.institution || e.degree) && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Education
                    </h4>
                    <div className="mt-1 space-y-1.5">
                      {form.education
                        .filter((e) => e.institution || e.degree)
                        .map((edu, i) => (
                          <div key={i} className="flex justify-between text-[11px]">
                            <div>
                              <span className="font-semibold text-zinc-900">
                                {edu.institution}
                              </span>
                              {edu.degree && <span> — {edu.degree}</span>}
                              {edu.gpa && <span className="text-zinc-600"> ({edu.gpa})</span>}
                            </div>
                            <span className="text-zinc-500">{edu.duration}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {form.experience.some((ex) => ex.company || ex.role) && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Experience
                    </h4>
                    <div className="mt-1 space-y-2">
                      {form.experience
                        .filter((ex) => ex.company || ex.role)
                        .map((ex, i) => (
                          <div key={i} className="text-[11px]">
                            <div className="flex justify-between font-semibold text-zinc-900">
                              <span>
                                {ex.role} {ex.company ? `· ${ex.company}` : ''}
                              </span>
                              <span className="font-normal text-zinc-500">{ex.duration}</span>
                            </div>
                            {ex.description && (
                              <p className="mt-0.5 text-zinc-700">{ex.description}</p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {form.projects.some((p) => p.name || p.description) && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Projects
                    </h4>
                    <div className="mt-1 space-y-2">
                      {form.projects
                        .filter((p) => p.name || p.description)
                        .map((proj, i) => (
                          <div key={i} className="text-[11px]">
                            <p className="font-semibold text-zinc-900">
                              {proj.name}
                              {proj.tech_stack && (
                                <span className="font-normal text-zinc-500">
                                  {' '}
                                  | {proj.tech_stack}
                                </span>
                              )}
                            </p>
                            {proj.description && (
                              <p className="mt-0.5 text-zinc-700">{proj.description}</p>
                            )}
                            {proj.highlights && (
                              <ul className="mt-0.5 list-disc pl-4 text-zinc-700">
                                {proj.highlights
                                  .split('\n')
                                  .filter(Boolean)
                                  .map((h, hi) => (
                                    <li key={hi}>{h}</li>
                                  ))}
                              </ul>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {form.certifications_text.trim() && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Certifications
                    </h4>
                    <ul className="mt-1 list-disc pl-4 text-[11px] text-zinc-700">
                      {form.certifications_text
                        .split('\n')
                        .filter(Boolean)
                        .map((c, ci) => (
                          <li key={ci}>{c}</li>
                        ))}
                    </ul>
                  </div>
                )}

                {form.achievements_text.trim() && (
                  <div className="mt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Achievements
                    </h4>
                    <ul className="mt-1 list-disc pl-4 text-[11px] text-zinc-700">
                      {form.achievements_text
                        .split('\n')
                        .filter(Boolean)
                        .map((a, ai) => (
                          <li key={ai}>{a}</li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ATS Compatibility Analyzer */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={handleAnalyze}
            className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5"
          >
            <h2 className="text-sm font-semibold text-[#F5F5F5]">
              ATS Compatibility &amp; JD Match Check
            </h2>

            <div>
              <label className="mb-1 block text-xs text-[#858585]">Select Resume</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#858585]">Target Job Title</label>
              <input
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Software Engineer Intern"
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#858585]">Job Description</label>
              <textarea
                required
                minLength={20}
                rows={7}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description to compare skills and rewrite bullet points..."
                className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing || resumes.length === 0}
              className="w-full rounded-lg bg-[#D4FF72] py-2.5 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
            >
              {analyzing ? 'Analyzing Resume...' : 'Run ATS Compatibility Check'}
            </button>
          </form>

          <div className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Compatibility Report</h2>
            {!activeAnalysis ? (
              <p className="text-xs text-[#858585]">
                Run a check against any job description to view matched skills, gaps, and bullet improvements.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-[#262626] bg-[#111111] p-4">
                  <div className="min-w-0 pr-4">
                    <p className="text-xs font-semibold text-[#F5F5F5]">
                      {activeAnalysis.job_title}
                    </p>
                    <p className="mt-1 text-xs text-[#A1A1AA]">{activeAnalysis.summary}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono text-2xl font-semibold text-[#D4FF72]">
                      {activeAnalysis.match_score}%
                    </span>
                    <p className="text-[10px] text-[#858585]">ATS Match</p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#858585]">
                    Matched Skills
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeAnalysis.matched_skills.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" /> {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#858585]">
                    Missing Skills
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeAnalysis.missing_skills.map((s) => (
                      <span
                        key={s}
                        className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {activeAnalysis.rewritten_bullets?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#858585]">
                      Suggested Bullet Improvements
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#A1A1AA]">
                      {activeAnalysis.rewritten_bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
