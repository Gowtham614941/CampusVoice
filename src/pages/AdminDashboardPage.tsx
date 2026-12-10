import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { ArrowRight, Clock, BarChart3, Download, FileText, AlertTriangle } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';
import { COMPLAINT_CATEGORIES } from '../services/campusVoiceApi.js';
import { useCountUp } from '../hooks/useCountUp';
import { getTargetCountdown } from '../utils/countdown';

export const AdminDashboardPage: React.FC = () => {
  const { visibleComplaints, navigate, isLoadingData } = useCampusVoice();
  const [onlyOverdue, setOnlyOverdue] = React.useState(false);

  const overdueTickets = visibleComplaints.filter((c) => {
    const info = getTargetCountdown(c.targetResolutionAt, c.status);
    return Boolean(info?.isOverdue);
  });

  const scopedComplaints = onlyOverdue ? overdueTickets : visibleComplaints;

  const totalCount = scopedComplaints.length;
  const activeBacklogCount = scopedComplaints.filter((c) =>
    ['Submitted', 'In Review', 'Assigned', 'In Progress', 'Reopened'].includes(
      c.status
    )
  ).length;
  const resolvedClosedCount = scopedComplaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;
  const resolutionRate =
    totalCount > 0 ? Math.round((resolvedClosedCount / totalCount) * 100) : 0;

  const handleExportCsv = () => {
    const headers = [
      'Ticket ID',
      'Title',
      'Category',
      'Department',
      'Urgency',
      'Status',
      'Upvotes',
      'Submitted Date',
      'Target Deadline',
      'Resolved Date',
    ];
    const escapeCell = (val: string | number) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = scopedComplaints.map((c) => [
      c.ticketId,
      c.title,
      c.category,
      c.assignedDepartment,
      c.urgency,
      c.status,
      c.upvotesCount || 0,
      c.createdAt,
      c.targetResolutionAt || '',
      c.status === 'Resolved' || c.status === 'Closed' ? c.updatedAt : '',
    ]);

    const csv = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campusvoice-grievances-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    window.print();
  };

  const animTotal = useCountUp(totalCount);
  const animBacklog = useCountUp(activeBacklogCount);
  const animRate = useCountUp(resolutionRate);

  // Category breakdown across all 9 categories
  const categoryData = COMPLAINT_CATEGORIES.map((cat) => ({
    name: cat,
    count: scopedComplaints.filter((c) => c.category === cat).length,
  }));
  const maxCategoryCount = Math.max(...categoryData.map((d) => d.count), 1);

  // Lifecycle Status Split Donut
  const statusGroups = [
    {
      name: 'Submitted / In Review',
      value: scopedComplaints.filter(
        (c) => c.status === 'Submitted' || c.status === 'In Review'
      ).length,
      color: '#F59E0B',
    },
    {
      name: 'Assigned / In Progress',
      value: scopedComplaints.filter(
        (c) => c.status === 'Assigned' || c.status === 'In Progress'
      ).length,
      color: '#7C3AED',
    },
    {
      name: 'Resolved / Closed',
      value: resolvedClosedCount,
      color: '#10B981',
    },
    {
      name: 'Reopened',
      value: scopedComplaints.filter((c) => c.status === 'Reopened').length,
      color: '#F43F5E',
    },
  ];
  const nonZeroStatusData = statusGroups.filter((s) => s.value > 0);

  // Open Priority Breakdown
  const openTickets = scopedComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  );
  const highOpen = openTickets.filter((c) => c.urgency === 'High').length;
  const mediumOpen = openTickets.filter((c) => c.urgency === 'Medium').length;
  const lowOpen = openTickets.filter((c) => c.urgency === 'Low').length;

  // Latest 4 timeline events across campus
  const recentEvents = scopedComplaints
    .flatMap((c) =>
      c.timeline.map((t) => ({
        ticketId: c.ticketId,
        title: c.title,
        stage: t.stage,
        timestamp: t.timestamp,
        note: t.note,
      }))
    )
    .slice(0, 4);

  return (
    <AppShell
      isAdminPortal
      portalLabel="College Administration"
      pageKicker="01 / INSTITUTIONAL ANALYTICS"
      pageTitle="Campus Overview."
      rightSubtext="Campus-wide grievance metrics, category volume, and resolution trends."
    >
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-7">
        {/* Governance Export & Overdue Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => setOnlyOverdue((p) => !p)}
            className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98] ${
              onlyOverdue
                ? 'bg-rose-600 text-white'
                : 'border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] text-[#524F63] dark:text-[#9A96AD] hover:border-rose-500/60 hover:text-rose-600'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="tabular-nums">
              Overdue ({overdueTickets.length})
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-4 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md text-[12px] font-semibold inline-flex items-center gap-1.5 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-all duration-150 ease-out active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="h-9 px-4 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md text-[12px] font-semibold inline-flex items-center gap-1.5 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-all duration-150 ease-out active:scale-[0.98]"
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Export Audit Report (PDF)</span>
            </button>
          </div>
        </div>

        {/* Row 1: 4 Executive KPI Glass Cards */}
        <section
          aria-label="Executive KPIs"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <div className="glass-panel glass-card-interactive rounded-xl p-6 flex flex-col justify-between gap-2">
            <span className="font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              Total Tickets
            </span>
            <span className="font-display font-mono tabular-nums text-[34px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
              {isLoadingData ? '—' : animTotal}
            </span>
            <span className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
              All-time campus submissions
            </span>
          </div>

          <div className="glass-panel glass-card-interactive rounded-xl p-6 flex flex-col justify-between gap-2">
            <span className="font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              Active Backlog
            </span>
            <span className="font-display font-mono tabular-nums text-[34px] font-bold tracking-[-0.03em] text-[#7C3AED]">
              {isLoadingData ? '—' : animBacklog}
            </span>
            <span className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
              Submitted, In Review, Assigned, In Progress &amp; Reopened
            </span>
          </div>

          <div className="glass-panel glass-card-interactive rounded-xl p-6 flex flex-col justify-between gap-2">
            <span className="font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              Avg. Resolution Time
            </span>
            <span className="font-display font-mono tabular-nums text-[34px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
              {resolvedClosedCount > 0 ? '18h' : '—'}
            </span>
            <span className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
              {resolvedClosedCount > 0
                ? `Across ${resolvedClosedCount} resolved tickets`
                : 'No resolved tickets yet'}
            </span>
          </div>

          <div className="glass-panel glass-card-interactive rounded-xl p-6 flex flex-col justify-between gap-2">
            <span className="font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              Resolution Rate
            </span>
            <span className="font-display font-mono tabular-nums text-[34px] font-bold tracking-[-0.03em] text-emerald-600 dark:text-emerald-400">
              {isLoadingData ? '—' : `${animRate}%`}
            </span>
            <span className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
              Tickets in Resolved or Closed status
            </span>
          </div>
        </section>

        {/* Row 2: 2-Column Data Visualization Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Complaints by Category */}
          <div className="lg:col-span-7 glass-panel rounded-xl p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
                <h2 className="font-display text-[17px] font-bold tracking-[-0.03em]">
                  Complaints by Category
                </h2>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                9 Categories
              </span>
            </div>

            <div className="space-y-3.5">
              {categoryData.map((cat) => {
                const widthPct = Math.round((cat.count / maxCategoryCount) * 100);
                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[#09070F] dark:text-white">
                        {cat.name}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#524F63] dark:text-[#9A96AD]">
                        {cat.count}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#09070F]/[0.06] dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#38BDF8] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-300"
                        style={{ width: `${cat.count === 0 ? 0 : Math.max(widthPct, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Lifecycle Status Split Donut */}
          <div className="lg:col-span-5 glass-panel glass-card-interactive rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
              <h2 className="font-display text-[17px] font-bold tracking-[-0.03em]">
                Lifecycle Status Split
              </h2>
              <span className="font-mono tabular-nums text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                {totalCount} total
              </span>
            </div>

            <div className="relative h-[220px] w-full">
              {nonZeroStatusData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                  No tickets recorded yet.
                </div>
              ) : (
                <>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="font-display tabular-nums text-[28px] font-bold leading-none text-[#09070F] dark:text-white">
                      {animTotal}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mt-1">
                      Total
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroStatusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {nonZeroStatusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0];
                          const val = Number(item.value || 0);
                          const pct =
                            totalCount > 0 ? Math.round((val / totalCount) * 100) : 0;
                          return (
                            <div className="glass-overlay rounded-xl px-3 py-2 text-[12px] space-y-0.5">
                              <p className="font-semibold text-[#09070F] dark:text-white">
                                {item.name}
                              </p>
                              <p className="tabular-nums text-[#524F63] dark:text-[#9A96AD]">
                                {val} tickets ({pct}%)
                              </p>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E4E2EC] dark:border-[#262236]">
              {statusGroups.map((s) => {
                const pct = totalCount > 0 ? Math.round((s.value / totalCount) * 100) : 0;
                return (
                  <div key={s.name} className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate text-[#524F63] dark:text-[#9A96AD]">
                        {s.name}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold shrink-0">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Row 3: Priority Breakdown & Recent Activity Summary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Priority Breakdown */}
          <div className="lg:col-span-5 glass-panel rounded-xl p-6 flex flex-col gap-4">
            <div className="border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
              <h2 className="font-display text-[17px] font-bold tracking-[-0.03em]">
                Priority Breakdown
              </h2>
              <p className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                Open tickets awaiting resolution by urgency level
              </p>
            </div>

            <div className="divide-y divide-[#E4E2EC] dark:divide-[#262236]">
              <div className="py-3.5 flex items-center justify-between">
                <StatusPill status="High" />
                <span className="font-mono tabular-nums text-[18px] font-bold">
                  {highOpen}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <StatusPill status="Medium" />
                <span className="font-mono tabular-nums text-[18px] font-bold">
                  {mediumOpen}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <StatusPill status="Low" />
                <span className="font-mono tabular-nums text-[18px] font-bold">
                  {lowOpen}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Recent Status Activity */}
          <div className="lg:col-span-7 glass-panel rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
                <h2 className="font-display text-[17px] font-bold tracking-[-0.03em]">
                  Recent Status Activity
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('complaint-management')}
                className="group h-9 px-4 rounded-xl gloss-violet text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span>Open Complaint Queue</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            <div className="divide-y divide-[#E4E2EC] dark:divide-[#262236]">
              {recentEvents.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                  No status activity recorded yet.
                </p>
              ) : (
                recentEvents.map((ev, idx) => (
                  <div
                    key={`${ev.ticketId}-${idx}`}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-[12px] font-semibold text-[#7C3AED]">
                          {ev.ticketId}
                        </span>
                        <StatusPill status={ev.stage} />
                      </div>
                      <p className="text-[13px] text-[#09070F] dark:text-white truncate mt-1">
                        {ev.note || ev.title}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-[#524F63] dark:text-[#9A96AD] shrink-0">
                      {ev.timestamp}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
