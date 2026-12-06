import React, { useState } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import { FEEDBACK_SERVICES } from '../services/campusVoiceApi.js';

const RATING_LABELS: Record<number, string> = {
  1: '1 / 5 — Poor',
  2: '2 / 5 — Fair',
  3: '3 / 5 — Satisfactory',
  4: '4 / 5 — Good',
  5: '5 / 5 — Excellent',
};

export const FeedbackPage: React.FC = () => {
  const { feedbackList, submitFeedback, isLoadingData } = useCampusVoice();

  const [selectedService, setSelectedService] = useState<string>('Canteen');
  const [rating, setRating] = useState<number>(4);
  const [comment, setComment] = useState<string>('');
  const [submittedConfirmation, setSubmittedConfirmation] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setIsSaving(true);
    const ok = await submitFeedback({
      service: selectedService,
      rating,
      comment,
    });
    setIsSaving(false);
    if (ok) {
      setComment('');
      setSubmittedConfirmation(true);
      setTimeout(() => setSubmittedConfirmation(false), 4500);
    }
  };

  return (
    <AppShell
      portalLabel="Grievance Intake"
      rightSubtext="Rate campus services and share suggestions with campus administration."
    >
      <div className="flex flex-col items-center gap-6">
        <div className="w-full max-w-[740px] flex flex-col gap-1 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            02B / Campus Quality Ratings
          </span>
          <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px]">
            Campus Feedback.
          </h1>
        </div>

        {/* Campus Feedback Card (740px) */}
        <section
          aria-label="Campus Feedback"
          className="w-full max-w-[740px] bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
            <div className="flex flex-col gap-1">
              <h2 className="text-[18px] font-semibold tracking-[-0.36px]">
                Rate Campus Services
              </h2>
              <p className="text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Rate campus services and share suggestions without filing a formal ticket.
              </p>
            </div>
            <span className="text-[12px] font-medium tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {RATING_LABELS[rating]}
            </span>
          </div>

          {submittedConfirmation && (
            <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-2 text-[13px] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Feedback submitted successfully.</span>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {FEEDBACK_SERVICES.map((service) => (
              <button
                key={service}
                type="button"
                onClick={() => setSelectedService(service)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                  selectedService === service
                    ? 'bg-accent-indigo hover:bg-[#6D28D9] text-on-accent-indigo'
                    : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
                }`}
              >
                {service}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Service rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= rating
                      ? 'fill-amber-600 text-amber-600'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              aria-label="Campus feedback suggestion"
              placeholder="What is working well, and what should we improve?"
              className="h-10 flex-1 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 px-6 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium shrink-0 hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Submit Feedback'}
            </button>
          </form>
        </section>

        {/* Recent Feedback List */}
        <section
          aria-label="Past Feedback Submissions"
          className="w-full max-w-[740px] bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle flex flex-col"
        >
          <div className="p-4 border-b border-light-border-subtle dark:border-dark-border-subtle flex items-center justify-between">
            <h3 className="text-[16px] font-semibold">
              Submitted Feedback ({feedbackList.length})
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Campus Service Ratings
            </span>
          </div>

          <div className="divide-y divide-light-border-subtle dark:divide-dark-border-subtle">
            {isLoadingData ? (
              <div className="p-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Loading feedback...
              </div>
            ) : feedbackList.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                No feedback entries yet. Submit a rating above!
              </div>
            ) : (
              feedbackList.map((item) => (
                <article key={item.id} className="p-4 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-accent-indigo/10 text-accent-indigo text-[11px] font-semibold">
                        {item.service}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums font-semibold">
                        {item.rating} / 5 ★
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {item.createdAt}
                    </span>
                  </div>
                  <p className="text-[13px]">{item.comment}</p>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
