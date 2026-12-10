import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Shield, X, ArrowRight, Lock, ThumbsUp, AlertTriangle, Clock, Trash2, Loader2 } from 'lucide-react';
import { useCampusVoice, Complaint } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';
import { TicketDiscussion } from '../components/TicketDiscussion';
import { TicketIdBadge } from '../components/TicketIdBadge';
import { EvidenceLightbox } from '../components/EvidenceLightbox';
import { getTargetCountdown } from '../utils/countdown';
import {
  COMPLAINT_CATEGORIES,
  CAMPUS_DEPARTMENTS,
  COMPLAINT_STATUSES,
} from '../services/campusVoiceApi.js';

export const ComplaintManagementPage: React.FC = () => {
  const {
    currentUser,
    visibleComplaints,
    selectedTicketId,
    setSelectedTicketId,
    updateComplaintByAdmin,
    deleteComplaint,
    isLoadingData,
  } = useCampusVoice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [onlyOverdue, setOnlyOverdue] = useState(false);

  const isCoordinator = currentUser?.dbRole === 'department_coordinator';
  const isAdmin = currentUser?.dbRole === 'admin';

  const statusTabs = isCoordinator
    ? ['All', 'Action Needed', 'In Progress', 'Resolved', 'Closed']
    : ['All', ...COMPLAINT_STATUSES];

  const getTabCount = (tab: string) => {
    if (tab === 'All') return visibleComplaints.length;
    if (tab === 'Action Needed') {
      return visibleComplaints.filter(
        (c) => c.status === 'Assigned' || c.status === 'Reopened'
      ).length;
    }
    return visibleComplaints.filter((c) => c.status === tab).length;
  };

  const filteredTickets = visibleComplaints.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      t.ticketId.toLowerCase().includes(q) ||
      t.title.toLowerCase().includes(q) ||
      t.location.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'All'
        ? true
        : statusFilter === 'Action Needed'
        ? t.status === 'Assigned' || t.status === 'Reopened'
        : t.status === statusFilter;

    const matchesCategory =
      !isAdmin || categoryFilter === 'All' || t.category === categoryFilter;
    const matchesUrgency = urgencyFilter === 'All' || t.urgency === urgencyFilter;
    const matchesDept =
      !isAdmin ||
      departmentFilter === 'All' ||
      t.assignedDepartment === departmentFilter;
    const matchesOverdue =
      !onlyOverdue ||
      Boolean(getTargetCountdown(t.targetResolutionAt, t.status)?.isOverdue);

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCategory &&
      matchesUrgency &&
      matchesDept &&
      matchesOverdue
    );
  });

  const activeTicket =
    visibleComplaints.find((t) => t.ticketId === selectedTicketId) || null;

  const [drawerDept, setDrawerDept] = useState('Unassigned');
  const [drawerStatus, setDrawerStatus] =
    useState<Complaint['status']>('Assigned');
  const [drawerNote, setDrawerNote] = useState('');
  const [targetResolutionAt, setTargetResolutionAt] = useState<string>('');
  const [targetNote, setTargetNote] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [deleteConfirmTicketId, setDeleteConfirmTicketId] = useState<string | null>(null);
  const [isDeletingTicket, setIsDeletingTicket] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const customDateInputRef = React.useRef<HTMLInputElement>(null);

  const handleConfirmAdminDelete = async () => {
    if (!deleteConfirmTicketId) return;
    setIsDeletingTicket(true);
    const ok = await deleteComplaint(deleteConfirmTicketId);
    setIsDeletingTicket(false);
    if (ok) {
      setDeleteConfirmTicketId(null);
      if (selectedTicketId === deleteConfirmTicketId) {
        setSelectedTicketId(null);
      }
    }
  };

  useEffect(() => {
    if (activeTicket) {
      setDrawerDept(activeTicket.assignedDepartment || 'Unassigned');
      setDrawerStatus(activeTicket.status);
      setDrawerNote(activeTicket.resolutionNote || '');
      setTargetResolutionAt(
        activeTicket.targetResolutionAt
          ? new Date(activeTicket.targetResolutionAt).toISOString().slice(0, 16)
          : ''
      );
      setTargetNote(activeTicket.targetNote || '');
      setSelectedPreset(activeTicket.targetResolutionAt ? 'custom' : null);
    }
  }, [activeTicket]);

  const applyPresetHours = (hours: number, label: string) => {
    const dt = new Date(Date.now() + hours * 60 * 60 * 1000);
    setTargetResolutionAt(dt.toISOString().slice(0, 16));
    setSelectedPreset(label);
  };

  const coordinatorChangedTarget =
    isCoordinator &&
    activeTicket !== null &&
    targetResolutionAt !==
      (activeTicket.targetResolutionAt
        ? new Date(activeTicket.targetResolutionAt).toISOString().slice(0, 16)
        : '');

  const isCoordinatorLocked =
    isCoordinator &&
    activeTicket !== null &&
    (activeTicket.status === 'Resolved' || activeTicket.status === 'Closed');

  const coordinatorAllowedStatuses = (
    currentStatus: Complaint['status']
  ): Complaint['status'][] => {
    if (currentStatus === 'Assigned' || currentStatus === 'Reopened') {
      return [currentStatus, 'In Progress', 'Resolved'];
    }
    if (currentStatus === 'In Progress') {
      return ['In Progress', 'Resolved'];
    }
    return [currentStatus];
  };

  const handleSaveDrawer = async () => {
    if (!activeTicket) return;
    if (isCoordinatorLocked) return;
    if (drawerStatus === 'Resolved' && !drawerNote.trim()) return;
    if (coordinatorChangedTarget && !targetNote.trim()) return;
    await updateComplaintByAdmin(activeTicket.ticketId, {
      status: drawerStatus,
      assignedDepartment: isAdmin ? drawerDept : activeTicket.assignedDepartment,
      resolutionNote: drawerNote,
      targetResolutionAt: targetResolutionAt
        ? new Date(targetResolutionAt).toISOString()
        : null,
      targetNote: targetNote.trim(),
    });
  };

  // Unassigned Department Guard for Coordinators
  if (isCoordinator && !currentUser?.department) {
    return (
      <AppShell
        isAdminPortal
        portalLabel="COORDINATOR · UNASSIGNED"
        pageKicker="01 / DEPARTMENT RESOLUTION"
        pageTitle="Department Queue."
      >
        <div className="max-w-xl mx-auto py-12">
          <div className="glass-panel rounded-xl p-8 text-center space-y-2">
            <h2 className="font-display text-[18px] font-bold tracking-[-0.03em]">
              Department Assignment Pending
            </h2>
            <p className="text-[14px] text-[#524F63] dark:text-[#9A96AD]">
              Your account has not been assigned to a campus department yet. Please contact the College Administrator.
            </p>
          </div>
        </div>
        <EvidenceLightbox
        src={lightboxSrc}
        title={activeTicket ? `Evidence · ${activeTicket.ticketId}` : 'Evidence Photo'}
        onClose={() => setLightboxSrc(null)}
      />
    </AppShell>
    );
  }

  return (
    <AppShell
      isAdminPortal
      portalLabel={
        isCoordinator
          ? `COORDINATOR · ${(currentUser?.department || 'DEPARTMENT').toUpperCase()}`
          : 'College Administration'
      }
      pageKicker={
        isCoordinator ? '01 / DEPARTMENT RESOLUTION' : '02 / RESOLUTION QUEUE'
      }
      pageTitle={
        isCoordinator
          ? `${currentUser?.department || 'Department'} Queue.`
          : 'Complaint Queue.'
      }
      rightSubtext={
        isCoordinator
          ? 'Investigate assigned campus issues, post resolution notes, and notify students.'
          : 'Filter, inspect, assign departments, and resolve campus grievances.'
      }
    >
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-7">
        {/* Unified Glass Filter & Search Toolbar */}
        <section className="glass-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab;
              const count = getTabCount(tab);
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-ui font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-150 ease-out active:scale-[0.98] ${
                    active
                      ? 'gloss-violet text-white font-semibold'
                      : 'bg-white/55 dark:bg-white/[0.04] border border-[#09070F]/[0.08] dark:border-white/[0.12] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#09070F]/[0.06] dark:bg-white/[0.08]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setOnlyOverdue((p) => !p)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-ui font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-150 ease-out active:scale-[0.98] ${
                onlyOverdue
                  ? 'bg-rose-600 text-white font-semibold'
                  : 'bg-white/55 dark:bg-white/[0.04] border border-[#09070F]/[0.08] dark:border-white/[0.12] text-[#524F63] dark:text-[#9A96AD] hover:border-rose-500/60 hover:text-rose-600'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Overdue</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
            <div className={`relative ${isAdmin ? 'lg:col-span-5' : 'lg:col-span-8'}`}>
              <Search
                className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search CV-XXXX ID, issue title, or campus location..."
                className="h-10 w-full rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md pl-9 pr-3 text-[13px] focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            {isAdmin && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="h-10 lg:col-span-2 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[13px] focus:outline-none focus:border-[#7C3AED]"
              >
                <option value="All">All Categories</option>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <select
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value)}
              aria-label="Filter by urgency"
              className={`h-10 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[13px] focus:outline-none focus:border-[#7C3AED] ${
                isAdmin ? 'lg:col-span-2' : 'lg:col-span-4'
              }`}
            >
              <option value="All">All Urgencies</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {isAdmin && (
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter by department"
                className="h-10 lg:col-span-3 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[13px] focus:outline-none focus:border-[#7C3AED]"
              >
                <option value="All">All Departments</option>
                {CAMPUS_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        {/* Full-Width Queue Table + Interactive Ticket Inspector */}
        <div className="flex flex-col xl:flex-row gap-6 items-start">
          <section className="flex-1 w-full min-w-0 glass-panel rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E2EC] dark:border-[#262236] font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    <th className="py-3.5 px-4">Ticket ID</th>
                    <th className="py-3.5 px-4">Issue &amp; Location</th>
                    <th className="py-3.5 px-4">Submitter</th>
                    <th className="py-3.5 px-4">Urgency</th>
                    {isAdmin && <th className="py-3.5 px-4">Department</th>}
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">
                      {isCoordinator ? 'Assigned Date' : 'Submitted'}
                    </th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2EC] dark:divide-[#262236] text-[13px]">
                  {isLoadingData ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 8 : 7}
                        className="py-10 text-center text-[#524F63] dark:text-[#9A96AD]"
                      >
                        Loading complaints...
                      </td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 8 : 7}
                        className="py-10 text-center text-[#524F63] dark:text-[#9A96AD]"
                      >
                        No complaints match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((t) => {
                      const selected = activeTicket?.ticketId === t.ticketId;
                      return (
                        <tr
                          key={t.ticketId}
                          onClick={() => setSelectedTicketId(t.ticketId)}
                          className={`cursor-pointer transition-colors ${
                            selected
                              ? 'bg-[#7C3AED]/10'
                              : 'hover:bg-[#F7F6FA] dark:hover:bg-[#191624]'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#7C3AED] whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <TicketIdBadge ticketId={t.ticketId} />
                              {(t.upvotesCount || 0) > 0 && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#7C3AED]/15 text-[#7C3AED] text-[10px] font-semibold">
                                  <ThumbsUp className="w-2.5 h-2.5" strokeWidth={1.5} />
                                  <span>{t.upvotesCount}</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 min-w-[200px]">
                            <p className="font-medium text-[#09070F] dark:text-white truncate max-w-[260px]">
                              {t.title}
                            </p>
                            <span className="text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                              {t.category} • {t.location}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {t.isAnonymous ? (
                              <span className="inline-flex items-center gap-1 text-[12px] text-[#7C3AED] font-medium">
                                <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>Anonymous Student (Identity Protected)</span>
                              </span>
                            ) : (
                              <span>{t.submitterName}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusPill status={t.urgency} />
                          </td>
                          {isAdmin && (
                            <td className="py-3.5 px-4 text-[12px] text-[#524F63] dark:text-[#9A96AD] whitespace-nowrap">
                              {t.assignedDepartment}
                            </td>
                          )}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusPill status={t.status} />
                              {(() => {
                                const cd = getTargetCountdown(
                                  t.targetResolutionAt,
                                  t.status
                                );
                                if (!cd) return null;
                                return (
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold tabular-nums ${cd.toneClass}`}
                                  >
                                    {cd.label}
                                  </span>
                                );
                              })()}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-[11px] text-[#524F63] dark:text-[#9A96AD] whitespace-nowrap">
                            {t.createdAt}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTicketId(t.ticketId);
                              }}
                              className="px-3 py-1.5 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] inline-flex items-center gap-1 text-[12px] font-semibold text-[#7C3AED] hover:border-[#7C3AED] transition-colors"
                            >
                              <span>Manage</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Interactive Ticket Inspector */}
          <aside
            aria-label="Ticket Inspector"
            className="w-full xl:w-[380px] shrink-0 glass-panel rounded-xl p-6 flex flex-col gap-4"
          >
            {!activeTicket ? (
              <div className="py-8 text-center space-y-2">
                <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                  Ticket Inspector
                </span>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                  Select a ticket from the queue to inspect details, post resolution notes, or update its status.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
                  <div className="min-w-0 space-y-1">
                    <TicketIdBadge ticketId={activeTicket.ticketId} />
                    <h2 className="font-display text-[17px] font-bold tracking-[-0.03em] truncate">
                      {activeTicket.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusPill status={activeTicket.status} />
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmTicketId(activeTicket.ticketId)}
                        aria-label="Delete ticket"
                        className="w-7 h-7 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(null)}
                      aria-label="Close inspector"
                      className="w-7 h-7 rounded-lg border border-[#E4E2EC] dark:border-[#262236] inline-flex items-center justify-center hover:border-[#7C3AED]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {activeTicket.status === 'Reopened' && (
                  <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-[12px] text-rose-700 dark:text-rose-300">
                    <span className="font-semibold block mb-0.5">
                      Reopened by Student
                    </span>
                    <span>
                      {activeTicket.reopenReason ||
                        'The student requested further investigation on this issue.'}
                    </span>
                  </div>
                )}

                {(activeTicket.status === 'Resolved' ||
                  activeTicket.status === 'Closed') && (
                  <div className="p-3.5 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[12px] text-[#09070F] dark:text-white">
                    Awaiting student verification. Only the submitting student can confirm and close this ticket or reopen it.
                  </div>
                )}

                <p className="text-[13px] leading-relaxed text-[#524F63] dark:text-[#9A96AD]">
                  {activeTicket.description}
                </p>

                {activeTicket.photoUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxSrc(activeTicket.photoUrl || null)}
                    className="w-full text-left group relative overflow-hidden rounded-xl border border-[#E4E2EC] dark:border-[#262236]"
                  >
                    <img
                      src={activeTicket.photoUrl}
                      alt={`Evidence for ${activeTicket.ticketId}`}
                      className="w-full h-36 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>
                )}

                <div className="space-y-1">
                  <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Status History
                  </span>
                  <div className="space-y-1.5 text-[12px]">
                    {activeTicket.timeline.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 text-[#524F63] dark:text-[#9A96AD]"
                      >
                        <span className="font-medium text-[#09070F] dark:text-white">
                          {t.stage}
                        </span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {t.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-3 border-t border-[#E4E2EC] dark:border-[#262236]">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="inspector-dept"
                      className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                    >
                      Assigned Department
                    </label>
                    {isAdmin ? (
                      <select
                        id="inspector-dept"
                        value={drawerDept}
                        onChange={(e) => setDrawerDept(e.target.value)}
                        className="h-10 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] px-3 text-[13px]"
                      >
                        {CAMPUS_DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="h-10 rounded-xl border border-[#09070F]/[0.08] dark:border-white/[0.10] bg-[#F7F6FA] dark:bg-white/[0.03] px-3 text-[13px] flex items-center justify-between text-[#524F63] dark:text-[#9A96AD]">
                        <span>{activeTicket.assignedDepartment}</span>
                        <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="inspector-status"
                      className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                    >
                      Update Status
                    </label>
                    <select
                      id="inspector-status"
                      value={drawerStatus}
                      disabled={isCoordinatorLocked}
                      onChange={(e) =>
                        setDrawerStatus(e.target.value as Complaint['status'])
                      }
                      className="h-10 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] px-3 text-[13px] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {(isCoordinator
                        ? coordinatorAllowedStatuses(activeTicket.status)
                        : COMPLAINT_STATUSES
                      ).map((s) => (
                        <option key={s} value={s} disabled={s === 'Closed'}>
                          {s === 'Closed'
                            ? 'Closed (Student Verification Only)'
                            : s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#7C3AED]" strokeWidth={1.5} />
                      <span>Target Resolution Timeframe</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '24 Hours', hours: 24 },
                        { label: '48 Hours', hours: 48 },
                        { label: '3 Days', hours: 72 },
                        { label: '7 Days', hours: 168 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          disabled={isCoordinatorLocked}
                          onClick={() => applyPresetHours(p.hours, p.label)}
                          className={`px-2.5 py-1 rounded-xl border text-[11px] font-medium transition-colors disabled:opacity-50 ${
                            selectedPreset === p.label
                              ? 'gloss-violet text-white'
                              : 'border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] hover:border-[#7C3AED] hover:text-[#7C3AED]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={isCoordinatorLocked}
                        onClick={() => {
                          setSelectedPreset('custom');
                          customDateInputRef.current?.focus();
                          customDateInputRef.current?.showPicker?.();
                        }}
                        className={`px-2.5 py-1 rounded-xl border text-[11px] font-medium transition-colors disabled:opacity-50 ${
                          selectedPreset === 'custom'
                            ? 'gloss-violet text-white'
                            : 'border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] hover:border-[#7C3AED] hover:text-[#7C3AED]'
                        }`}
                      >
                        Custom Date &amp; Time
                      </button>
                    </div>
                    <input
                      ref={customDateInputRef}
                      type="datetime-local"
                      disabled={isCoordinatorLocked}
                      value={targetResolutionAt}
                      onChange={(e) => {
                        setTargetResolutionAt(e.target.value);
                        setSelectedPreset('custom');
                      }}
                      className="h-10 w-full rounded-xl glass-panel px-3 text-[12px] text-[#09070F] dark:text-white [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:border-[#7C3AED] transition-colors disabled:opacity-60"
                    />
                    <input
                      type="text"
                      disabled={isCoordinatorLocked}
                      value={targetNote}
                      onChange={(e) => setTargetNote(e.target.value)}
                      placeholder={
                        coordinatorChangedTarget
                          ? 'Reason for deadline change (required)...'
                          : 'Optional timeframe note (e.g., Awaiting router delivery)'
                      }
                      className="h-9 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] px-3 text-[12px] disabled:opacity-60"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="inspector-note"
                      className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                    >
                      Resolution Note{' '}
                      {drawerStatus === 'Resolved' ? '(Required)' : ''}
                    </label>
                    <input
                      id="inspector-note"
                      type="text"
                      disabled={isCoordinatorLocked}
                      value={drawerNote}
                      onChange={(e) => setDrawerNote(e.target.value)}
                      placeholder={
                        drawerStatus === 'Resolved'
                          ? 'Describe the resolution taken (required)...'
                          : 'Enter resolution remark...'
                      }
                      className="h-10 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] px-3 text-[13px] disabled:opacity-60"
                    />
                  </div>
                </div>

                {!isCoordinatorLocked && (
                  <button
                    type="button"
                    disabled={
                      (drawerStatus === 'Resolved' && !drawerNote.trim()) ||
                      (coordinatorChangedTarget && !targetNote.trim())
                    }
                    onClick={handleSaveDrawer}
                    className="h-10 w-full rounded-xl gloss-violet text-white text-[13px] font-semibold transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Save &amp; Notify Student
                  </button>
                )}

                <TicketDiscussion
                  complaintId={activeTicket.id}
                  ticketId={activeTicket.ticketId}
                  title={activeTicket.title}
                  isAnonymous={activeTicket.isAnonymous}
                />
              </>
            )}
          </aside>
        </div>
      </div>

      {/* Admin Delete Confirmation Modal via Portal */}
      {deleteConfirmTicketId &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="w-full max-w-md glass-overlay rounded-xl p-6 space-y-4">
              <h3 className="font-display text-[18px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
                Delete Complaint
              </h3>
              <p className="text-[14px] text-[#524F63] dark:text-[#9A96AD]">
                Are you sure you want to delete ticket {deleteConfirmTicketId}? This action cannot be undone.
              </p>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTicketId(null)}
                  className="h-10 px-4 rounded-xl border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium hover:border-[#7C3AED]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingTicket}
                  onClick={handleConfirmAdminDelete}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                >
                  {isDeletingTicket && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Delete Complaint</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      <EvidenceLightbox
        src={lightboxSrc}
        title={activeTicket ? `Evidence · ${activeTicket.ticketId}` : 'Evidence Photo'}
        onClose={() => setLightboxSrc(null)}
      />
    </AppShell>
  );
};
