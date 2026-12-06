import React from 'react';

interface StatusPillProps {
  status: string;
  className?: string;
}

/**
 * Exact Stitch Swiss Semantic Status & Urgency Pills:
 * - Submitted / In Review / Medium: bg-amber-bg text-on-amber-bg border-amber-border
 * - Assigned / In Progress: bg-blue-bg text-on-blue-bg border-blue-border
 * - Resolved: bg-emerald-bg text-on-emerald-bg border-emerald-border
 * - Reopened / High: bg-rose-bg text-on-rose-bg border-rose-border
 * - Closed / Low: neutral surface-canvas border-subtle
 */
export const StatusPill: React.FC<StatusPillProps> = ({ status, className = '' }) => {
  const normalized = status.trim();

  let colorClasses =
    'bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted border-light-border-subtle dark:border-dark-border-subtle';

  if (normalized === 'Submitted' || normalized === 'In Review' || normalized === 'Medium') {
    colorClasses =
      'bg-amber-bg text-on-amber-bg border-amber-border dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
  } else if (normalized === 'Assigned' || normalized === 'In Progress') {
    colorClasses =
      'bg-blue-bg text-on-blue-bg border-blue-border dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
  } else if (normalized === 'Resolved') {
    colorClasses =
      'bg-emerald-bg text-on-emerald-bg border-emerald-border dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  } else if (normalized === 'Reopened' || normalized === 'High') {
    colorClasses =
      'bg-rose-bg text-on-rose-bg border-rose-border dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
  }

  return (
    <span
      className={`font-ui inline-flex items-center px-3 py-1 rounded-full border text-[12px] font-medium leading-4 tracking-[0.2px] whitespace-nowrap shrink-0 ${colorClasses} ${className}`}
    >
      {status}
    </span>
  );
};

export const UrgencyBadge: React.FC<{ urgency: string; className?: string }> = ({
  urgency,
  className = '',
}) => <StatusPill status={urgency} className={className} />;

