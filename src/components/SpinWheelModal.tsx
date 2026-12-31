import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RefreshCw, Sparkles, Trophy, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Group, Team } from '../types';
import type { AppTheme } from '../types/theme';
import { ShuttlecockArt } from './BadmintonArt';

interface SpinWheelModalProps {
  teams: Team[];
  groups: Group[];
  onClose: () => void;
  onRespin: () => void;
  onNavigateToGroups: () => void;
}

const THEME_WHEEL_PALETTES: Record<
  AppTheme,
  {
    slices: string[];
    confetti: string[];
    rimBg: string;
    rimStroke: string;
    sliceStroke: string;
    pointerStroke: string;
    halo: string;
    titleDropShadow: string;
  }
> = {
  dark: {
    slices: ['#4C1D95', '#1E1038', '#6D28D9', '#2E1065', '#7E22CE', '#180D2E'],
    confetti: ['#C084FC', '#E9D5FF', '#A855F7', '#FCD34D', '#FFFFFF', '#F472B6'],
    rimBg: '#0B0714',
    rimStroke: '#C084FC',
    sliceStroke: 'rgba(233,213,255,0.28)',
    pointerStroke: '#3B0764',
    halo: 'radial-gradient(circle,rgba(168,85,247,0.45) 0%,rgba(124,58,237,0.12) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(168,85,247,0.55))',
  },
  sky: {
    slices: ['#0284C7', '#0C4A6E', '#0EA5E9', '#075985', '#0369A1', '#082F49'],
    confetti: ['#38BDF8', '#BAE6FD', '#0EA5E9', '#FCD34D', '#FFFFFF', '#0284C7'],
    rimBg: '#082F49',
    rimStroke: '#7DD3FC',
    sliceStroke: 'rgba(224,242,254,0.38)',
    pointerStroke: '#0C4A6E',
    halo: 'radial-gradient(circle,rgba(14,165,233,0.45) 0%,rgba(56,189,248,0.15) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(14,165,233,0.55))',
  },
  emerald: {
    slices: ['#047857', '#062C22', '#059669', '#064E3B', '#10B981', '#05231B'],
    confetti: ['#34D399', '#A7F3D0', '#10B981', '#FCD34D', '#FFFFFF', '#6EE7B7'],
    rimBg: '#041711',
    rimStroke: '#6EE7B7',
    sliceStroke: 'rgba(209,250,229,0.30)',
    pointerStroke: '#064E3B',
    halo: 'radial-gradient(circle,rgba(16,185,129,0.45) 0%,rgba(5,150,105,0.12) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(16,185,129,0.55))',
  },
  sunset: {
    slices: ['#B45309', '#2A1409', '#D97706', '#78350F', '#EA580C', '#1C0D06'],
    confetti: ['#FBBF24', '#FDE68A', '#F59E0B', '#FB923C', '#FFFFFF', '#FCD34D'],
    rimBg: '#180B05',
    rimStroke: '#FCD34D',
    sliceStroke: 'rgba(254,243,199,0.30)',
    pointerStroke: '#7C2D12',
    halo: 'radial-gradient(circle,rgba(245,158,11,0.45) 0%,rgba(234,88,12,0.14) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(245,158,11,0.55))',
  },
  crimson: {
    slices: ['#9F1239', '#250A14', '#E11D48', '#4C0519', '#BE123C', '#18060D'],
    confetti: ['#FB7185', '#FFE4E6', '#E11D48', '#FCD34D', '#FFFFFF', '#F472B6'],
    rimBg: '#16060C',
    rimStroke: '#FDA4AF',
    sliceStroke: 'rgba(255,228,230,0.32)',
    pointerStroke: '#4C0519',
    halo: 'radial-gradient(circle,rgba(225,29,72,0.45) 0%,rgba(190,18,60,0.14) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(225,29,72,0.55))',
  },
  ocean: {
    slices: ['#0E7490', '#061426', '#06B6D4', '#083344', '#0284C7', '#040E1C'],
    confetti: ['#22D3EE', '#CFFAFE', '#06B6D4', '#38BDF8', '#FFFFFF', '#67E8F9'],
    rimBg: '#040E1C',
    rimStroke: '#67E8F9',
    sliceStroke: 'rgba(207,250,254,0.32)',
    pointerStroke: '#083344',
    halo: 'radial-gradient(circle,rgba(6,182,212,0.45) 0%,rgba(2,132,199,0.14) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(6,182,212,0.55))',
  },
  admin: {
    slices: ['#065F46', '#061410', '#0E7490', '#041E17', '#10B981', '#08262C'],
    confetti: ['#10B981', '#22D3EE', '#6EE7B7', '#A5F3FC', '#FFFFFF', '#34D399'],
    rimBg: '#030A08',
    rimStroke: '#34D399',
    sliceStroke: 'rgba(110,231,183,0.30)',
    pointerStroke: '#064E3B',
    halo: 'radial-gradient(circle,rgba(16,185,129,0.44) 0%,rgba(34,211,238,0.16) 58%,transparent 72%)',
    titleDropShadow: 'drop-shadow(0 4px 16px rgba(16,185,129,0.58))',
  },
};

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  teams,
  groups,
  onClose,
  onRespin,
  onNavigateToGroups,
}) => {
  const { t, num } = useLanguage();
  const [phase, setPhase] = useState<'spinning' | 'reveal'>('spinning');
  const [rotation, setRotation] = useState(0);
  const [tickerIndex, setTickerIndex] = useState(0);
  const timerRef = useRef<number | null>(null);
  const tickerRef = useRef<number | null>(null);

  const activeTheme = useMemo<AppTheme>(() => {
    if (typeof document === 'undefined') return 'dark';
    const val = document.documentElement.getAttribute('data-theme');
    return val === 'sky' || val === 'emerald' || val === 'sunset' || val === 'crimson' || val === 'ocean' || val === 'admin'
      ? val
      : 'dark';
  }, []);
  const wheelPalette = THEME_WHEEL_PALETTES[activeTheme];

  const groupNameMap = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);

  // Deterministic celebratory confetti particles
  const confetti = useMemo(
    () =>
      Array.from({ length: 38 }).map((_, i) => ({
        id: i,
        left: `${(i * 19 + 5) % 96}%`,
        color: wheelPalette.confetti[i % wheelPalette.confetti.length],
        size: 6 + (i % 5) * 2,
        drift: `${((i % 2 === 0 ? 1 : -1) * (25 + (i % 6) * 14))}px`,
        dur: `${2.1 + (i % 5) * 0.32}s`,
        delay: `${(i % 7) * 0.08}s`,
      })),
    [wheelPalette]
  );

  // Trigger wheel spin on mount & whenever teams reference changes (re-spin)
  useEffect(() => {
    setPhase('spinning');
    setTickerIndex(0);

    // Next frame so CSS transition always fires smoothly
    const raf = window.requestAnimationFrame(() => {
      const extraSpins = 360 * 6; // 6 full spins
      const targetOffset = Math.floor(Math.random() * 360);
      setRotation((prev) => prev + extraSpins + targetOffset);
    });

    tickerRef.current = window.setInterval(() => {
      setTickerIndex((i) => i + 1);
    }, 95);

    timerRef.current = window.setTimeout(() => {
      if (tickerRef.current) window.clearInterval(tickerRef.current);
      setPhase('reveal');
    }, 2850);

    return () => {
      window.cancelAnimationFrame(raf);
      if (tickerRef.current) window.clearInterval(tickerRef.current);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [teams]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase === 'reveal') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, phase]);

  // Build SVG wheel slices for all captains
  const segments = useMemo(() => {
    const count = Math.max(1, teams.length);
    const angle = 360 / count;
    const radius = 140;
    const cx = 160;
    const cy = 160;

    return teams.map((team, i) => {
      const startDeg = i * angle - 90;
      const endDeg = startDeg + angle;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = cx + radius * Math.cos(startRad);
      const y1 = cy + radius * Math.sin(startRad);
      const x2 = cx + radius * Math.cos(endRad);
      const y2 = cy + radius * Math.sin(endRad);
      const largeArc = angle > 180 ? 1 : 0;
      const midDeg = startDeg + angle / 2;
      const midRad = (midDeg * Math.PI) / 180;
      const tx = cx + radius * 0.62 * Math.cos(midRad);
      const ty = cy + radius * 0.62 * Math.sin(midRad);

      return {
        id: team.id,
        path: `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`,
        color: wheelPalette.slices[i % wheelPalette.slices.length],
        label: team.captainName.length > 9 ? `${team.captainName.slice(0, 8)}…` : team.captainName,
        tx,
        ty,
        textRotate: midDeg + (midDeg > 90 && midDeg < 270 ? 180 : 0),
      };
    });
  }, [teams, wheelPalette]);

  const tickerTeam = teams[tickerIndex % Math.max(1, teams.length)];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('স্পিন ড্র ও দল প্রকাশ', 'Spin Draw & Team Reveal')}
      onClick={() => phase === 'reveal' && onClose()}
    >
      {/* Confetti burst during reveal */}
      {phase === 'reveal' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-40">
          {confetti.map((p) => (
            <span
              key={p.id}
              className="animate-confetti absolute -top-4 rounded-sm"
              style={
                {
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${p.size * 0.65}px`,
                  backgroundColor: p.color,
                  animationDelay: p.delay,
                  '--drift': p.drift,
                  '--dur': p.dur,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {phase === 'spinning' ? (
        <div
          className="relative z-50 flex flex-col items-center gap-6 w-full max-w-md text-center animate-modal-spring"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="space-y-1">
            <h3
              className="font-script text-4xl text-[#E9D5FF]"
              style={{ filter: wheelPalette.titleDropShadow }}
            >
              Spinning Draw
            </h3>
            <p className="text-sm text-purple-200/80">
              {t(
                `${num(teams.length)}টি দল র‍্যান্ডমভাবে তৈরি হচ্ছে...`,
                `Randomly generating ${teams.length} teams...`
              )}
            </p>
          </div>

          {/* High-quality spinning roulette wheel */}
          <div className="relative w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] flex items-center justify-center">
            {/* Outer ambient theme halo */}
            <div
              className="absolute inset-0 rounded-full blur-md pointer-events-none"
              style={{ background: wheelPalette.halo }}
            />

            {/* Pointer Arrow */}
            <div
              className="absolute -top-2 left-1/2 z-20 animate-pointer-tick"
              style={{ transformOrigin: '50% 0%' }}
            >
              <svg width="34" height="36" viewBox="0 0 34 36" fill="none">
                <path
                  d="M17 34 L3 6 Q17 0 31 6 Z"
                  fill="#FCD34D"
                  stroke={wheelPalette.pointerStroke}
                  strokeWidth="2.5"
                />
              </svg>
            </div>

            {/* Rotating Wheel SVG */}
            <div
              className="w-full h-full rounded-full p-2.5 bg-gradient-to-br from-purple-400/60 via-fuchsia-600/40 to-purple-950 shadow-[0_0_55px_rgba(147,51,234,0.45)]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: 'transform 2.75s cubic-bezier(0.12, 0.85, 0.14, 1)',
              }}
            >
              <svg viewBox="0 0 320 320" className="w-full h-full rounded-full">
                {/* Decorative outer rim dots */}
                <circle
                  cx="160"
                  cy="160"
                  r="154"
                  fill={wheelPalette.rimBg}
                  stroke={wheelPalette.rimStroke}
                  strokeWidth="3"
                />
                {segments.map((seg) => (
                  <g key={seg.id}>
                    <path d={seg.path} fill={seg.color} stroke={wheelPalette.sliceStroke} strokeWidth="1.5" />
                    <text
                      x={seg.tx}
                      y={seg.ty}
                      fill="#F5F3FF"
                      fontSize="12"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${seg.textRotate} ${seg.tx} ${seg.ty})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                ))}
                {/* Rim rivets */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = (i * 30 * Math.PI) / 180;
                  return (
                    <circle
                      key={i}
                      cx={160 + 146 * Math.cos(a)}
                      cy={160 + 146 * Math.sin(a)}
                      r="3.2"
                      fill={i % 2 === 0 ? '#FCD34D' : '#E9D5FF'}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Fixed Center Hub */}
            <div className="absolute w-16 h-16 rounded-full bg-gradient-to-b from-[#2E1065] to-[#0B0714] border-2 border-purple-300 shadow-[0_0_24px_rgba(192,132,252,0.7)] flex items-center justify-center">
              <ShuttlecockArt className="w-10 h-10" />
            </div>
          </div>

          {/* Live rolling pairing ticker */}
          {tickerTeam && (
            <div className="w-full rounded-xl border border-purple-400/35 bg-[#100A1E]/90 px-4 py-3 text-sm font-semibold text-purple-100">
              {tickerTeam.captainName} <span className="text-purple-400 mx-2">×</span>{' '}
              {tickerTeam.playerName}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (tickerRef.current) window.clearInterval(tickerRef.current);
              if (timerRef.current) window.clearTimeout(timerRef.current);
              setPhase('reveal');
            }}
            className="text-xs text-purple-300/80 hover:text-white underline underline-offset-4 cursor-pointer"
          >
            {t('এখনই সব দল দেখুন', 'Reveal All Teams Now')}
          </button>
        </div>
      ) : (
        /* Stage 2: Grand Staggered Reveal Popup Modal */
        <div
          className="relative z-50 w-full max-w-3xl max-h-[90dvh] overflow-y-auto court-panel rounded-3xl p-5 sm:p-8 border-purple-400/50 shadow-[0_0_65px_rgba(147,51,234,0.38)] animate-modal-spring"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="hero-ambient-glow pointer-events-none absolute inset-0 rounded-3xl" />

          <div className="relative z-10 space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-fuchsia-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-white">
                    {t(
                      `ড্র সম্পন্ন! তৈরি হয়েছে ${num(teams.length)}টি দল`,
                      `Draw Complete! ${teams.length} Teams Created`
                    )}
                  </h3>
                  <p className="text-xs sm:text-sm text-purple-200/75 mt-0.5">
                    {t(
                      'সকল ক্যাপ্টেন ও পার্টনারের চূড়ান্ত তালিকা নিচে দেখুন।',
                      'View the final list of captains and partners below.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Staggered Team Cards Reveal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {teams.map((team, idx) => (
                <div
                  key={team.id}
                  className="animate-card-reveal rounded-2xl border border-purple-400/35 bg-[#0C0717]/92 p-4 flex items-center gap-3.5 shadow-[0_6px_24px_rgba(88,28,135,0.22)]"
                  style={{ animationDelay: `${idx * 110}ms` }}
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-purple-600 to-purple-900 text-white font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0">
                    {num(idx + 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-white truncate">
                        {team.captainName}
                      </span>
                      <span className="text-[11px] font-semibold text-purple-300 shrink-0">
                        {team.groupId ? groupNameMap.get(team.groupId) ?? '' : ''}
                      </span>
                    </div>
                    <div className="text-xs text-purple-200/80 mt-0.5 truncate">
                      {t('পার্টনার:', 'Partner:')}{' '}
                      <strong className="text-purple-100 font-semibold">{team.playerName}</strong>
                    </div>
                  </div>
                  <Trophy className="w-4 h-4 text-amber-300/70 shrink-0" />
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-purple-500/20">
              <button
                type="button"
                onClick={onRespin}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm font-medium text-purple-100 cursor-pointer min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4 text-purple-300" />
                {t('আবার স্পিন করুন', 'Spin Again')}
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-purple-500/30 text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer min-h-[44px]"
                >
                  {t('ঠিক আছে', 'OK')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateToGroups();
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-sm font-semibold text-white cursor-pointer min-h-[44px]"
                >
                  {t('গ্রুপ দেখুন', 'View Groups')}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
