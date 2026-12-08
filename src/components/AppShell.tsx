import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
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
  Users,
  Globe,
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
    logout,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    adminActiveTab,
    setAdminActiveTab,
  } = useCampusVoice();

  const [bellOpen, setBellOpen] = useState(false);
  const [bellPos, setBellPos] = useState<{ top: number; right: number }>({
    top: 72,
    right: 16,
  });
  const bellRef = useRef<HTMLDivElement>(null);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const portalDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBellOpen(false);
  }, [currentPage]);

  useEffect(() => {
    if (!bellOpen) return;

    const updatePosition = () => {
      if (!bellButtonRef.current) return;
      const rect = bellButtonRef.current.getBoundingClientRect();
      const rightOffset =
        window.innerWidth < 640
          ? 16
          : Math.max(16, window.innerWidth - rect.right);
      setBellPos({
        top: rect.bottom + 10,
        right: rightOffset,
      });
    };

    updatePosition();

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        bellRef.current &&
        !bellRef.current.contains(target) &&
        (!portalDropdownRef.current || !portalDropdownRef.current.contains(target))
      ) {
        setBellOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBellOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [bellOpen]);

  if (!currentUser) return null;

  const isAdminOrCoord =
    Boolean(isAdminPortal) ||
    currentUser.role === 'College Admin' ||
    currentUser.role === 'Department Coordinator';

  const defaultTitles: Record<PageRoute, string> = {
    landing: 'CampusVoice Overview',
    auth: 'Institutional Authentication',
    'student-dashboard': 'Student Grievance & Feedback Dashboard',
    'submit-complaint': 'Submit a Campus Complaint',
    'campus-board': 'Public Campus Issue Board',
    'my-complaints': 'My Submitted Complaints & Timeline',
    feedback: 'Campus Service Ratings & Suggestions',
    'admin-dashboard': 'Institutional Analytics & Triage Overview',
    'complaint-management': 'Campus Complaint Triage & Resolution Queue',
    'admin-feedback': 'Campus Service Feedback & Ratings',
    'admin-users': 'Users, Roles & Department Assignments',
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
      id: 'campus-board',
      label: 'Campus Issues',
      shortLabel: 'Issues',
      icon: Globe,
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
  ];

  const adminNavItems: {
    id: string;
    label: string;
    shortLabel: string;
    page: PageRoute;
    tab?: 'analytics' | 'feedback';
    icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] =
    currentUser.dbRole === 'department_coordinator'
      ? [
          {
            id: 'dept-queue',
            label: 'Department Queue',
            shortLabel: 'Queue',
            page: 'complaint-management',
            icon: ClipboardList,
          },
          {
            id: 'dept-feedback',
            label: 'Department Feedback',
            shortLabel: 'Feedback',
            page: 'admin-feedback',
            icon: MessageSquare,
          },
        ]
      : [
          {
            id: 'admin-overview',
            label: 'Overview',
            shortLabel: 'Overview',
            page: 'admin-dashboard',
            icon: BarChart3,
          },
          {
            id: 'admin-queue',
            label: 'Complaint Queue',
            shortLabel: 'Queue',
            page: 'complaint-management',
            icon: ClipboardList,
          },
          {
            id: 'admin-feedback',
            label: 'Campus Feedback',
            shortLabel: 'Feedback',
            page: 'admin-feedback',
            icon: MessageSquare,
          },
          {
            id: 'admin-users',
            label: 'Users & Roles',
            shortLabel: 'Users',
            page: 'admin-users',
            icon: Users,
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
    <div className="min-h-screen bg-transparent text-[#09070F] dark:text-white flex flex-col overflow-x-clip transition-colors duration-200">
      {/* TOP NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/65 dark:bg-[#09070F]/65 backdrop-blur-xl backdrop-saturate-[180%] border-b border-[#E4E2EC]/75 dark:border-white/[0.08]">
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

            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] font-ui text-[11px] font-semibold uppercase tracking-[0.06em] text-[#524F63] dark:text-[#9A96AD]">
              <span>
                {currentUser.dbRole === 'admin'
                  ? 'College Administration'
                  : currentUser.dbRole === 'department_coordinator'
                  ? `Coordinator · ${currentUser.department || 'Unassigned'}`
                  : 'Student Portal'}
              </span>
            </span>
          </div>

          {/* Center: Top Navigation Links (Liquid Glass Capsule) */}
          <nav
            className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-[#09070F]/[0.05] dark:bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-[190%] border border-[#09070F]/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_-6px_rgba(9,7,15,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]"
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
                      className={`relative px-4 py-2 rounded-full flex items-center gap-2 text-[12px] font-ui transition-colors duration-150 whitespace-nowrap ${
                        isActive
                          ? 'text-white font-semibold'
                          : 'font-medium text-[#524F63] hover:text-[#09070F] dark:text-white/70 dark:hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="active-nav-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-[#7C3AED] border border-[#A78BFA]/45 shadow-[0_4px_14px_-2px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.38)]"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span className="relative z-10">{item.label}</span>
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
                      className={`relative px-4 py-2 rounded-full flex items-center gap-2 text-[12px] font-ui transition-colors duration-150 whitespace-nowrap ${
                        isActive
                          ? 'text-white font-semibold'
                          : 'font-medium text-[#524F63] hover:text-[#09070F] dark:text-white/70 dark:hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="active-nav-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-[#7C3AED] border border-[#A78BFA]/45 shadow-[0_4px_14px_-2px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.38)]"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
          </nav>

          {/* Right: Hairline Separator, Theme Toggle, Notification Bell, Primary CTA & User Sign Out */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0" ref={bellRef}>
            <span
              aria-hidden="true"
              className="hidden lg:block w-[1px] h-5 bg-[#09070F]/10 dark:bg-white/15 mx-1.5"
            />

            {/* Liquid Glass Utility Capsule */}
            <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-[#09070F]/[0.05] dark:bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-[190%] border border-[#09070F]/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_-6px_rgba(9,7,15,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]">
              {/* Circular Sun/Moon Theme Toggle Button */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light and Dark Mode"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#09070F]/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] backdrop-blur-md text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 transition-transform duration-300 rotate-0" strokeWidth={1.5} />
                ) : (
                  <Moon className="w-4 h-4 transition-transform duration-300 rotate-0" strokeWidth={1.5} />
                )}
              </button>

              {/* Live Notification Bell with Unread Counter Badge */}
              <div className="relative">
                <button
                  ref={bellButtonRef}
                  type="button"
                  onClick={() => setBellOpen((prev) => !prev)}
                  aria-label={`${unreadCount} unread notifications`}
                  className="relative inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#09070F]/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] backdrop-blur-md text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors duration-150"
                >
                  <Bell className="w-4 h-4" strokeWidth={1.5} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification Bell Dropdown Panel via Portal */}
                {bellOpen &&
                  createPortal(
                    <div
                      ref={portalDropdownRef}
                      role="region"
                      aria-label="Notifications"
                      style={{
                        position: 'fixed',
                        top: `${bellPos.top}px`,
                        right: `${bellPos.right}px`,
                      }}
                      className="w-[calc(100vw-32px)] max-w-[360px] glass-overlay rounded-xl z-50 overflow-hidden animate-fadeIn origin-top-right"
                    >
                      <div className="px-4 py-3 border-b border-[#E4E2EC] dark:border-white/[0.10] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#09070F] dark:text-white">
                            Notifications
                          </span>
                          <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#A78BFA]">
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
                      <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E4E2EC] dark:divide-white/[0.08]">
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
                              className={`w-full text-left p-3.5 transition-colors flex flex-col gap-1 hover:bg-[#F7F6FA] dark:hover:bg-white/[0.04] ${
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
                    </div>,
                    document.body
                  )}
              </div>

            {/* Primary Header CTA (Student / Faculty only) */}
            {!isAdminOrCoord && (
              <button
                type="button"
                onClick={() => navigate('submit-complaint')}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 sm:px-4 rounded-full bg-[#09070F] dark:bg-white text-white dark:text-[#09070F] text-[12px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 shadow-[0_4px_12px_-2px_rgba(9,7,15,0.2)]"
              >
                <span>+ Raise Complaint</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            )}

            {/* User Sign Out Button */}
            <button
              type="button"
              onClick={logout}
              title={`Signed in as ${currentUser.name} (${currentUser.role}) — Click to Sign Out`}
              aria-label="Sign Out"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#09070F]/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] backdrop-blur-md text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white hover:border-[#7C3AED] transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
            </div>
          </div>
        </div>

        {/* Sub-Header Bar with Page Kicker, Page Title & Active User Badge */}
        <div className="relative z-20 border-t border-[#E4E2EC]/70 dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.02] backdrop-blur-md">
          <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {resolvedKicker && (
                <>
                  <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#7C3AED] dark:text-[#A78BFA] tabular-nums">
                    {resolvedKicker}
                  </span>
                  <span className="text-[#E4E2EC] dark:text-[#262236]">/</span>
                </>
              )}
              <h1 className="font-display text-[15px] lg:text-[16px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white truncate">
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
                <span>Institutional Privacy Controls</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN PAGE CONTENT */}
      <main
        key={currentPage}
        className="flex-1 min-w-0 px-4 py-5 pb-24 lg:px-8 lg:py-8 lg:pb-10 max-w-[1440px] w-full mx-auto animate-pageEnter"
      >
        {children}
      </main>

      {/* DESKTOP FOOTER */}
      <footer className="hidden lg:flex items-center justify-between px-8 py-4 border-t border-[#E4E2EC] dark:border-[#262236] text-[12px] text-[#524F63] dark:text-[#9A96AD] max-w-[1440px] w-full mx-auto">
        <span className="tabular-nums font-medium text-[#09070F] dark:text-white">
          CampusVoice // Grievance &amp; Feedback Portal
        </span>
        <span>
          Role: {currentUser.role}
          {currentUser.department ? ` (${currentUser.department})` : ''}
        </span>
      </footer>

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR (< 1024px, 44px minimum tap targets) */}
      <nav
        aria-label="Mobile bottom navigation"
        className={`lg:hidden fixed bottom-2 inset-x-3 z-40 glass-overlay rounded-full px-2 py-1.5 grid gap-1 ${
          !isAdminOrCoord
            ? 'grid-cols-5'
            : currentUser.dbRole === 'department_coordinator'
            ? 'grid-cols-2'
            : 'grid-cols-4'
        }`}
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
