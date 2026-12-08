import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Shield,
  CheckCircle2,
  RotateCcw,
  MapPin,
  Building2,
  Clock,
  ArrowLeft,
  Pencil,
  Trash2,
  X,
  Loader2,
  Upload,
} from 'lucide-react';
import { useCampusVoice, Complaint } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';
import { TicketDiscussion } from '../components/TicketDiscussion';
import { getTargetCountdown } from '../utils/countdown';
import {
  COMPLAINT_STATUSES,
  COMPLAINT_CATEGORIES,
} from '../services/campusVoiceApi.js';

const ALL_SEVEN_STAGES = [
  'Submitted',
  'In Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
];

export const MyComplaintsPage: React.FC = () => {
  const {
    complaints,
    myComplaints,
    selectedTicketId,
    setSelectedTicketId,
    verifyAndCloseTicket,
    reopenTicket,
    updateComplaint,
    deleteComplaint,
    uploadAttachment,
    navigate,
    isLoadingData,
  } = useCampusVoice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenInput, setShowReopenInput] = useState(false);

  // Edit Modal State
  const [editingTicket, setEditingTicket] = useState<Complaint | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [editLocation, setEditLocation] = useState('');
  const [editUrgency, setEditUrgency] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [editDescription, setEditDescription] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete Modal State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openEditModal = (ticket: Complaint) => {
    setEditingTicket(ticket);
    setEditTitle(ticket.title);
    setEditCategory(ticket.category);
    setEditLocation(ticket.location);
    setEditUrgency(ticket.urgency);
    setEditDescription(ticket.description);
    setEditPhotoUrl(ticket.photoUrl || null);
    setEditError(null);
  };

  const handleEditPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditError(null);
    try {
      const url = await uploadAttachment(file);
      setEditPhotoUrl(url);
    } catch {
      setEditError('Unable to upload image. Please select a JPG, PNG, or WebP file under 2 MB.');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket) return;
    if (!editTitle.trim() || !editLocation.trim() || !editDescription.trim()) {
      setEditError('Please fill in the title, location, and description.');
      return;
    }
    setIsUpdating(true);
    const ok = await updateComplaint(editingTicket.ticketId, {
      title: editTitle.trim(),
      category: editCategory,
      location: editLocation.trim(),
      urgency: editUrgency,
      description: editDescription.trim(),
      photoUrl: editPhotoUrl,
    });
    setIsUpdating(false);
    if (ok) {
      setEditingTicket(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    const ok = await deleteComplaint(deleteTargetId);
    setIsDeleting(false);
    if (ok) {
      setDeleteTargetId(null);
      setMobileDetailOpen(false);
      if (selectedTicketId === deleteTargetId) {
        setSelectedTicketId(null);
      }
    }
  };

  const sourceTickets = myComplaints.length > 0 ? myComplaints : complaints;
  const filterPills = ['All', ...COMPLAINT_STATUSES];

  const filteredTickets = sourceTickets.filter((ticket) => {
    const matchesStatus =
      statusFilter === 'All' || ticket.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      ticket.ticketId.toLowerCase().includes(q) ||
      ticket.title.toLowerCase().includes(q) ||
      ticket.category.toLowerCase().includes(q) ||
      ticket.location.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeTicket =
    filteredTickets.find((t) => t.ticketId === selectedTicketId) ||
    sourceTickets.find((t) => t.ticketId === selectedTicketId) ||
    filteredTickets[0] ||
    null;

  const handleSelectTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setShowReopenInput(false);
    setMobileDetailOpen(true);
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !reopenReason.trim()) return;
    await reopenTicket(activeTicket.ticketId, reopenReason);
    setReopenReason('');
    setShowReopenInput(false);
  };

  return (
    <AppShell portalLabel="Student Portal">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            01B / Live Status Tracking
          </span>
          <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px]">
            My Complaints &amp; Verification.
          </h1>
        </div>

        {/* Search Bar + Status Filter Pills */}
        <section className="glass-panel rounded-xl p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold tracking-[-0.36px]">
              Submitted Tickets ({filteredTickets.length})
            </h2>

            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search my complaints"
                placeholder="Search CV-ID, title, or location..."
                className="h-9 w-full rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas pl-9 pr-4 text-[13px] focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filterPills.map((pill) => {
              const active = statusFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setStatusFilter(pill)}
                  className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] whitespace-nowrap ${
                    active
                      ? 'bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark hover:opacity-90'
                      : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
                  }`}
                >
                  {pill}
                </button>
              );
            })}
          </div>
        </section>

        {/* Master-Detail Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Ticket List */}
          <div
            className={`lg:col-span-7 bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle divide-y divide-light-border-subtle dark:divide-dark-border-subtle ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            {isLoadingData ? (
              <div className="p-10 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Loading tickets...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center gap-3">
                <p className="text-[14px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  No tickets found.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('submit-complaint')}
                  className="h-9 px-4 rounded-full bg-accent-indigo text-white text-[12px] font-medium"
                >
                  + Submit a Complaint
                </button>
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected = activeTicket?.ticketId === ticket.ticketId;
                return (
                  <article
                    key={ticket.ticketId}
                    onClick={() => handleSelectTicket(ticket.ticketId)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        handleSelectTicket(ticket.ticketId);
                      }
                    }}
                    className={`p-4 flex flex-col gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-light-surface-tint dark:bg-dark-surface-canvas'
                        : 'hover:bg-light-surface-tint/60 dark:hover:bg-dark-surface-canvas/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-mono font-semibold tabular-nums">
                          {ticket.ticketId}
                        </span>
                        <span className="px-2 py-0.5 border border-light-border-subtle dark:border-dark-border-subtle text-[11px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {ticket.category}
                        </span>
                        <StatusPill status={ticket.urgency} />
                        {ticket.isAnonymous && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                            <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Anonymous</span>
                          </span>
                        )}
                      </div>

                      <StatusPill status={ticket.status} />
                    </div>

                    <h3 className="text-[14px] font-semibold">{ticket.title}</h3>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      <span>{ticket.location}</span>
                      <span className="font-mono tabular-nums">{ticket.createdAt}</span>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right 5 Columns: Full 7-Stage Timestamped Detail & Verification View */}
          {activeTicket && (
            <div
              className={`lg:col-span-5 glass-panel rounded-xl overflow-hidden flex flex-col ${
                mobileDetailOpen ? 'block' : 'hidden lg:flex'
              }`}
            >
              <div className="lg:hidden px-4 py-3 border-b border-light-border-subtle dark:border-dark-border-subtle flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                  <span>← Back</span>
                </button>
                <span className="text-[12px] font-mono tabular-nums">
                  {activeTicket.ticketId}
                </span>
              </div>

              <div className="p-5 border-b border-light-border-subtle dark:border-dark-border-subtle flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {activeTicket.category} • {activeTicket.ticketId}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusPill status={activeTicket.status} />
                    {(activeTicket.status === 'Submitted' ||
                      activeTicket.status === 'In Review') && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(activeTicket)}
                          className="h-8 px-2.5 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[12px] font-medium inline-flex items-center gap-1 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-all duration-150 ease-out"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(activeTicket.ticketId)}
                          className="h-8 px-2.5 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-[12px] font-medium inline-flex items-center gap-1 hover:bg-rose-500/10 transition-all duration-150 ease-out"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {activeTicket.status !== 'Submitted' &&
                  activeTicket.status !== 'In Review' && (
                    <p className="text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                      Editing is locked while this complaint is being handled by a department.
                    </p>
                  )}

                <h3 className="text-[18px] font-semibold tracking-[-0.36px]">
                  {activeTicket.title}
                </h3>

                {activeTicket.isAnonymous && (
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-light-primary dark:text-dark-primary">
                    <Shield className="w-4 h-4" strokeWidth={1.5} />
                    <span>Submitted Anonymously</span>
                  </div>
                )}

                <p className="text-[13px] leading-[18px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {activeTicket.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[12px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-accent-indigo shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{activeTicket.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-accent-indigo shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{activeTicket.assignedDepartment}</span>
                  </div>
                </div>
                {(() => {
                  const countdown = getTargetCountdown(
                    activeTicket.targetResolutionAt,
                    activeTicket.status
                  );
                  if (!countdown) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums ${countdown.toneClass}`}
                      >
                        {countdown.label}
                      </span>
                      {activeTicket.targetNote && (
                        <span className="text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                          {activeTicket.targetNote}
                        </span>
                      )}
                    </div>
                  );
                })()}

                {activeTicket.photoUrl && (
                  <img
                    src={activeTicket.photoUrl}
                    alt={`Evidence for ${activeTicket.ticketId}`}
                    className="w-full h-40 object-cover border border-light-border-subtle dark:border-dark-border-subtle mt-2"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <div className="p-5 flex flex-col gap-4">
                <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Resolution Timeline
                </span>

                <div className="flex flex-wrap gap-1">
                  {ALL_SEVEN_STAGES.map((stage) => {
                    const reached = activeTicket.timeline.some((t) => t.stage === stage);
                    const isCurrent = activeTicket.status === stage;
                    return (
                      <span
                        key={stage}
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${
                          isCurrent
                            ? 'bg-accent-indigo text-white border-accent-indigo font-semibold'
                            : reached
                            ? 'bg-accent-indigo/10 text-accent-indigo border-accent-indigo/30'
                            : 'bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted border-light-border-subtle dark:border-dark-border-subtle opacity-60'
                        }`}
                      >
                        {stage}
                      </span>
                    );
                  })}
                </div>

                <ol className="flex flex-col gap-4 border-l-2 border-accent-indigo pl-4">
                  {activeTicket.timeline.map((entry, idx) => (
                    <li key={idx} className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium">
                          {entry.stage}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" strokeWidth={1.5} />
                          {entry.timestamp}
                        </span>
                      </div>
                      <p className="text-[12px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {entry.note}
                      </p>
                    </li>
                  ))}
                </ol>

                {activeTicket.resolutionNote && (
                  <div className="p-3 bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle flex flex-col gap-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Admin Resolution Note
                    </span>
                    <p className="text-[13px] leading-[18px]">
                      {activeTicket.resolutionNote}
                    </p>
                  </div>
                )}

                {activeTicket.status === 'Resolved' && (
                  <div className="pt-3 border-t border-light-border-subtle dark:border-dark-border-subtle flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => verifyAndCloseTicket(activeTicket.ticketId)}
                        className="h-10 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                        <span>Verify &amp; Close</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReopenInput((p) => !p)}
                        className="h-10 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                        <span>Reopen Issue</span>
                      </button>
                    </div>

                    {showReopenInput && (
                      <form onSubmit={handleReopenSubmit} className="flex flex-col gap-2">
                        <textarea
                          rows={2}
                          required
                          value={reopenReason}
                          onChange={(e) => setReopenReason(e.target.value)}
                          placeholder="Why is this issue being reopened?"
                          className="w-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface p-2 text-[12px]"
                        />
                        <button
                          type="submit"
                          className="h-9 rounded-full bg-rose-600 text-white text-[12px] font-medium"
                        >
                          Confirm Reopen →
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <TicketDiscussion
                  complaintId={activeTicket.id}
                  ticketId={activeTicket.ticketId}
                  title={activeTicket.title}
                  isAnonymous={activeTicket.isAnonymous}
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Edit Complaint Modal via Portal */}
      {editingTicket &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-xl glass-overlay rounded-xl p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#7C3AED] tabular-nums">
                  {editingTicket.ticketId}
                </span>
                <h3 className="font-display text-[18px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
                  Edit Complaint
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTicket(null)}
                aria-label="Close edit modal"
                className="w-8 h-8 rounded-lg border border-[#E4E2EC] dark:border-[#262236] inline-flex items-center justify-center hover:border-[#7C3AED]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-sm text-rose-600 dark:text-rose-300">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Complaint Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="h-10 px-3 rounded-lg border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] focus:outline-none focus:border-[#7C3AED]"
                  >
                    {COMPLAINT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Campus Location / Building
                  </label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="h-10 px-3 rounded-lg border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Urgency Level
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'High'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setEditUrgency(u)}
                      className={`h-10 rounded-lg border text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                        editUrgency === u
                          ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                          : 'border-[#E4E2EC] dark:border-[#262236] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Detailed Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="p-3 rounded-lg border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Evidence Photo
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="h-9 px-3 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:border-[#7C3AED]">
                    <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{editPhotoUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleEditPhotoChange}
                      className="hidden"
                    />
                  </label>
                  {editPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setEditPhotoUrl(null)}
                      className="h-9 px-3 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-[12px] font-medium hover:bg-rose-500/10"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E4E2EC] dark:border-[#262236] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTicket(null)}
                  className="h-10 px-4 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium hover:border-[#7C3AED]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                >
                  {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}

      {/* Delete Confirmation Modal via Portal */}
      {deleteTargetId &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md glass-overlay rounded-xl p-6 space-y-4">
            <h3 className="font-display text-[18px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
              Delete Complaint
            </h3>
            <p className="font-sans text-[14px] text-[#524F63] dark:text-[#9A96AD]">
              Are you sure you want to delete this complaint? This action cannot be undone.
            </p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="h-10 px-4 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium hover:border-[#7C3AED]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="h-10 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Delete Complaint</span>
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </AppShell>
  );
};
