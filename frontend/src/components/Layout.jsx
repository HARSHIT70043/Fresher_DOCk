import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bookmark,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  User,
  X,
} from 'lucide-react';
import { logoutUser } from '../store/authSlice';
import Logo from './Logo';

const primaryNav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/jobs', label: 'Job Discovery', icon: Briefcase },
  { to: '/interviews', label: 'AI Interview', icon: Mic },
  { to: '/resumes', label: 'Resume Builder', icon: FileText },
  { to: '/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
  { to: '/applications', label: 'Application Tracker', icon: Kanban },
  { to: '/prep', label: 'Interview Preparation', icon: BookOpen },
];

const accountNav = [
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNavLink = ({ to, label, icon: Icon }, isCollapsed) => (
    <NavLink
      key={to}
      to={to}
      onClick={() => setMobileOpen(false)}
      title={isCollapsed ? label : undefined}
      className={({ isActive }) =>
        `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 ${
          isActive
            ? 'bg-[#1A1A1A] text-[#F5F5F5]'
            : 'text-[#858585] hover:bg-[#141414] hover:text-[#F5F5F5]'
        } ${isCollapsed ? 'justify-center' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-4 w-4 shrink-0 transition-colors ${
              isActive ? 'text-[#D4FF72]' : 'text-[#858585] group-hover:text-[#F5F5F5]'
            }`}
          />
          {!isCollapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  );

  const SidebarContent = ({ isCollapsed = false }) => (
    <div className="flex h-full flex-col justify-between border-r border-[#262626] bg-[#0D0D0D]">
      <div>
        <div
          className={`flex h-14 items-center border-b border-[#262626] px-4 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/" className="min-w-0">
            <Logo compact={isCollapsed} />
          </Link>
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="hidden rounded-md p-1 text-[#858585] transition hover:bg-[#1A1A1A] hover:text-[#F5F5F5] lg:inline-flex"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <div className="hidden justify-center border-b border-[#262626] py-2 lg:flex">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="rounded-md p-1 text-[#858585] transition hover:bg-[#1A1A1A] hover:text-[#F5F5F5]"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="px-2.5 py-4">
          {!isCollapsed && (
            <p className="mb-1.5 px-2.5 font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
              Workspace
            </p>
          )}
          <nav className="space-y-0.5">
            {primaryNav.map((item) => renderNavLink(item, isCollapsed))}
          </nav>

          {!isCollapsed && (
            <p className="mb-1.5 mt-6 px-2.5 font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
              Account
            </p>
          )}
          <nav className={`space-y-0.5 ${isCollapsed ? 'mt-4 border-t border-[#262626] pt-3' : ''}`}>
            {accountNav.map((item) => renderNavLink(item, isCollapsed))}
          </nav>
        </div>
      </div>

      {/* Bottom Compact User Profile Section */}
      <div className="border-t border-[#262626] p-3">
        {!isCollapsed ? (
          <div className="space-y-2">
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-lg border border-[#262626] bg-[#141414] px-2.5 py-2 transition hover:border-[#363636]"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#1F1F1F] font-mono text-[11px] font-semibold text-[#D4FF72]">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[#F5F5F5]">
                  {user?.name || 'Candidate'}
                </p>
                <p className="truncate text-[11px] text-[#858585]">
                  {user?.target_role || user?.email}
                </p>
              </div>
            </Link>

            <div className="flex gap-1.5">
              <Link
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-1.5 text-xs font-medium text-[#A1A1AA] transition hover:border-[#363636] hover:text-[#F5F5F5]"
              >
                <Settings className="h-3.5 w-3.5" />
                Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-1.5 text-xs font-medium text-[#A1A1AA] transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Link
              to="/profile"
              title={user?.name || 'Profile'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#262626] bg-[#141414] font-mono text-xs font-semibold text-[#D4FF72]"
            >
              {initials}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-1.5 text-[#858585] hover:bg-[#1A1A1A] hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#090909] text-[#F5F5F5]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent isCollapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3.5 rounded-md p-1 text-[#858585] hover:text-[#F5F5F5]"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent isCollapsed={false} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#262626] bg-[#0D0D0D]/95 px-4 backdrop-blur-sm lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-[#262626] p-1.5 text-[#A1A1AA] hover:text-[#F5F5F5]"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Logo />
          <Link
            to="/profile"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#262626] bg-[#141414] font-mono text-[11px] font-semibold text-[#D4FF72]"
          >
            {initials}
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
