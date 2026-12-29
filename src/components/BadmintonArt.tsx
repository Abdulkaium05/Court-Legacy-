import React from 'react';

/** Stylized feathered shuttlecock SVG that adapts to the active theme */
export const ShuttlecockArt: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="shuttleFeather" x1="15" y1="10" x2="95" y2="95" gradientUnits="userSpaceOnUse">
        <stop offset="0%" style={{ stopColor: 'var(--art-feather-start, #F5EEFF)' }} />
        <stop offset="55%" style={{ stopColor: 'var(--art-feather-mid, #C084FC)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--art-feather-end, #6D28D9)' }} />
      </linearGradient>
      <linearGradient id="shuttleCork" x1="25" y1="78" x2="52" y2="108" gradientUnits="userSpaceOnUse">
        <stop offset="0%" style={{ stopColor: 'var(--art-cork-start, #EDE9FE)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--art-cork-end, #9333EA)' }} />
      </linearGradient>
    </defs>
    <g transform="rotate(38 60 60)">
      <path d="M46 72 L18 14 Q36 4 50 14 L54 72 Z" fill="url(#shuttleFeather)" fillOpacity="0.92" />
      <path d="M54 72 L46 12 Q60 2 74 12 L66 72 Z" fill="url(#shuttleFeather)" />
      <path d="M66 72 L70 14 Q84 4 102 14 L74 72 Z" fill="url(#shuttleFeather)" fillOpacity="0.88" />
      <path d="M32 42 Q60 35 88 42" style={{ stroke: 'var(--art-stitch, #1E1038)' }} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M40 58 Q60 52 80 58" style={{ stroke: 'var(--art-stitch, #1E1038)' }} strokeWidth="2.6" strokeLinecap="round" />
      <rect x="46" y="70" width="28" height="6" rx="2" style={{ fill: 'var(--art-band, #2E1065)' }} />
      <path d="M47 76 H73 L71 91 A12 12 0 0 1 49 91 Z" fill="url(#shuttleCork)" />
    </g>
  </svg>
);

/** Perspective badminton net SVG adapting cleanly to the active theme */
export const CourtNetSilhouette: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 520 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="netFade" x1="0" y1="60" x2="520" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" style={{ stopColor: 'var(--art-net-start, #A855F7)', stopOpacity: 0.55 }} />
        <stop offset="70%" style={{ stopColor: 'var(--art-net-end, #7C3AED)', stopOpacity: 0.2 }} />
        <stop offset="100%" style={{ stopColor: 'var(--art-net-end, #7C3AED)', stopOpacity: 0 }} />
      </linearGradient>
    </defs>
    {/* Top tape */}
    <path d="M0 16 L460 72" stroke="url(#netFade)" strokeWidth="2.2" />
    {/* Bottom rope */}
    <path d="M0 88 L460 98" stroke="url(#netFade)" strokeWidth="1.2" />
    {/* Horizontal strings */}
    <path d="M0 30 L460 77" stroke="url(#netFade)" strokeWidth="0.7" />
    <path d="M0 44 L460 82" stroke="url(#netFade)" strokeWidth="0.7" />
    <path d="M0 58 L460 88" stroke="url(#netFade)" strokeWidth="0.7" />
    <path d="M0 73 L460 93" stroke="url(#netFade)" strokeWidth="0.7" />
    {/* Vertical mesh posts */}
    {Array.from({ length: 22 }).map((_, i) => {
      const x = i * 21;
      const topY = 16 + (x / 460) * 56;
      const botY = 88 + (x / 460) * 10;
      return (
        <line
          key={i}
          x1={x}
          y1={topY}
          x2={x}
          y2={botY}
          stroke="url(#netFade)"
          strokeWidth={i === 19 ? 2.5 : 0.7}
        />
      );
    })}
    {/* Floor perspective lines */}
    <path d="M0 118 L520 100" stroke="url(#netFade)" strokeWidth="1" />
  </svg>
);

/** Hexagon VS emblem adapting to the active theme */
export const VsShield: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <span
    className={`vs-shield inline-flex items-center justify-center bg-gradient-to-b from-[#9333EA] to-[#6B21A8] text-white font-bold tracking-wider select-none shrink-0 ${
      size === 'sm' ? 'w-9 h-7 text-[11px]' : 'w-11 h-8 text-xs'
    }`}
  >
    VS
  </span>
);
