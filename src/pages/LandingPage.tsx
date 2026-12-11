import React from 'react';
import {
  Sun,
  Moon,
  ArrowRight,
  ArrowUpRight,
  Shield,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { CampusVoiceLogo } from '../components/CampusVoiceLogo';
import { NavbarSnowOverlay } from '../components/NavbarSnowOverlay.jsx';
import { COMPLAINT_CATEGORIES } from '../services/campusVoiceApi.js';

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme, navigate } = useCampusVoice();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#09070F] dark:text-white font-body antialiased transition-colors duration-200 overflow-x-hidden">
      {/* HERO SECTION: Asymmetric Swiss Poster Layout */}
      <div className="relative min-h-screen flex flex-col justify-between overflow-hidden px-6 md:px-12 py-6 max-w-[1440px] mx-auto">
        {/* Background Giant Lowercase Watermark "voice" */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 flex items-end justify-center overflow-hidden z-0"
        >
          <svg
            viewBox="0 0 1440 420"
            className="w-full h-auto max-h-[52vh] text-[#E4E2EC] dark:text-[#13111C]"
            preserveAspectRatio="xMidYMax meet"
          >
            <text
              x="50%"
              y="390"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Inter, sans-serif"
              fontWeight="800"
              fontSize="440"
              letterSpacing="-22"
            >
              voice
            </text>
          </svg>
        </div>

        {/* Top Bar: Balanced 3-Column Header with Centered Floating Pill Navbar */}
        <header className="relative z-20 flex flex-col lg:flex-row items-center justify-between gap-4 pt-1">
          {/* Top-Left Subtle Label (lg:w-60 balances right column so pill navbar sits dead-center) */}
          <div className="hidden lg:flex items-center lg:w-60">
            <span className="inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.2px] text-[#524F63] dark:text-[#9A96AD]">
              <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
              <span>Grievance Portal</span>
            </span>
          </div>

          {/* Top-Center Floating Pill Navbar + Separated Action Pill */}
          <div className="w-full lg:w-auto flex flex-nowrap items-center justify-center gap-3">
            <nav
              aria-label="Primary navigation"
              className="relative w-auto flex items-center justify-between gap-3 md:gap-7 px-5 py-2.5 rounded-full bg-[#09070F]/[0.05] dark:bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-[190%] border border-[#09070F]/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_-6px_rgba(9,7,15,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]"
            >
              <NavbarSnowOverlay />
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('landing')}
                  className="flex items-center shrink-0 focus:outline-none"
                >
                  <CampusVoiceLogo />
                </button>
                <span
                  aria-hidden="true"
                  className="hidden md:block h-4 w-px bg-[#E4E2EC] dark:bg-[#262236]"
                />
              </div>

              <div className="hidden md:flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="text-[12px] font-medium text-[#09070F] dark:text-white hover:text-[#7C3AED] dark:hover:text-[#7C3AED] transition-colors whitespace-nowrap"
                >
                  How It Works
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('anonymity')}
                  className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Anonymity
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('categories')}
                  className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Categories
                </button>
                <button
                  type="button"
                  onClick={() => navigate('feedback')}
                  className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Feedback
                </button>
              </div>
            </nav>

            <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#09070F]/[0.05] dark:bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-[190%] border border-[#09070F]/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_-6px_rgba(9,7,15,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light and Dark Mode"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <Moon className="w-4 h-4" strokeWidth={1.5} />
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="px-3 py-1.5 rounded-full text-[12px] font-medium text-[#09070F] dark:text-white hover:text-[#7C3AED] transition-colors whitespace-nowrap"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => navigate('submit-complaint')}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full gloss-violet text-white text-[12px] font-semibold transition-all duration-150 ease-out active:scale-[0.98] whitespace-nowrap"
              >
                <span>Report</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Top-Right 12px Micro-Paragraph */}
          <div className="w-full lg:w-60 text-left lg:text-right">
            <p className="text-[12px] leading-4 tracking-[0.2px] font-medium text-[#524F63] dark:text-[#9A96AD]">
              Centralized student grievance tracking and anonymous campus feedback.
            </p>
          </div>
        </header>

        {/* Main Asymmetric Swiss Poster Grid */}
        <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-end gap-8 pt-8 pb-4">
          {/* Bottom-Left Vertical Electric Violet Callout Block */}
          <div className="lg:col-span-4 flex flex-col justify-end items-start">
            <aside
              id="anonymity"
              className="w-full sm:w-[256px] min-h-[380px] rounded-2xl gloss-violet text-white p-6 flex flex-col justify-between"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[18px] font-semibold tracking-[-0.02em] text-white">
                    CampusVoice®
                  </span>
                  <Shield className="w-5 h-5 text-white" strokeWidth={1.5} />
                </div>
                <p className="text-[13px] leading-[18px] text-white/95">
                  Anonymous Reporting Guarantee. Protected under strict institutional privacy controls — your identity is hidden from departments and administrators.
                </p>
              </div>
              <div className="flex flex-col gap-3 pt-6 border-t border-white/20">
                <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-white/85">
                  Identity Protected
                </span>
                <button
                  type="button"
                  onClick={() => navigate('submit-complaint')}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white hover:underline w-fit"
                >
                  <span>File Anonymous Report</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </aside>
          </div>

          {/* Right-Side Stacked 4-Line Display Headline + Hero Pulse & Action */}
          <div className="lg:col-span-8 flex flex-col items-end text-right gap-6 pb-3">
            {/* Compact Floating Glass Campus Pulse Widget */}
            <div className="glass-panel glass-card-interactive rounded-2xl px-4 py-3 flex flex-wrap items-center gap-4 text-left">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Campus Pulse
                </span>
              </div>
              <span className="h-4 w-px bg-[#E4E2EC] dark:bg-white/10" />
              <div className="flex items-center gap-3 text-[12px]">
                <span className="tabular-nums font-bold text-[#09070F] dark:text-white">
                  7-Stage Verification
                </span>
                <span className="text-[#524F63] dark:text-[#9A96AD]">•</span>
                <span className="tabular-nums font-semibold text-[#7C3AED]">
                  100% Identity Protected
                </span>
              </div>
            </div>

            <h1 className="font-display font-extrabold text-[44px] sm:text-[64px] md:text-[84px] leading-[0.98] tracking-[-0.04em] text-[#09070F] dark:text-white">
              <span className="block">Your</span>
              <span className="block">Campus.</span>
              <span className="block text-[#7C3AED]">Your Voice.</span>
              <span className="block">Real Change.</span>
            </h1>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('submit-complaint')}
                className="inline-flex items-center gap-2.5 h-11 px-6 rounded-full gloss-violet text-white text-[13px] font-semibold group transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span>Raise a Complaint</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full glass-panel text-[13px] font-semibold text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors"
              >
                <span>Access Portal</span>
              </button>
            </div>
          </div>
        </main>

        {/* Bottom Edge Metadata Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#E4E2EC] dark:border-[#262236]">
          <span className="text-[12px] font-medium tabular-nums text-[#09070F] dark:text-white">
            CampusVoice // Institutional Portal
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
            >
              Student Portal ↗
            </button>
            <span className="text-[#E4E2EC] dark:text-[#262236]">|</span>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
            >
              Coordinator Queue ↗
            </button>
            <span className="text-[#E4E2EC] dark:text-[#262236]">|</span>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
            >
              Admin Command Center ↗
            </button>
          </div>
        </div>
      </div>

      {/* BELOW THE HERO: 3-Column 1px Hairline-Bordered Swiss Workflow Grid */}
      <section
        id="how-it-works"
        className="border-t border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] px-6 md:px-12 py-16"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E2EC] dark:border-[#262236] pb-6">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#524F63] dark:text-[#9A96AD] tabular-nums">
                Transparent Resolution Lifecycle
              </span>
              <h2 className="mt-1 font-display font-bold text-[28px] md:text-[36px] tracking-[-0.03em] text-[#09070F] dark:text-white">
                How CampusVoice Works.
              </h2>
            </div>
            <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] max-w-md">
              Every grievance generates an immutable audit trail from submission to student-verified closure.
            </p>
          </div>

          {/* 3-Column 1px Hairline-Bordered Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] divide-y md:divide-y-0 md:divide-x divide-[#E4E2EC] dark:divide-[#262236]">
            <article className="p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-mono font-semibold uppercase tracking-[0.06em] text-[#7C3AED] tabular-nums">
                  01 / Submit Issue
                </span>
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#09070F] dark:text-white">
                  Named or Anonymous Intake
                </h3>
                <p className="text-[14px] leading-[22px] text-[#524F63] dark:text-[#9A96AD]">
                  Select from 9 campus categories, specify building location and urgency, attach up to 2 MB of photo proof, and optionally enable database-level anonymous reporting.
                </p>
              </div>
              <div className="pt-4 border-t border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between text-[12px] text-[#524F63] dark:text-[#9A96AD] tabular-nums">
                <span>Auto Ticket ID (e.g., CV-1042)</span>
                <Lock className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
              </div>
            </article>

            <article className="p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-mono font-semibold uppercase tracking-[0.06em] text-[#7C3AED] tabular-nums">
                  02 / Department Assigned &amp; Tracked
                </span>
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#09070F] dark:text-white">
                  Scoped Coordinator Triage
                </h3>
                <p className="text-[14px] leading-[22px] text-[#524F63] dark:text-[#9A96AD]">
                  College administrators validate and route tickets to specific campus departments. Department Coordinators see only their unit’s queue and post timestamped updates.
                </p>
              </div>
              <div className="pt-4 border-t border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between text-[12px] text-[#524F63] dark:text-[#9A96AD] tabular-nums">
                <span>7-Stage Live Status Timeline</span>
                <ArrowUpRight className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
              </div>
            </article>

            <article className="p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-mono font-semibold uppercase tracking-[0.06em] text-[#7C3AED] tabular-nums">
                  03 / Verified Resolution
                </span>
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#09070F] dark:text-white">
                  Student Verification Authority
                </h3>
                <p className="text-[14px] leading-[22px] text-[#524F63] dark:text-[#9A96AD]">
                  Tickets are never closed unilaterally. Once marked Resolved, the student reviews the coordinator’s resolution note to either Verify &amp; Close or Reopen the issue.
                </p>
              </div>
              <div className="pt-4 border-t border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between text-[12px] text-[#524F63] dark:text-[#9A96AD] tabular-nums">
                <span>Verify &amp; Close / Reopen Loop</span>
                <CheckCircle2 className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* CATEGORIES & ROLE-BASED DEMO STRIP */}
      <section
        id="categories"
        className="border-t border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] px-6 md:px-12 py-14"
      >
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#524F63] dark:text-[#9A96AD] tabular-nums">
              9 Campus Domains
            </span>
            <h2 className="font-display font-bold text-[26px] tracking-[-0.03em] text-[#09070F] dark:text-white">
              Structured Grievance Categories.
            </h2>
            <p className="text-[14px] leading-[22px] text-[#524F63] dark:text-[#9A96AD]">
              Every campus facility and administrative unit is mapped to dedicated department coordinators for accountable SLA tracking.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="h-10 px-5 rounded-full gloss-violet text-white text-[13px] font-semibold transition-all duration-150 ease-out active:scale-[0.98]"
              >
                Log In / Sign Up →
              </button>
              <button
                type="button"
                onClick={() => navigate('feedback')}
                className="h-10 px-5 rounded-full border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium text-[#09070F] dark:text-white hover:border-[#7C3AED] transition-colors"
              >
                Rate Campus Services
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C]">
            {COMPLAINT_CATEGORIES.map((cat, idx) => (
              <button
                key={cat}
                type="button"
                onClick={() => navigate('submit-complaint')}
                className="p-4 text-left border-b sm:border-r border-[#E4E2EC] dark:border-[#262236] hover:bg-[#F7F6FA] dark:hover:bg-[#09070F] transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-[11px] font-mono tabular-nums text-[#7C3AED]">
                  0{idx + 1}
                </span>
                <span className="text-[13px] font-semibold text-[#09070F] dark:text-white">
                  {cat}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
