import React, { useState } from 'react';
import {
  ArrowRight,
  Search,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';

export const StudentDashboardPage: React.FC = () => {
  const {
    complaints,
    myComplaints,
    navigate,
    selectedTicketId,
    setSelectedTicketId,
    verifyAndCloseTicket,
    reopenTicket,
    isLoadingData,
  } = useCampusVoice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reopenMode, setReopenMode] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  // Show student's own tickets
  const sourceTickets = myComplaints.length > 0 ? myComplaints : complaints;

  const totalSubmitted = sourceTickets.length;
  const inProgressCount = sourceTickets.filter(
    (c) =>
      c.status === 'Submitted' ||
      c.status === 'In Review' ||
      c.status === 'Assigned' ||
      c.status === 'In Progress' ||
      c.status === 'Reopened'
  ).length;
  const resolvedCount = sourceTickets.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;
  const pendingVerificationCount = sourceTickets.filter(
    (c) => c.status === 'Resolved'
  ).length;

  const filteredTickets = sourceTickets.filter((t) => {
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      t.ticketId.toLowerCase().includes(q) ||
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeTicket =
    sourceTickets.find((c) => c.ticketId === selectedTicketId) ||
    filteredTickets[0] ||
    sourceTickets[0] ||
    null;

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !reopenReason.trim()) return;
    await reopenTicket(activeTicket.ticketId, reopenReason);
    setReopenReason('');
    setReopenMode(false);
  };

  return (
    <AppShell portalLabel="Student Portal">
      {/* Swiss Asymmetric Hero Header Row (Stitch Screen 3) */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-light-border-subtle dark:border-dark-border-subtle pb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            01 / Overview
          </span>
          <h1 className="font-display font-bold text-[32px] md:text-[72px] md:leading-[74px] tracking-[-0.03em] text-light-on-surface dark:text-dark-on-surface">
            Student Dashboard.
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('submit-complaint')}
          className="inline-flex items-center gap-3 group w-fit focus:outline-none"
        >
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark transition-transform duration-150 group-hover:translate-x-0.5">
            <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
          </span>
          <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Raise a Complaint
          </span>
        </button>
      </section>

      {/* Top KPI Strip (4 equal cards) */}
      <section
        aria-label="Complaint summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
      >
        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Total Submitted
          </span>
          <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {String(totalSubmitted).padStart(2, '0')}
          </span>
        </article>
        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
            In Progress
          </span>
          <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums text-light-primary dark:text-dark-primary">
            {String(inProgressCount).padStart(2, '0')}
          </span>
        </article>
        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Resolved
          </span>
          <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {String(resolvedCount).padStart(2, '0')}
          </span>
        </article>
        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-4 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Pending Verification
          </span>
          <span className="font-kpi font-bold text-[36px] leading-10 tracking-[-1.08px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {String(pendingVerificationCount).padStart(2, '0')}
          </span>
        </article>
      </section>

      {/* Main Content Grid (65% Left / 35% Right matching Stitch Screen 3) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (8 cols): My Complaints */}
        <div
          id="my-complaints"
          className="lg:col-span-8 bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle flex flex-col"
        >
          <div className="p-4 border-b border-light-border-subtle dark:border-dark-border-subtle flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[18px] font-semibold tracking-[-0.36px] text-light-on-surface dark:text-dark-on-surface">
                My Complaints
              </h2>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search my complaints"
                  placeholder="Search CV-ID or title..."
                  className="h-9 w-full rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas pl-9 pr-3 text-[13px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {['All', 'In Review', 'Assigned', 'Resolved', 'Closed'].map(
                (st) => {
                  const active = statusFilter === st;
                  let pillClass =
                    'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted';
                  if (active || st === 'All') {
                    if (active) {
                      pillClass =
                        'bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark';
                    }
                  } else if (st === 'In Review') {
                    pillClass =
                      'bg-amber-bg text-on-amber-bg border border-amber-border dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
                  } else if (st === 'Assigned') {
                    pillClass =
                      'bg-blue-bg text-on-blue-bg border border-blue-border dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
                  } else if (st === 'Resolved') {
                    pillClass =
                      'bg-emerald-bg text-on-emerald-bg border border-emerald-border dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
                  }
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-[12px] leading-4 tracking-[0.2px] font-medium transition-all duration-150 ease-out active:scale-[0.98] hover:border-[#7C3AED]/60 hover:text-[#7C3AED] ${pillClass}`}
                    >
                      {st}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="divide-y divide-light-border-subtle dark:divide-dark-border-subtle">
            {isLoadingData ? (
              <div className="p-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Loading complaints...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center gap-3">
                <p className="text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  No complaints stored in PostgreSQL yet. Submit your first campus complaint to generate a live ticket!
                </p>
                <button
                  type="button"
                  onClick={() => navigate('submit-complaint')}
                  className="px-4 py-2 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  + Submit First Complaint →
                </button>
              </div>
            ) : (
              filteredTickets.map((ticket) => (
                <article
                  key={ticket.ticketId}
                  onClick={() => {
                    setSelectedTicketId(ticket.ticketId);
                    setReopenMode(false);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setSelectedTicketId(ticket.ticketId);
                    }
                  }}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-light-surface-canvas dark:hover:bg-dark-surface-canvas transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-medium tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {ticket.ticketId}
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle text-[11px] font-semibold text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {ticket.category}
                      </span>
                      {ticket.isAnonymous && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                          <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Anonymous</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {ticket.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusPill status={ticket.status} />
                    <span className="text-[12px] font-medium tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {ticket.updatedAt}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Right (4 cols): Deep Indigo Callout + Active Ticket Timeline */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-none bg-accent-indigo text-on-accent-indigo p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-on-accent-indigo">
                Privacy Guarantee
              </span>
            </div>
            <p className="text-[14px] leading-[22px] text-on-accent-indigo">
              Submit anonymously under strict institutional privacy controls.
            </p>
            <button
              type="button"
              onClick={() => navigate('submit-complaint')}
              className="text-[12px] font-medium text-on-accent-indigo hover:underline w-fit"
            >
              File Anonymous Ticket →
            </button>
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[18px] font-semibold tracking-[-0.36px] text-light-on-surface dark:text-dark-on-surface">
                Ticket Timeline
              </span>
              <span className="text-[12px] font-medium tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {activeTicket ? activeTicket.ticketId : 'No Ticket Selected'}
              </span>
            </div>

            {!activeTicket ? (
              <p className="text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Submit a complaint to view its resolution timeline here.
              </p>
            ) : (
              <>
                <ol className="flex flex-col gap-3 border-l-2 border-light-border-subtle dark:border-dark-border-subtle pl-4">
                  {activeTicket.timeline.map((step, idx) => (
                    <li key={idx} className="flex flex-col gap-1">
                      <span className="text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface">
                        {step.stage}
                      </span>
                      <span className="text-[13px] tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {step.timestamp}
                      </span>
                    </li>
                  ))}
                </ol>

                {activeTicket.status === 'Resolved' && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-light-border-subtle dark:border-dark-border-subtle">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => verifyAndCloseTicket(activeTicket.ticketId)}
                        className="h-10 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium"
                      >
                        Verify &amp; Close
                      </button>
                      <button
                        type="button"
                        onClick={() => setReopenMode((p) => !p)}
                        className="h-10 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium"
                      >
                        Reopen
                      </button>
                    </div>
                    {reopenMode && (
                      <form onSubmit={handleReopenSubmit} className="flex flex-col gap-2">
                        <input
                          type="text"
                          required
                          value={reopenReason}
                          onChange={(e) => setReopenReason(e.target.value)}
                          placeholder="Reason for reopening..."
                          className="h-9 px-3 border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface text-[12px]"
                        />
                        <button
                          type="submit"
                          className="h-8 rounded-full bg-rose-600 text-white text-[12px] font-medium"
                        >
                          Confirm Reopen
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
};
