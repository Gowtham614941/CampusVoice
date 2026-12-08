export interface CountdownInfo {
  label: string;
  isOverdue: boolean;
  toneClass: string;
}

export function getTargetCountdown(
  targetIso: string | null | undefined,
  status: string
): CountdownInfo | null {
  if (!targetIso || status === 'Resolved' || status === 'Closed') {
    return null;
  }
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diffMs = targetMs - Date.now();
  const absHours = Math.max(1, Math.round(Math.abs(diffMs) / (1000 * 60 * 60)));

  if (diffMs < 0) {
    const text =
      absHours >= 48
        ? `Overdue by ${Math.round(absHours / 24)}d`
        : `Overdue by ${absHours}h`;
    return {
      label: text,
      isOverdue: true,
      toneClass:
        'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
    };
  }

  const text =
    absHours >= 48
      ? `Due in ${Math.round(absHours / 24)}d`
      : `Due in ${absHours}h`;

  if (absHours <= 6) {
    return {
      label: text,
      isOverdue: false,
      toneClass:
        'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    };
  }

  return {
    label: text,
    isOverdue: false,
    toneClass:
      'border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] text-[#524F63] dark:text-[#9A96AD]',
  };
}
