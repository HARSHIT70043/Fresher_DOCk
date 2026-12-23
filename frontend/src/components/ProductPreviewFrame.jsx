import { Briefcase, CheckCircle2, FileText, Mic, Search } from 'lucide-react';

export default function ProductPreviewFrame({ compact = false }) {
  const jobs = [
    {
      company: 'Razorpay',
      logo: 'R',
      role: 'Software Engineer Intern — Backend',
      location: 'Bengaluru · Hybrid',
      type: 'Internship',
      stipend: '₹45,000/mo',
      status: 'Applied',
    },
    {
      company: 'Atlassian',
      logo: 'A',
      role: 'Graduate Software Engineer (2026)',
      location: 'Remote · India',
      type: 'Full-time',
      stipend: '₹18–22 LPA',
      status: 'Interview',
    },
    {
      company: 'Postman',
      logo: 'P',
      role: 'Frontend Developer — Fresher',
      location: 'Bengaluru · On-site',
      type: 'Full-time',
      stipend: '₹14–18 LPA',
      status: 'Saved',
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-[#262626] bg-[#0D0D0D]">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-[#262626] bg-[#111111] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2A2A2A]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2A2A2A]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2A2A2A]" />
        </div>
        <div className="rounded-md border border-[#262626] bg-[#090909] px-3 py-0.5 font-mono text-[11px] text-[#858585]">
          app.fresherdock.in/overview
        </div>
        <div className="w-10" />
      </div>

      {/* App Shell Preview */}
      <div className="grid grid-cols-12">
        {/* Mini Sidebar */}
        {!compact && (
          <div className="hidden border-r border-[#262626] bg-[#0D0D0D] p-3 sm:col-span-4 sm:block">
            <div className="mb-3 flex items-center gap-2 px-1.5 text-xs font-semibold text-[#F5F5F5]">
              <span className="h-2 w-2 rounded-sm bg-[#D4FF72]" />
              Workspace
            </div>
            <div className="space-y-1 text-[11px]">
              {[
                { label: 'Overview', icon: Briefcase, active: true },
                { label: 'Job Discovery', icon: Search },
                { label: 'Resume Builder', icon: FileText },
                { label: 'AI Interview', icon: Mic },
              ].map(({ label, icon: Icon, active }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${
                    active
                      ? 'bg-[#1A1A1A] text-[#F5F5F5] font-medium'
                      : 'text-[#858585]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-lg border border-[#262626] bg-[#141414] p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#858585]">Resume Ready</span>
                <span className="font-mono text-[#D4FF72]">92%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#262626]">
                <div className="h-full w-[92%] rounded-full bg-[#D4FF72]" />
              </div>
            </div>
          </div>
        )}

        {/* Main Panel Preview */}
        <div className={`p-4 ${compact ? 'col-span-12' : 'col-span-12 sm:col-span-8'}`}>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Applied', val: '14' },
              { label: 'Interviews', val: '3' },
              { label: 'Saved', val: '9' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-[#262626] bg-[#141414] p-2.5"
              >
                <p className="text-[10px] uppercase tracking-wider text-[#858585]">
                  {stat.label}
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-[#F5F5F5]">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-lg border border-[#262626] bg-[#141414]">
            <div className="flex items-center justify-between border-b border-[#262626] px-3 py-2">
              <span className="text-[11px] font-medium text-[#F5F5F5]">
                Pipeline & Opportunities
              </span>
              <span className="font-mono text-[10px] text-[#858585]">Updated just now</span>
            </div>
            <div className="divide-y divide-[#262626]">
              {jobs.map((job) => (
                <div
                  key={job.role}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#1B1B1B] font-mono text-[11px] font-semibold text-[#F5F5F5]">
                      {job.logo}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#F5F5F5]">{job.role}</p>
                      <p className="truncate text-[11px] text-[#858585]">
                        {job.company} · {job.location}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                        job.status === 'Interview'
                          ? 'border-[#D4FF72]/40 bg-[#D4FF72]/10 text-[#D4FF72]'
                          : 'border-[#262626] bg-[#1A1A1A] text-[#A1A1AA]'
                      }`}
                    >
                      {job.status === 'Interview' && <CheckCircle2 className="h-2.5 w-2.5" />}
                      {job.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
