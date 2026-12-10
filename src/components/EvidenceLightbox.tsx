import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface EvidenceLightboxProps {
  src: string | null;
  title?: string;
  onClose: () => void;
}

export const EvidenceLightbox: React.FC<EvidenceLightboxProps> = ({
  src,
  title = 'Evidence Photo',
  onClose,
}) => {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src) return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl glass-overlay rounded-2xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-[#09070F] dark:text-white truncate">
            {title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="w-8 h-8 rounded-lg border border-[#E4E2EC] dark:border-white/[0.14] inline-flex items-center justify-center hover:border-[#7C3AED] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
        <img
          src={src}
          alt={title}
          className="w-full max-h-[75vh] object-contain rounded-xl border border-[#E4E2EC] dark:border-white/[0.12]"
        />
      </div>
    </div>,
    document.body
  );
};
