import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface TicketIdBadgeProps {
  ticketId: string;
  className?: string;
}

export const TicketIdBadge: React.FC<TicketIdBadgeProps> = ({
  ticketId,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(ticketId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${ticketId}`}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#09070F]/[0.08] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] hover:border-[#7C3AED] tabular-nums text-[12px] font-bold text-[#7C3AED] transition-colors ${className}`}
    >
      <span>{ticketId}</span>
      {copied ? (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
          <Check className="w-3 h-3" strokeWidth={2} />
          <span>Copied</span>
        </span>
      ) : (
        <Copy className="w-3 h-3 opacity-60" strokeWidth={1.5} />
      )}
    </button>
  );
};
