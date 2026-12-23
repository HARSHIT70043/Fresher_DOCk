import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  FileText,
  Kanban,
  Menu,
  Mic,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import ProductPreviewFrame from '../components/ProductPreviewFrame';

const CAPABILITIES = [
  {
    title: 'Discover Opportunities',
    description:
      'Find internships, fresher jobs, and entry-level opportunities from multiple live sources with practical filters.',
    icon: Search,
    href: '/jobs',
  },
  {
    title: 'Prepare for Interviews',
    description:
      'Practice technical, DSA, HR, and behavioral questions tailored to your actual projects and get structured feedback.',
    icon: Mic,
    href: '/interviews',
  },
  {
    title: 'Build Your Resume',
    description:
      'Create structured, ATS-readable resumes built for campus placements, internships, and fresher engineering roles.',
    icon: FileText,
    href: '/resumes',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Discover opportunities.',
    detail:
      'Search internships and entry-level roles across free-tier job boards, filter by remote or stipend, and save promising openings.',
  },
  {
    num: '02',
    title: 'Prepare your profile.',
    detail:
      'Draft a clean single-page resume, check ATS alignment against any job description, and run targeted mock interviews.',
  },
  {
    num: '03',
    title: 'Apply with confidence.',
    detail:
      'Track every application from Applied to Assessment, Interview, and Offer in one structured workspace.',
  },
];

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Multi-Source Job Feed',
    desc: 'Scan live listings from Remotive, Arbeitnow, Jobicy, RemoteOK, and Himalayas alongside direct LinkedIn & Naukri search links.',
  },
  {
    icon: FileText,
    title: 'Live Resume Editor & PDF Export',
    desc: 'Switch templates, edit education, projects, and skills side-by-side with live preview, and export clean PDFs.',
  },
  {
    icon: Mic,
    title: 'Resume-Grounded Mock Interviews',
    desc: 'Questions pull directly from your indexed resume chunks so you practice explaining your own architecture and trade-offs.',
  },
  {
    icon: Kanban,
    title: 'Structured Application Pipeline',
    desc: 'Organize applications across Applied, Under Review, Assessment, Interview, Offer, and Rejected stages.',
  },
];

const PREP_RESOURCES = [
  {
    tag: 'Technical',
    title: 'System & Project Walkthroughs',
    desc: 'Practice defending database choices, authentication flows, and API trade-offs from your college and personal projects.',
  },
  {
    tag: 'DSA & CS',
    title: 'Core Fundamentals & Problem Solving',
    desc: 'Drill data structures, DBMS normalization, OS concepts, and networking with concise 0–10 rubric feedback.',
  },
  {
    tag: 'Behavioral',
    title: 'HR & STAR Answer Structuring',
    desc: 'Turn hackathon, internship, and team experiences into clear, confident responses without memorized scripts.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5]">
      {/* Sticky Minimal Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#262626] bg-[#090909]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-6 text-[13px] font-medium text-[#A1A1AA] md:flex">
            <Link to="/jobs" className="transition hover:text-[#F5F5F5]">
              Discover Jobs
            </Link>
            <Link to="/interviews" className="transition hover:text-[#F5F5F5]">
              AI Interview
            </Link>
            <Link to="/resumes" className="transition hover:text-[#F5F5F5]">
              Resume Builder
            </Link>
            <a href="#about" className="transition hover:text-[#F5F5F5]">
              About
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-3.5 py-1.5 text-[13px] font-semibold text-[#090909] transition hover:bg-[#c5f55b]"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#A1A1AA] transition hover:text-[#F5F5F5]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F5F5] px-3.5 py-1.5 text-[13px] font-semibold text-[#090909] transition hover:bg-[#E5E5E5]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg border border-[#262626] p-1.5 text-[#A1A1AA] hover:text-[#F5F5F5] md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#262626] bg-[#0D0D0D] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-[#A1A1AA]">
              <Link to="/jobs" onClick={() => setMobileMenuOpen(false)}>
                Discover Jobs
              </Link>
              <Link to="/interviews" onClick={() => setMobileMenuOpen(false)}>
                AI Interview
              </Link>
              <Link to="/resumes" onClick={() => setMobileMenuOpen(false)}>
                Resume Builder
              </Link>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>
                About
              </a>
              <div className="mt-2 flex gap-2 border-t border-[#262626] pt-3">
                <Link
                  to="/login"
                  className="flex-1 rounded-lg border border-[#262626] py-2 text-center text-xs font-medium text-[#F5F5F5]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-lg bg-[#D4FF72] py-2 text-center text-xs font-semibold text-[#090909]"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#262626]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 font-mono text-[11px] text-[#A1A1AA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF72]" />
              Built for students &amp; fresh graduates
            </div>

            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#F5F5F5] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Your Career Starts Here.
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-[#A1A1AA]">
              Discover opportunities, prepare for interviews, and build a career-ready profile. Everything a fresher needs to take the first step.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? '/jobs' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4FF72] px-4 py-2.5 text-[13px] font-semibold text-[#090909] transition hover:bg-[#c5f55b]"
              >
                Explore Opportunities
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="inline-flex items-center gap-2 rounded-lg border border-[#262626] bg-[#141414] px-4 py-2.5 text-[13px] font-medium text-[#F5F5F5] transition hover:border-[#3A3A3A] hover:bg-[#1A1A1A]"
              >
                Get Started
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#262626] pt-5 text-xs text-[#858585]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#D4FF72]" />
                Free live job discovery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#D4FF72]" />
                Structured ATS resume editor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#D4FF72]" />
                Mock interview feedback
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ProductPreviewFrame />
          </div>
        </div>
      </section>

      {/* Platform Introduction */}
      <section className="border-b border-[#262626] bg-[#0D0D0D]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#858585]">
              Platform
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5] sm:text-3xl">
              Everything you need to move from learning to earning.
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {CAPABILITIES.map(({ title, description, icon: Icon, href }) => (
              <Link
                key={title}
                to={href}
                className="group flex flex-col justify-between rounded-xl border border-[#262626] bg-[#141414] p-5 transition hover:border-[#3A3A3A] hover:bg-[#171717]"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262626] bg-[#1A1A1A] text-[#F5F5F5] group-hover:border-[#D4FF72]/40 group-hover:text-[#D4FF72]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-[#F5F5F5]">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#A1A1AA]">
                    {description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#858585] transition group-hover:text-[#F5F5F5]">
                  Open module
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-b border-[#262626]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="font-mono text-xs uppercase tracking-wider text-[#858585]">
            Workflow
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
            How FresherDock works
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-[#262626] bg-[#111111] p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#D4FF72]">
                  {step.num}
                </span>
                <h3 className="mt-2.5 text-[15px] font-semibold text-[#F5F5F5]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#A1A1AA]">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why FresherDock + Features Overview */}
      <section id="about" className="border-b border-[#262626] bg-[#0D0D0D]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#858585]">
              Why FresherDock?
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
              Built for practical job hunting, not buzzwords.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-[#A1A1AA]">
              Students usually juggle five different tabs—spreadsheets for applications, Docs for resumes, job boards for internships, and random question lists for prep. FresherDock brings them into one calm workspace.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#262626] bg-[#141414] px-3 py-2 text-xs text-[#A1A1AA]">
              <ShieldCheck className="h-4 w-4 text-[#D4FF72]" />
              Your resumes &amp; interview logs stay private to your account.
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-[#262626] bg-[#141414] p-5"
              >
                <Icon className="h-4 w-4 text-[#D4FF72]" />
                <h3 className="mt-3 text-sm font-semibold text-[#F5F5F5]">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#A1A1AA]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Career Preparation Resources */}
      <section className="border-b border-[#262626]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#858585]">
                Preparation Tracks
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                Career preparation resources
              </h2>
            </div>
            <Link
              to="/prep"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4FF72] hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Browse preparation workspace
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PREP_RESOURCES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#262626] bg-[#111111] p-5"
              >
                <span className="inline-block rounded border border-[#262626] bg-[#151515] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
                  {item.tag}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-[#F5F5F5]">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#A1A1AA]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Simple CTA Section */}
      <section className="border-b border-[#262626] bg-[#0D0D0D]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
              Ready to organize your job search?
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Create a free FresherDock account and launch your first mock interview or resume build.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4FF72] px-4 py-2.5 text-[13px] font-semibold text-[#090909] transition hover:bg-[#c5f55b]"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-[#262626] bg-[#141414] px-4 py-2.5 text-[13px] font-medium text-[#F5F5F5] transition hover:border-[#3A3A3A]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#090909]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#858585] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span>· Career platform for students &amp; freshers</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#about" className="hover:text-[#F5F5F5]">
              About
            </a>
            <a href="mailto:support@fresherdock.in" className="hover:text-[#F5F5F5]">
              Contact
            </a>
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-[#F5F5F5]">
              Privacy Policy
            </a>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-[#F5F5F5]">
              Terms
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
