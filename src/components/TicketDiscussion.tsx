import React, { useEffect, useState, useRef } from 'react';
import { Send, Paperclip, Loader2, X, MessageSquare } from 'lucide-react';
import { useCampusVoice, ComplaintComment } from '../context/CampusVoiceContext';
import { EvidenceLightbox } from './EvidenceLightbox';

interface TicketDiscussionProps {
  complaintId: string;
  ticketId: string;
  title: string;
  isAnonymous: boolean;
}

export const TicketDiscussion: React.FC<TicketDiscussionProps> = ({
  complaintId,
  ticketId,
  title,
  isAnonymous,
}) => {
  const { fetchTicketComments, postTicketComment, uploadAttachment } =
    useCampusVoice();

  const [comments, setComments] = useState<ComplaintComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | undefined>(
    undefined
  );
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    fetchTicketComments(complaintId).then((data) => {
      if (active) {
        setComments(data);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [complaintId, fetchTicketComments]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const url = await uploadAttachment(file);
      setAttachmentUrl(url);
    } catch {
      setErrorMsg(
        'Unable to upload image. Please select a JPG, PNG, or WebP file under 2 MB.'
      );
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setErrorMsg(null);
    setIsSending(true);
    const created = await postTicketComment({
      complaintId,
      ticketId,
      title,
      message: message.trim(),
      attachmentUrl,
      isAnonymous,
    });
    setIsSending(false);
    if (created) {
      setComments((prev) => [...prev, created]);
      setMessage('');
      setAttachmentUrl(undefined);
    }
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#E4E2EC] dark:border-[#262236]">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
        <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
          Discussion &amp; Clarifications
        </span>
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="py-4 text-center text-[12px] text-[#524F63] dark:text-[#9A96AD]">
            Loading messages...
          </div>
        ) : comments.length === 0 ? (
          <div className="py-3 text-[12px] text-[#524F63] dark:text-[#9A96AD]">
            No messages yet. Start a clarification thread below.
          </div>
        ) : (
          comments.map((c) => {
            const isStaff =
              c.senderRole === 'admin' ||
              c.senderRole === 'department_coordinator';
            return (
              <div
                key={c.id}
                className={`glass-panel rounded-xl p-3 space-y-1.5 ${
                  isStaff ? 'border-l-2 border-l-[#7C3AED]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#09070F] dark:text-white">
                    {isStaff
                      ? c.senderLabel
                      : isAnonymous
                      ? 'Anonymous Student'
                      : c.senderLabel}
                  </span>
                  <span className="tabular-nums text-[#524F63] dark:text-[#9A96AD]">
                    {c.createdAt}
                  </span>
                </div>
                <p className="text-[13px] leading-relaxed text-[#09070F] dark:text-white">
                  {c.message}
                </p>
                {c.attachmentUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxSrc(c.attachmentUrl || null)}
                    className="w-full overflow-hidden rounded-lg border border-[#E4E2EC] dark:border-[#262236]"
                  >
                    <img
                      src={c.attachmentUrl}
                      alt="Comment attachment"
                      className="w-full max-h-36 object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {errorMsg && (
        <p className="text-[12px] text-rose-600 dark:text-rose-300">{errorMsg}</p>
      )}

      {attachmentUrl && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[12px]">
          <span className="truncate">Image attached</span>
          <button
            type="button"
            onClick={() => setAttachmentUrl(undefined)}
            className="p-0.5 hover:text-rose-500"
            aria-label="Remove attachment"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Attach image"
          className="h-10 w-10 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] inline-flex items-center justify-center shrink-0 hover:border-[#7C3AED] transition-colors"
        >
          <Paperclip className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a clarification or reply..."
          className="h-10 flex-1 min-w-0 rounded-xl border border-[#09070F]/[0.10] dark:border-white/[0.12] bg-white/55 dark:bg-white/[0.04] px-3 text-[13px] focus:outline-none focus:border-[#7C3AED]"
        />
        <button
          type="submit"
          disabled={isSending || !message.trim()}
          className="h-10 px-4 rounded-xl gloss-violet text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-50"
        >
          {isSending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
          <span>Send</span>
        </button>
      </form>

      <EvidenceLightbox
        src={lightboxSrc}
        title={`Attachment · ${ticketId}`}
        onClose={() => setLightboxSrc(null)}
      />
    </div>
  );
};
