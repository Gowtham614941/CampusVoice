import React, { useState, useRef, useEffect } from 'react';
import { Shield, Upload, X, AlertCircle, CheckCircle2, Star, Globe, Sparkles } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { AppShell } from '../components/AppShell';
import {
  COMPLAINT_CATEGORIES,
  FEEDBACK_SERVICES,
} from '../services/campusVoiceApi.js';

export const SubmitComplaintPage: React.FC = () => {
  const { createComplaint, submitFeedback, publicComplaints, navigate } =
    useCampusVoice();

  const [isAnonymous, setIsAnonymous] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [title, setTitle] = useState('');
  const [similarIssue, setSimilarIssue] = useState<{
    ticketId: string;
    title: string;
  } | null>(null);
  const [dismissedHint, setDismissedHint] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<string | null>(
    null
  );
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [category, setCategory] = useState('Wi-Fi and IT');
  const [location, setLocation] = useState('');
  const [urgency, setUrgency] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoMeta, setPhotoMeta] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);

  // Compact Campus Feedback section (matching Stitch Screen 4)
  const [feedbackService, setFeedbackService] = useState('Canteen');
  const [feedbackRating, setFeedbackRating] = useState(4);
  const [feedbackComment, setFeedbackComment] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = `${title} ${description}`.toLowerCase().trim();
    if (query.length < 6) {
      setSimilarIssue(null);
      setSuggestedCategory(null);
      return;
    }

    const timer = setTimeout(() => {
      // 1. Smart duplicate detection against open public issues
      const words = query.split(/\s+/).filter((w) => w.length >= 4);
      if (words.length > 0 && !dismissedHint) {
        const match = publicComplaints.find((issue) => {
          const hay = `${issue.title} ${issue.description} ${issue.location}`.toLowerCase();
          const hits = words.filter((w) => hay.includes(w)).length;
          return hits >= Math.min(2, words.length);
        });
        setSimilarIssue(
          match ? { ticketId: match.ticketId, title: match.title } : null
        );
      }

      // 2. Smart category hint
      if (!categoryTouched) {
        const rules: [string, string[]][] = [
          ['Wi-Fi and IT', ['wifi', 'wi-fi', 'internet', 'router', 'network', 'projector', 'computer']],
          ['Hostel', ['hostel', 'room', 'warden', 'bed', 'mess', 'washroom', 'geyser']],
          ['Canteen', ['canteen', 'food', 'cafeteria', 'hygiene', 'meal']],
          ['Transportation', ['bus', 'shuttle', 'transport', 'parking', 'route']],
          ['Safety', ['security', 'guard', 'camera', 'cctv', 'lighting', 'harassment']],
          ['Academics', ['exam', 'grade', 'timetable', 'lecture', 'lab', 'faculty']],
          ['Infrastructure', ['ac', 'fan', 'water', 'cooler', 'roof', 'leak', 'chair', 'elevator']],
          ['Administration', ['id card', 'certificate', 'fee', 'office', 'scholarship']],
        ];
        const found = rules.find(([, kws]) =>
          kws.some((kw) => query.includes(kw))
        );
        setSuggestedCategory(found && found[0] !== category ? found[0] : null);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [title, description, publicComplaints, dismissedHint, categoryTouched, category]);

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
      isPublic,
      photoUrl: photoPreview,
    });
    setIsSaving(false);
    if (ticketId) {
      setSubmittedTicketId(ticketId);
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
      rightSubtext="Report campus issues with optional anonymous identity protection."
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
          className="w-full max-w-3xl glass-panel rounded-xl overflow-hidden flex flex-col"
        >
          {submittedTicketId ? (
            <div className="p-8 sm:p-10 flex flex-col items-center text-center gap-5 animate-fadeIn">
              <div className="w-12 h-12 rounded-full border border-[#7C3AED]/30 bg-[#7C3AED]/10 flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6 text-[#7C3AED]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 13l4 4L19 7" className="animate-checkDraw" />
                </svg>
              </div>
              <div className="space-y-1.5">
                <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                  Complaint Logged
                </span>
                <h2 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
                  Your grievance has been submitted
                </h2>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] max-w-md">
                  {isAnonymous
                    ? 'Your identity is protected under strict institutional privacy controls.'
                    : 'You can track every status update in real time from My Complaints.'}
                </p>
              </div>
              <div className="inline-flex items-center gap-3 px-4 py-2.5 border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#13111C]">
                <span className="font-mono tabular-nums text-[15px] font-bold text-[#09070F] dark:text-white">
                  {submittedTicketId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(submittedTicketId);
                    setCopiedTicket(true);
                    setTimeout(() => setCopiedTicket(false), 2000);
                  }}
                  className="font-ui px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#09070F] text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] transition-all duration-150 ease-out"
                >
                  {copiedTicket ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('my-complaints', submittedTicketId)}
                  className="group font-ui h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  <span>View in My Complaints</span>
                  <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedTicketId(null);
                    setTitle('');
                    setLocation('');
                    setDescription('');
                    setPhotoPreview('');
                    setPhotoMeta('');
                  }}
                  className="font-ui h-10 px-5 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Submit Another Issue
                </button>
              </div>
            </div>
          ) : (
          <>
          <div
            className={`px-6 py-4 flex items-center justify-between gap-4 rounded-none border-b transition-colors duration-200 ${
              isAnonymous
                ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-[#09070F] dark:text-white'
                : 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <div className="flex items-start gap-3">
              <Shield
                className={`w-5 h-5 shrink-0 mt-0.5 transition-transform duration-200 ${
                  isAnonymous ? 'text-[#7C3AED] scale-110' : 'text-[#524F63] dark:text-[#9A96AD]'
                }`}
                strokeWidth={1.5}
              />
              <div className="flex flex-col gap-1">
                <span className="font-display text-[18px] font-semibold tracking-[-0.03em]">
                  Submit Anonymously
                </span>
                <p className="text-[13px] leading-[18px] text-[#524F63] dark:text-[#9A96AD] transition-opacity duration-200">
                  {isAnonymous
                    ? 'Protected under strict institutional privacy controls — your identity is hidden from departments and administrators.'
                    : 'Your name and roll number will be visible to the assigned coordinator.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isAnonymous}
              aria-label="Toggle Submit Anonymously"
              onClick={() => setIsAnonymous((p) => !p)}
              className={`relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                isAnonymous ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-out ${
                  isAnonymous ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Show on Public Campus Board Toggle Card */}
          <div
            className={`px-6 py-4 flex items-center justify-between gap-4 border-b transition-colors duration-200 ${
              isPublic
                ? 'bg-[#7C3AED]/10 border-[#7C3AED]/40 text-[#09070F] dark:text-white'
                : 'bg-white/30 dark:bg-white/[0.02] border-[#E4E2EC] dark:border-[#262236] text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <div className="flex items-start gap-3">
              <Globe
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  isPublic ? 'text-[#7C3AED]' : 'text-[#524F63] dark:text-[#9A96AD]'
                }`}
                strokeWidth={1.5}
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold">
                  Show on Public Campus Board
                </span>
                <p className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                  Allow other students to view this issue and upvote if they are affected. Your name is always hidden on the public board.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPublic}
              aria-label="Show on Public Campus Board"
              onClick={() => setIsPublic((p) => !p)}
              className={`relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                isPublic ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-out ${
                  isPublic ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <form className="p-6 flex flex-col gap-4" onSubmit={handleSubmit}>
            {similarIssue && !dismissedHint && (
              <div className="glass-panel rounded-xl p-3.5 border border-[#7C3AED]/40 flex items-start justify-between gap-3 animate-fadeIn">
                <div className="flex items-start gap-2.5 text-[12px]">
                  <Sparkles className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="font-medium text-[#09070F] dark:text-white">
                      A similar issue ({similarIssue.ticketId}) is already open on the Campus Board—you can upvote it instead of filing a duplicate.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('campus-board')}
                      className="mt-1 font-semibold text-[#7C3AED] hover:underline"
                    >
                      View on Campus Issues →
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedHint(true)}
                  aria-label="Dismiss hint"
                  className="p-1 text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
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
                className="h-10 w-full rounded-lg border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none transition-colors"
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
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setCategoryTouched(true);
                    setSuggestedCategory(null);
                  }}
                  className="h-10 w-full rounded-lg border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none transition-colors"
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {suggestedCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategory(suggestedCategory);
                      setCategoryTouched(true);
                      setSuggestedCategory(null);
                    }}
                    className="mt-1 self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#7C3AED]/10 text-[#7C3AED] text-[11px] font-semibold hover:bg-[#7C3AED]/20 transition-colors"
                  >
                    <Sparkles className="w-3 h-3" strokeWidth={1.5} />
                    <span>Suggested: {suggestedCategory}</span>
                  </button>
                )}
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
                  className="h-10 w-full rounded-lg border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none transition-colors"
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
                  className={`h-10 rounded-lg border text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                    urgency === 'Low'
                      ? 'border-accent-indigo bg-accent-indigo hover:bg-[#6D28D9] text-white'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-[#7C3AED] hover:text-[#7C3AED] hover:bg-[#7C3AED]/8'
                  }`}
                >
                  Low
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('Medium')}
                  className={`h-10 rounded-lg border text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                    urgency === 'Medium'
                      ? 'border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-500/8'
                  }`}
                >
                  Medium
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('High')}
                  className={`h-10 rounded-lg border text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                    urgency === 'High'
                      ? 'border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300'
                      : 'border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/8'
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
                className="w-full rounded-lg border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] backdrop-blur-md px-3 py-2 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none transition-colors"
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
                className="rounded-lg border border-dashed border-[#09070F]/[0.15] dark:border-white/[0.16] bg-white/40 dark:bg-white/[0.03] backdrop-blur-md p-4 flex items-center justify-center gap-2 text-center hover:border-light-primary transition-colors"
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
                className="h-10 px-6 rounded-lg border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.05] backdrop-blur-md text-[12px] font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] transition-all duration-150 ease-out"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 px-6 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium disabled:opacity-60"
              >
                {isSaving ? 'Submitting...' : 'Submit Complaint →'}
              </button>
            </div>
          </form>
          </>
          )}
        </section>

        {/* Compact Campus Feedback Card (matching Stitch Screen 4) */}
        <section
          id="campus-feedback"
          aria-label="Campus Feedback"
          className="w-full max-w-3xl glass-panel rounded-xl p-6 sm:p-7 flex flex-col gap-4"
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
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-150 ease-out active:scale-[0.98] ${
                  feedbackService === srv
                    ? 'bg-accent-indigo hover:bg-[#6D28D9] text-on-accent-indigo'
                    : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle hover:border-[#7C3AED]/60 hover:text-[#7C3AED]'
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
              className="h-10 px-6 rounded-full bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark text-[12px] font-medium shrink-0 hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Submit Feedback
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
};
