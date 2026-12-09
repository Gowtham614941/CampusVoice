import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { campusVoiceApi } from '../services/campusVoiceApi.js';
import { supabase } from '../services/supabaseClient.js';
import { getFriendlyErrorMessage } from '../utils/errorMessages.js';

export type PageRoute =
  | 'landing'
  | 'auth'
  | 'student-dashboard'
  | 'submit-complaint'
  | 'campus-board'
  | 'my-complaints'
  | 'feedback'
  | 'admin-dashboard'
  | 'complaint-management'
  | 'admin-feedback'
  | 'admin-users'
  | 'profile';

export type DbRole = 'student' | 'faculty_staff' | 'department_coordinator' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  dbRole: DbRole;
  role: 'Student' | 'Faculty/Staff' | 'Department Coordinator' | 'College Admin';
  department: string | null;
  meta: string;
  emailAlertsEnabled?: boolean;
}

export interface ComplaintComment {
  id: string;
  complaintId: string;
  senderRole: string;
  senderLabel: string;
  message: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface TimelineEntry {
  stage: string;
  timestamp: string;
  actor: string;
  note: string;
}

export interface Complaint {
  id: string;
  ticketId: string;
  userId: string;
  isOwnComplaint: boolean;
  submitterName: string;
  submitterEmail: string;
  submitterRole: string;
  isAnonymous: boolean;
  isPublic?: boolean;
  upvotesCount?: number;
  userHasUpvoted?: boolean;
  targetResolutionAt?: string | null;
  targetNote?: string;
  title: string;
  category: string;
  location: string;
  urgency: 'Low' | 'Medium' | 'High';
  description: string;
  photoUrl?: string;
  assignedDepartment: string;
  status:
    | 'Submitted'
    | 'In Review'
    | 'Assigned'
    | 'In Progress'
    | 'Resolved'
    | 'Closed'
    | 'Reopened';
  resolutionNote: string;
  reopenReason: string;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEntry[];
}

export interface FeedbackItem {
  id: string;
  userId: string;
  submitterName: string;
  service: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  ticketId: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

const ROUTE_TO_PATH: Record<PageRoute, string> = {
  landing: '/',
  auth: '/auth',
  'student-dashboard': '/dashboard',
  'submit-complaint': '/submit-complaint',
  'campus-board': '/campus-board',
  'my-complaints': '/my-complaints',
  feedback: '/feedback',
  'admin-dashboard': '/admin',
  'complaint-management': '/admin/complaints',
  'admin-feedback': '/admin/feedback',
  'admin-users': '/admin/users',
  profile: '/profile',
};

const PATH_TO_ROUTE: Record<string, PageRoute> = {
  '/': 'landing',
  '/auth': 'auth',
  '/dashboard': 'student-dashboard',
  '/submit-complaint': 'submit-complaint',
  '/campus-board': 'campus-board',
  '/my-complaints': 'my-complaints',
  '/feedback': 'feedback',
  '/admin': 'admin-dashboard',
  '/admin/complaints': 'complaint-management',
  '/admin/feedback': 'admin-feedback',
  '/admin/users': 'admin-users',
  '/complaint-management': 'complaint-management',
  '/profile': 'profile',
};

function getInitialRoute(): PageRoute {
  const path = window.location.pathname;
  return PATH_TO_ROUTE[path] || 'landing';
}

interface CampusVoiceContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentPage: PageRoute;
  navigate: (page: PageRoute, ticketId?: string) => void;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  adminActiveTab: 'overview' | 'complaints' | 'analytics' | 'feedback';
  setAdminActiveTab: (
    tab: 'overview' | 'complaints' | 'analytics' | 'feedback'
  ) => void;
  currentUser: UserProfile | null;
  isAuthLoading: boolean;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'faculty_staff';
    meta?: string;
  }) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  complaints: Complaint[];
  visibleComplaints: Complaint[];
  myComplaints: Complaint[];
  publicComplaints: Complaint[];
  feedbackList: FeedbackItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  isLoadingData: boolean;
  dbError: string | null;
  setDbError: (err: string | null) => void;
  refreshFromSupabase: () => Promise<void>;
  uploadAttachment: (file: File) => Promise<string>;
  createComplaint: (payload: {
    title: string;
    location: string;
    urgency: 'Low' | 'Medium' | 'High';
    description: string;
    isAnonymous: boolean;
    isPublic?: boolean;
    photoUrl?: string;
  }) => Promise<{ ticketId: string; category: string } | null>;
  toggleUpvote: (complaintId: string) => Promise<void>;
  fetchTicketComments: (complaintId: string) => Promise<ComplaintComment[]>;
  postTicketComment: (payload: {
    complaintId: string;
    ticketId: string;
    title: string;
    message: string;
    attachmentUrl?: string;
    isAnonymous: boolean;
  }) => Promise<ComplaintComment | null>;
  updateComplaintByAdmin: (
    ticketId: string,
    updates: {
      status: Complaint['status'];
      assignedDepartment?: string;
      resolutionNote?: string;
      targetResolutionAt?: string | null;
      targetNote?: string;
    }
  ) => Promise<void>;
  updateComplaint: (
    ticketId: string,
    updates: {
      title: string;
      location: string;
      urgency: 'Low' | 'Medium' | 'High';
      description: string;
      photoUrl?: string | null;
    }
  ) => Promise<boolean>;
  deleteComplaint: (ticketId: string) => Promise<boolean>;
  verifyAndCloseComplaint: (ticketId: string) => Promise<void>;
  verifyAndCloseTicket: (ticketId: string) => Promise<void>;
  reopenComplaint: (ticketId: string, reason: string) => Promise<void>;
  reopenTicket: (ticketId: string, reason: string) => Promise<void>;
  submitFeedback: (payload: {
    service: string;
    rating: number;
    comment: string;
  }) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const CampusVoiceContext = createContext<CampusVoiceContextType | undefined>(undefined);

export const CampusVoiceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('campusvoice-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [currentPage, setCurrentPage] = useState<PageRoute>(getInitialRoute);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [adminActiveTab, setAdminActiveTab] = useState<
    'overview' | 'complaints' | 'analytics' | 'feedback'
  >('overview');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('campusvoice-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const navigate = useCallback((page: PageRoute, ticketId?: string) => {
    setCurrentPage(page);
    if (ticketId !== undefined) {
      setSelectedTicketId(ticketId);
    }
    const targetPath = ROUTE_TO_PATH[page] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo(0, 0);
  }, []);

  const routeByRole = useCallback(
    (profile: UserProfile) => {
      if (profile.dbRole === 'admin') {
        navigate('admin-dashboard');
      } else if (profile.dbRole === 'department_coordinator') {
        navigate('complaint-management');
      } else {
        navigate('student-dashboard');
      }
    },
    [navigate]
  );

  const refreshFromSupabase = useCallback(async () => {
    if (!currentUser) return;
    setIsLoadingData(true);
    setDbError(null);
    try {
      const [cData, fData, nData] = await Promise.all([
        campusVoiceApi.fetchComplaints(currentUser.id),
        campusVoiceApi.fetchFeedback(),
        campusVoiceApi.fetchNotifications(currentUser.id),
      ]);
      setComplaints(cData);
      setFeedbackList(fData);
      setNotifications(nData);
    } catch (err: unknown) {
      setDbError(getFriendlyErrorMessage(err, 'load_data'));
    } finally {
      setIsLoadingData(false);
    }
  }, [currentUser]);

  // Listen to Supabase Auth state changes
  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      setIsAuthLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          const profile = (await campusVoiceApi.fetchProfile(
            session.user.id
          )) as UserProfile;
          if (mounted) setCurrentUser(profile);
        } else if (mounted) {
          setCurrentUser(null);
        }
      } catch {
        if (mounted) setCurrentUser(null);
      } finally {
        if (mounted) setIsAuthLoading(false);
      }
    };

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT' || !session?.user) {
          setCurrentUser(null);
          setComplaints([]);
          setFeedbackList([]);
          setNotifications([]);
          setIsAuthLoading(false);
          return;
        }

        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          try {
            const profile = (await campusVoiceApi.fetchProfile(
              session.user.id
            )) as UserProfile;
            if (mounted) setCurrentUser(profile);
          } catch {
            // profile might still be creating via trigger
          } finally {
            if (mounted) setIsAuthLoading(false);
          }
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      refreshFromSupabase();
    }
  }, [currentUser, refreshFromSupabase]);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { error: getFriendlyErrorMessage(error, 'general') };
    }
    if (data.user) {
      try {
        const profile = (await campusVoiceApi.fetchProfile(
          data.user.id
        )) as UserProfile;
        setCurrentUser(profile);
        routeByRole(profile);
        showToast(`Signed in as ${profile.name}`);
      } catch (err: unknown) {
        return { error: getFriendlyErrorMessage(err, 'profile') };
      }
    }
    return { error: null };
  };

  const signUp = async (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'faculty_staff';
    meta?: string;
  }) => {
    const safeRole = payload.role === 'faculty_staff' ? 'faculty_staff' : 'student';
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName,
          role: safeRole,
          meta: payload.meta || (safeRole === 'faculty_staff' ? 'Faculty / Staff' : 'Student'),
        },
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      await campusVoiceApi.createStudentFacultyAccount({
        id: data.user.id,
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
        role: safeRole,
        rollOrStaffId:
          payload.meta ||
          (safeRole === 'faculty_staff' ? 'Faculty / Staff' : 'Student'),
      });
    }

    if (data.user && data.session) {
      try {
        const profile = (await campusVoiceApi.fetchProfile(
          data.user.id
        )) as UserProfile;
        setCurrentUser(profile);
        routeByRole(profile);
        showToast(`Welcome to CampusVoice, ${profile.name}!`);
      } catch {
        // fallback if trigger is slightly delayed
      }
      return { error: null, needsConfirmation: false };
    }

    return { error: null, needsConfirmation: true };
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    if (error) return { error: getFriendlyErrorMessage(error, 'general') };
    return { error: null };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setComplaints([]);
    setFeedbackList([]);
    setNotifications([]);
    navigate('landing');
    showToast('Signed out.');
  };

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return false;
    try {
      await campusVoiceApi.updateProfile(
        currentUser.id,
        updates,
        currentUser.dbRole
      );
      setCurrentUser((prev) => (prev ? { ...prev, ...updates } : null));
      showToast('Profile updated.');
      return true;
    } catch (err: unknown) {
      setDbError(getFriendlyErrorMessage(err, 'profile'));
      return false;
    }
  };

  const uploadAttachment = async (file: File) => {
    return campusVoiceApi.uploadComplaintAttachment(file);
  };

  const createComplaint = async (payload: {
    title: string;
    location: string;
    urgency: 'Low' | 'Medium' | 'High';
    description: string;
    isAnonymous: boolean;
    isPublic?: boolean;
    photoUrl?: string;
  }) => {
    if (!currentUser) return null;
    try {
      const result = await campusVoiceApi.createComplaint(payload, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${result.ticketId} submitted.`);
      return result;
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, 'submit_complaint');
      setDbError(msg);
      showToast(msg);
      return null;
    }
  };

  const toggleUpvote = async (complaintId: string) => {
    if (!currentUser) return;
    const target = complaints.find((c) => c.id === complaintId);
    if (!target) return;
    const currentlyUpvoted = Boolean(target.userHasUpvoted);
    // Optimistic update
    setComplaints((prev) =>
      prev.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              userHasUpvoted: !currentlyUpvoted,
              upvotesCount: Math.max(
                0,
                (c.upvotesCount || 0) + (currentlyUpvoted ? -1 : 1)
              ),
            }
          : c
      )
    );
    try {
      await campusVoiceApi.toggleUpvote(
        complaintId,
        currentUser.id,
        currentlyUpvoted
      );
    } catch (err: unknown) {
      // Revert on failure
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                userHasUpvoted: currentlyUpvoted,
                upvotesCount: target.upvotesCount || 0,
              }
            : c
        )
      );
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    }
  };

  const fetchTicketComments = useCallback(async (complaintId: string) => {
    try {
      return (await campusVoiceApi.fetchComments(complaintId)) as ComplaintComment[];
    } catch {
      return [];
    }
  }, []);

  const postTicketComment = async (payload: {
    complaintId: string;
    ticketId: string;
    title: string;
    message: string;
    attachmentUrl?: string;
    isAnonymous: boolean;
  }): Promise<ComplaintComment | null> => {
    if (!currentUser) return null;
    try {
      const comment = (await campusVoiceApi.createComment({
        ...payload,
        attachmentUrl: payload.attachmentUrl,
        user: currentUser,
      })) as ComplaintComment;
      return comment;
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
      return null;
    }
  };

  const updateComplaintByAdmin = async (
    ticketId: string,
    updates: {
      status: Complaint['status'];
      assignedDepartment?: string;
      resolutionNote?: string;
      targetResolutionAt?: string | null;
      targetNote?: string;
    }
  ) => {
    if (!currentUser) return;
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.updateComplaintByAdmin(
        target.id,
        ticketId,
        { ...updates, title: target.title },
        currentUser
      );
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} updated to ${updates.status}.`);
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, 'update_status');
      setDbError(msg);
      showToast(msg);
    }
  };

  const updateComplaint = async (
    ticketId: string,
    updates: {
      title: string;
      location: string;
      urgency: 'Low' | 'Medium' | 'High';
      description: string;
      photoUrl?: string | null;
    }
  ): Promise<boolean> => {
    if (!currentUser) return false;
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return false;
    try {
      if (target.photoUrl && updates.photoUrl !== undefined && updates.photoUrl !== target.photoUrl) {
        await campusVoiceApi.deleteComplaintAttachment(target.photoUrl);
      }
      await campusVoiceApi.updateComplaint(
        target.id,
        {
          ...updates,
          currentStatus: target.status,
          isAnonymous: target.isAnonymous,
        },
        currentUser
      );
      await refreshFromSupabase();
      showToast('Complaint updated');
      return true;
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, 'update_status');
      setDbError(msg);
      showToast(msg);
      return false;
    }
  };

  const deleteComplaint = async (ticketId: string): Promise<boolean> => {
    if (!currentUser) return false;
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return false;
    try {
      await campusVoiceApi.deleteComplaint(target.id, ticketId, target.photoUrl);
      setComplaints((prev) => prev.filter((c) => c.ticketId !== ticketId));
      setNotifications((prev) => prev.filter((n) => n.ticketId !== ticketId));
      showToast('Complaint deleted');
      return true;
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, 'update_status');
      setDbError(msg);
      showToast(msg);
      return false;
    }
  };

  const verifyAndCloseComplaint = async (ticketId: string) => {
    if (!currentUser) return;
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.verifyAndCloseComplaint(target.id, ticketId, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} verified and closed.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to close ticket.';
      setDbError(msg);
      showToast(msg);
    }
  };

  const reopenComplaint = async (ticketId: string, reason: string) => {
    if (!currentUser) return;
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.reopenComplaint(target.id, ticketId, reason, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} reopened.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reopen ticket.';
      setDbError(msg);
      showToast(msg);
    }
  };

  const submitFeedback = async (payload: {
    service: string;
    rating: number;
    comment: string;
  }): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      await campusVoiceApi.createFeedback(payload, currentUser);
      await refreshFromSupabase();
      showToast('Thank you! Your feedback has been recorded.');
      return true;
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, 'feedback');
      setDbError(msg);
      showToast(msg);
      return false;
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await campusVoiceApi.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      await campusVoiceApi.markAllNotificationsRead(currentUser.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const visibleComplaints = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.dbRole === 'department_coordinator') {
      if (!currentUser.department) return [];
      const allowedStatuses = new Set([
        'Assigned',
        'In Progress',
        'Resolved',
        'Reopened',
        'Closed',
      ]);
      return complaints.filter(
        (c) =>
          c.assignedDepartment === currentUser.department &&
          allowedStatuses.has(c.status)
      );
    }
    return complaints;
  }, [complaints, currentUser]);

  const myComplaints = React.useMemo(() => {
    return complaints.filter((c) => c.isOwnComplaint);
  }, [complaints]);

  const publicComplaints = React.useMemo(() => {
    return complaints.filter((c) => c.isPublic && c.status !== 'Closed');
  }, [complaints]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <CampusVoiceContext.Provider
      value={{
        theme,
        toggleTheme,
        currentPage,
        navigate,
        selectedTicketId,
        setSelectedTicketId,
        adminActiveTab,
        setAdminActiveTab,
        currentUser,
        isAuthLoading,
        updateUserProfile,
        signIn,
        signUp,
        resetPassword,
        logout,
        complaints,
        visibleComplaints,
        myComplaints,
        publicComplaints,
        feedbackList,
        notifications,
        unreadCount,
        isLoadingData,
        dbError,
        setDbError,
        refreshFromSupabase,
        uploadAttachment,
        createComplaint,
        toggleUpvote,
        fetchTicketComments,
        postTicketComment,
        updateComplaintByAdmin,
        updateComplaint,
        deleteComplaint,
        verifyAndCloseComplaint,
        verifyAndCloseTicket: verifyAndCloseComplaint,
        reopenComplaint,
        reopenTicket: reopenComplaint,
        submitFeedback,
        markNotificationRead,
        markAllNotificationsRead,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </CampusVoiceContext.Provider>
  );
};

export const useCampusVoice = () => {
  const ctx = useContext(CampusVoiceContext);
  if (!ctx) {
    throw new Error('useCampusVoice must be used within CampusVoiceProvider');
  }
  return ctx;
};
