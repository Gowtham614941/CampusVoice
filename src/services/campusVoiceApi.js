/**
 * CampusVoice — Production Supabase & PostgreSQL API Layer
 * 100% live database, auth, and storage operations.
 */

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

  async fetchAllProfiles() {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department, meta')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((p) => ({
      id: p.id,
      name: p.full_name,
      email: p.email,
      dbRole: p.role,
      role: mapDbRoleToDisplay(p.role),
      department: p.department || null,
      meta: p.meta || '',
    }));
  },

  async updateUserRoleAndDepartment(userId, role, department) {
    const { error } = await supabase
      .from('profiles')
      .update({
        role,
        department: role === 'department_coordinator' ? department : null,
      })
      .eq('id', userId);

    if (error) throw error;
    return true;
  },

  async updateProfile(userId, updates) {
    const payload = {};
    if (updates.name !== undefined) payload.full_name = updates.name;
    if (updates.department !== undefined) payload.department = updates.department;
    if (updates.meta !== undefined) payload.meta = updates.meta;
    if (updates.emailAlertsEnabled !== undefined) {
      payload.email_alerts_enabled = Boolean(updates.emailAlertsEnabled);
    }

    const { error } = await supabase
      .from('profiles')
      .update(payload)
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
      p_category: payload.category,
      p_location: payload.location,
      p_urgency: payload.urgency,
      p_description: payload.description,
      p_is_anonymous: Boolean(payload.isAnonymous),
      p_photo_url: payload.photoUrl || null,
      p_is_public: Boolean(payload.isPublic),
    });

    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return row?.ticket_id;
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
      category: updates.category,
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
