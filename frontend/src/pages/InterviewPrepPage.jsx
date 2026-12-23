import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Code2, Cpu, MessageSquare, Mic } from 'lucide-react';
import { fetchInterviewHistory, updateInterviewConfig } from '../store/interviewSlice';
import { fetchResumes } from '../store/resumeSlice';

const PREP_TRACKS = [
  {
    title: 'Data Structures & Algorithms',
    icon: Code2,
    mode: 'technical',
    jd: 'DSA preparation: Arrays, Strings, Linked Lists, Trees, Graphs, Dynamic Programming, and Big-O complexity.',
    topics: ['Arrays & Hashing', 'Trees & Graphs', 'Sliding Window & Two Pointers', 'Dynamic Programming'],
  },
  {
    title: 'Core CS & Backend Systems',
    icon: Cpu,
    mode: 'technical',
    jd: 'CS Fundamentals: DBMS, SQL Joins & Indexing, OS Processes/Threads, HTTP/REST, Auth & Caching.',
    topics: ['DBMS & Indexing', 'OS & Concurrency', 'Computer Networks & HTTP', 'REST APIs & Auth'],
  },
  {
    title: 'Project & Architecture Defense',
    icon: BookOpen,
    mode: 'project',
    jd: '',
    topics: ['Database Schema Trade-offs', 'JWT / Session Security', 'API Error Handling', 'Scaling Bottlenecks'],
  },
  {
    title: 'HR & Behavioral (STAR)',
    icon: MessageSquare,
    mode: 'hr',
    jd: 'Behavioral and HR rounds: Tell me about yourself, teamwork, conflict resolution, and project ownership.',
    topics: ['Tell Me About Yourself', 'Challenging Debugging Story', 'Team Collaboration', 'Why This Role?'],
  },
];

export default function InterviewPrepPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { sessionHistory } = useSelector((state) => state.interview);
  const { items: resumes } = useSelector((state) => state.resumes);

  useEffect(() => {
    dispatch(fetchInterviewHistory());
    dispatch(fetchResumes());
  }, [dispatch]);

  const completed = sessionHistory.filter((s) => s.status === 'completed');

  const launchTrack = (track) => {
    dispatch(
      updateInterviewConfig({
        mode: track.mode,
        resume_id: resumes[0]?.id || '',
        job_description: track.jd,
      })
    );
    navigate('/interviews');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Interview Preparation
          </h1>
          <p className="mt-1 text-[13px] text-[#858585]">
            Structured fresher prep tracks, revision checklists, and past performance reports.
          </p>
        </div>
        <Link
          to="/interviews"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-3.5 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b]"
        >
          <Mic className="h-3.5 w-3.5" />
          Launch Mock Interview
        </Link>
      </div>

      {/* Prep Tracks */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PREP_TRACKS.map((track) => {
          const Icon = track.icon;
          return (
            <div
              key={track.title}
              className="flex flex-col justify-between rounded-xl border border-[#262626] bg-[#141414] p-5"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#262626] bg-[#1A1A1A] text-[#D4FF72]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">{track.title}</h2>
                </div>

                <ul className="mt-4 space-y-2">
                  {track.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex items-center gap-2 text-xs text-[#A1A1AA]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => launchTrack(track)}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-2 text-xs font-medium text-[#F5F5F5] transition hover:border-[#363636] hover:text-[#D4FF72]"
              >
                Practice this track
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Completed Reports Archive */}
      <div className="rounded-xl border border-[#262626] bg-[#141414]">
        <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
          <h2 className="text-sm font-semibold text-[#F5F5F5]">
            Completed Practice Reports
          </h2>
          <span className="font-mono text-xs text-[#858585]">{completed.length} reports</span>
        </div>
        {completed.length === 0 ? (
          <p className="p-5 text-xs text-[#858585]">
            Complete a mock interview to unlock detailed feedback and revision topics.
          </p>
        ) : (
          <div className="divide-y divide-[#262626]">
            {completed.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-4 py-3 text-xs hover:bg-[#181818]"
              >
                <div>
                  <p className="font-medium text-[#F5F5F5]">{item.target_role}</p>
                  <p className="capitalize text-[11px] text-[#858585]">
                    {item.mode?.replace('_', ' ')} · {item.difficulty}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-[#D4FF72]">
                    {Number(item.overall_score || 0).toFixed(1)}/10
                  </span>
                  <Link
                    to={`/interviews/report/${item.id}`}
                    className="rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-xs text-[#F5F5F5] hover:border-[#363636]"
                  >
                    Open Report
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
