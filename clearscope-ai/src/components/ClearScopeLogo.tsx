import { useId } from 'react';

interface ClearScopeLogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

/**
 * Custom ClearScope AI mark combining:
 * - Letter C arc
 * - Document corner silhouette
 * - Magnifying glass lens & handle
 * - Verification checkmark
 */
export function ClearScopeLogo({
  size = 36,
  showText = false,
  className = '',
}: ClearScopeLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `cs-grad-${uid}`;
  const glowId = `cs-glow-${uid}`;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="ClearScope AI"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9F5" />
            <stop offset="52%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Glass tile backing */}
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill="#0B1326"
          stroke={`url(#${gradId})`}
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />

        {/* Subtle inner document silhouette with folded corner */}
        <path
          d="M17 11.5H27.5L32.5 16.5V29.5C32.5 31.1569 31.1569 32.5 29.5 32.5H17C15.3431 32.5 14 31.1569 14 29.5V14.5C14 12.8431 15.3431 11.5 17 11.5Z"
          fill="rgba(0,217,245,0.08)"
          stroke="rgba(148,163,184,0.45)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M27.5 11.5V16.5H32.5"
          stroke="rgba(148,163,184,0.45)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Glowing Letter C framing the magnifying glass lens */}
        <path
          d="M29.4 16.8A10.2 10.2 0 1 0 29.4 30.8"
          stroke={`url(#${gradId})`}
          strokeWidth="3.6"
          strokeLinecap="round"
          filter={`url(#${glowId})`}
        />

        {/* Magnifying glass handle */}
        <path
          d="M31.2 31.4L38.2 38.4"
          stroke={`url(#${gradId})`}
          strokeWidth="3.8"
          strokeLinecap="round"
          filter={`url(#${glowId})`}
        />

        {/* Verification checkmark inside lens */}
        <path
          d="M18.6 24.2L22.1 27.7L29.1 20.1"
          stroke="#34D399"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <span className="font-display whitespace-nowrap text-lg font-bold tracking-tight text-[var(--text-primary)]">
          ClearScope <span className="cs-gradient-text">AI</span>
        </span>
      )}
    </span>
  );
}
