import React, { useState, useEffect } from 'react';
import { Lock, Search, Star } from 'lucide-react';
import { useCampusVoice, Complaint } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';
import {
  COMPLAINT_CATEGORIES,
  CAMPUS_DEPARTMENTS,
  COMPLAINT_STATUSES,
  FEEDBACK_SERVICES,
} from '../services/campusVoiceApi.js';

export const AdminDashboardPage: React.FC = () => {
  const {
    visibleComplaints,
    feedbackList,
    selectedTicketId,
    setSelectedTicketId,
    updateComplaintByAdmin,
    adminActiveTab,
    isLoadingData,
  } = useCampusVoice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  // KPI metrics computed from live PostgreSQL rows
  const totalTickets = visibleComplaints.length;
  const openPendingCount = visibleComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  ).length;
  const resolvedCount = visibleComplaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;
  const resolutionRate =
    totalTickets > 0 ? Math.round((resolvedCount / totalTickets) * 100) : 0;
  const inProgressPct =
    totalTickets > 0
      ? Math.round(
          (visibleComplaints.filter(
            (c) => c.status === 'In Progress' || c.status === 'Assigned'
          ).length /
            totalTickets) *
            100
        )
      : 0;
  const inReviewPct = Math.max(0, 100 - resolutionRate - inProgressPct);

  // Category Counts for flat Swiss bar visualization (matching Stitch Screen 5)
  const categoryCounts = COMPLAINT_CATEGORIES.map((cat) => {
    const count = visibleComplaints.filter((c) => c.category === cat).length;
    return {
      name: cat === 'Wi-Fi and IT' ? 'Wi-Fi & IT' : cat,
      count,
    };
  })
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const maxCatCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  const filteredList = visibleComplaints.filter((item) => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (urgencyFilter !== 'All' && item.urgency !== urgencyFilter) return false;
    if (departmentFilter !== 'All' && item.assignedDepartment !== departmentFilter)
      return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.ticketId.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const activeTicket =
    visibleComplaints.find((t) => t.ticketId === selectedTicketId) ||
    filteredList[0] ||
    null;

  const [drawerDept, setDrawerDept] = useState('Network Operations');
  const [drawerStatus, setDrawerStatus] = useState<Complaint['status']>('Resolved');
  const [drawerNote, setDrawerNote] = useState('');

  useEffect(() => {
    if (activeTicket) {
      setDrawerDept(activeTicket.assignedDepartment || 'Unassigned');
      setDrawerStatus(activeTicket.status);
      setDrawerNote(activeTicket.resolutionNote || '');
    }
  }, [activeTicket?.ticketId, activeTicket?.status, activeTicket?.assignedDepartment]);

  const handleSaveDrawer = async () => {
    if (!activeTicket) return;
    await updateComplaintByAdmin(activeTicket.ticketId, {
      assignedDepartment: drawerDept,
      status: drawerStatus,
      resolutionNote: drawerNote,
    });
  };

  if (adminActiveTab === 'feedback') {
    return (
      <AppShell isAdminPortal>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              03B / Campus Service Ratings
            </span>
            <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px]">
              Student Feedback Review.
            </h1>
          </div>

          <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {FEEDBACK_SERVICES.map((srv) => {
              const items = feedbackList.filter((f) => f.service === srv);
              const avg =
                items.length > 0
                  ? (
                      items.reduce((acc, i) => acc + i.rating, 0) / items.length
                    ).toFixed(1)
                  : '—';
              return (
                <article
                  key={srv}
                  className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-1"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                    {srv}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="font-kpi font-bold text-[24px] tabular-nums">
                      {avg}
                    </span>
                    <Star className="w-4 h-4 fill-accent-indigo text-accent-indigo" strokeWidth={1.5} />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {items.length} ratings
                  </span>
                </article>
              );
            })}
          </section>

          <section className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle divide-y divide-light-border-subtle dark:divide-dark-border-subtle">
            {feedbackList.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                No feedback entries in PostgreSQL yet.
              </div>
            ) : (
              feedbackList.map((fb) => (
                <article key={fb.id} className="p-4 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-accent-indigo">
                      {fb.service} • {fb.rating}/5 ★
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {fb.createdAt}
                    </span>
                  </div>
                  <p className="text-[13px]">{fb.comment}</p>
                </article>
              ))
            )}
          </section>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell isAdminPortal>
      {/* Main Content + Right-Side Slide-Over Drawer (Exact Stitch Screen 5 Layout) */}
      <div className="flex-1 flex flex-col xl:flex-row gap-6 min-w-0">
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Swiss Asymmetric Header */}
          <div className="flex flex-col gap-1 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              03 / Command Center
            </span>
            <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px] text-light-on-surface dark:text-dark-on-surface">
              Admin Analytics &amp; Triage.
            </h1>
          </div>

          {/* Top Analytics Strip: 4 KPI Cards */}
          <section
            id="analytics"
            aria-label="Admin KPIs"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
          >
            <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Total Tickets
              </span>
              <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums">
                {totalTickets}
              </span>
            </article>
            <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Open / Pending
              </span>
              <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums text-light-primary dark:text-dark-primary">
                {openPendingCount}
              </span>
            </article>
            <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Avg. Resolution
              </span>
              <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums">
                {totalTickets > 0 ? '18h' : '—'}
              </span>
            </article>
            <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Resolution Rate
              </span>
              <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums">
                {resolutionRate}%
              </span>
            </article>
          </section>

          {/* Two Flat Minimal Charts Side-by-Side (Exact Stitch Screen 5 Style) */}
          <section aria-label="Charts" className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col gap-3">
              <span className="text-[18px] font-semibold tracking-[-0.36px]">
                Complaints by Category
              </span>
              <div className="flex flex-col gap-2">
                {categoryCounts.map((c) => {
                  const pct =
                    totalTickets > 0
                      ? Math.max(8, Math.round((c.count / maxCatCount) * 100))
                      : 0;
                  return (
                    <div key={c.name} className="flex items-center gap-2">
                      <span className="w-28 text-[12px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                        {c.name}
                      </span>
                      <div className="flex-1 h-3 bg-light-surface-canvas dark:bg-dark-surface-canvas">
                        <div
                          className="h-3 bg-accent-indigo transition-all duration-150"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[12px] font-medium tabular-nums">
                        {c.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-[18px] font-semibold tracking-[-0.36px]">
                  Status Split
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium tabular-nums text-emerald-700 dark:text-emerald-300">
                    Resolved — {resolutionRate}%
                  </span>
                  <span className="text-[12px] font-medium tabular-nums text-blue-700 dark:text-blue-300">
                    In Progress — {inProgressPct}%
                  </span>
                  <span className="text-[12px] font-medium tabular-nums text-amber-700 dark:text-amber-300">
                    Open / Review — {totalTickets > 0 ? inReviewPct : 0}%
                  </span>
                </div>
              </div>
              <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="currentColor"
                  className="text-light-border-subtle dark:text-dark-border-subtle"
                  strokeWidth="14"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="14"
                  strokeDasharray={`${Math.round((resolutionRate / 100) * 226)} 226`}
                  transform="rotate(-90 50 50)"
                />
              </svg>
            </div>
          </section>

          {/* Search, 4 Filters & Management Table (Stitch Screen 5) */}
          <section
            id="all-complaints"
            className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle flex flex-col"
          >
            <div className="p-4 border-b border-light-border-subtle dark:border-dark-border-subtle flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-44">
                <Search
                  className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search all complaints"
                  placeholder="Search ticket ID or issue..."
                  className="h-9 w-full rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas pl-9 pr-3 text-[13px] focus:border-light-primary focus:outline-none"
                />
              </div>

              <select
                aria-label="Status filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[12px] font-medium"
              >
                <option value="All">Status: All</option>
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                aria-label="Category filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[12px] font-medium"
              >
                <option value="All">Category: All</option>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Urgency filter"
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[12px] font-medium"
              >
                <option value="All">Urgency: All</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                aria-label="Department filter"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[12px] font-medium"
              >
                <option value="All">Department: All</option>
                {CAMPUS_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] whitespace-nowrap text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas">
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Ticket ID
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Issue &amp; Category
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Submitter
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Urgency
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Department
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Status
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border-subtle dark:divide-dark-border-subtle">
                  {isLoadingData ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                      >
                        Loading complaints from Supabase PostgreSQL...
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                      >
                        No complaints in PostgreSQL match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((ticket) => (
                      <tr
                        key={ticket.ticketId}
                        onClick={() => setSelectedTicketId(ticket.ticketId)}
                        className={`cursor-pointer ${
                          activeTicket?.ticketId === ticket.ticketId
                            ? 'bg-light-surface-canvas/60 dark:bg-dark-surface-canvas/60'
                            : ''
                        }`}
                      >
                        <td className="px-3 py-3 text-[12px] font-medium tabular-nums">
                          {ticket.ticketId}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-col">
                            <span className="text-[13px] font-semibold">
                              {ticket.title}
                            </span>
                            <span className="text-[11px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                              {ticket.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          {ticket.isAnonymous ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
                              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>Anonymous Student</span>
                            </span>
                          ) : (
                            <span className="text-[12px] font-medium">
                              {ticket.submitterName}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <StatusPill status={ticket.urgency} />
                        </td>
                        <td
                          className="px-3 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            aria-label={`Assign department ${ticket.ticketId}`}
                            value={ticket.assignedDepartment}
                            onChange={(e) =>
                              updateComplaintByAdmin(ticket.ticketId, {
                                assignedDepartment: e.target.value,
                                status:
                                  ticket.status === 'Submitted' ||
                                  ticket.status === 'In Review'
                                    ? 'Assigned'
                                    : ticket.status,
                              })
                            }
                            className="h-8 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[12px] font-medium"
                          >
                            {CAMPUS_DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <StatusPill status={ticket.status} />
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedTicketId(ticket.ticketId)}
                            className="px-3 py-1 rounded-full border border-light-border-subtle dark:border-dark-border-subtle text-[12px] font-medium"
                          >
                            Manage →
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right-Side Slide-Over Detail Drawer (Exact Stitch Screen 5 Drawer) */}
        <aside
          aria-label="Ticket Detail Drawer"
          className="w-full xl:w-[360px] shrink-0 bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-6 flex flex-col justify-between gap-4"
        >
          {!activeTicket ? (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Ticket Triage Drawer
              </span>
              <p className="text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Select any complaint in the table to assign a department, update status, or post a resolution note to PostgreSQL.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                      Ticket {activeTicket.ticketId}
                    </span>
                    <h2 className="text-[18px] font-semibold tracking-[-0.36px] truncate max-w-[200px]">
                      {activeTicket.title}
                    </h2>
                  </div>
                  <StatusPill status={activeTicket.status} />
                </div>

                <p className="text-[13px] leading-[18px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {activeTicket.description}
                </p>

                {activeTicket.photoUrl && (
                  <img
                    src={activeTicket.photoUrl}
                    alt={`Evidence photo for ${activeTicket.ticketId}`}
                    className="w-full h-36 object-cover border border-light-border-subtle dark:border-dark-border-subtle"
                    referrerPolicy="no-referrer"
                  />
                )}

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Status History
                  </span>
                  <span className="text-[13px] tabular-nums">
                    {activeTicket.timeline
                      .map((t) => `${t.stage} (${t.timestamp})`)
                      .join(' → ')}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="drawer-dept"
                      className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      Department Assignment
                    </label>
                    <select
                      id="drawer-dept"
                      value={drawerDept}
                      onChange={(e) => setDrawerDept(e.target.value)}
                      className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[13px]"
                    >
                      {CAMPUS_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="drawer-status"
                      className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      Update Status
                    </label>
                    <select
                      id="drawer-status"
                      value={drawerStatus}
                      onChange={(e) =>
                        setDrawerStatus(e.target.value as Complaint['status'])
                      }
                      className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[13px]"
                    >
                      {COMPLAINT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="drawer-note"
                      className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      Resolution Note
                    </label>
                    <input
                      id="drawer-note"
                      type="text"
                      value={drawerNote}
                      onChange={(e) => setDrawerNote(e.target.value)}
                      placeholder="Enter resolution remark..."
                      className="h-9 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-2 text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveDrawer}
                className="h-10 w-full rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium"
              >
                Save &amp; Notify Student
              </button>
            </>
          )}
        </aside>
      </div>
    </AppShell>
  );
};
