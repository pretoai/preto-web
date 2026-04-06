import React from 'react';

interface LongContextBadgeProps {
  className?: string;
}

/**
 * Small "LC" badge shown next to costs for Gemini requests billed at the
 * 2x long-context rate (input tokens exceeded the model threshold, e.g. 200K).
 */
export function LongContextBadge({ className = '' }: LongContextBadgeProps) {
  return (
    <span
      className={`inline-flex items-center bg-purple-100 text-purple-700 text-[10px] font-semibold px-1 py-0.5 rounded ${className}`}
      title="Long-context pricing applied (2x rate — input exceeded 200K tokens)"
    >
      LC
    </span>
  );
}
