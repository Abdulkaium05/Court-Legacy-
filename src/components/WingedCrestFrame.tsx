import React, { useId } from 'react';
import { Crown, Medal } from 'lucide-react';

interface WingedCrestFrameProps {
  variant: 'gold' | 'silver';
  label: string;
  teamName: string;
  className?: string;
}

/**
 * Symmetrical badminton-themed wing SVG:
 *  - Tilted badminton racket handle & oval string head emerging from the inner base
 *  - Five flared shuttlecock-feather wing blades with crisp central quills & lacing band
 */
const BadmintonWingSvg: React.FC<{
  side: 'left' | 'right';
  variant: 'gold' | 'silver';
  gradId: string;
  darkId: string;
  edgeId: string;
}> = ({ side, variant, gradId, darkId, edgeId }) => {
  const isGold = variant === 'gold';
  const hi = isGold ? '#fef9c3' : '#ffffff';
  const mid = isGold ? '#fbbf24' : '#cbd5e1';
  const accent = isGold ? '#b45309' : '#475569';
  const deep = isGold ? '#451a03' : '#1e293b';

  return (
    <svg
      viewBox="0 0 82 64"
      aria-hidden="true"
      className={`w-12 h-10 sm:w-[60px] sm:h-12 shrink-0 select-none ${
        side === 'right' ? '-scale-x-100' : ''
      }`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="6" x2="78" y2="54" gradientUnits="userSpaceOnUse">
          {isGold ? (
            <>
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="28%" stopColor="#fde047" />
              <stop offset="62%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="30%" stopColor="#e2e8f0" />
              <stop offset="64%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </>
          )}
        </linearGradient>
        <linearGradient id={darkId} x1="0" y1="12" x2="78" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={mid} />
          <stop offset="55%" stopColor={accent} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <linearGradient id={edgeId} x1="2" y1="4" x2="76" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={hi} stopOpacity="0.98" />
          <stop offset="100%" stopColor={deep} stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Tilted Badminton Racket tucked behind the wing base */}
      <g opacity="0.88">
        <path
          d="M78 52 L53 31"
          stroke={`url(#${edgeId})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <ellipse
          cx="43"
          cy="22.5"
          rx="12.5"
          ry="8.8"
          transform="rotate(-38 43 22.5)"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          fill={deep}
          fillOpacity="0.28"
        />
        {/* Crisp diagonal racket string mesh */}
        <path
          d="M36 18 L48 28 M39 14 L51 24 M34 23 L45 14 M39 28 L50 19"
          stroke={hi}
          strokeWidth="0.55"
          strokeOpacity="0.52"
        />
      </g>

      {/* Blade 1 — Sweeping upper shuttlecock feather */}
      <path
        d="M79 34 C60 24, 38 10, 6 6 C11 16, 22 23, 39 28 C53 32, 66 35, 79 36 Z"
        fill={`url(#${gradId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Blade 2 — High secondary shuttlecock feather */}
      <path
        d="M78 37 C59 30, 36 20, 11 19 C16 28, 28 33, 44 36 C56 38, 67 38, 78 39 Z"
        fill={`url(#${gradId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="0.85"
        strokeLinejoin="round"
        opacity="0.96"
      />
      {/* Blade 3 — Mid primary feather */}
      <path
        d="M77 40 C58 36, 39 31, 18 32 C23 39, 36 42, 52 43 C61 43, 69 42, 77 42 Z"
        fill={`url(#${darkId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* Blade 4 — Lower feather */}
      <path
        d="M76 43 C60 42, 44 41, 28 44 C33 50, 46 51, 60 48 C66 47, 71 46, 76 45 Z"
        fill={`url(#${gradId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="0.75"
        strokeLinejoin="round"
        opacity="0.9"
      />
      {/* Blade 5 — Inner tail plume */}
      <path
        d="M75 46 C64 49, 52 50, 40 54 C46 58, 57 57, 68 52 C71 50, 73 48, 75 47 Z"
        fill={`url(#${darkId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="0.7"
        strokeLinejoin="round"
        opacity="0.88"
      />

      {/* Feather shaft quills */}
      <path d="M13 10 C32 18, 52 26, 73 34" stroke={hi} strokeWidth="0.85" strokeLinecap="round" opacity="0.82" />
      <path d="M18 22 C35 28, 53 33, 72 37" stroke={hi} strokeWidth="0.7" strokeLinecap="round" opacity="0.68" />
      <path d="M25 35 C41 37, 56 39, 71 41" stroke={hi} strokeWidth="0.6" strokeLinecap="round" opacity="0.56" />

      {/* Double shuttlecock lacing band near wing root */}
      <path d="M62 24 C57 32, 56 41, 58 51" stroke={hi} strokeWidth="1.25" strokeLinecap="round" opacity="0.88" />
      <path d="M68 27 C64 34, 63 42, 65 50" stroke={deep} strokeWidth="1" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
};

/** Small crisp shuttlecock crest icon perched inside the top badge */
const MiniShuttleCrest: React.FC<{ variant: 'gold' | 'silver' }> = ({ variant }) => {
  const isGold = variant === 'gold';
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" fill="none">
      <path
        d="M5 4 L10.2 15.2 M9.2 3 L11.5 14.8 M14.8 3 L12.5 14.8 M19 4 L13.8 15.2"
        stroke={isGold ? '#451a03' : '#0f172a'}
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M6.4 8.2 Q12 10 17.6 8.2 M8.3 12.2 Q12 13.6 15.7 12.2"
        stroke={isGold ? '#78350f' : '#334155'}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M9.4 16 C9.4 14.8, 14.6 14.8, 14.6 16 L14.2 18.8 C13.7 20.4, 10.3 20.4, 9.8 18.8 Z"
        fill={isGold ? '#451a03' : '#0f172a'}
      />
    </svg>
  );
};

export const WingedCrestFrame: React.FC<WingedCrestFrameProps> = ({
  variant,
  label,
  teamName,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isGold = variant === 'gold';

  return (
    <div
      className={`winged-crest ${
        isGold ? 'winged-crest-gold' : 'winged-crest-silver'
      } relative flex items-center justify-center w-full min-w-0 pt-2.5 ${className}`}
    >
      <BadmintonWingSvg
        side="left"
        variant={variant}
        gradId={`${uid}-lg`}
        darkId={`${uid}-ld`}
        edgeId={`${uid}-le`}
      />

      {/* Beveled Championship Plaque */}
      <div
        className={`relative -mx-2 sm:-mx-2.5 z-10 flex-1 min-w-0 rounded-2xl px-3 sm:px-4 pt-4 pb-2.5 text-center overflow-visible ${
          isGold ? 'winged-crest-plaque-gold' : 'winged-crest-plaque-silver'
        }`}
      >
        {/* Top center emblem badge */}
        <div
          className={`absolute -top-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center gap-0.5 rounded-full px-2 py-0.5 shadow-md ${
            isGold
              ? 'bg-gradient-to-br from-amber-100 via-amber-400 to-amber-600 ring-2 ring-[#120b05]'
              : 'bg-gradient-to-br from-white via-slate-200 to-slate-500 ring-2 ring-[#0f172a]'
          }`}
        >
          <MiniShuttleCrest variant={variant} />
          {isGold ? (
            <Crown className="w-3 h-3 text-amber-950 shrink-0" />
          ) : (
            <Medal className="w-3 h-3 text-slate-900 shrink-0" />
          )}
        </div>

        {/* Subtle inner court-line border + shimmer clipped cleanly inside */}
        <div className="pointer-events-none absolute inset-[3px] rounded-[13px] overflow-hidden border border-white/15">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          />
          <div
            aria-hidden="true"
            className={isGold ? 'winged-crest-sheen-gold' : 'winged-crest-sheen-silver'}
          />
        </div>

        {/* Corner chamfer accents */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t-2 border-l-2 rounded-tl-[3px] ${
            isGold ? 'border-amber-200/80' : 'border-slate-100/80'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 border-t-2 border-r-2 rounded-tr-[3px] ${
            isGold ? 'border-amber-200/80' : 'border-slate-100/80'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 border-b-2 border-l-2 rounded-bl-[3px] ${
            isGold ? 'border-amber-200/80' : 'border-slate-100/80'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b-2 border-r-2 rounded-br-[3px] ${
            isGold ? 'border-amber-200/80' : 'border-slate-100/80'
          }`}
        />

        <div
          className={`relative z-10 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.18em] leading-none mb-1 ${
            isGold ? 'text-amber-300' : 'text-slate-200'
          }`}
        >
          {label}
        </div>
        <div
          className={`relative z-10 text-xs sm:text-sm font-extrabold leading-tight break-words line-clamp-2 ${
            isGold ? 'text-amber-50' : 'text-white'
          }`}
        >
          {teamName}
        </div>
      </div>

      <BadmintonWingSvg
        side="right"
        variant={variant}
        gradId={`${uid}-rg`}
        darkId={`${uid}-rd`}
        edgeId={`${uid}-re`}
      />
    </div>
  );
};
