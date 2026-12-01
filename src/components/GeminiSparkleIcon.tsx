import React, { useId } from 'react';

/**
 * Authentic Google Gemini 4-point sparkle SVG with blue-violet-coral gradient.
 */
export const GeminiSparkleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#8E75FF" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M12 2C12.4 7.1 16.9 11.6 22 12C16.9 12.4 12.4 16.9 12 22C11.6 16.9 7.1 12.4 2 12C7.1 11.6 11.6 7.1 12 2Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
};
