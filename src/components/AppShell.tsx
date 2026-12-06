import React, { useState, useRef, useEffect } from 'react';
import {
  Sun,
  Moon,
  Bell,
  LayoutDashboard,
  PlusCircle,
  FileText,
  MessageSquare,
  BarChart3,
  ClipboardList,
  Shield,
  LogOut,
  CheckCheck,
  ArrowUpRight,
  UserCheck,
  User,
} from 'lucide-react';
import { useCampusVoice, PageRoute } from '../context/CampusVoiceContext';
import { CampusVoiceLogo } from './CampusVoiceLogo';

interface AppShellProps {
  pageTitle?: string;
  pageKicker?: string;
  portalLabel?: string;
  rightSubtext?: string;
  isAdminPortal?: boolean;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  pageTitle,
  pageKicker,
  portalLabel,
  rightSubtext,
  isAdminPortal,
  children,
}) => {
  const {
    theme,
    toggleTheme,
    currentPage,
    navigate,
    currentUser,
    loginWithRole,
    logout,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    adminActiveTab,
    setAdminActiveTab,
  } = useCampusVoice();

  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isAdminOrCoord =
    Boolean(isAdminPortal) ||
    currentUser.role === 'College Admin' ||
    currentUser.role === 'Department Coordinator';

  const defaultTitles: Record<PageRoute, string> = {
    landing: 'CampusVoice Overview',
    auth: 'Institutional Authentication',
    'student-dashboard': 'Student Grievance & Feedback Dashboard',
    'submit-complaint': 'Submit a Campus Complaint',
    'my-complaints': 'My Submitted Complaints & Live Timeline',
    feedback: 'Campus Service Ratings & Suggestions',
    'admin-dashboard': 'Institutional Analytics & Triage Overview',
    'complaint-management': 'Campus Complaint Triage & Resolution Queue',
    profile: 'User Profile & Account Governance',
  };

  const resolvedTitle = pageTitle || defaultTitles[currentPage] || 'CampusVoice Workspace';
  const resolvedKicker =
    pageKicker ||
    portalLabel ||
    (isAdminOrCoord ? 'ADMINISTRATION & TRIAGE WORKSPACE' : 'STUDENT & STAFF PORTAL');

  const studentNavItems: {
    id: PageRoute;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    {
      id: 'student-dashboard',
      label: 'Dashboard',
      shortLabel: 'Home',
      icon: LayoutDashboard,
    },
    {
      id: 'submit-complaint',
      label: 'Submit Complaint',
      shortLabel: 'Submit +',
      icon: PlusCircle,
    },
    {
      id: 'my-complaints',
      label: 'My Complaints',
      shortLabel: 'Tickets',
      icon: FileText,
    },
    {
      id: 'feedback',
      label: 'Feedback',
      shortLabel: 'Feedback',
      icon: MessageSquare,
    },
    {
      id: 'profile',
      label: 'Profile',
      shortLabel: 'Profile',
      icon: User,
    },
  ];

  const adminNavItems: {
    id: string;
    label: string;
    shortLabel: string;
    page: PageRoute;
    tab?: 'analytics' | 'feedback';
    icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    {
      id: 'admin-analytics',
      label: 'Analytics Overview',
      shortLabel: 'Analytics',
      page: 'admin-dashboard',
      tab: 'analytics',
      icon: BarChart3,
    },
    {
      id: 'all-complaints',
      label:
        currentUser.role === 'Department Coordinator'
          ? 'Department Queue'
          : 'All Complaints',
      shortLabel: 'Triage',
      page: 'complaint-management',
      icon: ClipboardList,
    },
    {
      id: 'admin-feedback',
      label: 'Student Feedback',
      shortLabel: 'Feedback',
      page: 'admin-dashboard',
      tab: 'feedback',
      icon: MessageSquare,
    },
    {
      id: 'student-view',
      label: 'Student Portal',
      shortLabel: 'Student',
      page: 'student-dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'user-profile',
      label: 'Profile',
      shortLabel: 'Profile',
      page: 'profile',
      icon: User,
    },
  ];

  const handleNotificationClick = (notif: { id: string; ticketId: string }) => {
    markNotificationRead(notif.id);
    setBellOpen(false);
    if (notif.ticketId && notif.ticketId.startsWith('CV-')) {
      if (isAdminOrCoord) {
        navigate('complaint-management', notif.ticketId);
      } else {
        navigate('my-complaints', notif.ticketId);
      }
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#09070F] text-[#09070F] dark:text-white flex flex-col overflow-x-hidden transition-colors duration-150">
      {/* TOP NAVBAR (Moved from left sidebar to top header) */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#13111C] border-b border-[#E4E2EC] dark:border-[#262236]">
        <div className="max-w-[1440px] w-full mx-auto h-16 px-4 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand Lockup + Role Context Pill */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="flex items-center focus:outline-none"
              aria-label="CampusVoice Home"
            >
              <CampusVoiceLogo />
            </button>

            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#524F63] dark:text-[#9A96AD]">
              <span>{isAdminOrCoord ? 'Admin Workspace' : 'Student Portal'}</span>
              {currentUser.role === 'Department Coordinator' && currentUser.department && (
                <span className="text-[#7C3AED] dark:text-[#A78BFA]">
                  • {currentUser.department}
                </span>
              )}
            </span>
          </div>

          {/* Center: Top Navigation Links */}
          <nav
            className="hidden lg:flex items-center gap-1 bg-[#F7F6FA] dark:bg-[#09070F] p-1 rounded-full border border-[#E4E2EC] dark:border-[#262236]"
            aria-label="Primary Top Navigation"
          >
            {!isAdminOrCoord
              ? studentNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`h-8 px-3.5 rounded-full flex items-center gap-2 text-[12px] font-medium transition-colors duration-150 whitespace-nowrap ${
                        isActive
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              : adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    currentPage === item.page &&
                    (!item.tab || adminActiveTab === item.tab);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.tab) setAdminActiveTab(item.tab);
                        navigate(item.page);
                      }}
                      className={`h-8 px-3.5 rounded-full flex items-center gap-2 text-[12px] font-medium transition-colors duration-150 whitespace-nowrap ${
                        isActive
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
          </nav>

          {/* Right: RBAC Switcher, Theme Toggle, Notification Bell, Primary CTA & User Sign Out */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0" ref={bellRef}>
            {/* Desktop RBAC Role Switcher Pills */}
            <div
              className="hidden md:flex items-center border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] p-0.5 rounded-full"
              aria-label="RBAC Role Switcher"
            >
              <button
                type="button"
                onClick={() => loginWithRole('student')}
                className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                  currentUser.role === 'Student'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => loginWithRole('coordinator')}
                className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                  currentUser.role === 'Department Coordinator'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                }`}
              >
                Coordinator
              </button>
              <button
                type="button"
                onClick={() => loginWithRole('admin')}
                className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                  currentUser.role === 'College Admin'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                }`}
              >
                Admin
              </button>
            </div>

            {/* Mobile compact role switch pill */}
            <button
              type="button"
              onClick={() =>
                loginWithRole(
                  currentUser.role === 'Student'
                    ? 'admin'
                    : currentUser.role === 'College Admin'
                    ? 'coordinator'
                    : 'student'
                )
              }
              className="md:hidden h-8 px-2.5 border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] text-[11px] font-medium text-[#09070F] dark:text-white whitespace-nowrap"
              title="Tap to cycle Demo Role"
            >
              {currentUser.role === 'Department Coordinator'
                ? 'Coord'
                : currentUser.role === 'College Admin'
                ? 'Admin'
                : 'Student'}{' '}
              ↻
            </button>

            {/* Circular Sun/Moon Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light and Dark Mode"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            {/* Live Notification Bell with Unread Counter Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-label={`${unreadCount} unread notifications`}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors duration-150"
              >
                <Bell className="w-4 h-4" strokeWidth={1.5} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Bell Dropdown Panel */}
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-[320px] sm:w-[360px] bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] z-50">
                  <div className="px-4 py-3 border-b border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#09070F] dark:text-white">
                        Notifications
                      </span>
                      <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#A78BFA]">
                        {unreadCount} unread
                      </span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7C3AED] dark:text-[#A78BFA] hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E4E2EC] dark:divide-[#262236]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationClick(notif)}
                          className={`w-full text-left p-3.5 transition-colors flex flex-col gap-1 hover:bg-[#F7F6FA] dark:hover:bg-[#09070F] ${
                            !notif.isRead ? 'bg-[#7C3AED]/5' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#09070F] dark:text-white">
                              {notif.title}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[#524F63] dark:text-[#9A96AD] shrink-0">
                              {notif.timestamp}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#524F63] dark:text-[#9A96AD] leading-relaxed">
                            {notif.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Primary Header CTA */}
            {!isAdminOrCoord ? (
              <button
                type="button"
                onClick={() => navigate('submit-complaint')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-full bg-[#09070F] dark:bg-white text-white dark:text-[#09070F] text-[12px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>+ Raise Complaint</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('complaint-management')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[12px] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>Triage Queue</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            )}

            {/* User Sign Out Button */}
            <button
              type="button"
              onClick={logout}
              title={`Signed in as ${currentUser.name} (${currentUser.role}) — Click to Sign Out`}
              aria-label="Sign Out"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white hover:border-[#7C3AED] transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Sub-Header Bar with Page Kicker, Page Title & Active User Badge */}
        <div className="border-t border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F]/60">
          <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {resolvedKicker && (
                <>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7C3AED] dark:text-[#A78BFA] tabular-nums">
                    {resolvedKicker}
                  </span>
                  <span className="text-[#E4E2EC] dark:text-[#262236]">/</span>
                </>
              )}
              <h1 className="text-[15px] lg:text-[16px] font-bold tracking-[-0.02em] text-[#09070F] dark:text-white truncate">
                {resolvedTitle}
              </h1>
            </div>

            <div className="hidden sm:flex items-center gap-4 text-[12px] text-[#524F63] dark:text-[#9A96AD]">
              {rightSubtext && (
                <span className="hidden xl:inline text-[11px] font-mono text-[#524F63] dark:text-[#9A96AD]">
                  {rightSubtext}
                </span>
              )}
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="flex items-center gap-1.5 hover:text-[#7C3AED] dark:hover:text-[#A78BFA] transition-colors"
                title="Open User Profile & Account Settings"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" strokeWidth={1.5} />
                <span className="font-semibold text-[#09070F] dark:text-white hover:underline">
                  {currentUser.name}
                </span>
                <span>• {currentUser.role}</span>
              </button>
              <div className="hidden md:flex items-center gap-1.5 text-[11px]">
                <Shield className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" strokeWidth={1.5} />
                <span>PostgreSQL RLS Masking Active</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN PAGE CONTENT */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
        {children}
      </main>

      {/* DESKTOP FOOTER */}
      <footer className="hidden lg:flex items-center justify-between px-8 py-4 border-t border-[#E4E2EC] dark:border-[#262236] text-[12px] text-[#524F63] dark:text-[#9A96AD] max-w-[1440px] w-full mx-auto">
        <span className="tabular-nums font-medium text-[#09070F] dark:text-white">
          V0 / 2026 // CampusVoice
        </span>
        <span>
          Role: {currentUser.role}
          {currentUser.department ? ` (${currentUser.department})` : ''}
        </span>
      </footer>

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR (< 1024px, 44px minimum tap targets) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-[#13111C] border-t border-[#E4E2EC] dark:border-[#262236] px-2 py-1 grid grid-cols-5 gap-1"
      >
        {!isAdminOrCoord
          ? studentNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'text-[#7C3AED] dark:text-[#A78BFA] font-semibold'
                      : 'text-[#524F63] dark:text-[#9A96AD]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })
          : adminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentPage === item.page &&
                (!item.tab || adminActiveTab === item.tab);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.tab) setAdminActiveTab(item.tab);
                    navigate(item.page);
                  }}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'text-[#7C3AED] dark:text-[#A78BFA] font-semibold'
                      : 'text-[#524F63] dark:text-[#9A96AD]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
      </nav>
    </div>
  );
};
