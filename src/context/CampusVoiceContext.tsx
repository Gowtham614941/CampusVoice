import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  campusVoiceApi,
  DEMO_USERS,
  applyRlsIdentityMask,
} from '../services/campusVoiceApi.js';
import { supabase } from '../services/supabaseClient.js';

export type PageRoute =
  | 'landing'
  | 'auth'
  | 'student-dashboard'
  | 'submit-complaint'
  | 'my-complaints'
  | 'feedback'
  | 'admin-dashboard'
  | 'complaint-management'
  | 'profile';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'Student' | 'Faculty/Staff' | 'Department Coordinator' | 'College Admin';
  department: string | null;
  meta: string;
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
  submitterName: string;
  submitterEmail: string;
  submitterRole: string;
  isAnonymous: boolean;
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

interface CampusVoiceContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentPage: PageRoute;
  navigate: (page: PageRoute, ticketId?: string) => void;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  currentUser: UserProfile;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  loginWithRole: (
    roleKey: 'student' | 'staff' | 'coordinator' | 'admin',
    customEmail?: string,
    customName?: string,
    customUuid?: string
  ) => void;
  logout: () => void;
  complaints: Complaint[];
  visibleComplaints: Complaint[];
  myComplaints: Complaint[];
  feedbackList: FeedbackItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  isLoadingData: boolean;
  dbError: string | null;
  setDbError: (err: string | null) => void;
  refreshFromSupabase: () => Promise<void>;
  createComplaint: (payload: {
    title: string;
    category: string;
    location: string;
    urgency: 'Low' | 'Medium' | 'High';
    description: string;
    isAnonymous: boolean;
    photoUrl?: string;
  }) => Promise<string | null>;
  updateComplaintByAdmin: (
    ticketId: string,
    updates: {
      assignedDepartment?: string;
      status?: Complaint['status'];
      resolutionNote?: string;
    }
  ) => Promise<void>;
  verifyAndCloseTicket: (ticketId: string) => Promise<void>;
  reopenTicket: (ticketId: string, reason: string) => Promise<void>;
  submitFeedback: (payload: {
    service: string;
    rating: number;
    comment: string;
  }) => Promise<boolean>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  adminActiveTab: 'analytics' | 'feedback';
  setAdminActiveTab: (tab: 'analytics' | 'feedback') => void;
}

const CampusVoiceContext = createContext<CampusVoiceContextType | undefined>(undefined);

export const CampusVoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('cv-swiss-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [currentPage, setCurrentPage] = useState<PageRoute>('landing');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile>(
    DEMO_USERS.student as UserProfile
  );

  // 100% Live PostgreSQL state (zero hardcoded sample data)
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [adminActiveTab, setAdminActiveTab] = useState<'analytics' | 'feedback'>('analytics');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cv-swiss-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  const refreshFromSupabase = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [dbComplaints, dbFeedback, dbNotifs] = await Promise.all([
        campusVoiceApi.fetchComplaints(),
        campusVoiceApi.fetchFeedbackList(),
        campusVoiceApi.fetchNotifications(),
      ]);
      setComplaints(dbComplaints as Complaint[]);
      setFeedbackList(dbFeedback as FeedbackItem[]);
      setNotifications(dbNotifs as NotificationItem[]);
      if (dbComplaints.length > 0 && !selectedTicketId) {
        setSelectedTicketId(dbComplaints[0].ticketId);
      }
      setDbError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database connection error';
      setDbError(msg);
    } finally {
      setIsLoadingData(false);
    }
  }, [selectedTicketId]);

  useEffect(() => {
    refreshFromSupabase();

    // Check active Supabase Auth session
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        const metaRole =
          (user.user_metadata?.role as UserProfile['role']) || 'Student';
        setCurrentUser({
          id: user.id,
          name:
            user.user_metadata?.full_name ||
            user.email?.split('@')[0] ||
            'Campus User',
          email: user.email || '',
          role: metaRole,
          department:
            metaRole === 'Department Coordinator' ? 'Network Operations' : null,
          meta: metaRole,
        });
      }
    });
  }, [refreshFromSupabase]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const navigate = (page: PageRoute, ticketId?: string) => {
    if (ticketId) {
      setSelectedTicketId(ticketId);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loginWithRole = (
    roleKey: 'student' | 'staff' | 'coordinator' | 'admin',
    customEmail?: string,
    customName?: string,
    customUuid?: string
  ) => {
    const baseUser = DEMO_USERS[roleKey] as UserProfile;
    const nextUser: UserProfile = {
      ...baseUser,
      id: customUuid || baseUser.id,
      email: customEmail?.trim() ? customEmail.trim() : baseUser.email,
      name: customName?.trim() ? customName.trim() : baseUser.name,
    };
    setCurrentUser(nextUser);

    if (nextUser.role === 'College Admin' || nextUser.role === 'Department Coordinator') {
      navigate('admin-dashboard');
      showToast(`Signed in as ${nextUser.name} (${nextUser.role})`);
    } else {
      navigate('student-dashboard');
      showToast(`Signed in as ${nextUser.name} (${nextUser.role})`);
    }
  };

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    const nextUser: UserProfile = {
      ...currentUser,
      ...updates,
    };
    setCurrentUser(nextUser);
    try {
      const { error } = await supabase.from('profiles').upsert(
        [
          {
            id: nextUser.id,
            full_name: nextUser.name,
            email: nextUser.email,
            role: nextUser.role,
            department: nextUser.department || null,
            academic_meta: nextUser.meta || '',
          },
        ],
        { onConflict: 'id' }
      );
      if (error) {
        setDbError(error.message);
        showToast(`Profile updated locally (Supabase RLS notice: ${error.message})`);
        return false;
      }
      showToast('Profile synced with Supabase PostgreSQL.');
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      showToast(`Profile updated (${msg})`);
      return false;
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    navigate('landing');
    showToast('Signed out of CampusVoice.');
  };

  const createComplaint = async (payload: {
    title: string;
    category: string;
    location: string;
    urgency: 'Low' | 'Medium' | 'High';
    description: string;
    isAnonymous: boolean;
    photoUrl?: string;
  }) => {
    try {
      const ticketId = await campusVoiceApi.createComplaint(payload, currentUser);
      await refreshFromSupabase();
      setSelectedTicketId(ticketId);
      showToast(
        `Ticket ${ticketId} saved to Supabase PostgreSQL${
          payload.isAnonymous ? ' (Anonymous RLS Masked)' : ''
        }.`
      );
      return ticketId;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to insert complaint';
      setDbError(msg);
      showToast(`Supabase Error: ${msg}`);
      return null;
    }
  };

  const updateComplaintByAdmin = async (
    ticketId: string,
    updates: {
      assignedDepartment?: string;
      status?: Complaint['status'];
      resolutionNote?: string;
    }
  ) => {
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.updateComplaintByAdmin(target, updates, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} updated in Supabase PostgreSQL.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update complaint';
      setDbError(msg);
      showToast(`Supabase Error: ${msg}`);
    }
  };

  const verifyAndCloseTicket = async (ticketId: string) => {
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.verifyAndCloseComplaint(target, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} verified & closed in PostgreSQL.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to close ticket';
      setDbError(msg);
      showToast(`Supabase Error: ${msg}`);
    }
  };

  const reopenTicket = async (ticketId: string, reason: string) => {
    const target = complaints.find((c) => c.ticketId === ticketId);
    if (!target) return;
    try {
      await campusVoiceApi.reopenComplaint(target, reason, currentUser);
      await refreshFromSupabase();
      showToast(`Ticket ${ticketId} reopened in PostgreSQL.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reopen ticket';
      setDbError(msg);
      showToast(`Supabase Error: ${msg}`);
    }
  };

  const submitFeedback = async (payload: {
    service: string;
    rating: number;
    comment: string;
  }) => {
    try {
      await campusVoiceApi.submitFeedback(payload, currentUser);
      await refreshFromSupabase();
      showToast(`Feedback for ${payload.service} (${payload.rating}/5) saved to PostgreSQL.`);
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save feedback';
      setDbError(msg);
      showToast(`Supabase Error: ${msg}`);
      return false;
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await campusVoiceApi.markAllNotificationsRead();
      await refreshFromSupabase();
    } catch {
      // ignore
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await campusVoiceApi.markNotificationRead(id);
      await refreshFromSupabase();
    } catch {
      // ignore
    }
  };

  // Apply RLS identity masking and Department Coordinator scoping
  const maskedAll = complaints.map(
    (c) => applyRlsIdentityMask(c, currentUser) as Complaint
  );

  const visibleComplaints =
    currentUser.role === 'Department Coordinator' && currentUser.department
      ? maskedAll.filter(
          (c) =>
            c.assignedDepartment === currentUser.department ||
            c.category === 'Wi-Fi and IT'
        )
      : maskedAll;

  // For students/staff: show complaints created by them (or all if testing across roles)
  const myComplaints = complaints.filter(
    (c) => c.userId === currentUser.id
  );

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
        currentUser,
        updateUserProfile,
        loginWithRole,
        logout,
        complaints: maskedAll,
        visibleComplaints,
        myComplaints,
        feedbackList,
        notifications,
        unreadCount,
        isLoadingData,
        dbError,
        setDbError,
        refreshFromSupabase,
        createComplaint,
        updateComplaintByAdmin,
        verifyAndCloseTicket,
        reopenTicket,
        submitFeedback,
        markAllNotificationsRead,
        markNotificationRead,
        toastMessage,
        showToast,
        adminActiveTab,
        setAdminActiveTab,
      }}
    >
      {children}
    </CampusVoiceContext.Provider>
  );
};

export const useCampusVoice = () => {
  const ctx = useContext(CampusVoiceContext);
  if (!ctx) {
    throw new Error('useCampusVoice must be used inside CampusVoiceProvider');
  }
  return ctx;
};
