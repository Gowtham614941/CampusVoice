import React, { useState } from 'react';
import { Search, ThumbsUp, MapPin, Clock, Flame } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { StatusPill } from '../components/StatusPill';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { COMPLAINT_CATEGORIES } from '../services/campusVoiceApi.js';
import { getTargetCountdown } from '../utils/countdown';

export const CampusBoardPage: React.FC = () => {
  const { publicComplaints, toggleUpvote, isLoadingData } = useCampusVoice();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'upvotes' | 'recent'>('upvotes');

  const filtered = publicComplaints
    .filter((c) => {
      const matchesCat =
        categoryFilter === 'All' || c.category === categoryFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.ticketId.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'upvotes') {
        return (b.upvotesCount || 0) - (a.upvotesCount || 0);
      }
      return 0; // already ordered by created_at desc from API
    });

  return (
    <AppShell
      portalLabel="Student Portal"
      pageKicker="01C / PUBLIC CAMPUS ISSUE BOARD"
      pageTitle="Campus Issues."
      rightSubtext="View open campus-wide issues and upvote if you are affected too."
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Search, Sort & Category Filter Bar */}
        <section className="glass-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search public issues by ID, title, or location..."
                className="h-10 w-full rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md pl-9 pr-3 text-[13px] focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy('upvotes')}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98] ${
                  sortBy === 'upvotes'
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Most Upvoted</span>
              </button>
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98] ${
                  sortBy === 'recent'
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Most Recent</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['All', ...COMPLAINT_CATEGORIES].map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-all duration-150 ease-out active:scale-[0.98] ${
                    active
                      ? 'bg-[#7C3AED] text-white font-semibold'
                      : 'bg-white/55 dark:bg-white/[0.04] border border-[#09070F]/[0.08] dark:border-white/[0.12] text-[#524F63] dark:text-[#9A96AD] hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Public Feed */}
        {isLoadingData ? (
          <div className="glass-panel rounded-xl p-10 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
            Loading public campus issues...
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel rounded-xl p-10 text-center text-[13px] text-[#524F63] dark:text-[#9A96AD]">
            No public campus issues match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((issue) => {
              const countdown = getTargetCountdown(
                issue.targetResolutionAt,
                issue.status
              );
              const upvoted = Boolean(issue.userHasUpvoted);
              return (
                <article
                  key={issue.id}
                  className="glass-panel rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#7C3AED]/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-[12px] font-bold text-[#7C3AED]">
                          {issue.ticketId}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full border border-[#E4E2EC] dark:border-[#262236] text-[11px] font-medium text-[#524F63] dark:text-[#9A96AD]">
                          {issue.category}
                        </span>
                        <StatusPill status={issue.urgency} />
                      </div>
                      <StatusPill status={issue.status} />
                    </div>

                    <h2 className="text-[17px] font-bold tracking-tight text-[#09070F] dark:text-white">
                      {issue.title}
                    </h2>

                    <p className="text-[13px] leading-relaxed text-[#524F63] dark:text-[#9A96AD]">
                      {issue.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4E2EC] dark:border-[#262236] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#7C3AED]" strokeWidth={1.5} />
                        <span>{issue.location}</span>
                      </span>
                      {countdown && (
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums ${countdown.toneClass}`}
                        >
                          {countdown.label}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleUpvote(issue.id)}
                      className={`h-9 px-4 rounded-xl text-[12px] font-semibold inline-flex items-center gap-2 transition-all duration-150 ease-out active:scale-[0.98] ${
                        upvoted
                          ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
                          : 'border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span className="tabular-nums">
                        Affected Too · {issue.upvotesCount || 0}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
