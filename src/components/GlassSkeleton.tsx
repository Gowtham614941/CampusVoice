import React from 'react';
import { Inbox } from 'lucide-react';

export const GlassSkeletonList: React.FC<{ rows?: number }> = ({ rows = 3 }) => {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="glass-panel rounded-xl p-4 space-y-2.5 animate-pulse"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-3.5 w-24 rounded-full bg-[#09070F]/10 dark:bg-white/10" />
            <div className="h-5 w-20 rounded-full bg-[#7C3AED]/15" />
          </div>
          <div className="h-4 w-3/4 rounded-full bg-[#09070F]/10 dark:bg-white/10" />
          <div className="h-3 w-1/2 rounded-full bg-[#09070F]/[0.06] dark:bg-white/[0.06]" />
        </div>
      ))}
    </div>
  );
};

interface GlassEmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const GlassEmptyState: React.FC<GlassEmptyStateProps> = ({
  title,
  description,
  action,
}) => {
  return (
    <div className="p-10 flex flex-col items-center text-center gap-3">
      <div className="w-11 h-11 rounded-2xl glass-panel flex items-center justify-center text-[#7C3AED]">
        <Inbox className="w-5 h-5" strokeWidth={1.5} />
      </div>
      <div className="space-y-1 max-w-sm">
        <p className="text-[14px] font-semibold text-[#09070F] dark:text-white">
          {title}
        </p>
        <p className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
          {description}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};
