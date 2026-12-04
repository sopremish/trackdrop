import { useId } from 'react';

interface TrackDropLogoProps {
  size?: number;
  className?: string;
}

/**
 * Official TrackDrop droplet-vinyl-note brand symbol.
 */
export function TrackDropLogo({ size = 22, className = '' }: TrackDropLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `td-plum-${uid}`;
  const maskId = `td-cutout-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="18 8 92 112"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="64"
          y1="10"
          x2="64"
          y2="118"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#927482" />
          <stop offset="52%" stopColor="#6B4A57" />
          <stop offset="100%" stopColor="#3B232C" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="128" height="128" fill="#FFFFFF" />
          <path d="M 76.5 22 H 83 V 64 H 76.5 Z" fill="#000000" />
        </mask>
      </defs>

      <path
        d="M 64 11 C 65.8 11, 76 23.5, 88 42 C 98 57.5, 104 67.5, 104 78 A 40 40 0 1 1 24 78 C 24 67.5, 30 57.5, 40 42 C 52 23.5, 62.2 11, 64 11 Z"
        fill={`url(#${gradId})`}
        stroke="#927482"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        mask={`url(#${maskId})`}
      />

      <circle cx="64" cy="78" r="32.5" fill="#1B1317" mask={`url(#${maskId})`} />

      <g stroke="#F2E4D3" strokeLinecap="round" fill="none" opacity="0.46">
        <path d="M 38.5 64 A 29 29 0 0 1 56 50.2" strokeWidth="1.4" />
        <path d="M 42.5 67 A 24.5 24.5 0 0 1 58 54.5" strokeWidth="1.3" />
        <path d="M 46.8 70 A 20 20 0 0 1 59.5 58.8" strokeWidth="1.2" />
        <path d="M 89.5 92 A 29 29 0 0 1 70 106.2" strokeWidth="1.4" />
        <path d="M 85.5 89 A 24.5 24.5 0 0 1 68.5 101.8" strokeWidth="1.3" />
      </g>

      <circle cx="64" cy="78" r="11.2" fill="#C17C68" />
      <circle cx="64" cy="78" r="3.1" fill="#171416" />

      <g fill="#F2E4D3">
        <rect x="76.5" y="25" width="5.2" height="39.5" rx="1.6" />
        <ellipse
          cx="73"
          cy="64.5"
          rx="6.8"
          ry="5.1"
          transform="rotate(-24 73 64.5)"
        />
      </g>
    </svg>
  );
}

export function GoogleGMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function VinylSleeveIllustration() {
  return (
    <svg
      width="74"
      height="62"
      viewBox="0 0 96 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Peeking vinyl disc */}
      <circle cx="58" cy="36" r="26" fill="#211B20" stroke="#795663" strokeOpacity="0.45" strokeWidth="1.2" />
      <circle cx="58" cy="36" r="20" stroke="#927482" strokeOpacity="0.28" strokeWidth="1" />
      <circle cx="58" cy="36" r="14" stroke="#927482" strokeOpacity="0.28" strokeWidth="1" />
      <circle cx="58" cy="36" r="7" fill="#C17C68" />
      <circle cx="58" cy="36" r="2" fill="#171416" />

      {/* Warm cream sleeve */}
      <rect
        x="12"
        y="20"
        width="46"
        height="48"
        rx="5"
        fill="#F2E4D3"
        stroke="#41343D"
        strokeWidth="1.2"
        transform="rotate(-5 35 44)"
      />
      <rect
        x="16"
        y="25"
        width="38"
        height="38"
        rx="3"
        fill="#E5D3BE"
        transform="rotate(-5 35 44)"
      />
      {/* Music note on sleeve */}
      <g transform="rotate(-5 35 44)" fill="#30242D">
        <rect x="37" y="32" width="3" height="17" rx="1" />
        <ellipse cx="34" cy="49" rx="4.5" ry="3.4" transform="rotate(-18 34 49)" />
      </g>
    </svg>
  );
}

export function CassetteIllustration() {
  return (
    <svg
      width="88"
      height="58"
      viewBox="0 0 112 74"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <g transform="rotate(-4 56 37)">
        <rect
          x="10"
          y="10"
          width="92"
          height="54"
          rx="6"
          fill="#C17C68"
          stroke="#41343D"
          strokeWidth="1.5"
        />
        <rect x="18" y="17" width="76" height="30" rx="3" fill="#F2E4D3" />
        <rect x="18" y="17" width="76" height="9" rx="2" fill="#30242D" />
        <text
          x="56"
          y="23.8"
          textAnchor="middle"
          fill="#F2E4D3"
          fontFamily="Georgia, serif"
          fontSize="6.5"
          fontWeight="700"
        >
          TrackDrop
        </text>
        {/* Tape window */}
        <rect x="31" y="30" width="50" height="12" rx="6" fill="#211B20" />
        <circle cx="40" cy="36" r="4" fill="#F2E4D3" />
        <circle cx="40" cy="36" r="1.7" fill="#211B20" />
        <circle cx="72" cy="36" r="4" fill="#F2E4D3" />
        <circle cx="72" cy="36" r="1.7" fill="#211B20" />
        {/* Bottom trapezoid */}
        <path d="M 32 64 L 38 53 H 74 L 80 64 Z" fill="#30242D" />
      </g>
    </svg>
  );
}
