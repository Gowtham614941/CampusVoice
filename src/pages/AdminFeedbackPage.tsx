import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useCampusVoice } from '../context/CampusVoiceContext';

export const AdminFeedbackPage: React.FC = () => {
  const { currentUser, feedbackList, isLoadingData } = useCampusVoice();
  const [ratingFilter, setRatingFilter] = useState<'All' | '5' | '4' | '3below'>('All');

  if (!currentUser) return null;

  const isCoordinator = currentUser.dbRole === 'department_coordinator';

  if (isCoordinator && !currentUser.department) {
    return (
      <AppShell
        isAdminPortal
        portalLabel="COORDINATOR · UNASSIGNED"
        pageKicker="02 / SERVICE SATISFACTION"
        pageTitle="Department Feedback."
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
      </AppShell>
    );
  }

  const scopedFeedback =
    isCoordinator && currentUser.department
      ? feedbackList.filter((f) =>
          currentUser.department!
            .toLowerCase()
            .includes(f.service.toLowerCase().split(' ')[0])
        )
      : feedbackList;

  const filteredFeedback = scopedFeedback.filter((f) => {
    if (ratingFilter === '5') return f.rating === 5;
    if (ratingFilter === '4') return f.rating === 4;
    if (ratingFilter === '3below') return f.rating <= 3;
    return true;
  });

  const avgNumeric =
    scopedFeedback.length > 0
      ? scopedFeedback.reduce((sum, f) => sum + f.rating, 0) / scopedFeedback.length
      : 0;
  const avgRating = scopedFeedback.length > 0 ? avgNumeric.toFixed(1) : '—';

  const starCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: scopedFeedback.filter((f) => f.rating === star).length,
  }));

  return (
    <AppShell
      isAdminPortal
      portalLabel={
        isCoordinator
          ? `COORDINATOR · ${(currentUser.department || 'DEPARTMENT').toUpperCase()}`
          : 'College Administration'
      }
      pageKicker={
        isCoordinator ? '02 / SERVICE SATISFACTION' : '03 / SERVICE SATISFACTION'
      }
      pageTitle={
        isCoordinator
          ? `${currentUser.department || 'Department'} Feedback.`
          : 'Campus Feedback.'
      }
      rightSubtext="Read-only aggregated student ratings and service suggestions."
    >
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-7">
        {/* Department Satisfaction Summary */}
        <section className="glass-panel rounded-xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Overall Average Rating */}
          <div className="lg:col-span-5 flex flex-col gap-2 lg:border-r lg:border-[#E4E2EC] dark:lg:border-[#262236] lg:pr-6">
            <span className="font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              {isCoordinator ? 'Department Average Rating' : 'Overall Campus Rating'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display font-mono tabular-nums text-[40px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
                {avgRating}
              </span>
              <span className="font-mono text-[16px] text-[#524F63] dark:text-[#9A96AD]">
                / 5.0
              </span>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(avgNumeric)
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-[#E4E2EC] dark:text-[#262236]'
                  }`}
                  strokeWidth={1.5}
                />
              ))}
              <span className="ml-2 font-mono tabular-nums text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                {scopedFeedback.length} reviews
              </span>
            </div>
          </div>

          {/* Right: 5-star to 1-star Distribution Bars */}
          <div className="lg:col-span-7 space-y-2.5">
            {starCounts.map(({ star, count }) => {
              const pct =
                scopedFeedback.length > 0
                  ? Math.round((count / scopedFeedback.length) * 100)
                  : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-[12px]">
                  <span className="w-10 font-mono tabular-nums font-semibold text-[#09070F] dark:text-white shrink-0">
                    {star} ★
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-[#09070F]/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full gloss-violet transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono tabular-nums text-[#524F63] dark:text-[#9A96AD] shrink-0">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Student Suggestions Feed */}
        <section className="glass-panel rounded-xl overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-[#E4E2EC] dark:border-[#262236] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-[18px] font-bold tracking-[-0.03em]">
              Student Suggestions ({filteredFeedback.length})
            </h2>

            <div className="flex items-center gap-2 overflow-x-auto">
              {(
                [
                  { id: 'All', label: 'All Ratings' },
                  { id: '5', label: '5 ★' },
                  { id: '4', label: '4 ★' },
                  { id: '3below', label: '3 ★ & Below' },
                ] as const
              ).map((pill) => {
                const active = ratingFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setRatingFilter(pill.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[12px] font-ui font-medium whitespace-nowrap transition-all duration-150 ease-out active:scale-[0.98] ${
                      active
                        ? 'gloss-violet text-white font-semibold'
                        : 'bg-white/55 dark:bg-white/[0.04] border border-[#09070F]/[0.08] dark:border-white/[0.12] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[#E4E2EC] dark:divide-[#262236]">
            {isLoadingData ? (
              <div className="p-8 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                Loading feedback...
              </div>
            ) : filteredFeedback.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                No feedback entries match this filter yet.
              </div>
            ) : (
              filteredFeedback.map((item) => (
                <article
                  key={item.id}
                  className="p-5 sm:p-6 flex flex-col gap-2 hover:bg-[#F7F6FA] dark:hover:bg-[#191624] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#7C3AED]/10 text-[#7C3AED] font-ui text-[11px] font-semibold">
                        {item.service}
                      </span>
                      <span className="font-mono tabular-nums text-[12px] font-semibold text-amber-600 dark:text-amber-400">
                        {item.rating} / 5 ★
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                      {item.createdAt}
                    </span>
                  </div>
                  <p className="text-[14px] text-[#09070F] dark:text-white">
                    {item.comment}
                  </p>
                  <span className="text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                    Submitted by {item.submitterName}
                  </span>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
