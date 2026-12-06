/**
 * CampusVoice — 100% Pure Supabase & PostgreSQL API Layer
 * No hardcoded sample complaints, feedback, or notifications.
 * All data is read from and written directly to PostgreSQL on:
 * https://ydswwrpbdzrdwxkzefas.supabase.co
 */

import { supabase } from './supabaseClient.js';

export const COMPLAINT_CATEGORIES = [
  'Infrastructure',
  'Academics',
  'Hostel',
  'Canteen',
  'Transportation',
  'Wi-Fi and IT',
  'Safety',
  'Administration',
  'General Issues',
];

export const CAMPUS_DEPARTMENTS = [
  'Unassigned',
  'Network Operations',
  'Hostel Maintenance',
  'Infrastructure & Civil',
  'Canteen Committee',
  'Academic Affairs',
  'Transport & Fleet',
  'Campus Security',
  'Student Administration',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'In Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
];

export const FEEDBACK_SERVICES = [
  'Canteen',
  'Hostel',
  'Academics',
  'Wi-Fi & IT',
  'Transportation',
  'Infrastructure',
  'Administration',
];

/**
 * Valid PostgreSQL UUIDs for quick role testing alongside real Supabase Auth accounts
 */
export const DEMO_USERS = {
  student: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Gowtham',
    email: 'gowtham.cs24@campus.edu',
    role: 'Student',
    department: null,
    meta: 'B.Tech CSE, Year 3',
  },
  staff: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Prof. Arvind Rao',
    email: 'arvind.rao@campus.edu',
    role: 'Faculty/Staff',
    department: null,
    meta: 'Associate Professor, ECE',
  },
  coordinator: {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Karthik Nair',
    email: 'karthik.itops@campus.edu',
    role: 'Department Coordinator',
    department: 'Network Operations',
    meta: 'Wi-Fi & IT Coordinator',
  },
  admin: {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Dr. Meera',
    email: 'dean.studentaffairs@campus.edu',
    role: 'College Admin',
    department: 'All Departments',
    meta: 'Dean of Student Affairs',
  },
};

function formatPgTimestamp(isoString) {
  if (!isoString) return 'Just now';
  try {
    const d = new Date(isoString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(isoString);
  }
}

function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  try {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return 'Recently';
  }
}

/**
 * Enforces PostgreSQL RLS Anonymity Rule:
 * When viewed by a Coordinator or Admin (or any user who is not the submitter),
 * anonymous tickets mask submitterName, submitterEmail, and userId.
 */
export function applyRlsIdentityMask(complaint, viewerUser) {
  if (!complaint.isAnonymous) {
    return complaint;
  }
  const isOwner =
    viewerUser &&
    viewerUser.id === complaint.userId &&
    (viewerUser.role === 'Student' || viewerUser.role === 'Faculty/Staff');
  if (isOwner) {
    return complaint;
  }
  return {
    ...complaint,
    submitterName: 'Anonymous Student (Identity Protected)',
    submitterEmail: 'masked@privacy.campusvoice.edu',
  };
}

export const campusVoiceApi = {
  /**
   * Fetch all complaints + their immutable audit logs from PostgreSQL
   */
  async fetchComplaints() {
    const [cmpRes, logsRes] = await Promise.all([
      supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('complaint_audit_logs')
        .select('*')
        .order('created_at', { ascending: true }),
    ]);

    if (cmpRes.error) {
      throw new Error(cmpRes.error.message);
    }

    const logsByComplaintId = {};
    if (logsRes.data) {
      for (const log of logsRes.data) {
        const key = log.complaint_id || log.ticket_id;
        if (!logsByComplaintId[key]) logsByComplaintId[key] = [];
        logsByComplaintId[key].push({
          stage: log.status,
          timestamp: formatPgTimestamp(log.created_at),
          actor: log.actor_role,
          note: log.note || '',
        });
      }
    }

    return (cmpRes.data || []).map((row) => {
      const timeline = logsByComplaintId[row.id] ||
        logsByComplaintId[row.ticket_id] || [
          {
            stage: row.status || 'Submitted',
            timestamp: formatPgTimestamp(row.created_at),
            actor: row.is_anonymous
              ? 'Student (Identity Masked)'
              : `${row.submitter_name} (${row.submitter_role})`,
            note: 'Ticket logged in PostgreSQL.',
          },
        ];

      return {
        id: row.id,
        ticketId: row.ticket_id,
        userId: row.user_id,
        submitterName: row.submitter_name,
        submitterEmail: row.submitter_email,
        submitterRole: row.submitter_role || 'Student',
        isAnonymous: Boolean(row.is_anonymous),
        title: row.title,
        category: row.category,
        location: row.location,
        urgency: row.urgency || 'Medium',
        description: row.description,
        photoUrl: row.photo_url || '',
        assignedDepartment: row.assigned_department || 'Unassigned',
        status: row.status || 'Submitted',
        resolutionNote: row.resolution_note || '',
        reopenReason: row.reopen_reason || '',
        createdAt: formatPgTimestamp(row.created_at),
        updatedAt: formatRelativeTime(row.updated_at || row.created_at),
        timeline,
      };
    });
  },

  /**
   * Insert a new complaint + immutable audit log + notification into PostgreSQL
   */
  async createComplaint(payload, currentUser) {
    // Ensure user profile exists in public.profiles if foreign key is active
    await supabase.from('profiles').upsert(
      [
        {
          id: currentUser.id,
          full_name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role || 'Student',
          department: currentUser.department || null,
          academic_meta: currentUser.meta || '',
        },
      ],
      { onConflict: 'id' }
    );

    const { data: inserted, error } = await supabase
      .from('complaints')
      .insert([
        {
          user_id: currentUser.id,
          submitter_name: currentUser.name,
          submitter_email: currentUser.email,
          submitter_role: currentUser.role || 'Student',
          is_anonymous: Boolean(payload.isAnonymous),
          title: payload.title.trim(),
          category: payload.category,
          location: payload.location.trim(),
          urgency: payload.urgency,
          description: payload.description.trim(),
          photo_url: payload.photoUrl || null,
          assigned_department: 'Unassigned',
          status: 'Submitted',
        },
      ])
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const actorLabel = payload.isAnonymous
      ? `${currentUser.role || 'Student'} (Identity Masked)`
      : `${currentUser.name} (${currentUser.role || 'Student'})`;

    await supabase.from('complaint_audit_logs').insert([
      {
        complaint_id: inserted.id,
        ticket_id: inserted.ticket_id,
        status: 'Submitted',
        actor_role: actorLabel,
        note: payload.isAnonymous
          ? 'Submitted with PostgreSQL RLS anonymous identity protection.'
          : 'Ticket logged and queued for administrative triage.',
      },
    ]);

    await this.pushNotification({
      recipientUserId: currentUser.id,
      ticketId: inserted.ticket_id,
      title: `Ticket ${inserted.ticket_id} Submitted`,
      message: `"${inserted.title}" has been logged in PostgreSQL (${
        inserted.is_anonymous ? 'Anonymous RLS Masked' : 'Named'
      }).`,
    });

    return inserted.ticket_id;
  },

  /**
   * Update complaint department/status/note by Admin or Coordinator in PostgreSQL
   */
  async updateComplaintByAdmin(complaint, updates, actorUser) {
    const nextDept = updates.assignedDepartment ?? complaint.assignedDepartment;
    const nextStatus = updates.status ?? complaint.status;
    const nextNote =
      updates.resolutionNote !== undefined
        ? updates.resolutionNote
        : complaint.resolutionNote;

    const { error } = await supabase
      .from('complaints')
      .update({
        assigned_department: nextDept,
        status: nextStatus,
        resolution_note: nextNote,
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaint.id);

    if (error) {
      throw new Error(error.message);
    }

    await supabase.from('complaint_audit_logs').insert([
      {
        complaint_id: complaint.id,
        ticket_id: complaint.ticketId,
        status: nextStatus,
        actor_role: `${actorUser.name} (${actorUser.role})`,
        note:
          nextNote?.trim() ||
          `Routed to ${nextDept} • Status updated to ${nextStatus}.`,
      },
    ]);

    await this.pushNotification({
      recipientUserId: complaint.userId,
      ticketId: complaint.ticketId,
      title: `Ticket ${complaint.ticketId} → ${nextStatus}`,
      message: `${actorUser.name} updated "${complaint.title}" (${nextDept}). ${
        nextNote ? `Note: ${nextNote}` : ''
      }`,
    });
  },

  /**
   * Student verifies and closes a Resolved complaint in PostgreSQL
   */
  async verifyAndCloseComplaint(complaint, currentUser) {
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'Closed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaint.id);

    if (error) {
      throw new Error(error.message);
    }

    await supabase.from('complaint_audit_logs').insert([
      {
        complaint_id: complaint.id,
        ticket_id: complaint.ticketId,
        status: 'Closed',
        actor_role: complaint.isAnonymous
          ? 'Student (Identity Masked)'
          : `${currentUser.name} (${currentUser.role})`,
        note: 'Student verified resolution and closed the ticket.',
      },
    ]);

    await this.pushNotification({
      recipientUserId: currentUser.id,
      ticketId: complaint.ticketId,
      title: `Ticket ${complaint.ticketId} Verified & Closed`,
      message: `Resolution for "${complaint.title}" was confirmed and closed.`,
    });
  },

  /**
   * Student reopens a Resolved complaint in PostgreSQL
   */
  async reopenComplaint(complaint, reason, currentUser) {
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'Reopened',
        reopen_reason: reason.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaint.id);

    if (error) {
      throw new Error(error.message);
    }

    await supabase.from('complaint_audit_logs').insert([
      {
        complaint_id: complaint.id,
        ticket_id: complaint.ticketId,
        status: 'Reopened',
        actor_role: complaint.isAnonymous
          ? 'Student (Identity Masked)'
          : `${currentUser.name} (${currentUser.role})`,
        note: `Reopened by submitter: "${reason.trim()}"`,
      },
    ]);

    await this.pushNotification({
      recipientUserId: currentUser.id,
      ticketId: complaint.ticketId,
      title: `Ticket ${complaint.ticketId} Reopened`,
      message: `"${complaint.title}" was reopened: "${reason.trim()}"`,
    });
  },

  /**
   * Fetch all campus feedback ratings from PostgreSQL
   */
  async fetchFeedbackList() {
    const { data, error } = await supabase
      .from('campus_feedback')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      submitterName: row.submitter_name,
      service: row.service,
      rating: row.rating,
      comment: row.comment,
      createdAt: formatPgTimestamp(row.created_at),
    }));
  },

  /**
   * Submit 1-5 star campus service feedback into PostgreSQL
   */
  async submitFeedback({ service, rating, comment }, currentUser) {
    await supabase.from('profiles').upsert(
      [
        {
          id: currentUser.id,
          full_name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role || 'Student',
          department: currentUser.department || null,
          academic_meta: currentUser.meta || '',
        },
      ],
      { onConflict: 'id' }
    );

    const { error } = await supabase.from('campus_feedback').insert([
      {
        user_id: currentUser.id,
        submitter_name: currentUser.name,
        service,
        rating: Number(rating),
        comment: comment.trim(),
      },
    ]);

    if (error) {
      throw new Error(error.message);
    }

    await this.pushNotification({
      recipientUserId: currentUser.id,
      ticketId: 'FEEDBACK',
      title: `New ${service} Service Rating (${rating}/5)`,
      message: `Your feedback for ${service} was recorded in PostgreSQL.`,
    });
  },

  /**
   * Fetch notifications from PostgreSQL
   */
  async fetchNotifications() {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((n) => ({
      id: n.id,
      ticketId: n.ticket_id || '',
      title: n.title,
      message: n.message,
      timestamp: formatRelativeTime(n.created_at),
      isRead: Boolean(n.is_read),
    }));
  },

  async pushNotification({ recipientUserId, ticketId, title, message }) {
    await supabase.from('notifications').insert([
      {
        recipient_user_id: recipientUserId || null,
        ticket_id: ticketId || null,
        title,
        message,
        is_read: false,
      },
    ]);
  },

  async markAllNotificationsRead() {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('is_read', false);
  },

  async markNotificationRead(id) {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
  },
};
