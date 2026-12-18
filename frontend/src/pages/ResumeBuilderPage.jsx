import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  Download,
  FileUp,
  GraduationCap,
  Mic,
  Plus,
  Sparkles,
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

  const initialTab = searchParams.get('tab') === 'analyzer' ? 'analyzer' : 'builder';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyResumeForm);
  const [uploadTitle, setUploadTitle] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Analyzer state
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobTitle, setJobTitle] = useState(analyzerPrefill.jobTitle || '');
  const [jobDescription, setJobDescription] = useState(
    analyzerPrefill.jobDescription || ''
  );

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
    switchTab('builder');
  };

  const handleSaveResume = async (e) => {
    e.preventDefault();
    dispatch(clearResumeError());
    setStatusMessage('');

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
      technical_skills: form.skills_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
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

    const actionResult = editingId
      ? await dispatch(updateResume({ id: editingId, payload }))
      : await dispatch(createResume(payload));

    if (!actionResult.error) {
      setStatusMessage(
        editingId ? 'Resume updated successfully.' : 'Resume created successfully.'
      );
      setEditingId(null);
      setForm(emptyResumeForm);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    dispatch(clearResumeError());
    setStatusMessage('');
    const res = await dispatch(
      uploadResumeFile({ file, title: uploadTitle || undefined })
    );
    if (!res.error) {
      setUploadTitle('');
      setStatusMessage(`Uploaded and parsed ${file.name}.`);
    }
    e.target.value = '';
  };

  const handleIndexPinecone = async (resumeId) => {
    setStatusMessage('');
    const res = await dispatch(processResumeForInterview(resumeId));
    if (!res.error) {
      dispatch(fetchResumes());
      setStatusMessage(
        `Indexed ${res.payload.chunk_count} resume chunks into Pinecone (${
          res.payload.reused_existing ? 'reused existing vectors' : 'fresh embeddings'
        }).`
      );
    }
  };

  const handleStartInterviewWithResume = (resumeId) => {
    dispatch(updateInterviewConfig({ resume_id: resumeId }));
    navigate('/interviews');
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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resumes & AI ATS Analyzer</h1>
          <p className="text-sm text-slate-600">
            Build structured resumes, upload PDF/DOCX, index vectors in Pinecone, and evaluate JD fit.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => switchTab('builder')}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === 'builder'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Resume Builder
          </button>
          <button
            type="button"
            onClick={() => switchTab('analyzer')}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === 'analyzer'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Resume Analyzer
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {statusMessage}
          </span>
          <button onClick={() => setStatusMessage('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Saved Resumes Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Upload Card */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-indigo-200 bg-gradient-to-br from-white to-indigo-50/40 p-5">
          <div>
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <FileUp className="h-5 w-5 text-indigo-600" />
              Upload PDF or DOCX Resume
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Extracts sections automatically for Pinecone RAG indexing and mock interviews.
            </p>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Optional resume title..."
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">
            <FileUp className="h-4 w-4" />
            {saving ? 'Uploading...' : 'Choose PDF / DOCX'}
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
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{resume.title}</h3>
                  <p className="text-xs text-slate-500">
                    {resume.source_type?.toUpperCase()} •{' '}
                    {resume.technical_skills?.length || 0} skills •{' '}
                    {resume.projects?.length || 0} projects
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    resume.indexed_chunk_count > 0
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {resume.indexed_chunk_count > 0
                    ? `${resume.indexed_chunk_count} RAG chunks`
                    : 'Not indexed'}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                {resume.personal_summary || resume.raw_text || 'No summary added yet.'}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => loadIntoForm(resume)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleIndexPinecone(resume.id)}
                disabled={indexingLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <Database className="h-3.5 w-3.5" />
                Index Pinecone
              </button>
              <button
                type="button"
                onClick={() =>
                  resumeService.downloadPdf(resume.id, `${resume.title || 'resume'}.pdf`)
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => handleStartInterviewWithResume(resume.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
              >
                <Mic className="h-3.5 w-3.5" />
                Interview
              </button>
              <button
                type="button"
                onClick={() => dispatch(deleteResume(resume.id))}
                className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                title="Delete Resume"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {activeTab === 'builder' ? (
        <form
          onSubmit={handleSaveResume}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit Structured Resume' : 'Create New Structured Resume'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyResumeForm);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Resume Title *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Full-Stack AI Engineer Resume"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Full Name
              </label>
              <input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Contact Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Location
              </label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Bengaluru / Remote"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                LinkedIn URL
              </label>
              <input
                value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                GitHub URL
              </label>
              <input
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
                placeholder="https://github.com/username"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Personal Summary
            </label>
            <textarea
              rows={3}
              value={form.personal_summary}
              onChange={(e) => setForm({ ...form, personal_summary: e.target.value })}
              placeholder="Summarize your core engineering strengths, stack, and experience..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Technical Skills (comma-separated)
            </label>
            <input
              value={form.skills_text}
              onChange={(e) => setForm({ ...form, skills_text: e.target.value })}
              placeholder="Python, FastAPI, React, Redux Toolkit, MongoDB, Pinecone, LangChain, Docker"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          {/* Projects Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Projects</h3>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Project
              </button>
            </div>
            {form.projects.map((proj, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2"
              >
                <input
                  value={proj.name}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  placeholder="Project Name (e.g., Wanderlust)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={proj.tech_stack}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...next[idx], tech_stack: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  placeholder="Tech Stack (React, Node.js, MongoDB, JWT)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  placeholder="Architecture & key responsibilities..."
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
                />
                <textarea
                  rows={2}
                  value={proj.highlights}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...next[idx], highlights: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  placeholder="Key highlights (one per line, e.g., JWT auth with HTTP-only cookies)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
                />
              </div>
            ))}
          </div>

          {/* Experience Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Experience / Internships</h3>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>
            {form.experience.map((exp, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3"
              >
                <input
                  value={exp.role}
                  onChange={(e) => {
                    const next = [...form.experience];
                    next[idx] = { ...next[idx], role: e.target.value };
                    setForm({ ...form, experience: next });
                  }}
                  placeholder="Role (e.g., Software Engineer Intern)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={exp.company}
                  onChange={(e) => {
                    const next = [...form.experience];
                    next[idx] = { ...next[idx], company: e.target.value };
                    setForm({ ...form, experience: next });
                  }}
                  placeholder="Company"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={exp.duration}
                  onChange={(e) => {
                    const next = [...form.experience];
                    next[idx] = { ...next[idx], duration: e.target.value };
                    setForm({ ...form, experience: next });
                  }}
                  placeholder="Duration (e.g., May 2025 - Aug 2025)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  value={exp.description}
                  onChange={(e) => {
                    const next = [...form.experience];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setForm({ ...form, experience: next });
                  }}
                  placeholder="Impact, metrics, and systems built..."
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-3"
                />
              </div>
            ))}
          </div>

          {/* Education Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <GraduationCap className="h-4 w-4 text-indigo-600" /> Education
              </h3>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Education
              </button>
            </div>
            {form.education.map((edu, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-5"
              >
                <input
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...next[idx], institution: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="University / College"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
                />
                <input
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...next[idx], degree: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="Degree (e.g., B.Tech)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={edu.field_of_study}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...next[idx], field_of_study: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="Computer Science"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={edu.duration}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...next[idx], duration: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="2021 - 2025"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Certifications (one per line)
              </label>
              <textarea
                rows={2}
                value={form.certifications_text}
                onChange={(e) => setForm({ ...form, certifications_text: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Achievements (one per line)
              </label>
              <textarea
                rows={2}
                value={form.achievements_text}
                onChange={(e) => setForm({ ...form, achievements_text: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : editingId
              ? 'Save Resume Changes'
              : 'Save Resume'}
          </button>
        </form>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAnalyze}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900">AI Resume vs JD Analyzer</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Select Resume
              </label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Target Job Title
              </label>
              <input
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Backend Python / FastAPI Engineer"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Job Description
              </label>
              <textarea
                required
                minLength={20}
                rows={7}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste at least 20 characters of the job description..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing || resumes.length === 0}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {analyzing ? 'Analyzing with Groq...' : 'Run AI Resume Analysis'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Analysis Results</h2>
            {!activeAnalysis ? (
              <p className="text-sm text-slate-500">
                Run an analysis to get your ATS match score, missing skills, and rewritten bullet points.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-indigo-50 p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase text-indigo-600">
                      {activeAnalysis.job_title}
                    </p>
                    <p className="text-sm text-slate-700 mt-1">{activeAnalysis.summary}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <span className="text-3xl font-extrabold text-indigo-700">
                      {activeAnalysis.match_score}%
                    </span>
                    <p className="text-xs text-indigo-500">Match Score</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-emerald-700">
                    Matched Skills
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeAnalysis.matched_skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-rose-700">Missing Skills</h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeAnalysis.missing_skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {activeAnalysis.improvements?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-700">
                      Recommended Improvements
                    </h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-slate-600 space-y-1">
                      {activeAnalysis.improvements.map((imp, i) => (
                        <li key={i}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeAnalysis.rewritten_bullets?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase text-indigo-700">
                      AI-Improved Resume Bullets
                    </h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-slate-700 space-y-1">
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
