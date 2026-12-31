import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { AppTheme } from '../types/theme';

interface IntroSplashProps {
  brandName?: string;
  theme?: AppTheme;
  onComplete: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  alpha: number;
}

const TOTAL_MS = 3500;
const FADE_START_MS = 2900;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

interface SplashPalette {
  isLight: boolean;
  bg: string;
  bgClass: string;
  glowStops: [string, string, string];
  streakRgb: string;
  flareOuter: string;
  flareMid: string;
  flareCore: string;
  floorStops: [string, string, string, string];
  ringHaloRgb: string;
  ringMid: string;
  ringCore: string;
  headMid: string;
  headOuter: string;
  headEnd: string;
  shockRgb: string;
  innerDiskRgb: string;
  smokeInnerRgb: string;
  smokeMidRgb: string;
  smokeEnd: string;
  sparkHueBase: number;
  sparkHueSpread: number;
  flashEnd: string;
  emblemDropShadow: string;
  trailStart: string;
  trailMid: string;
  trailEnd: string;
  trailSecondary: string;
  lineEdge: string;
  lineMid: string;
  feathers: [string, string, string, string, string];
  bandColor: string;
  collarDark: string;
  corkShade: string;
  trophyHandle: string;
  trophyTop: string;
  trophyMid: string;
  trophyBot: string;
  trophyStem: string;
  trophyBase: string;
  titleTopColor: string;
  titleTopShadow: string;
  titleBotGradient: string;
  titleBotShadow: string;
  skipClass: string;
}

const SPLASH_PALETTES: Record<AppTheme, SplashPalette> = {
  dark: {
    isLight: false,
    bg: '#04010A',
    bgClass: 'bg-[#04010A]',
    glowStops: ['rgba(126, 34, 206, 0.18)', 'rgba(88, 28, 135, 0.09)', 'rgba(4, 1, 10, 0)'],
    streakRgb: '168, 85, 247',
    flareOuter: 'rgba(124, 58, 237, 0)',
    flareMid: '147, 51, 234',
    flareCore: '255, 255, 255',
    floorStops: ['216, 180, 254', '168, 85, 247', '107, 33, 168', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '126, 34, 206',
    ringMid: 'rgba(168, 85, 247, 0.85)',
    ringCore: 'rgba(243, 232, 255, 0.95)',
    headMid: 'rgba(216, 180, 254, 0.9)',
    headOuter: 'rgba(147, 51, 234, 0.4)',
    headEnd: 'rgba(147, 51, 234, 0)',
    shockRgb: '216, 180, 254',
    innerDiskRgb: '6, 2, 14',
    smokeInnerRgb: '168, 85, 247',
    smokeMidRgb: '107, 33, 168',
    smokeEnd: 'rgba(88, 28, 135, 0)',
    sparkHueBase: 268,
    sparkHueSpread: 28,
    flashEnd: 'rgba(168, 85, 247, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(168,85,247,0.45))',
    trailStart: '#581C87',
    trailMid: '#9333EA',
    trailEnd: '#D8B4FE',
    trailSecondary: '#9333EA',
    lineEdge: '#7E22CE',
    lineMid: '#C084FC',
    feathers: ['#F5F3FF', '#FFFFFF', '#EDE9FE', '#DDD6FE', '#C4B5FD'],
    bandColor: '#A855F7',
    collarDark: '#0B0418',
    corkShade: '#DDD6FE',
    trophyHandle: '#B855F7',
    trophyTop: '#E9D5FF',
    trophyMid: '#C084FC',
    trophyBot: '#7E22CE',
    trophyStem: '#A855F7',
    trophyBase: '#C084FC',
    titleTopColor: '#FFFFFF',
    titleTopShadow: '0 0 24px rgba(192,132,252,0.5)',
    titleBotGradient: 'linear-gradient(180deg, #E9D5FF 0%, #C04BFF 48%, #7E22CE 100%)',
    titleBotShadow: 'drop-shadow(0 0 20px rgba(168,85,247,0.75))',
    skipClass: 'border-purple-400/35 bg-[#120A21]/75 hover:bg-purple-800/60 text-purple-100',
  },
  sky: {
    isLight: true,
    bg: '#F4FAFF',
    bgClass: 'bg-[#F4FAFF]',
    glowStops: ['rgba(56, 189, 248, 0.28)', 'rgba(186, 230, 253, 0.22)', 'rgba(244, 250, 255, 0)'],
    streakRgb: '14, 165, 233',
    flareOuter: 'rgba(14, 165, 233, 0)',
    flareMid: '14, 165, 233',
    flareCore: '2, 132, 199',
    floorStops: ['14, 165, 233', '56, 189, 248', '186, 230, 253', 'rgba(244, 250, 255, 0)'],
    ringHaloRgb: '14, 165, 233',
    ringMid: 'rgba(2, 132, 199, 0.92)',
    ringCore: 'rgba(255, 255, 255, 0.98)',
    headMid: 'rgba(125, 211, 252, 0.95)',
    headOuter: 'rgba(2, 132, 199, 0.45)',
    headEnd: 'rgba(2, 132, 199, 0)',
    shockRgb: '14, 165, 233',
    innerDiskRgb: '255, 255, 255',
    smokeInnerRgb: '56, 189, 248',
    smokeMidRgb: '14, 165, 233',
    smokeEnd: 'rgba(186, 230, 253, 0)',
    sparkHueBase: 194,
    sparkHueSpread: 18,
    flashEnd: 'rgba(14, 165, 233, 0)',
    emblemDropShadow: 'drop-shadow(0 6px 18px rgba(14,165,233,0.32))',
    trailStart: '#BAE6FD',
    trailMid: '#0EA5E9',
    trailEnd: '#0284C7',
    trailSecondary: '#38BDF8',
    lineEdge: '#0EA5E9',
    lineMid: '#0284C7',
    feathers: ['#F0F9FF', '#FFFFFF', '#E0F2FE', '#BAE6FD', '#7DD3FC'],
    bandColor: '#0EA5E9',
    collarDark: '#0C4A6E',
    corkShade: '#BAE6FD',
    trophyHandle: '#0EA5E9',
    trophyTop: '#7DD3FC',
    trophyMid: '#0EA5E9',
    trophyBot: '#0369A1',
    trophyStem: '#0284C7',
    trophyBase: '#0369A1',
    titleTopColor: '#0F172A',
    titleTopShadow: '0 2px 14px rgba(14,165,233,0.25)',
    titleBotGradient: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 55%, #0369A1 100%)',
    titleBotShadow: 'drop-shadow(0 4px 12px rgba(14,165,233,0.35))',
    skipClass: 'border-sky-300 bg-white/85 hover:bg-sky-50 text-sky-700',
  },
  admin: {
    isLight: false,
    bg: '#030806',
    bgClass: 'bg-[#030806]',
    glowStops: ['rgba(16, 185, 129, 0.20)', 'rgba(34, 211, 238, 0.10)', 'rgba(3, 8, 6, 0)'],
    streakRgb: '16, 185, 129',
    flareOuter: 'rgba(16, 185, 129, 0)',
    flareMid: '34, 211, 238',
    flareCore: '236, 253, 245',
    floorStops: ['110, 231, 183', '34, 211, 238', '6, 78, 59', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '16, 185, 129',
    ringMid: 'rgba(34, 211, 238, 0.85)',
    ringCore: 'rgba(236, 253, 245, 0.96)',
    headMid: 'rgba(110, 231, 183, 0.92)',
    headOuter: 'rgba(34, 211, 238, 0.38)',
    headEnd: 'rgba(16, 185, 129, 0)',
    shockRgb: '34, 211, 238',
    innerDiskRgb: '4, 10, 8',
    smokeInnerRgb: '16, 185, 129',
    smokeMidRgb: '8, 145, 178',
    smokeEnd: 'rgba(6, 78, 59, 0)',
    sparkHueBase: 162,
    sparkHueSpread: 26,
    flashEnd: 'rgba(16, 185, 129, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(16,185,129,0.5))',
    trailStart: '#064E3B',
    trailMid: '#10B981',
    trailEnd: '#22D3EE',
    trailSecondary: '#06B6D4',
    lineEdge: '#059669',
    lineMid: '#22D3EE',
    feathers: ['#ECFDF5', '#FFFFFF', '#D1FAE5', '#CFFAFE', '#6EE7B7'],
    bandColor: '#10B981',
    collarDark: '#030A08',
    corkShade: '#A7F3D0',
    trophyHandle: '#10B981',
    trophyTop: '#CFFAFE',
    trophyMid: '#34D399',
    trophyBot: '#059669',
    trophyStem: '#10B981',
    trophyBase: '#22D3EE',
    titleTopColor: '#ECFDF5',
    titleTopShadow: '0 0 24px rgba(16,185,129,0.55)',
    titleBotGradient: 'linear-gradient(180deg, #A7F3D0 0%, #10B981 48%, #0891B2 100%)',
    titleBotShadow: 'drop-shadow(0 0 22px rgba(34,211,238,0.65))',
    skipClass: 'border-emerald-400/35 bg-[#06120E]/80 hover:bg-emerald-900/50 text-emerald-100',
  },
  emerald: {
    isLight: false,
    bg: '#030A08',
    bgClass: 'bg-[#030A08]',
    glowStops: ['rgba(16, 185, 129, 0.18)', 'rgba(6, 95, 70, 0.10)', 'rgba(3, 10, 8, 0)'],
    streakRgb: '52, 211, 153',
    flareOuter: 'rgba(16, 185, 129, 0)',
    flareMid: '16, 185, 129',
    flareCore: '255, 255, 255',
    floorStops: ['167, 243, 208', '52, 211, 153', '6, 95, 70', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '5, 150, 105',
    ringMid: 'rgba(16, 185, 129, 0.88)',
    ringCore: 'rgba(236, 253, 245, 0.96)',
    headMid: 'rgba(110, 231, 183, 0.92)',
    headOuter: 'rgba(16, 185, 129, 0.42)',
    headEnd: 'rgba(16, 185, 129, 0)',
    shockRgb: '110, 231, 183',
    innerDiskRgb: '4, 14, 11',
    smokeInnerRgb: '16, 185, 129',
    smokeMidRgb: '6, 95, 70',
    smokeEnd: 'rgba(6, 78, 59, 0)',
    sparkHueBase: 152,
    sparkHueSpread: 18,
    flashEnd: 'rgba(16, 185, 129, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(16,185,129,0.45))',
    trailStart: '#064E3B',
    trailMid: '#10B981',
    trailEnd: '#A7F3D0',
    trailSecondary: '#059669',
    lineEdge: '#047857',
    lineMid: '#6EE7B7',
    feathers: ['#ECFDF5', '#FFFFFF', '#D1FAE5', '#A7F3D0', '#6EE7B7'],
    bandColor: '#10B981',
    collarDark: '#052E16',
    corkShade: '#A7F3D0',
    trophyHandle: '#34D399',
    trophyTop: '#D1FAE5',
    trophyMid: '#34D399',
    trophyBot: '#047857',
    trophyStem: '#10B981',
    trophyBase: '#6EE7B7',
    titleTopColor: '#FFFFFF',
    titleTopShadow: '0 0 24px rgba(110,231,183,0.45)',
    titleBotGradient: 'linear-gradient(180deg, #D1FAE5 0%, #34D399 48%, #047857 100%)',
    titleBotShadow: 'drop-shadow(0 0 20px rgba(16,185,129,0.7))',
    skipClass: 'border-emerald-400/35 bg-[#061812]/80 hover:bg-emerald-900/60 text-emerald-100',
  },
  sunset: {
    isLight: false,
    bg: '#0B0603',
    bgClass: 'bg-[#0B0603]',
    glowStops: ['rgba(245, 158, 11, 0.18)', 'rgba(180, 83, 9, 0.10)', 'rgba(11, 6, 3, 0)'],
    streakRgb: '251, 191, 36',
    flareOuter: 'rgba(245, 158, 11, 0)',
    flareMid: '234, 88, 12',
    flareCore: '255, 255, 255',
    floorStops: ['254, 240, 138', '245, 158, 11', '180, 83, 9', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '217, 119, 6',
    ringMid: 'rgba(245, 158, 11, 0.90)',
    ringCore: 'rgba(255, 251, 235, 0.96)',
    headMid: 'rgba(252, 211, 77, 0.92)',
    headOuter: 'rgba(234, 88, 12, 0.45)',
    headEnd: 'rgba(234, 88, 12, 0)',
    shockRgb: '252, 211, 77',
    innerDiskRgb: '18, 9, 4',
    smokeInnerRgb: '245, 158, 11',
    smokeMidRgb: '180, 83, 9',
    smokeEnd: 'rgba(124, 45, 18, 0)',
    sparkHueBase: 28,
    sparkHueSpread: 18,
    flashEnd: 'rgba(245, 158, 11, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(245,158,11,0.45))',
    trailStart: '#7C2D12',
    trailMid: '#F59E0B',
    trailEnd: '#FDE68A',
    trailSecondary: '#EA580C',
    lineEdge: '#B45309',
    lineMid: '#FCD34D',
    feathers: ['#FFFBEB', '#FFFFFF', '#FEF3C7', '#FDE68A', '#FCD34D'],
    bandColor: '#F59E0B',
    collarDark: '#2A1105',
    corkShade: '#FDE68A',
    trophyHandle: '#FBBF24',
    trophyTop: '#FEF3C7',
    trophyMid: '#FBBF24',
    trophyBot: '#C2410C',
    trophyStem: '#F59E0B',
    trophyBase: '#FCD34D',
    titleTopColor: '#FFFFFF',
    titleTopShadow: '0 0 24px rgba(252,211,77,0.45)',
    titleBotGradient: 'linear-gradient(180deg, #FEF3C7 0%, #FBBF24 48%, #EA580C 100%)',
    titleBotShadow: 'drop-shadow(0 0 20px rgba(245,158,11,0.7))',
    skipClass: 'border-amber-400/35 bg-[#1F0F06]/80 hover:bg-amber-900/60 text-amber-100',
  },
  crimson: {
    isLight: false,
    bg: '#0A0306',
    bgClass: 'bg-[#0A0306]',
    glowStops: ['rgba(225, 29, 72, 0.20)', 'rgba(136, 19, 55, 0.11)', 'rgba(10, 3, 6, 0)'],
    streakRgb: '251, 113, 133',
    flareOuter: 'rgba(225, 29, 72, 0)',
    flareMid: '225, 29, 72',
    flareCore: '255, 255, 255',
    floorStops: ['254, 205, 211', '244, 63, 94', '136, 19, 55', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '190, 18, 60',
    ringMid: 'rgba(244, 63, 94, 0.90)',
    ringCore: 'rgba(255, 241, 242, 0.96)',
    headMid: 'rgba(253, 164, 175, 0.92)',
    headOuter: 'rgba(225, 29, 72, 0.45)',
    headEnd: 'rgba(225, 29, 72, 0)',
    shockRgb: '253, 164, 175',
    innerDiskRgb: '16, 4, 8',
    smokeInnerRgb: '244, 63, 94',
    smokeMidRgb: '136, 19, 55',
    smokeEnd: 'rgba(76, 5, 25, 0)',
    sparkHueBase: 342,
    sparkHueSpread: 18,
    flashEnd: 'rgba(244, 63, 94, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(244,63,94,0.48))',
    trailStart: '#881337',
    trailMid: '#E11D48',
    trailEnd: '#FECDD3',
    trailSecondary: '#F43F5E',
    lineEdge: '#BE123C',
    lineMid: '#FDA4AF',
    feathers: ['#FFF1F2', '#FFFFFF', '#FFE4E6', '#FECDD3', '#FDA4AF'],
    bandColor: '#E11D48',
    collarDark: '#260610',
    corkShade: '#FECDD3',
    trophyHandle: '#FB7185',
    trophyTop: '#FFE4E6',
    trophyMid: '#FB7185',
    trophyBot: '#BE123C',
    trophyStem: '#F43F5E',
    trophyBase: '#FDA4AF',
    titleTopColor: '#FFFFFF',
    titleTopShadow: '0 0 24px rgba(251,113,133,0.5)',
    titleBotGradient: 'linear-gradient(180deg, #FFE4E6 0%, #FB7185 48%, #BE123C 100%)',
    titleBotShadow: 'drop-shadow(0 0 20px rgba(225,29,72,0.75))',
    skipClass: 'border-rose-400/35 bg-[#200810]/80 hover:bg-rose-900/60 text-rose-100',
  },
  ocean: {
    isLight: false,
    bg: '#030812',
    bgClass: 'bg-[#030812]',
    glowStops: ['rgba(6, 182, 212, 0.20)', 'rgba(14, 116, 144, 0.11)', 'rgba(3, 8, 18, 0)'],
    streakRgb: '34, 211, 238',
    flareOuter: 'rgba(6, 182, 212, 0)',
    flareMid: '6, 182, 212',
    flareCore: '255, 255, 255',
    floorStops: ['165, 243, 252', '34, 211, 238', '14, 116, 144', 'rgba(0, 0, 0, 0)'],
    ringHaloRgb: '8, 145, 178',
    ringMid: 'rgba(6, 182, 212, 0.90)',
    ringCore: 'rgba(236, 254, 255, 0.96)',
    headMid: 'rgba(103, 232, 249, 0.92)',
    headOuter: 'rgba(6, 182, 212, 0.45)',
    headEnd: 'rgba(6, 182, 212, 0)',
    shockRgb: '103, 232, 249',
    innerDiskRgb: '4, 11, 22',
    smokeInnerRgb: '6, 182, 212',
    smokeMidRgb: '14, 116, 144',
    smokeEnd: 'rgba(8, 51, 68, 0)',
    sparkHueBase: 186,
    sparkHueSpread: 22,
    flashEnd: 'rgba(6, 182, 212, 0)',
    emblemDropShadow: 'drop-shadow(0 0 18px rgba(6,182,212,0.48))',
    trailStart: '#164E63',
    trailMid: '#06B6D4',
    trailEnd: '#A5F3FC',
    trailSecondary: '#0284C7',
    lineEdge: '#0E7490',
    lineMid: '#67E8F9',
    feathers: ['#ECFEFF', '#FFFFFF', '#CFFAFE', '#A5F3FC', '#67E8F9'],
    bandColor: '#06B6D4',
    collarDark: '#062033',
    corkShade: '#A5F3FC',
    trophyHandle: '#22D3EE',
    trophyTop: '#CFFAFE',
    trophyMid: '#22D3EE',
    trophyBot: '#0284C7',
    trophyStem: '#06B6D4',
    trophyBase: '#67E8F9',
    titleTopColor: '#FFFFFF',
    titleTopShadow: '0 0 24px rgba(34,211,238,0.5)',
    titleBotGradient: 'linear-gradient(180deg, #CFFAFE 0%, #22D3EE 48%, #0284C7 100%)',
    titleBotShadow: 'drop-shadow(0 0 20px rgba(6,182,212,0.75))',
    skipClass: 'border-cyan-400/35 bg-[#06182b]/80 hover:bg-cyan-900/60 text-cyan-100',
  },
};

export const IntroSplash: React.FC<IntroSplashProps> = ({
  brandName = 'Court Legacy',
  theme = 'dark',
  onComplete,
}) => {
  const { t } = useLanguage();
  const palette = SPLASH_PALETTES[theme] ?? SPLASH_PALETTES.dark;
  const isLight = palette.isLight;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const [exiting, setExiting] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const finishNow = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    finishTimerRef.current = window.setTimeout(onComplete, 480);
  };

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setElapsed(2500);
      const timer = window.setTimeout(() => {
        finishNow();
      }, 650);
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const smokes: SmokePuff[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let lastStateTick = 0;
    let lastAngle = Math.PI / 2;

    const spawnSparks = (x: number, y: number, count: number, dirX: number, dirY: number) => {
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 1.4;
        const speed = 50 + Math.random() * 190;
        const cos = Math.cos(spread);
        const sin = Math.sin(spread);
        sparks.push({
          x,
          y,
          vx: (dirX * cos - dirY * sin) * speed + (Math.random() - 0.5) * 35,
          vy: (dirX * sin + dirY * cos) * speed + (Math.random() - 0.5) * 35,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.55,
          size: 1.2 + Math.random() * 2.4,
          hue: palette.sparkHueBase + Math.random() * palette.sparkHueSpread,
        });
      }
    };

    const spawnSmoke = (x: number, y: number, count: number, baseR: number) => {
      for (let i = 0; i < count; i++) {
        smokes.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28 - 10,
          r: baseR * (0.09 + Math.random() * 0.14),
          life: 0,
          maxLife: 0.55 + Math.random() * 0.65,
          alpha: 0.14 + Math.random() * 0.18,
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const ms = now - startTime;

      if (now - lastStateTick > 24) {
        setElapsed(ms);
        lastStateTick = now;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w * 0.38, h * 0.34, 195);
      const floorY = cy + radius + 4;

      // Deep night obsidian base OR crisp white/sky base
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric ambient wash behind ring
      const ambientProgress = clamp01(ms / 1300);
      const bgGlow = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 2.1);
      const [g0, g1, g2] = palette.glowStops;
      bgGlow.addColorStop(0, g0.replace(/[\d.]+\)$/, `${(parseFloat(g0.match(/([\d.]+)\)$/)?.[1] || '0.2') * ambientProgress).toFixed(3)})`));
      bgGlow.addColorStop(0.55, g1.replace(/[\d.]+\)$/, `${(parseFloat(g1.match(/([\d.]+)\)$/)?.[1] || '0.1') * ambientProgress).toFixed(3)})`));
      bgGlow.addColorStop(1, g2);
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, w, h);

      // Additive glow layer on dark themes; normal blending on light sky theme
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      // Diagonal energy streaks near the final emblem reveal
      const streakP = clamp01((ms - 1850) / 850);
      if (streakP > 0) {
        const sAlpha = Math.sin(streakP * Math.PI) * 0.32 + 0.12 * clamp01((ms - 2100) / 400);
        ctx.save();
        ctx.strokeStyle = `rgba(${palette.streakRgb}, ${sAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + radius * 0.55, cy - radius * 0.55);
        ctx.lineTo(cx + radius * 1.45, cy - radius * 1.35);
        ctx.moveTo(cx + radius * 0.72, cy - radius * 0.42);
        ctx.lineTo(cx + radius * 1.35, cy - radius * 1.0);
        ctx.moveTo(cx - radius * 0.58, cy + radius * 0.58);
        ctx.lineTo(cx - radius * 1.32, cy + radius * 1.24);
        ctx.stroke();
        ctx.restore();
      }

      // 1) Bottom Horizon Laser Flare (starts immediately!)
      const flareIn = easeOutCubic(clamp01(ms / 380));
      const flareWidth = Math.min(w * 0.92, radius * 3.8) * (0.28 + 0.72 * flareIn);
      const flareStrength = 0.75 + 0.25 * Math.sin(ms * 0.015);

      const hGrad = ctx.createLinearGradient(cx - flareWidth / 2, floorY, cx + flareWidth / 2, floorY);
      hGrad.addColorStop(0, palette.flareOuter);
      hGrad.addColorStop(0.28, `rgba(${palette.flareMid}, ${0.42 * flareIn})`);
      hGrad.addColorStop(0.5, `rgba(${palette.flareCore}, ${(isLight ? 0.9 : 0.95) * flareIn * flareStrength})`);
      hGrad.addColorStop(0.72, `rgba(${palette.flareMid}, ${0.42 * flareIn})`);
      hGrad.addColorStop(1, palette.flareOuter);

      ctx.fillStyle = hGrad;
      ctx.fillRect(cx - flareWidth / 2, floorY - 2, flareWidth, 4);

      // Soft floor reflection glow beneath horizon line
      const floorBloom = ctx.createRadialGradient(cx, floorY + 2, 4, cx, floorY + 2, radius * 1.05);
      floorBloom.addColorStop(0, `rgba(${palette.floorStops[0]}, ${(isLight ? 0.38 : 0.65) * flareIn})`);
      floorBloom.addColorStop(0.25, `rgba(${palette.floorStops[1]}, ${(isLight ? 0.22 : 0.4) * flareIn})`);
      floorBloom.addColorStop(0.55, `rgba(${palette.floorStops[2]}, ${(isLight ? 0.12 : 0.18) * flareIn})`);
      floorBloom.addColorStop(1, palette.floorStops[3]);
      ctx.save();
      ctx.translate(cx, floorY + 6);
      ctx.scale(1.6, 0.32);
      ctx.translate(-cx, -(floorY + 6));
      ctx.fillStyle = floorBloom;
      ctx.beginPath();
      ctx.arc(cx, floorY + 6, radius * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2) Counter-clockwise blazing purple portal ring sweep
      const ringProgress = easeOutCubic(clamp01((ms - 220) / 1150));
      const startAngle = Math.PI / 2; // bottom
      const sweep = Math.PI * 2 * ringProgress;
      const headAngle = startAngle - sweep;

      if (ringProgress > 0.01) {
        const hx = cx + Math.cos(headAngle) * radius;
        const hy = cy + Math.sin(headAngle) * radius;

        // Tangent direction counter-clockwise
        const tx = Math.sin(headAngle);
        const ty = -Math.cos(headAngle);

        if (ringProgress < 0.995) {
          spawnSparks(hx, hy, 4, -tx, -ty);
          spawnSmoke(hx, hy, 2, radius);
        } else if (Math.random() < 0.35 && ms < 2900) {
          const randA = Math.random() * Math.PI * 2;
          spawnSparks(
            cx + Math.cos(randA) * radius,
            cy + Math.sin(randA) * radius,
            1,
            Math.sin(randA) * 0.6,
            -Math.cos(randA) * 0.6
          );
          if (Math.random() < 0.5) {
            spawnSmoke(cx + Math.cos(randA) * radius, cy + Math.sin(randA) * radius, 1, radius * 0.85);
          }
        }
        lastAngle = headAngle;

        // Outer hazy smoke halo ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = `rgba(${palette.ringHaloRgb}, ${(isLight ? 0.26 : 0.38) + (isLight ? 0.1 : 0.14) * Math.sin(ms * 0.008)})`;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Mid vivid energy ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = palette.ringMid;
        ctx.lineWidth = 7;
        ctx.stroke();

        // Sharp inner core ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = palette.ringCore;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Moving bright spark head while drawing
        if (ringProgress < 0.99) {
          const headGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 34);
          headGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
          headGlow.addColorStop(0.25, palette.headMid);
          headGlow.addColorStop(0.6, palette.headOuter);
          headGlow.addColorStop(1, palette.headEnd);
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(hx, hy, 34, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3) Burst shockwave when the ring closes (~1.35s)
      const closePulse = clamp01((ms - 1340) / 520);
      if (closePulse > 0 && closePulse < 1) {
        const pr = radius + closePulse * 54;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${palette.shockRgb}, ${(1 - closePulse) * (isLight ? 0.6 : 0.65)})`;
        ctx.lineWidth = 3 * (1 - closePulse) + 0.5;
        ctx.stroke();
      }

      // Inner portal disk (keeps emblem crisp over smoke)
      if (ringProgress > 0.35) {
        ctx.globalCompositeOperation = 'source-over';
        const innerFade = clamp01((ringProgress - 0.35) / 0.65);
        ctx.fillStyle = `rgba(${palette.innerDiskRgb}, ${(isLight ? 0.95 : 0.88) * innerFade})`;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(10, radius - 4), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      }

      // Update & draw swirling smoke puffs
      for (let i = smokes.length - 1; i >= 0; i--) {
        const p = smokes[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          smokes.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 18 * dt;
        const lifeT = 1 - p.life / p.maxLife;
        const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${palette.smokeInnerRgb}, ${p.alpha * (isLight ? 0.7 : 1) * lifeT})`);
        g.addColorStop(0.6, `rgba(${palette.smokeMidRgb}, ${p.alpha * (isLight ? 0.35 : 0.55) * lifeT})`);
        g.addColorStop(1, palette.smokeEnd);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw flying neon sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy *= 0.96;
        const lifeT = 1 - s.life / s.maxLife;
        ctx.fillStyle = isLight
          ? `hsla(${s.hue}, 92%, ${45 + lifeT * 18}%, ${lifeT})`
          : `hsla(${s.hue}, 95%, ${65 + lifeT * 30}%, ${lifeT})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * lifeT, 0, Math.PI * 2);
        ctx.fill();
      }

      // Keep lastAngle referenced subtly as ring highlight flash
      if (ringProgress > 0.98 && ms < 1750) {
        const fx = cx + Math.cos(lastAngle) * radius;
        const fy = cy + Math.sin(lastAngle) * radius;
        const flashT = 1 - clamp01((ms - 1350) / 400);
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 42);
        fg.addColorStop(0, `rgba(255, 255, 255, ${flashT})`);
        fg.addColorStop(1, palette.flashEnd);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 42, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ms >= FADE_START_MS && !doneRef.current) {
        doneRef.current = true;
        setExiting(true);
      }

      if (ms >= TOTAL_MS) {
        onComplete();
        return;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [palette, isLight, onComplete]);

  // Split "Court Legacy" cleanly into 2 stacked lines like the emblem
  const words = brandName.trim().split(/\s+/);
  const topLine = words[0] || 'Court';
  const bottomLine = words.slice(1).join(' ') || 'Legacy';

  // Emblem layer reveal timings
  const shuttleP = easeOutCubic(clamp01((elapsed - 1180) / 560));
  const trailP = clamp01((elapsed - 1150) / 520);
  const trophyP = easeOutBack(clamp01((elapsed - 1560) / 460));
  const titleTopP = easeOutCubic(clamp01((elapsed - 1720) / 420));
  const titleBotP = easeOutCubic(clamp01((elapsed - 1860) / 440));
  const sheenP = clamp01((elapsed - 2200) / 550);

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden transition-all duration-500 ${palette.bgClass} ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      onClick={() => {
        if (elapsed > 600) finishNow();
      }}
      role="presentation"
      aria-label={`${brandName} Intro Animation`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Crisp Vector Emblem centered inside the glowing portal ring */}
      <div
        className="relative z-10 flex flex-col items-center justify-center pointer-events-none select-none"
        style={{
          width: 'min(76vw, 68vh, 390px)',
          height: 'min(76vw, 68vh, 390px)',
        }}
      >
        {/* Curved Speed Arcs + Shuttlecock + Trophy SVG */}
        <svg
          viewBox="0 0 320 205"
          className="w-[82%] -mb-2 overflow-visible"
          style={{ filter: palette.emblemDropShadow }}
        >
          {/* Neon Speed Trails */}
          <g style={{ opacity: trailP }}>
            <path
              d="M 48 168 C 58 102, 128 52, 206 58"
              fill="none"
              stroke="url(#clTrailGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="240"
              strokeDashoffset={240 * (1 - trailP)}
            />
            <path
              d="M 68 170 C 78 118, 128 80, 184 82"
              fill="none"
              stroke={palette.trailSecondary}
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.82"
              strokeDasharray="190"
              strokeDashoffset={190 * (1 - trailP)}
            />
            {/* Horizontal speed line */}
            <line
              x1="66"
              y1="176"
              x2="262"
              y2="176"
              stroke="url(#clLineGrad)"
              strokeWidth="2.5"
              opacity={clamp01((elapsed - 1500) / 360)}
            />
          </g>

          {/* Iconic Shuttlecock gliding smoothly in */}
          <g
            style={{
              opacity: shuttleP,
              transform: `translate(${(1 - shuttleP) * 72}px, ${(1 - shuttleP) * -44}px) scale(${
                0.8 + 0.2 * shuttleP
              })`,
              transformOrigin: '165px 100px',
            }}
          >
            {/* Feathers fan (5 sharp crisp blades) */}
            <g transform="translate(158, 102) rotate(-42)">
              <path d="M -22 -14 L -38 -78 L -18 -84 L -10 -14 Z" fill={palette.feathers[0]} />
              <path d="M -10 -14 L -16 -92 L 0 -95 L 2 -14 Z" fill={palette.feathers[1]} />
              <path d="M 2 -14 L 4 -95 L 20 -92 L 12 -14 Z" fill={palette.feathers[2]} />
              <path d="M 12 -14 L 22 -84 L 40 -76 L 22 -14 Z" fill={palette.feathers[3]} />
              <path d="M 20 -14 L 40 -68 L 54 -56 L 26 -10 Z" fill={palette.feathers[4]} />

              {/* Cross-weaving feather thread lines */}
              <path
                d="M -28 -36 Q 8 -46 38 -32"
                fill="none"
                stroke={palette.collarDark}
                strokeWidth="3.5"
              />
              <path
                d="M -32 -56 Q 8 -68 44 -50"
                fill="none"
                stroke={palette.collarDark}
                strokeWidth="3.2"
              />

              {/* Dark collar + vibrant theme band */}
              <rect x="-24" y="-14" width="50" height="10" rx="3" fill={palette.collarDark} />
              <rect x="-22" y="-4" width="46" height="9" rx="3" fill={palette.bandColor} />
              <rect x="-22" y="5" width="46" height="5" rx="2" fill={palette.collarDark} />

              {/* Cork nose */}
              <path
                d="M -22 10 L 24 10 C 26 28, 14 40, 1 40 C -12 40, -24 28, -22 10 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 4 10 L 24 10 C 26 28, 14 40, 1 40 C 10 34, 12 24, 4 10 Z"
                fill={palette.corkShade}
              />
            </g>
          </g>

          {/* Theme Trophy Cup Emblem */}
          <g transform="translate(222, 120)">
            <g
              style={{
                opacity: clamp01((elapsed - 1560) / 260),
                transform: `scale(${Math.max(0.2, trophyP)})`,
                transformBox: 'fill-box',
                transformOrigin: 'center bottom',
              }}
            >
              {/* Cup Handles */}
              <path
                d="M -18 8 C -30 8, -32 24, -15 26"
                fill="none"
                stroke={palette.trophyHandle}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 18 8 C 30 8, 32 24, 15 26"
                fill="none"
                stroke={palette.trophyHandle}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Cup Body */}
              <path
                d="M -18 2 L 18 2 L 14 26 C 12 36, 4 40, 0 40 C -4 40, -12 36, -14 26 Z"
                fill="url(#clTrophyGrad)"
              />
              {/* Star inside Trophy */}
              <polygon
                points="0,11 2.8,17.2 9.5,17.8 4.4,22.2 6,28.8 0,25.2 -6,28.8 -4.4,22.2 -9.5,17.8 -2.8,17.2"
                fill={isLight ? '#FFFFFF' : palette.collarDark}
              />
              {/* Stem & Base */}
              <rect x="-4" y="39" width="8" height="10" fill={palette.trophyStem} />
              <rect x="-12" y="48" width="24" height="5" rx="2" fill={palette.trophyBase} />
            </g>
          </g>

          <defs>
            <linearGradient id="clTrailGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.trailStart} stopOpacity="0.1" />
              <stop offset="45%" stopColor={palette.trailMid} stopOpacity="0.85" />
              <stop offset="100%" stopColor={palette.trailEnd} stopOpacity="1" />
            </linearGradient>
            <linearGradient id="clLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.lineEdge} stopOpacity="0" />
              <stop offset="50%" stopColor={palette.lineMid} stopOpacity="0.95" />
              <stop offset="100%" stopColor={palette.lineEdge} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="clTrophyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.trophyTop} />
              <stop offset="35%" stopColor={palette.trophyMid} />
              <stop offset="100%" stopColor={palette.trophyBot} />
            </linearGradient>
          </defs>
        </svg>

        {/* Bold Italic Stacked "Court Legacy" Wordmark */}
        <div className="relative text-center leading-[0.86] -mt-2">
          <div
            className="font-black italic tracking-tight"
            style={{
              fontSize: 'clamp(2.1rem, 8.2vw, 3.35rem)',
              color: palette.titleTopColor,
              opacity: titleTopP,
              transform: `translateY(${(1 - titleTopP) * 16}px)`,
              textShadow: palette.titleTopShadow,
            }}
          >
            {topLine}
          </div>
          <div
            className="font-black italic tracking-tight"
            style={{
              fontSize: 'clamp(2.25rem, 9vw, 3.6rem)',
              opacity: titleBotP,
              transform: `translateY(${(1 - titleBotP) * 18}px)`,
              background: palette.titleBotGradient,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: palette.titleBotShadow,
            }}
          >
            {bottomLine}
          </div>

          {/* Subtle shimmer sweep */}
          {sheenP > 0 && sheenP < 1 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.42) 50%, transparent 65%)',
                transform: `translateX(${(sheenP * 2 - 1) * 110}%)`,
                mixBlendMode: 'overlay',
              }}
            />
          )}
        </div>
      </div>

      {/* Discreet Skip Control */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishNow();
        }}
        className={`absolute top-5 right-5 z-20 rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-sm cursor-pointer transition-colors ${palette.skipClass}`}
      >
        {t('স্কিপ', 'Skip')}
      </button>
    </div>
  );
};
