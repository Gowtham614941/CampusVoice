import React, { useState } from 'react';

interface CampusVoiceLogoProps {
  iconOnly?: boolean;
  className?: string;
  forceLightPill?: boolean;
}

/**
 * Renders the attached CampusVoice logo (shield-speech-checkmark emblem + wordmark)
 * with a crisp inline SVG fallback matching the exact shield-speech-checkmark mark
 * so it works in both Light and Dark modes.
 */
export const CampusVoiceLogo: React.FC<CampusVoiceLogoProps> = ({
  iconOnly = false,
  className = '',
  forceLightPill = false,
}) => {
  const [imageError, setImageError] = useState(false);

  if (iconOnly) {
    return (
      <div className={`inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="CampusVoice emblem"
        >
          <path
            d="M18 3L6 7.5V17.2C6 23.8 10.2 29.4 16.2 31.6L12.5 34.5L19.8 32.1C25.8 30 30 24.1 30 17.2V7.5L18 3Z"
            stroke="#7C3AED"
            strokeWidth="2.8"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M12.5 17.5L16.5 21.5L28.5 9.5"
            stroke="#7C3AED"
            strokeWidth="3"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <div className="inline-flex items-center gap-2">
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 3L6 7.5V17.2C6 23.8 10.2 29.4 16.2 31.6L12.5 34.5L19.8 32.1C25.8 30 30 24.1 30 17.2V7.5L18 3Z"
            stroke="#7C3AED"
            strokeWidth="2.8"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M12.5 17.5L16.5 21.5L28.5 9.5"
            stroke="#7C3AED"
            strokeWidth="3"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
        <span className="font-display font-bold text-[17px] tracking-[-0.03em] text-[#09070F] dark:text-white whitespace-nowrap">
          CampusVoice
        </span>
      </div>
    </div>
  );
};
