/**
 * CampusVoice — Production Supabase & PostgreSQL API Layer
 * 100% live database, auth, and storage operations.
 */

import { createClient } from '@supabase/supabase-js';
import { supabase, supabaseConfig } from './supabaseClient.js';
import { sendTicketEmailAlert } from './emailAlerts.js';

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

export function formatPgTimestamp(isoString) {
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
    return isoString;
  }
}

export function mapDbRoleToDisplay(dbRole) {
  switch (dbRole) {
    case 'faculty_staff':
      return 'Faculty/Staff';
    case 'department_coordinator':
      return 'Department Coordinator';
    case 'admin':
      return 'College Admin';
    case 'student':
    default:
      return 'Student';
  }
}

export const campusVoiceApi = {
  async fetchProfile(userId) {
    // 1. Check admin_coordinator_accounts first
    const { data: adminAcc } = await supabase
      .from('admin_coordinator_accounts')
      .select('id, full_name, email, role, department, staff_id, email_alerts_enabled')
      .eq('id', userId)
      .maybeSingle();

    if (adminAcc) {
      return {
        id: adminAcc.id,
        name: adminAcc.full_name,
        email: adminAcc.email,
        dbRole: adminAcc.role,
        role: mapDbRoleToDisplay(adminAcc.role),
        department: adminAcc.department || null,
        meta: adminAcc.staff_id || mapDbRoleToDisplay(adminAcc.role),
        emailAlertsEnabled: adminAcc.email_alerts_enabled ?? true,
      };
    }

    // 2. Check student_faculty_accounts
    const { data: sfAcc } = await supabase
      .from('student_faculty_accounts')
      .select('id, full_name, email, role, department, roll_or_staff_id, email_alerts_enabled')
      .eq('id', userId)
      .maybeSingle();

    if (sfAcc) {
      return {
        id: sfAcc.id,
        name: sfAcc.full_name,
        email: sfAcc.email,
        dbRole: sfAcc.role,
        role: mapDbRoleToDisplay(sfAcc.role),
        department: sfAcc.department || null,
        meta: sfAcc.roll_or_staff_id || mapDbRoleToDisplay(sfAcc.role),
        emailAlertsEnabled: sfAcc.email_alerts_enabled ?? true,
      };
    }

    // 3. Fallback to public.profiles for legacy/seeded accounts
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department, meta, email_alerts_enabled')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return {
      id: data.id,
      name: data.full_name,
      email: data.email,
      dbRole: data.role,
      role: mapDbRoleToDisplay(data.role),
      department: data.department || null,
      meta: data.meta || mapDbRoleToDisplay(data.role),
      emailAlertsEnabled: data.email_alerts_enabled ?? true,
    };
  },

  async createStudentFacultyAccount({
    id,
    fullName,
    email,
    password,
    role,
    department = null,
    rollOrStaffId = '',
  }) {
    const safeRole = role === 'faculty_staff' ? 'faculty_staff' : 'student';
    await supabase.from('student_faculty_accounts').upsert({
      id,
      full_name: fullName,
      email,
      password,
      role: safeRole,
      department,
      roll_or_staff_id: rollOrStaffId,
    });
  },

  async syncAccountPassword(userId, newPassword, dbRole) {
    const table =
      dbRole === 'admin' || dbRole === 'department_coordinator'
        ? 'admin_coordinator_accounts'
        : 'student_faculty_accounts';
    await supabase.from(table).update({ password: newPassword }).eq('id', userId);
  },

  async fetchAllProfiles() {
    const [{ data: adminRows }, { data: sfRows }, { data: profileRows }] =
      await Promise.all([
        supabase
          .from('admin_coordinator_accounts')
          .select('id, full_name, email, role, department, staff_id')
          .order('created_at', { ascending: false }),
        supabase
          .from('student_faculty_accounts')
          .select('id, full_name, email, role, department, roll_or_staff_id')
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('id, full_name, email, role, department, meta')
          .order('created_at', { ascending: false }),
      ]);

    const seen = new Set();
    const combined = [];

    (adminRows || []).forEach((p) => {
      seen.add(p.id);
      combined.push({
        id: p.id,
        name: p.full_name,
        email: p.email,
        dbRole: p.role,
        role: mapDbRoleToDisplay(p.role),
        department: p.department || null,
        meta: p.staff_id || '',
      });
    });

    (sfRows || []).forEach((p) => {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push({
          id: p.id,
          name: p.full_name,
          email: p.email,
          dbRole: p.role,
          role: mapDbRoleToDisplay(p.role),
          department: p.department || null,
          meta: p.roll_or_staff_id || '',
        });
      }
    });

    (profileRows || []).forEach((p) => {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push({
          id: p.id,
          name: p.full_name,
          email: p.email,
          dbRole: p.role,
          role: mapDbRoleToDisplay(p.role),
          department: p.department || null,
          meta: p.meta || '',
        });
      }
    });

    return combined;
  },

  async updateUserRoleAndDepartment(user, role, department) {
    const userId = typeof user === 'string' ? user : user.id;
    const isElevated = role === 'department_coordinator' || role === 'admin';
    const nextDept = role === 'department_coordinator' ? department : null;

    if (typeof user === 'object' && user !== null) {
      if (isElevated) {
        await supabase.from('admin_coordinator_accounts').upsert({
          id: userId,
          full_name: user.name,
          email: user.email,
          role,
          department: nextDept,
          staff_id: user.meta || '',
        });
        await supabase
          .from('student_faculty_accounts')
          .delete()
          .eq('id', userId);
      } else {
        await supabase.from('student_faculty_accounts').upsert({
          id: userId,
          full_name: user.name,
          email: user.email,
          role,
          department: null,
          roll_or_staff_id: user.meta || '',
        });
        await supabase
          .from('admin_coordinator_accounts')
          .delete()
          .eq('id', userId);
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        role,
        department: nextDept,
      })
      .eq('id', userId);

    if (error) throw error;
    return true;
  },

  async createCoordinatorAccount({ fullName, email, password, department }) {
    // Use a non-persisted client so the logged-in Admin's session is not overwritten
    const tempClient = createClient(supabaseConfig.url, supabaseConfig.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await tempClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: 'student',
          meta: `${department} Coordinator`,
        },
      },
    });

    if (error) throw error;
    if (!data.user?.id) {
      throw new Error('Could not create coordinator account.');
    }

    const userId = data.user.id;
    await supabase.from('admin_coordinator_accounts').upsert({
      id: userId,
      full_name: fullName,
      email,
      password,
      role: 'department_coordinator',
      department,
      staff_id: `${department} Coordinator`,
    });

    await supabase.from('student_faculty_accounts').delete().eq('id', userId);

    const { error: profErr } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        role: 'department_coordinator',
        department,
        meta: `${department} Coordinator`,
      })
      .eq('id', userId);

    if (profErr) throw profErr;

    return {
      id: userId,
      name: fullName,
      email,
      dbRole: 'department_coordinator',
      role: 'Department Coordinator',
      department,
      meta: `${department} Coordinator`,
    };
  },

  async deleteUserAccount(userId) {
    await supabase.from('admin_coordinator_accounts').delete().eq('id', userId);
    await supabase.from('student_faculty_accounts').delete().eq('id', userId);
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) throw error;
    return true;
  },

  async updateProfile(userId, updates, dbRole) {
    const profilePayload = {};
    if (updates.name !== undefined) profilePayload.full_name = updates.name;
    if (updates.department !== undefined) profilePayload.department = updates.department;
    if (updates.meta !== undefined) profilePayload.meta = updates.meta;
    if (updates.emailAlertsEnabled !== undefined) {
      profilePayload.email_alerts_enabled = Boolean(updates.emailAlertsEnabled);
    }

    const isElevated =
      dbRole === 'admin' || dbRole === 'department_coordinator';
    const targetTable = isElevated
      ? 'admin_coordinator_accounts'
      : 'student_faculty_accounts';

    const accountPayload = {};
    if (updates.name !== undefined) accountPayload.full_name = updates.name;
    if (updates.department !== undefined) accountPayload.department = updates.department;
    if (updates.meta !== undefined) {
      if (isElevated) accountPayload.staff_id = updates.meta;
      else accountPayload.roll_or_staff_id = updates.meta;
    }
    if (updates.emailAlertsEnabled !== undefined) {
      accountPayload.email_alerts_enabled = Boolean(updates.emailAlertsEnabled);
    }

    await supabase.from(targetTable).update(accountPayload).eq('id', userId);

    const { error } = await supabase
      .from('profiles')
      .update(profilePayload)
      .eq('id', userId);

    if (error) throw error;
    return true;
  },

  async uploadComplaintAttachment(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Only JPG, PNG, and WebP images are allowed.');
    }
    if (file.size > supabaseConfig.maxUploadBytes) {
      throw new Error('Image size must be 2 MB or less.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const filePath = `evidence/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(supabaseConfig.bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(supabaseConfig.bucketName)
      .getPublicUrl(filePath);

    return data.publicUrl;
  },

  async fetchComplaints(currentUserId) {
    const { data: rows, error } = await supabase
      .from('complaints_masked')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const { data: authoredRows } = await supabase
      .from('complaint_authors')
      .select('complaint_id')
      .eq('user_id', currentUserId);

    const authoredSet = new Set((authoredRows || []).map((r) => r.complaint_id));

    const { data: upvoteRows } = await supabase
      .from('complaint_upvotes')
      .select('complaint_id')
      .eq('user_id', currentUserId);

    const upvotedSet = new Set((upvoteRows || []).map((u) => u.complaint_id));

    const complaintIds = (rows || []).map((r) => r.id);
    let historyMap = {};

    if (complaintIds.length > 0) {
      const { data: historyRows, error: histErr } = await supabase
        .from('complaint_status_history')
        .select('*')
        .in('complaint_id', complaintIds)
        .order('created_at', { ascending: true });

      if (!histErr && historyRows) {
        historyMap = historyRows.reduce((acc, h) => {
          if (!acc[h.complaint_id]) acc[h.complaint_id] = [];
          acc[h.complaint_id].push({
            stage: h.stage,
            timestamp: formatPgTimestamp(h.created_at),
            actor: h.changed_by_role,
            note: h.note,
          });
          return acc;
        }, {});
      }
    }

    return (rows || []).map((r) => ({
      id: r.id,
      ticketId: r.ticket_id,
      userId: r.user_id || '',
      isOwnComplaint: authoredSet.has(r.id),
      submitterName: r.is_anonymous
        ? 'Anonymous Student (Identity Protected)'
        : r.submitter_name || 'Student',
      submitterEmail: r.is_anonymous ? '' : r.submitter_email || '',
      submitterRole: r.is_anonymous ? 'Anonymous' : r.submitter_role || 'Student',
      isAnonymous: Boolean(r.is_anonymous),
      isPublic: Boolean(r.is_public),
      upvotesCount: Number(r.upvotes_count || 0),
      userHasUpvoted: upvotedSet.has(r.id),
      targetResolutionAt: r.target_resolution_at || null,
      targetNote: r.target_note || '',
      title: r.title,
      category: r.category,
      location: r.location,
      urgency: r.urgency,
      description: r.description,
      photoUrl: r.photo_url || undefined,
      assignedDepartment: r.assigned_department || 'Unassigned',
      status: r.status,
      resolutionNote: r.resolution_note || '',
      reopenReason: r.reopen_reason || '',
      createdAt: formatPgTimestamp(r.created_at),
      updatedAt: formatPgTimestamp(r.updated_at),
      timeline: historyMap[r.id] || [
        {
          stage: r.status,
          timestamp: formatPgTimestamp(r.created_at),
          actor: r.is_anonymous ? 'Anonymous' : r.submitter_role || 'Student',
          note: 'Ticket logged in PostgreSQL.',
        },
      ],
    }));
  },

  async createComplaint(payload, _user) {
    const { data, error } = await supabase.rpc('submit_complaint', {
      p_title: payload.title,
      p_category: 'Auto',
      p_location: payload.location,
      p_urgency: payload.urgency,
      p_description: payload.description,
      p_is_anonymous: Boolean(payload.isAnonymous),
      p_photo_url: payload.photoUrl || null,
      p_is_public: Boolean(payload.isPublic),
    });

    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ticketId: row?.ticket_id,
      category: row?.category || 'General Issues',
    };
  },

  async toggleUpvote(complaintId, userId, currentlyUpvoted) {
    if (currentlyUpvoted) {
      const { error } = await supabase
        .from('complaint_upvotes')
        .delete()
        .eq('complaint_id', complaintId)
        .eq('user_id', userId);
      if (error) throw error;
      return false;
    }
    const { error } = await supabase
      .from('complaint_upvotes')
      .insert({ complaint_id: complaintId, user_id: userId });
    if (error) throw error;
    return true;
  },

  async fetchComments(complaintId) {
    const { data, error } = await supabase
      .from('complaint_comments')
      .select('*')
      .eq('complaint_id', complaintId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data || []).map((c) => ({
      id: c.id,
      complaintId: c.complaint_id,
      senderRole: c.sender_role,
      senderLabel: c.sender_label,
      message: c.message,
      attachmentUrl: c.attachment_url || undefined,
      createdAt: formatPgTimestamp(c.created_at),
    }));
  },

  async createComment({
    complaintId,
    ticketId,
    title,
    message,
    attachmentUrl,
    user,
    isAnonymous,
  }) {
    const isStaff =
      user.dbRole === 'admin' || user.dbRole === 'department_coordinator';
    const senderLabel =
      !isStaff && isAnonymous
        ? 'Anonymous Student'
        : isStaff
        ? `${user.role} (${user.name})`
        : user.name;

    const { data, error } = await supabase
      .from('complaint_comments')
      .insert({
        complaint_id: complaintId,
        sender_id: !isStaff && isAnonymous ? null : user.id,
        sender_role: isStaff ? user.dbRole : 'student',
        sender_label: senderLabel,
        message,
        attachment_url: attachmentUrl || null,
      })
      .select('*')
      .single();

    if (error) throw error;

    await supabase.from('notifications').insert({
      user_id: null,
      ticket_id: ticketId,
      title: `New Reply on ${ticketId}`,
      message: `${senderLabel}: ${message.slice(0, 80)}`,
    });

    if (isStaff) {
      await sendTicketEmailAlert({
        type: 'comment',
        ticketId,
        title,
        note: message,
      });
    }

    return {
      id: data.id,
      complaintId: data.complaint_id,
      senderRole: data.sender_role,
      senderLabel: data.sender_label,
      message: data.message,
      attachmentUrl: data.attachment_url || undefined,
      createdAt: formatPgTimestamp(data.created_at),
    };
  },

  async updateComplaintByAdmin(complaintId, ticketId, updates, actor) {
    const dbUpdates = {};
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.assignedDepartment !== undefined) {
      dbUpdates.assigned_department = updates.assignedDepartment;
    }
    if (updates.resolutionNote !== undefined) {
      dbUpdates.resolution_note = updates.resolutionNote;
    }
    if (updates.targetResolutionAt !== undefined) {
      dbUpdates.target_resolution_at = updates.targetResolutionAt;
    }
    if (updates.targetNote !== undefined) {
      dbUpdates.target_note = updates.targetNote;
    }

    const { error } = await supabase
      .from('complaints')
      .update(dbUpdates)
      .eq('id', complaintId);

    if (error) throw error;

    const noteParts = [];
    if (updates.assignedDepartment) {
      noteParts.push(`Assigned to ${updates.assignedDepartment}`);
    }
    if (updates.targetNote) {
      noteParts.push(`Target: ${updates.targetNote}`);
    }
    if (updates.resolutionNote) {
      noteParts.push(updates.resolutionNote);
    }

    await supabase.from('complaint_status_history').insert({
      complaint_id: complaintId,
      stage: updates.status,
      changed_by: actor.id,
      changed_by_role:
        actor.dbRole === 'department_coordinator'
          ? 'department_coordinator'
          : `${actor.role} (${actor.name})`,
      note: noteParts.join(' — ') || `Status updated to ${updates.status}.`,
    });

    await supabase.from('notifications').insert({
      user_id: null,
      ticket_id: ticketId,
      title: `Ticket ${ticketId} — ${updates.status}`,
      message: noteParts.join(' — ') || `Status updated to ${updates.status}.`,
    });

    if (updates.status === 'Assigned' || updates.status === 'Resolved') {
      await sendTicketEmailAlert({
        type: updates.status === 'Assigned' ? 'assigned' : 'resolved',
        ticketId,
        title: updates.title || ticketId,
        department: updates.assignedDepartment,
        note: updates.resolutionNote,
      });
    }
  },

  async deleteComplaintAttachment(photoUrl) {
    if (!photoUrl || !photoUrl.includes('/complaint-attachments/')) return;
    const path = photoUrl.split('/complaint-attachments/')[1];
    if (!path) return;
    await supabase.storage.from(supabaseConfig.bucketName).remove([path]);
  },

  async updateComplaint(complaintId, updates, actor) {
    const dbUpdates = {
      title: updates.title,
      location: updates.location,
      urgency: updates.urgency,
      description: updates.description,
    };
    if (updates.photoUrl !== undefined) {
      dbUpdates.photo_url = updates.photoUrl;
    }

    const { error } = await supabase
      .from('complaints')
      .update(dbUpdates)
      .eq('id', complaintId);

    if (error) throw error;

    await supabase.from('complaint_status_history').insert({
      complaint_id: complaintId,
      stage: updates.currentStatus || 'Submitted',
      changed_by: updates.isAnonymous ? null : actor.id,
      changed_by_role: updates.isAnonymous ? 'Anonymous Student' : actor.role,
      note: 'Complaint details updated by submitter.',
    });
  },

  async deleteComplaint(complaintId, ticketId, photoUrl) {
    if (photoUrl) {
      await this.deleteComplaintAttachment(photoUrl);
    }

    const { error } = await supabase
      .from('complaints')
      .delete()
      .eq('id', complaintId);

    if (error) throw error;

    await supabase.from('notifications').delete().eq('ticket_id', ticketId);
  },

  async verifyAndCloseComplaint(complaintId, ticketId, actor) {
    const { error } = await supabase
      .from('complaints')
      .update({ status: 'Closed' })
      .eq('id', complaintId);

    if (error) throw error;

    await supabase.from('complaint_status_history').insert({
      complaint_id: complaintId,
      stage: 'Closed',
      changed_by: actor.id,
      changed_by_role: actor.role,
      note: 'Resolution verified and ticket closed by submitter.',
    });

    await supabase.from('notifications').insert({
      user_id: actor.id,
      ticket_id: ticketId,
      title: `Ticket ${ticketId} Closed`,
      message: 'You verified the resolution and closed this ticket.',
    });
  },

  async reopenComplaint(complaintId, ticketId, reason, actor) {
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'Reopened',
        reopen_reason: reason,
      })
      .eq('id', complaintId);

    if (error) throw error;

    await supabase.from('complaint_status_history').insert({
      complaint_id: complaintId,
      stage: 'Reopened',
      changed_by: actor.id,
      changed_by_role: actor.role,
      note: `Reopened by submitter: ${reason}`,
    });

    await supabase.from('notifications').insert({
      user_id: actor.id,
      ticket_id: ticketId,
      title: `Ticket ${ticketId} Reopened`,
      message: `Ticket reopened: ${reason}`,
    });
  },

  async fetchFeedback() {
    const { data, error } = await supabase
      .from('feedback')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((f) => ({
      id: f.id,
      userId: f.user_id,
      submitterName: f.submitter_name,
      service: f.service,
      rating: f.rating,
      comment: f.comment,
      createdAt: formatPgTimestamp(f.created_at),
    }));
  },

  async createFeedback(payload, user) {
    const { error } = await supabase.from('feedback').insert({
      user_id: user.id,
      submitter_name: user.name,
      service: payload.service,
      rating: payload.rating,
      comment: payload.comment,
    });

    if (error) throw error;
  },

  async fetchNotifications(userId) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .or(`user_id.eq.${userId},user_id.is.null`)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;
    return (data || []).map((n) => ({
      id: n.id,
      ticketId: n.ticket_id,
      title: n.title,
      message: n.message,
      timestamp: formatPgTimestamp(n.created_at),
      isRead: Boolean(n.is_read),
    }));
  },

  async markNotificationRead(id) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (error) throw error;
  },

  async markAllNotificationsRead(userId) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .or(`user_id.eq.${userId},user_id.is.null`)
      .eq('is_read', false);

    if (error) throw error;
  },
};
