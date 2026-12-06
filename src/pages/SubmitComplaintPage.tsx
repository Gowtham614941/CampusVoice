import React, { useState, useRef } from 'react';
import { Shield, Upload, X, AlertCircle, CheckCircle2, Star } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import {
  COMPLAINT_CATEGORIES,
  FEEDBACK_SERVICES,
} from '../services/campusVoiceApi.js';

export const SubmitComplaintPage: React.FC = () => {
  const { createComplaint, submitFeedback, navigate } = useCampusVoice();

  const [isAnonymous, setIsAnonymous] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Wi-Fi and IT');
  const [location, setLocation] = useState('');
  const [urgency, setUrgency] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoMeta, setPhotoMeta] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Compact Campus Feedback section (matching Stitch Screen 4)
  const [feedbackService, setFeedbackService] = useState('Canteen');
  const [feedbackRating, setFeedbackRating] = useState(4);
  const [feedbackComment, setFeedbackComment] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError(
        `Image size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 2.00 MB limit.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1000;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setPhotoPreview(compressedDataUrl);
          const originalKb = Math.round(file.size / 1024);
          const compressedKb = Math.round((compressedDataUrl.length * 3) / 4 / 1024);
          setPhotoMeta(`${file.name} (${originalKb} KB → ${compressedKb} KB)`);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !description.trim()) return;
    setIsSaving(true);
    const ticketId = await createComplaint({
      title,
      category,
      location,
      urgency,
      description,
      isAnonymous,
      photoUrl: photoPreview,
    });
    setIsSaving(false);
    if (ticketId) {
      navigate('student-dashboard', ticketId);
    }
  };

  const handleQuickFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackComment.trim()) return;
    const ok = await submitFeedback({
      service: feedbackService,
      rating: feedbackRating,
      comment: feedbackComment,
    });
    if (ok) {
      setFeedbackComment('');
    }
  };

  return (
    <AppShell
      portalLabel="Grievance Intake"
      rightSubtext="Report campus issues with optional database-level identity masking."
    >
      {/* Main Centered 740px Swiss Form + Feedback (Stitch Screen 4) */}
      <div className="flex flex-col items-center gap-6">
        {/* Swiss Asymmetric Header */}
        <div className="w-full max-w-[740px] flex flex-col gap-1 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            02 / Submit &amp; Rate
          </span>
          <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px] text-light-on-surface dark:text-dark-on-surface">
            Submit a Complaint.
          </h1>
        </div>

        {/* Submit Complaint Card (740px) */}
        <section
          aria-label="Submit Complaint Form"
          className="w-full max-w-[740px] bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle flex flex-col"
        >
          <div className="bg-accent-indigo text-on-accent-indigo px-6 py-4 flex items-center justify-between gap-4 rounded-none">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.5} />
              <div className="flex flex-col gap-1">
                <span className="text-[18px] font-semibold tracking-[-0.36px] text-on-accent-indigo">
                  Submit Anonymously
                </span>
                <p className="text-[13px] leading-[18px] text-on-accent-indigo opacity-90">
                  Your name and roll number are stripped from coordinator and standard admin views.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isAnonymous}
              aria-label="Toggle Submit Anonymously"
              onClick={() => setIsAnonymous((p) => !p)}
              className={`relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full transition-colors duration-150 ${
                isAnonymous ? 'bg-white' : 'bg-[#09070F]/40'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform duration-150 ${
                  isAnonymous
                    ? 'translate-x-5 bg-accent-indigo'
                    : 'translate-x-0 bg-white'
                }`}
              />
            </button>
          </div>

          <form className="p-6 flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="cv-title"
                className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                Complaint Title
              </label>
              <input
                id="cv-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Block B 2nd Floor Wi-Fi Access Point Offline"
                className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cv-category"
                  className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  Category
                </label>
                <select
                  id="cv-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cv-location"
                  className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  Campus Location / Building
                </label>
                <input
                  id="cv-location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Academic Block B, 2nd Floor"
                  className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Urgency
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setUrgency('Low')}
                  className={`h-10 rounded-none border text-[12px] font-medium ${
                    urgency === 'Low'
                      ? 'border-accent-indigo bg-accent-indigo text-white'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                >
                  Low
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('Medium')}
                  className={`h-10 rounded-none border text-[12px] font-medium ${
                    urgency === 'Medium'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                >
                  Medium
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('High')}
                  className={`h-10 rounded-none border text-[12px] font-medium ${
                    urgency === 'High'
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                >
                  High
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="cv-description"
                className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                Detailed Description
              </label>
              <textarea
                id="cv-description"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe when the issue started and how it affects students..."
                className="w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 py-2 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {!photoPreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas p-4 flex items-center justify-center gap-2 text-center hover:border-light-primary transition-colors"
              >
                <Upload
                  className="w-5 h-5 text-light-on-surface-muted dark:text-dark-on-surface-muted"
                  strokeWidth={1.5}
                />
                <span className="text-[12px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Attach evidence photo — optional, max 2 MB
                </span>
              </button>
            ) : (
              <div className="border border-light-border-subtle dark:border-dark-border-subtle p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                    {photoMeta}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoPreview('');
                      setPhotoMeta('');
                    }}
                    className="text-[11px] text-rose-600 inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Remove
                  </button>
                </div>
                <img
                  src={photoPreview}
                  alt="Evidence preview"
                  className="w-full max-h-40 object-cover"
                />
              </div>
            )}

            {uploadError && (
              <div className="text-[12px] text-rose-600 inline-flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-border-subtle dark:border-dark-border-subtle">
              <button
                type="button"
                onClick={() => navigate('student-dashboard')}
                className="h-10 px-6 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface text-[12px] font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 px-6 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium disabled:opacity-60"
              >
                {isSaving ? 'Saving to PostgreSQL...' : 'Submit Complaint →'}
              </button>
            </div>
          </form>
        </section>

        {/* Compact Campus Feedback Card (matching Stitch Screen 4) */}
        <section
          id="campus-feedback"
          aria-label="Campus Feedback"
          className="w-full max-w-[740px] bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-border-subtle dark:border-dark-border-subtle pb-3">
            <div className="flex flex-col gap-1">
              <h2 className="text-[18px] font-semibold tracking-[-0.36px]">
                Campus Feedback
              </h2>
              <p className="text-[13px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Rate campus services and share suggestions without filing a formal ticket.
              </p>
            </div>
            <span className="text-[12px] font-medium tabular-nums text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {feedbackRating} / 5
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FEEDBACK_SERVICES.map((srv) => (
              <button
                key={srv}
                type="button"
                onClick={() => setFeedbackService(srv)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium ${
                  feedbackService === srv
                    ? 'bg-accent-indigo text-on-accent-indigo'
                    : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle'
                }`}
              >
                {srv}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Service rating">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFeedbackRating(s)}
                className="p-1"
              >
                <Star
                  className={`w-6 h-6 ${
                    s <= feedbackRating
                      ? 'fill-amber-600 text-amber-600'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>

          <form onSubmit={handleQuickFeedback} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              aria-label="Campus feedback suggestion"
              placeholder="What is working well, and what should we improve?"
              className="h-10 flex-1 rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 px-6 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium shrink-0"
            >
              Submit Feedback
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
};
