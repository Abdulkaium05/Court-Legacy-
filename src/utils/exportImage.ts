import type {
  GameSetScore,
  Group,
  KnockoutState,
  Match,
  PlayerLeaderboardRow,
  Team,
  TeamStanding,
  TournamentSettings,
} from '../types';
import type { AppTheme } from '../types/theme';
import { getActiveLang, pickLang, type LangCode } from './lang';

export type PosterStageType =
  | 'গ্রুপ ম্যাচ'
  | 'সেমিফাইনাল'
  | '৩য় স্থান'
  | 'ফাইনাল'
  | 'Group Match'
  | 'Semifinal'
  | '3rd Place'
  | 'Final';

function isFinalStage(stage: string): boolean {
  const lower = stage.toLowerCase();
  return (
    (stage.includes('ফাইনাল') && !stage.includes('সেমি')) ||
    (lower.includes('final') && !lower.includes('semi'))
  );
}

function isGroupStage(stage: string): boolean {
  return stage === 'গ্রুপ ম্যাচ' || stage === 'Group Match';
}

function translateStageLabel(stage: PosterStageType, lang: LangCode): string {
  if (lang === 'en') {
    if (stage === 'গ্রুপ ম্যাচ' || stage === 'Group Match') return 'Group Match';
    if (stage === 'সেমিফাইনাল' || stage === 'Semifinal') return 'Semifinal';
    if (stage === '৩য় স্থান' || stage === '3rd Place') return '3rd Place Match';
    return 'Grand Final';
  }
  if (stage === 'Group Match' || stage === 'গ্রুপ ম্যাচ') return 'গ্রুপ ম্যাচ';
  if (stage === 'Semifinal' || stage === 'সেমিফাইনাল') return 'সেমিফাইনাল';
  if (stage === '3rd Place' || stage === '৩য় স্থান') return '৩য় স্থান নির্ধারণী';
  return 'ফাইনাল';
}

export interface GeneratedPoster {
  dataUrl: string;
  filename: string;
  title: string;
}

interface PosterPalette {
  bg: string;
  glow1: [string, string];
  glow2: [string, string];
  glow3: [string, string];
  outerBorder: string;
  titleColor: string;
  subtitleColor: string;
  dividerColor: string;
  ribbonStart: string;
  ribbonMid: string;
  ribbonEnd: string;
  ribbonText: string;
  finalRibbonStart: string;
  finalRibbonMid: string;
  finalRibbonEnd: string;
  subLabelColor: string;
  footerTagline: string;
  footerDate: string;
  cardBg: string;
  cardBorder: string;
  cardDivider: string;
  rowDivider: string;
  rowHighlight: string;
  pillBg: string;
  pillText: string;
  badgeBg: string;
  badgeSubText: string;
  headerText: string;
  mutedText: string;
  primaryText: string;
  secondaryText: string;
  statNumText: string;
  winText: string;
  winBg: string;
  winBorder: string;
  loseText: string;
  loseBg: string;
  loseBorder: string;
  goldText: string;
  goldBg: string;
  goldBorder: string;
  goldSoftText: string;
  neutralText: string;
  panelBg: string;
  panelBorder: string;
  vsBg: string;
  vsText: string;
  scorePillBg: string;
  scorePillBorder: string;
  summaryBg: string;
  summaryBorder: string;
  summaryText: string;
  finalCardBg: string;
  finalBadgeBg: string;
  finalRowBg: string;
  finalStepText: string;
  rank1Bg: string;
  rank2Bg: string;
  rank3Bg: string;
  bracketLine: string;
  heroGradStart: string;
  heroGradMid: string;
  heroGradEnd: string;
  statBoxBg: string;
  statBoxBorder: string;
  stepNumText: string;
  stepWinFill: string;
  stepLoseFill: string;
  stepFinalFill: string;
  connectorLine: string;
}

const POSTER_PALETTES: Record<AppTheme, PosterPalette> = {
  dark: {
    bg: '#07050D',
    glow1: ['rgba(147, 51, 234, 0.34)', 'rgba(147, 51, 234, 0)'],
    glow2: ['rgba(168, 85, 247, 0.28)', 'rgba(168, 85, 247, 0)'],
    glow3: ['rgba(107, 33, 168, 0.32)', 'rgba(107, 33, 168, 0)'],
    outerBorder: 'rgba(168, 85, 247, 0.36)',
    titleColor: '#E9D5FF',
    subtitleColor: '#C084FC',
    dividerColor: 'rgba(192, 132, 252, 0.45)',
    ribbonStart: '#6B21A8',
    ribbonMid: '#9333EA',
    ribbonEnd: '#6B21A8',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#D8B4FE',
    footerTagline: '#C084FC',
    footerDate: 'rgba(216, 180, 254, 0.55)',
    cardBg: 'rgba(16, 10, 28, 0.94)',
    cardBorder: 'rgba(168, 85, 247, 0.44)',
    cardDivider: 'rgba(168, 85, 247, 0.28)',
    rowDivider: 'rgba(168, 85, 247, 0.15)',
    rowHighlight: 'rgba(147, 51, 234, 0.16)',
    pillBg: '#7E22CE',
    pillText: '#FFFFFF',
    badgeBg: '#581C87',
    badgeSubText: 'rgba(233, 213, 255, 0.85)',
    headerText: 'rgba(196, 181, 253, 0.9)',
    mutedText: 'rgba(216, 180, 254, 0.72)',
    primaryText: '#FFFFFF',
    secondaryText: '#E9D5FF',
    statNumText: '#CBD5E1',
    winText: '#4ADE80',
    winBg: 'rgba(34, 197, 94, 0.14)',
    winBorder: 'rgba(74, 222, 128, 0.55)',
    loseText: '#FB7185',
    loseBg: 'rgba(244, 63, 94, 0.12)',
    loseBorder: 'rgba(251, 113, 133, 0.45)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.14)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.85)',
    neutralText: '#C4B5FD',
    panelBg: 'rgba(10, 6, 20, 0.9)',
    panelBorder: 'rgba(168, 85, 247, 0.3)',
    vsBg: '#7E22CE',
    vsText: '#FFFFFF',
    scorePillBg: '#3B0764',
    scorePillBorder: 'rgba(192, 132, 252, 0.55)',
    summaryBg: 'rgba(147, 51, 234, 0.22)',
    summaryBorder: 'rgba(192, 132, 252, 0.35)',
    summaryText: '#F5F3FF',
    finalCardBg: 'rgba(46, 16, 101, 0.78)',
    finalBadgeBg: '#92400E',
    finalRowBg: 'rgba(245, 158, 11, 0.14)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.08)',
    rank2Bg: 'rgba(168, 85, 247, 0.12)',
    rank3Bg: 'rgba(126, 34, 206, 0.08)',
    bracketLine: 'rgba(192, 132, 252, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.24)',
    heroGradMid: 'rgba(245, 158, 11, 0.16)',
    heroGradEnd: 'rgba(180, 83, 9, 0.24)',
    statBoxBg: 'rgba(18, 11, 33, 0.9)',
    statBoxBorder: 'rgba(168, 85, 247, 0.32)',
    stepNumText: '#07050D',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(252, 211, 77, 0.32)',
  },
  sky: {
    bg: '#F4FAFF',
    glow1: ['rgba(56, 189, 248, 0.28)', 'rgba(56, 189, 248, 0)'],
    glow2: ['rgba(14, 165, 233, 0.22)', 'rgba(14, 165, 233, 0)'],
    glow3: ['rgba(186, 230, 253, 0.55)', 'rgba(186, 230, 253, 0)'],
    outerBorder: 'rgba(14, 165, 233, 0.38)',
    titleColor: '#0369A1',
    subtitleColor: '#0284C7',
    dividerColor: 'rgba(14, 165, 233, 0.42)',
    ribbonStart: '#0369A1',
    ribbonMid: '#0EA5E9',
    ribbonEnd: '#0369A1',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#D97706',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#0C4A6E',
    footerTagline: '#0284C7',
    footerDate: 'rgba(3, 105, 161, 0.62)',
    cardBg: 'rgba(255, 255, 255, 0.97)',
    cardBorder: 'rgba(14, 165, 233, 0.34)',
    cardDivider: 'rgba(14, 165, 233, 0.24)',
    rowDivider: 'rgba(14, 165, 233, 0.14)',
    rowHighlight: 'rgba(14, 165, 233, 0.10)',
    pillBg: '#0284C7',
    pillText: '#FFFFFF',
    badgeBg: '#0369A1',
    badgeSubText: 'rgba(224, 242, 254, 0.95)',
    headerText: '#0369A1',
    mutedText: '#475569',
    primaryText: '#0F172A',
    secondaryText: '#0C4A6E',
    statNumText: '#334155',
    winText: '#047857',
    winBg: 'rgba(16, 185, 129, 0.12)',
    winBorder: 'rgba(5, 150, 105, 0.45)',
    loseText: '#BE123C',
    loseBg: 'rgba(244, 63, 94, 0.10)',
    loseBorder: 'rgba(225, 29, 72, 0.38)',
    goldText: '#B45309',
    goldBg: 'rgba(245, 158, 11, 0.14)',
    goldBorder: 'rgba(217, 119, 6, 0.55)',
    goldSoftText: '#78350F',
    neutralText: '#0284C7',
    panelBg: '#F0F9FF',
    panelBorder: 'rgba(14, 165, 233, 0.32)',
    vsBg: '#0284C7',
    vsText: '#FFFFFF',
    scorePillBg: '#E0F2FE',
    scorePillBorder: 'rgba(2, 132, 199, 0.42)',
    summaryBg: '#E0F2FE',
    summaryBorder: 'rgba(14, 165, 233, 0.36)',
    summaryText: '#0C4A6E',
    finalCardBg: 'rgba(255, 251, 235, 0.96)',
    finalBadgeBg: '#B45309',
    finalRowBg: 'rgba(245, 158, 11, 0.13)',
    finalStepText: '#92400E',
    rank1Bg: 'rgba(245, 158, 11, 0.10)',
    rank2Bg: 'rgba(14, 165, 233, 0.10)',
    rank3Bg: 'rgba(56, 189, 248, 0.08)',
    bracketLine: 'rgba(2, 132, 199, 0.55)',
    heroGradStart: 'rgba(254, 243, 199, 0.95)',
    heroGradMid: 'rgba(255, 251, 235, 0.98)',
    heroGradEnd: 'rgba(254, 243, 199, 0.95)',
    statBoxBg: '#FFFFFF',
    statBoxBorder: 'rgba(14, 165, 233, 0.28)',
    stepNumText: '#FFFFFF',
    stepWinFill: '#059669',
    stepLoseFill: '#E11D48',
    stepFinalFill: '#D97706',
    connectorLine: 'rgba(217, 119, 6, 0.4)',
  },
  emerald: {
    bg: '#040C0A',
    glow1: ['rgba(16, 185, 129, 0.30)', 'rgba(16, 185, 129, 0)'],
    glow2: ['rgba(45, 212, 191, 0.22)', 'rgba(45, 212, 191, 0)'],
    glow3: ['rgba(6, 78, 59, 0.36)', 'rgba(6, 78, 59, 0)'],
    outerBorder: 'rgba(16, 185, 129, 0.38)',
    titleColor: '#D1FAE5',
    subtitleColor: '#34D399',
    dividerColor: 'rgba(110, 231, 183, 0.42)',
    ribbonStart: '#065F46',
    ribbonMid: '#10B981',
    ribbonEnd: '#065F46',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#A7F3D0',
    footerTagline: '#34D399',
    footerDate: 'rgba(167, 243, 208, 0.56)',
    cardBg: 'rgba(9, 24, 20, 0.94)',
    cardBorder: 'rgba(16, 185, 129, 0.42)',
    cardDivider: 'rgba(16, 185, 129, 0.26)',
    rowDivider: 'rgba(16, 185, 129, 0.14)',
    rowHighlight: 'rgba(16, 185, 129, 0.14)',
    pillBg: '#059669',
    pillText: '#FFFFFF',
    badgeBg: '#064E3B',
    badgeSubText: 'rgba(209, 250, 229, 0.88)',
    headerText: 'rgba(167, 243, 208, 0.92)',
    mutedText: 'rgba(167, 243, 208, 0.72)',
    primaryText: '#FFFFFF',
    secondaryText: '#D1FAE5',
    statNumText: '#CBD5E1',
    winText: '#4ADE80',
    winBg: 'rgba(16, 185, 129, 0.16)',
    winBorder: 'rgba(52, 211, 153, 0.55)',
    loseText: '#FB7185',
    loseBg: 'rgba(244, 63, 94, 0.12)',
    loseBorder: 'rgba(251, 113, 133, 0.45)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.14)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.85)',
    neutralText: '#6EE7B7',
    panelBg: 'rgba(5, 16, 13, 0.92)',
    panelBorder: 'rgba(16, 185, 129, 0.30)',
    vsBg: '#059669',
    vsText: '#FFFFFF',
    scorePillBg: '#064E3B',
    scorePillBorder: 'rgba(52, 211, 153, 0.55)',
    summaryBg: 'rgba(16, 185, 129, 0.20)',
    summaryBorder: 'rgba(110, 231, 183, 0.36)',
    summaryText: '#ECFDF5',
    finalCardBg: 'rgba(6, 56, 42, 0.84)',
    finalBadgeBg: '#92400E',
    finalRowBg: 'rgba(245, 158, 11, 0.14)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.08)',
    rank2Bg: 'rgba(16, 185, 129, 0.12)',
    rank3Bg: 'rgba(5, 150, 105, 0.08)',
    bracketLine: 'rgba(52, 211, 153, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.24)',
    heroGradMid: 'rgba(245, 158, 11, 0.16)',
    heroGradEnd: 'rgba(180, 83, 9, 0.24)',
    statBoxBg: 'rgba(10, 26, 21, 0.92)',
    statBoxBorder: 'rgba(16, 185, 129, 0.32)',
    stepNumText: '#040C0A',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(252, 211, 77, 0.32)',
  },
  sunset: {
    bg: '#0E0805',
    glow1: ['rgba(245, 158, 11, 0.30)', 'rgba(245, 158, 11, 0)'],
    glow2: ['rgba(249, 115, 22, 0.24)', 'rgba(249, 115, 22, 0)'],
    glow3: ['rgba(120, 53, 15, 0.36)', 'rgba(120, 53, 15, 0)'],
    outerBorder: 'rgba(245, 158, 11, 0.38)',
    titleColor: '#FEF3C7',
    subtitleColor: '#FBBF24',
    dividerColor: 'rgba(252, 211, 77, 0.42)',
    ribbonStart: '#92400E',
    ribbonMid: '#F59E0B',
    ribbonEnd: '#92400E',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#FDE68A',
    footerTagline: '#FBBF24',
    footerDate: 'rgba(253, 230, 138, 0.56)',
    cardBg: 'rgba(26, 15, 9, 0.94)',
    cardBorder: 'rgba(245, 158, 11, 0.42)',
    cardDivider: 'rgba(245, 158, 11, 0.26)',
    rowDivider: 'rgba(245, 158, 11, 0.14)',
    rowHighlight: 'rgba(245, 158, 11, 0.14)',
    pillBg: '#D97706',
    pillText: '#FFFFFF',
    badgeBg: '#78350F',
    badgeSubText: 'rgba(254, 243, 199, 0.88)',
    headerText: 'rgba(253, 230, 138, 0.92)',
    mutedText: 'rgba(253, 230, 138, 0.72)',
    primaryText: '#FFFFFF',
    secondaryText: '#FEF3C7',
    statNumText: '#E2E8F0',
    winText: '#6EE7B7',
    winBg: 'rgba(16, 185, 129, 0.14)',
    winBorder: 'rgba(52, 211, 153, 0.52)',
    loseText: '#FB7185',
    loseBg: 'rgba(244, 63, 94, 0.12)',
    loseBorder: 'rgba(251, 113, 133, 0.45)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.16)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.88)',
    neutralText: '#FCD34D',
    panelBg: 'rgba(18, 10, 6, 0.92)',
    panelBorder: 'rgba(245, 158, 11, 0.30)',
    vsBg: '#D97706',
    vsText: '#FFFFFF',
    scorePillBg: '#451A03',
    scorePillBorder: 'rgba(251, 191, 36, 0.55)',
    summaryBg: 'rgba(245, 158, 11, 0.20)',
    summaryBorder: 'rgba(252, 211, 77, 0.36)',
    summaryText: '#FFFBEB',
    finalCardBg: 'rgba(69, 26, 3, 0.84)',
    finalBadgeBg: '#9A3412',
    finalRowBg: 'rgba(245, 158, 11, 0.16)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.12)',
    rank2Bg: 'rgba(245, 158, 11, 0.10)',
    rank3Bg: 'rgba(234, 88, 12, 0.08)',
    bracketLine: 'rgba(251, 191, 36, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.28)',
    heroGradMid: 'rgba(245, 158, 11, 0.18)',
    heroGradEnd: 'rgba(180, 83, 9, 0.28)',
    statBoxBg: 'rgba(30, 17, 10, 0.92)',
    statBoxBorder: 'rgba(245, 158, 11, 0.34)',
    stepNumText: '#0E0805',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(252, 211, 77, 0.34)',
  },
  crimson: {
    bg: '#0D0508',
    glow1: ['rgba(225, 29, 72, 0.32)', 'rgba(225, 29, 72, 0)'],
    glow2: ['rgba(244, 114, 182, 0.22)', 'rgba(244, 114, 182, 0)'],
    glow3: ['rgba(136, 19, 55, 0.36)', 'rgba(136, 19, 55, 0)'],
    outerBorder: 'rgba(244, 63, 94, 0.38)',
    titleColor: '#FFE4E6',
    subtitleColor: '#FB7185',
    dividerColor: 'rgba(253, 164, 175, 0.42)',
    ribbonStart: '#9F1239',
    ribbonMid: '#E11D48',
    ribbonEnd: '#9F1239',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#FECDD3',
    footerTagline: '#FB7185',
    footerDate: 'rgba(254, 205, 211, 0.56)',
    cardBg: 'rgba(24, 9, 14, 0.94)',
    cardBorder: 'rgba(244, 63, 94, 0.42)',
    cardDivider: 'rgba(244, 63, 94, 0.26)',
    rowDivider: 'rgba(244, 63, 94, 0.14)',
    rowHighlight: 'rgba(244, 63, 94, 0.14)',
    pillBg: '#E11D48',
    pillText: '#FFFFFF',
    badgeBg: '#881337',
    badgeSubText: 'rgba(255, 228, 230, 0.88)',
    headerText: 'rgba(254, 205, 211, 0.92)',
    mutedText: 'rgba(254, 205, 211, 0.72)',
    primaryText: '#FFFFFF',
    secondaryText: '#FFE4E6',
    statNumText: '#E2E8F0',
    winText: '#4ADE80',
    winBg: 'rgba(16, 185, 129, 0.14)',
    winBorder: 'rgba(52, 211, 153, 0.52)',
    loseText: '#FDA4AF',
    loseBg: 'rgba(244, 63, 94, 0.16)',
    loseBorder: 'rgba(251, 113, 133, 0.5)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.14)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.86)',
    neutralText: '#FDA4AF',
    panelBg: 'rgba(16, 6, 10, 0.92)',
    panelBorder: 'rgba(244, 63, 94, 0.30)',
    vsBg: '#E11D48',
    vsText: '#FFFFFF',
    scorePillBg: '#4C0519',
    scorePillBorder: 'rgba(251, 113, 133, 0.55)',
    summaryBg: 'rgba(225, 29, 72, 0.22)',
    summaryBorder: 'rgba(253, 164, 175, 0.36)',
    summaryText: '#FFF1F2',
    finalCardBg: 'rgba(76, 5, 25, 0.84)',
    finalBadgeBg: '#92400E',
    finalRowBg: 'rgba(245, 158, 11, 0.15)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.10)',
    rank2Bg: 'rgba(225, 29, 72, 0.12)',
    rank3Bg: 'rgba(159, 18, 57, 0.10)',
    bracketLine: 'rgba(251, 113, 133, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.24)',
    heroGradMid: 'rgba(245, 158, 11, 0.16)',
    heroGradEnd: 'rgba(180, 83, 9, 0.24)',
    statBoxBg: 'rgba(28, 10, 17, 0.92)',
    statBoxBorder: 'rgba(244, 63, 94, 0.34)',
    stepNumText: '#0D0508',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(252, 211, 77, 0.34)',
  },
  ocean: {
    bg: '#040B16',
    glow1: ['rgba(6, 182, 212, 0.30)', 'rgba(6, 182, 212, 0)'],
    glow2: ['rgba(56, 189, 248, 0.22)', 'rgba(56, 189, 248, 0)'],
    glow3: ['rgba(14, 116, 144, 0.36)', 'rgba(14, 116, 144, 0)'],
    outerBorder: 'rgba(6, 182, 212, 0.38)',
    titleColor: '#CFFAFE',
    subtitleColor: '#22D3EE',
    dividerColor: 'rgba(103, 232, 249, 0.42)',
    ribbonStart: '#155E75',
    ribbonMid: '#06B6D4',
    ribbonEnd: '#0284C7',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#A5F3FC',
    footerTagline: '#22D3EE',
    footerDate: 'rgba(165, 243, 252, 0.56)',
    cardBg: 'rgba(9, 23, 42, 0.94)',
    cardBorder: 'rgba(6, 182, 212, 0.42)',
    cardDivider: 'rgba(6, 182, 212, 0.26)',
    rowDivider: 'rgba(6, 182, 212, 0.14)',
    rowHighlight: 'rgba(6, 182, 212, 0.14)',
    pillBg: '#0891B2',
    pillText: '#FFFFFF',
    badgeBg: '#164E63',
    badgeSubText: 'rgba(207, 250, 254, 0.88)',
    headerText: 'rgba(165, 243, 252, 0.92)',
    mutedText: 'rgba(165, 243, 252, 0.72)',
    primaryText: '#FFFFFF',
    secondaryText: '#CFFAFE',
    statNumText: '#CBD5E1',
    winText: '#4ADE80',
    winBg: 'rgba(16, 185, 129, 0.14)',
    winBorder: 'rgba(52, 211, 153, 0.52)',
    loseText: '#FB7185',
    loseBg: 'rgba(244, 63, 94, 0.12)',
    loseBorder: 'rgba(251, 113, 133, 0.45)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.14)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.86)',
    neutralText: '#67E8F9',
    panelBg: 'rgba(6, 16, 30, 0.92)',
    panelBorder: 'rgba(6, 182, 212, 0.30)',
    vsBg: '#0891B2',
    vsText: '#FFFFFF',
    scorePillBg: '#083344',
    scorePillBorder: 'rgba(34, 211, 238, 0.55)',
    summaryBg: 'rgba(6, 182, 212, 0.20)',
    summaryBorder: 'rgba(103, 232, 249, 0.36)',
    summaryText: '#ECFEFF',
    finalCardBg: 'rgba(8, 51, 68, 0.84)',
    finalBadgeBg: '#92400E',
    finalRowBg: 'rgba(245, 158, 11, 0.15)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.10)',
    rank2Bg: 'rgba(6, 182, 212, 0.12)',
    rank3Bg: 'rgba(2, 132, 199, 0.10)',
    bracketLine: 'rgba(34, 211, 238, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.24)',
    heroGradMid: 'rgba(245, 158, 11, 0.16)',
    heroGradEnd: 'rgba(180, 83, 9, 0.24)',
    statBoxBg: 'rgba(10, 26, 48, 0.92)',
    statBoxBorder: 'rgba(6, 182, 212, 0.34)',
    stepNumText: '#040B16',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(252, 211, 77, 0.34)',
  },
  admin: {
    bg: '#040907',
    glow1: ['rgba(16, 185, 129, 0.28)', 'rgba(16, 185, 129, 0)'],
    glow2: ['rgba(34, 211, 238, 0.22)', 'rgba(34, 211, 238, 0)'],
    glow3: ['rgba(6, 78, 59, 0.34)', 'rgba(6, 78, 59, 0)'],
    outerBorder: 'rgba(16, 185, 129, 0.44)',
    titleColor: '#D1FAE5',
    subtitleColor: '#22D3EE',
    dividerColor: 'rgba(52, 211, 153, 0.48)',
    ribbonStart: '#065F46',
    ribbonMid: '#10B981',
    ribbonEnd: '#0E7490',
    ribbonText: '#FFFFFF',
    finalRibbonStart: '#B45309',
    finalRibbonMid: '#F59E0B',
    finalRibbonEnd: '#B45309',
    subLabelColor: '#6EE7B7',
    footerTagline: '#34D399',
    footerDate: 'rgba(167, 243, 208, 0.56)',
    cardBg: 'rgba(8, 20, 16, 0.96)',
    cardBorder: 'rgba(16, 185, 129, 0.42)',
    cardDivider: 'rgba(16, 185, 129, 0.26)',
    rowDivider: 'rgba(16, 185, 129, 0.14)',
    rowHighlight: 'rgba(16, 185, 129, 0.14)',
    pillBg: '#059669',
    pillText: '#FFFFFF',
    badgeBg: '#064E3B',
    badgeSubText: 'rgba(209, 250, 229, 0.88)',
    headerText: 'rgba(110, 231, 183, 0.92)',
    mutedText: 'rgba(167, 243, 208, 0.70)',
    primaryText: '#ECFDF5',
    secondaryText: '#CFFAFE',
    statNumText: '#CBD5E1',
    winText: '#34D399',
    winBg: 'rgba(16, 185, 129, 0.14)',
    winBorder: 'rgba(52, 211, 153, 0.55)',
    loseText: '#FB7185',
    loseBg: 'rgba(244, 63, 94, 0.12)',
    loseBorder: 'rgba(251, 113, 133, 0.45)',
    goldText: '#FCD34D',
    goldBg: 'rgba(251, 191, 36, 0.14)',
    goldBorder: 'rgba(252, 211, 77, 0.65)',
    goldSoftText: 'rgba(254, 243, 199, 0.86)',
    neutralText: '#22D3EE',
    panelBg: 'rgba(5, 13, 10, 0.94)',
    panelBorder: 'rgba(16, 185, 129, 0.30)',
    vsBg: '#0891B2',
    vsText: '#FFFFFF',
    scorePillBg: '#064E3B',
    scorePillBorder: 'rgba(34, 211, 238, 0.55)',
    summaryBg: 'rgba(16, 185, 129, 0.18)',
    summaryBorder: 'rgba(52, 211, 153, 0.36)',
    summaryText: '#ECFDF5',
    finalCardBg: 'rgba(6, 40, 32, 0.86)',
    finalBadgeBg: '#92400E',
    finalRowBg: 'rgba(245, 158, 11, 0.15)',
    finalStepText: '#FDE68A',
    rank1Bg: 'rgba(251, 191, 36, 0.10)',
    rank2Bg: 'rgba(16, 185, 129, 0.12)',
    rank3Bg: 'rgba(34, 211, 238, 0.10)',
    bracketLine: 'rgba(34, 211, 238, 0.55)',
    heroGradStart: 'rgba(180, 83, 9, 0.24)',
    heroGradMid: 'rgba(245, 158, 11, 0.16)',
    heroGradEnd: 'rgba(180, 83, 9, 0.24)',
    statBoxBg: 'rgba(8, 22, 18, 0.94)',
    statBoxBorder: 'rgba(16, 185, 129, 0.34)',
    stepNumText: '#040907',
    stepWinFill: '#10B981',
    stepLoseFill: '#F43F5E',
    stepFinalFill: '#F59E0B',
    connectorLine: 'rgba(34, 211, 238, 0.36)',
  },
};

function getPosterPalette(override?: AppTheme): PosterPalette {
  if (override && POSTER_PALETTES[override]) return POSTER_PALETTES[override];
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (
      attr === 'sky' ||
      attr === 'emerald' ||
      attr === 'sunset' ||
      attr === 'crimson' ||
      attr === 'ocean' ||
      attr === 'admin' ||
      attr === 'dark'
    ) {
      return POSTER_PALETTES[attr];
    }
  }
  return POSTER_PALETTES.dark;
}

const FONT_SANS = '"Hind Siliguri", system-ui, -apple-system, sans-serif';
const FONT_SCRIPT = '"Kaushan Script", Georgia, cursive';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

function containsBengali(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

/** Pick crisp Hind Siliguri for Bengali titles, Kaushan Script for English, shrinking to fit maxWidth */
function fitDisplayText(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseSize: number,
  minSize: number,
  maxWidth: number,
  weightForBengali = '700'
) {
  const isBn = containsBengali(text);
  let size = isBn ? Math.round(baseSize * 0.92) : baseSize;
  const fontFamily = isBn ? FONT_SANS : FONT_SCRIPT;
  const weight = isBn ? weightForBengali : '400';

  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPosterBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: TournamentSettings,
  stageBadge: string,
  palette: PosterPalette,
  subLabel?: string,
  lang: LangCode = getActiveLang()
) {
  // Base canvas fill
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  // Atmospheric theme radial glows
  const g1 = ctx.createRadialGradient(w * 0.12, h * 0.08, 20, w * 0.12, h * 0.08, w * 0.55);
  g1.addColorStop(0, palette.glow1[0]);
  g1.addColorStop(1, palette.glow1[1]);
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.92, h * 0.12, 10, w * 0.92, h * 0.12, w * 0.48);
  g2.addColorStop(0, palette.glow2[0]);
  g2.addColorStop(1, palette.glow2[1]);
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  const g3 = ctx.createRadialGradient(w * 0.5, h * 0.98, 20, w * 0.5, h * 0.98, w * 0.6);
  g3.addColorStop(0, palette.glow3[0]);
  g3.addColorStop(1, palette.glow3[1]);
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, w, h);

  // Outer frame border
  ctx.strokeStyle = palette.outerBorder;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 26);
  ctx.stroke();

  // Header custom tournament title (auto-fitted + Bengali-aware)
  const displayTitle = (settings.title || '').trim() || 'Badminton Tournament';
  const maxHeaderWidth = w - 120;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.titleColor;
  fitDisplayText(ctx, displayTitle, 54, 28, maxHeaderWidth, '700');
  ctx.fillText(displayTitle, w / 2, 82, maxHeaderWidth);

  // Subtitle with dynamic side lines that never collide with text
  const rawSubtitle = (settings.subtitle || '').trim();
  const displaySubtitle =
    rawSubtitle && !(lang === 'en' && containsBengali(rawSubtitle) && rawSubtitle.includes('লড়াই'))
      ? rawSubtitle
      : pickLang('লড়াই · বন্ধুত্ব · গৌরব', 'Rivalry · Friendship · Glory', lang);
  fitDisplayText(ctx, displaySubtitle, 24, 15, Math.min(w - 220, 560), '600');
  ctx.fillStyle = palette.subtitleColor;
  const subMeasuredW = ctx.measureText(displaySubtitle).width;
  ctx.fillText(displaySubtitle, w / 2, 128, Math.min(w - 220, 560));

  const lineGap = Math.max(24, subMeasuredW / 2 + 22);
  const lineLen = Math.min(130, Math.max(40, (w - 140) / 2 - lineGap));
  if (lineLen > 24) {
    ctx.strokeStyle = palette.dividerColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - lineGap - lineLen, 128);
    ctx.lineTo(w / 2 - lineGap, 128);
    ctx.moveTo(w / 2 + lineGap, 128);
    ctx.lineTo(w / 2 + lineGap + lineLen, 128);
    ctx.stroke();
  }

  // Prominent Stage Badge Ribbon
  ctx.font = `700 21px ${FONT_SANS}`;
  const ribbonW = Math.max(260, ctx.measureText(stageBadge).width + 90);
  const ribbonH = 42;
  const rx = w / 2 - ribbonW / 2;
  const ry = 158;
  const isFinal = isFinalStage(stageBadge);
  const rg = ctx.createLinearGradient(rx, ry, rx + ribbonW, ry);
  if (isFinal) {
    rg.addColorStop(0, palette.finalRibbonStart);
    rg.addColorStop(0.5, palette.finalRibbonMid);
    rg.addColorStop(1, palette.finalRibbonEnd);
  } else {
    rg.addColorStop(0, palette.ribbonStart);
    rg.addColorStop(0.5, palette.ribbonMid);
    rg.addColorStop(1, palette.ribbonEnd);
  }
  ctx.fillStyle = rg;
  roundRectPath(ctx, rx, ry, ribbonW, ribbonH, 21);
  ctx.fill();

  ctx.fillStyle = palette.ribbonText;
  ctx.fillText(stageBadge, w / 2, ry + ribbonH / 2 + 1);

  if (subLabel) {
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillStyle = palette.subLabelColor;
    ctx.fillText(subLabel, w / 2, 222);
  }
}

function drawPosterFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: TournamentSettings,
  palette: PosterPalette,
  lang: LangCode = getActiveLang()
) {
  const rawTagline = (settings.tagline || '').trim();
  const displayTagline =
    rawTagline && !(lang === 'en' && containsBengali(rawTagline) && rawTagline.includes('২০১৮'))
      ? rawTagline
      : pickLang(
          '২০১৮ থেকে একসাথে — প্রতিটি পয়েন্টেই স্মৃতি',
          'Together since 2018 — every point is a memory',
          lang
        );
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.footerTagline;
  fitDisplayText(ctx, displayTagline, 32, 18, w - 120, '600');
  ctx.fillText(displayTagline, w / 2, h - 66, w - 120);

  const nowStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillStyle = palette.footerDate;
  ctx.font = `400 13px ${FONT_SANS}`;
  ctx.fillText(`Updated: ${nowStr}`, w / 2, h - 36);
}

/** Wait briefly for webfonts so Bengali text renders sharply without ever hanging offline */
async function waitForFontsSafe() {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]);
  }
}

/** Draw a single group table card onto canvas and return its height */
function drawGroupTableCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cardW: number,
  group: Group,
  rows: TeamStanding[],
  palette: PosterPalette,
  lang: LangCode = getActiveLang()
): number {
  const rowH = 56;
  const cardHeaderH = 92;
  const rowCount = Math.max(1, rows.length);
  const cardH = cardHeaderH + rowCount * rowH + 18;

  ctx.fillStyle = palette.cardBg;
  roundRectPath(ctx, x, y, cardW, cardH, 20);
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Group title pill
  ctx.fillStyle = palette.pillBg;
  roundRectPath(ctx, x + 24, y + 18, 175, 34, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.pillText;
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(group.name, x + 42, y + 36);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.mutedText;
  ctx.font = `400 14px ${FONT_SANS}`;
  ctx.fillText(
    pickLang('জয় +2 · হার 0 · ব্যবধান (PD) +/-', 'Win +2 · Loss 0 · Diff (PD) +/-', lang),
    x + cardW - 24,
    y + 36
  );

  // Table headers
  const hy = y + 74;
  ctx.fillStyle = palette.headerText;
  ctx.font = `600 14px ${FONT_SANS}`;
  const cols = {
    rank: x + 32,
    name: x + 80,
    p: x + cardW - 430,
    w: x + cardW - 365,
    l: x + cardW - 300,
    pf: x + cardW - 225,
    pa: x + cardW - 165,
    pd: x + cardW - 98,
    pts: x + cardW - 28,
  };

  ctx.textAlign = 'left';
  ctx.fillText('#', cols.rank, hy);
  ctx.fillText(pickLang('দল / ক্যাপ্টেন', 'Team / Captain', lang), cols.name, hy);
  ctx.textAlign = 'right';
  ctx.fillText(pickLang('ম্যাচ', 'P', lang), cols.p, hy);
  ctx.fillText(pickLang('জয়', 'W', lang), cols.w, hy);
  ctx.fillText(pickLang('হার', 'L', lang), cols.l, hy);
  ctx.fillText('PF', cols.pf, hy);
  ctx.fillText('PA', cols.pa, hy);
  ctx.fillText('PD', cols.pd, hy);
  ctx.fillText('PTS', cols.pts, hy);

  ctx.strokeStyle = palette.cardDivider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + cardHeaderH);
  ctx.lineTo(x + cardW - 20, y + cardHeaderH);
  ctx.stroke();

  if (rows.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.mutedText;
    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillText(
      pickLang('এই গ্রুপে এখনো কোনো দল নেই।', 'No teams in this group yet.', lang),
      x + cardW / 2,
      y + cardHeaderH + rowH / 2
    );
  } else {
    rows.forEach((row, idx) => {
      const ry = y + cardHeaderH + idx * rowH;
      const midY = ry + rowH / 2;

      if (idx === 0 && row.played > 0) {
        ctx.fillStyle = palette.rowHighlight;
        ctx.fillRect(x + 4, ry + 1, cardW - 8, rowH - 2);
      }

      if (idx > 0) {
        ctx.strokeStyle = palette.rowDivider;
        ctx.beginPath();
        ctx.moveTo(x + 24, ry);
        ctx.lineTo(x + cardW - 24, ry);
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.font = `700 17px ${FONT_MONO}`;
      ctx.fillStyle = idx < 2 && row.played > 0 ? palette.goldText : palette.neutralText;
      ctx.fillText(String(row.rank), cols.rank, midY);

      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = palette.primaryText;
      ctx.fillText(row.team.captainName, cols.name, midY - 8);
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillStyle = palette.mutedText;
      ctx.fillText(`${pickLang('পার্টনার', 'Partner', lang)}: ${row.team.playerName}`, cols.name, midY + 12);

      ctx.textAlign = 'right';
      ctx.font = `600 17px ${FONT_MONO}`;
      ctx.fillStyle = palette.secondaryText;
      ctx.fillText(String(row.played), cols.p, midY);
      ctx.fillStyle = palette.winText;
      ctx.fillText(String(row.won), cols.w, midY);
      ctx.fillStyle = palette.loseText;
      ctx.fillText(String(row.lost), cols.l, midY);
      ctx.fillStyle = palette.statNumText;
      ctx.fillText(String(row.pointsFor), cols.pf, midY);
      ctx.fillText(String(row.pointsAgainst), cols.pa, midY);

      ctx.fillStyle =
        row.pointDiff > 0 ? palette.winText : row.pointDiff < 0 ? palette.loseText : palette.neutralText;
      ctx.fillText(row.pointDiff > 0 ? `+${row.pointDiff}` : String(row.pointDiff), cols.pd, midY);

      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillStyle = palette.primaryText;
      ctx.fillText(String(row.matchPoints), cols.pts, midY);
    });
  }

  return cardH;
}

/** 1. Generate PNG for ALL Group Points Tables */
export async function generatePointsTablePoster(
  settings: TournamentSettings,
  groupTables: Array<{ group: Group; rows: TeamStanding[] }>,
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();

  const w = 1200;
  const padX = 56;
  const cardGap = 30;
  const tablesHeight = groupTables.reduce((sum, gt) => {
    const rowCount = Math.max(1, gt.rows.length);
    return sum + 92 + rowCount * 56 + 18 + cardGap;
  }, 0);

  const h = Math.max(660, 240 + tablesHeight + 115);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    pickLang('গ্রুপ পয়েন্ট টেবিল', 'Group Points Table', lang),
    palette,
    pickLang('সকল গ্রুপের সর্বশেষ পয়েন্ট ও ব্যবধান', 'Latest standings & point differentials', lang),
    lang
  );

  let y = 250;
  for (const { group, rows } of groupTables) {
    const ch = drawGroupTableCard(ctx, padX, y, w - padX * 2, group, rows, palette, lang);
    y += ch + cardGap;
  }

  drawPosterFooter(ctx, w, h, settings, palette, lang);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `points-table-all-${Date.now()}.png`,
    title: pickLang('সব গ্রুপের পয়েন্ট টেবিল', 'All Group Points Tables', lang),
  };
}

/** 2. Generate PNG for a SINGLE Group Points Table */
export async function generateSingleGroupPoster(
  settings: TournamentSettings,
  group: Group,
  rows: TeamStanding[],
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();

  const w = 1200;
  const padX = 56;
  const rowCount = Math.max(1, rows.length);
  const cardH = 92 + rowCount * 56 + 18;
  const h = Math.max(620, 256 + cardH + 140);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    pickLang(`${group.name} — পয়েন্ট টেবিল`, `${group.name} — Points Table`, lang),
    palette,
    pickLang('গ্রুপ ম্যাচের সর্বশেষ অবস্থান ও পয়েন্ট ব্যবধান', 'Latest group standings & point diff', lang),
    lang
  );

  drawGroupTableCard(ctx, padX, 256, w - padX * 2, group, rows, palette, lang);
  drawPosterFooter(ctx, w, h, settings, palette, lang);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `${group.name.toLowerCase().replace(/\s+/g, '-')}-points-table.png`,
    title: pickLang(`${group.name} পয়েন্ট টেবিল`, `${group.name} Points Table`, lang),
  };
}

/** 3. Generate PNG for a SINGLE MATCH Result Card (Group Match, Semifinal, or Final) */
export async function generateSingleMatchPoster(
  settings: TournamentSettings,
  input: {
    stageType: PosterStageType;
    matchTitle: string;
    dateLabel?: string;
    timeLabel?: string;
    teamA: Team;
    teamB: Team;
    scoreA: number;
    scoreB: number;
    sets?: GameSetScore[];
  },
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();
  const stageLabel = translateStageLabel(input.stageType, lang);

  const hasSets = Array.isArray(input.sets) && input.sets.length >= 2;
  const setsList = hasSets ? input.sets! : [];
  const totalRallyA = hasSets ? setsList.reduce((s, g) => s + g.a, 0) : input.scoreA;
  const totalRallyB = hasSets ? setsList.reduce((s, g) => s + g.b, 0) : input.scoreB;
  const rallyDiff = totalRallyA - totalRallyB;

  const w = 1080;
  const h = hasSets ? 865 : 760;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const subParts = [input.matchTitle, input.dateLabel, input.timeLabel].filter(Boolean);
  if (hasSets) subParts.push(pickLang('ট্রিপল ম্যাচ (বেস্ট অফ ৩)', 'Triple Match (Best of 3)', lang));
  drawPosterBackground(ctx, w, h, settings, stageLabel, palette, subParts.join(' · '), lang);

  const aWon = input.scoreA > input.scoreB;
  const bWon = input.scoreB > input.scoreA;
  const margin = Math.abs(input.scoreA - input.scoreB);
  const winner = aWon ? input.teamA : input.teamB;

  // Main matchup card
  const cx = 64;
  const cy = 264;
  const cw = w - cx * 2;
  const ch = hasSets ? 445 : 340;
  ctx.fillStyle = palette.cardBg;
  roundRectPath(ctx, cx, cy, cw, ch, 26);
  ctx.fill();
  ctx.strokeStyle = isFinalStage(input.stageType) ? palette.goldBorder : palette.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Team A & B panels
  const panelW = 350;
  const panelH = 190;
  const py = cy + 44;

  const drawTeamPanel = (px: number, team: Team, score: number, won: boolean) => {
    ctx.fillStyle = won ? palette.winBg : palette.panelBg;
    roundRectPath(ctx, px, py, panelW, panelH, 20);
    ctx.fill();
    ctx.strokeStyle = won ? palette.winBorder : palette.panelBorder;
    ctx.lineWidth = won ? 2 : 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = won ? palette.winText : palette.neutralText;
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(
      won ? pickLang('বিজয়ী (WINNER)', 'WINNER', lang) : pickLang('প্রতিপক্ষ', 'OPPONENT', lang),
      px + panelW / 2,
      py + 28
    );

    ctx.fillStyle = palette.primaryText;
    ctx.font = `700 28px ${FONT_SANS}`;
    ctx.fillText(team.captainName, px + panelW / 2, py + 72);

    ctx.fillStyle = palette.mutedText;
    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillText(`${pickLang('পার্টনার', 'Partner', lang)}: ${team.playerName}`, px + panelW / 2, py + 104);

    ctx.fillStyle = won ? palette.winText : palette.secondaryText;
    ctx.font = `700 58px ${FONT_MONO}`;
    ctx.fillText(String(score), px + panelW / 2, py + (hasSets ? 148 : 154));

    if (hasSets) {
      ctx.fillStyle = palette.mutedText;
      ctx.font = `500 12px ${FONT_SANS}`;
      ctx.fillText(pickLang('গেম জয়', 'Games Won', lang), px + panelW / 2, py + 178);
    }
  };

  drawTeamPanel(cx + 38, input.teamA, input.scoreA, aWon);
  drawTeamPanel(cx + cw - 38 - panelW, input.teamB, input.scoreB, bWon);

  // Center VS divider
  ctx.fillStyle = palette.vsBg;
  roundRectPath(ctx, w / 2 - 44, py + panelH / 2 - 28, 88, 56, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.vsText;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('VS', w / 2, py + panelH / 2 + 1);

  // Per-game score cards for Triple Match (shows ALL played games clearly)
  if (hasSets) {
    const setsRowY = cy + 258;
    const innerW = cw - 76;
    const gap = 18;
    const boxW = (innerW - gap * (setsList.length - 1)) / setsList.length;
    const boxH = 88;

    setsList.forEach((g, idx) => {
      const bx = cx + 38 + idx * (boxW + gap);
      ctx.fillStyle = palette.panelBg;
      roundRectPath(ctx, bx, setsRowY, boxW, boxH, 16);
      ctx.fill();
      ctx.strokeStyle = palette.panelBorder;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.mutedText;
      ctx.font = `600 14px ${FONT_SANS}`;
      ctx.fillText(
        idx === 2
          ? pickLang('গেম ৩ (ফয়সালা)', 'Game 3 (Decider)', lang)
          : pickLang(`গেম ${idx + 1}`, `Game ${idx + 1}`, lang),
        bx + boxW / 2,
        setsRowY + 24
      );

      const gAWon = g.a > g.b;
      const gBWon = g.b > g.a;
      ctx.font = `700 32px ${FONT_MONO}`;

      ctx.textAlign = 'right';
      ctx.fillStyle = gAWon ? palette.winText : palette.secondaryText;
      ctx.fillText(String(g.a), bx + boxW / 2 - 16, setsRowY + 58);

      ctx.textAlign = 'center';
      ctx.fillStyle = palette.neutralText;
      ctx.font = `700 24px ${FONT_MONO}`;
      ctx.fillText('–', bx + boxW / 2, setsRowY + 57);

      ctx.textAlign = 'left';
      ctx.font = `700 32px ${FONT_MONO}`;
      ctx.fillStyle = gBWon ? palette.winText : palette.secondaryText;
      ctx.fillText(String(g.b), bx + boxW / 2 + 16, setsRowY + 58);
    });
  }

  // Bottom result summary strip
  const winnerRallyDiff = aWon ? rallyDiff : -rallyDiff;
  const diffStr = winnerRallyDiff >= 0 ? `+${winnerRallyDiff}` : `${winnerRallyDiff}`;
  const isGroup = isGroupStage(input.stageType);
  const resText = hasSets
    ? isGroup
      ? pickLang(
          `বিজয়ী: ${winner.captainName} (${input.scoreA}–${input.scoreB})  ·  মোট পয়েন্ট: ${totalRallyA}–${totalRallyB} (${diffStr})  ·  +2 / 0 pts`,
          `Winner: ${winner.captainName} (${input.scoreA}–${input.scoreB})  ·  Total Pts: ${totalRallyA}–${totalRallyB} (${diffStr})  ·  +2 / 0 pts`,
          lang
        )
      : pickLang(
          `বিজয়ী: ${winner.captainName} (${input.scoreA}–${input.scoreB})  ·  মোট পয়েন্ট: ${totalRallyA}–${totalRallyB} (${diffStr})`,
          `Winner: ${winner.captainName} (${input.scoreA}–${input.scoreB})  ·  Total Pts: ${totalRallyA}–${totalRallyB} (${diffStr})`,
          lang
        )
    : isGroup
    ? pickLang(
        `বিজয়ী: ${winner.captainName} ও ${winner.playerName}  ·  ব্যবধান: +${margin}  ·  ম্যাচ পয়েন্ট: +2 / 0`,
        `Winner: ${winner.captainName} & ${winner.playerName}  ·  Margin: +${margin}  ·  Match Pts: +2 / 0`,
        lang
      )
    : pickLang(
        `বিজয়ী: ${winner.captainName} ও ${winner.playerName}  ·  পয়েন্ট ব্যবধান: +${margin}`,
        `Winner: ${winner.captainName} & ${winner.playerName}  ·  Margin: +${margin}`,
        lang
      );

  const summaryY = hasSets ? cy + 368 : cy + 258;
  ctx.fillStyle = palette.summaryBg;
  roundRectPath(ctx, cx + 38, summaryY, cw - 76, 52, 14);
  ctx.fill();
  ctx.strokeStyle = palette.summaryBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.summaryText;
  fitDisplayText(ctx, resText, 18, 13, cw - 108, '600');
  ctx.fillText(resText, w / 2, summaryY + 27, cw - 108);

  drawPosterFooter(ctx, w, h, settings, palette, lang);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `match-${input.teamA.captainName}-vs-${input.teamB.captainName}.png`,
    title: `${stageLabel} — ${input.matchTitle}`,
  };
}

/** 4. Generate PNG for DAILY MATCHES with explicit stage label */
export async function generateDayMatchesPoster(
  settings: TournamentSettings,
  input: {
    stageType: PosterStageType;
    dayLabel: string;
    dateLabel: string;
    rows: Array<{
      label: string;
      subLabel?: string;
      teamA: Team | null;
      teamB: Team | null;
      fallbackA?: string;
      fallbackB?: string;
      scoreA: number | null;
      scoreB: number | null;
      sets?: GameSetScore[];
      completed: boolean;
      timeLabel?: string;
    }>;
  },
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();
  const stageLabel = translateStageLabel(input.stageType, lang);
  const finalStage = isFinalStage(input.stageType);

  const anySets = input.rows.some((r) => Array.isArray(r.sets) && r.sets.length >= 2);
  const w = 1200;
  const padX = 56;
  const rowH = anySets ? 92 : 72;
  const rowGap = 16;
  const count = Math.max(1, input.rows.length);
  const h = Math.max(660, 260 + count * (rowH + rowGap) + 145);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    stageLabel,
    palette,
    `${input.dayLabel}  ·  ${input.dateLabel}`,
    lang
  );

  let y = 262;
  const cardW = w - padX * 2;

  for (const r of input.rows) {
    const hasRowSets = Array.isArray(r.sets) && r.sets.length >= 2;
    ctx.fillStyle = palette.cardBg;
    roundRectPath(ctx, padX, y, cardW, rowH, 16);
    ctx.fill();
    ctx.strokeStyle = finalStage ? palette.goldBorder : palette.cardBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left badge
    ctx.fillStyle = finalStage ? palette.finalBadgeBg : palette.badgeBg;
    roundRectPath(ctx, padX, y, 160, rowH, 16);
    ctx.fill();
    ctx.fillRect(padX + 138, y, 22, rowH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(r.label, padX + 80, y + rowH / 2 - (r.subLabel ? 9 : 0));
    if (r.subLabel) {
      ctx.fillStyle = palette.badgeSubText;
      ctx.font = `400 12px ${FONT_SANS}`;
      ctx.fillText(r.subLabel, padX + 80, y + rowH / 2 + 12);
    }

    const aWon = r.completed && r.scoreA !== null && r.scoreB !== null && r.scoreA > r.scoreB;
    const bWon = r.completed && r.scoreA !== null && r.scoreB !== null && r.scoreB > r.scoreA;
    const centerX = padX + 160 + (cardW - 160) / 2;
    const sideOffset = hasRowSets ? 130 : 92;

    // Team A
    ctx.textAlign = 'right';
    ctx.fillStyle = aWon ? palette.winText : palette.primaryText;
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(
      r.teamA ? r.teamA.captainName : r.fallbackA ?? pickLang('অপেক্ষমাণ', 'TBD', lang),
      centerX - sideOffset,
      y + rowH / 2 - (r.teamA ? 8 : 0)
    );
    if (r.teamA) {
      ctx.fillStyle = palette.mutedText;
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillText(r.teamA.playerName, centerX - sideOffset, y + rowH / 2 + 13);
    }

    // Center score or VS
    if (r.completed && r.scoreA !== null && r.scoreB !== null) {
      const pillW = hasRowSets ? 228 : 136;
      const pillTop = hasRowSets ? y + 11 : y + 14;
      const pillH = hasRowSets ? rowH - 22 : rowH - 28;
      ctx.fillStyle = palette.scorePillBg;
      roundRectPath(ctx, centerX - pillW / 2, pillTop, pillW, pillH, 12);
      ctx.fill();
      ctx.strokeStyle = palette.scorePillBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      if (hasRowSets) {
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillStyle = palette.primaryText;
        ctx.fillText(`${r.scoreA} – ${r.scoreB}`, centerX, pillTop + 23);

        const setsText = r.sets!.map((s) => `${s.a}–${s.b}`).join(' · ');
        ctx.font = `600 13px ${FONT_MONO}`;
        ctx.fillStyle = palette.subLabelColor;
        ctx.fillText(setsText, centerX, pillTop + 50, pillW - 16);
      } else {
        ctx.font = `700 23px ${FONT_MONO}`;
        ctx.fillStyle = palette.primaryText;
        ctx.fillText(`${r.scoreA} – ${r.scoreB}`, centerX, y + rowH / 2 + 1);
      }
    } else {
      ctx.fillStyle = palette.vsBg;
      roundRectPath(ctx, centerX - 40, y + (rowH - 38) / 2, 80, 38, 10);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.fillStyle = palette.vsText;
      ctx.fillText('VS', centerX, y + rowH / 2 + 1);
    }

    // Team B
    ctx.textAlign = 'left';
    ctx.fillStyle = bWon ? palette.winText : palette.primaryText;
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(
      r.teamB ? r.teamB.captainName : r.fallbackB ?? pickLang('অপেক্ষমাণ', 'TBD', lang),
      centerX + sideOffset,
      y + rowH / 2 - (r.teamB ? 8 : 0)
    );
    if (r.teamB) {
      ctx.fillStyle = palette.mutedText;
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillText(r.teamB.playerName, centerX + sideOffset, y + rowH / 2 + 13);
    }

    y += rowH + rowGap;
  }

  drawPosterFooter(ctx, w, h, settings, palette, lang);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `${stageLabel.toLowerCase().replace(/\s+/g, '-')}-${input.dayLabel.replace(/\s+/g, '-')}.png`,
    title: `${stageLabel} — ${input.dayLabel}`,
  };
}

/** 5. Generate PNG of the full Match Scoreboard */
export async function generateScoreboardPoster(
  settings: TournamentSettings,
  groups: Group[],
  teams: Team[],
  matches: Match[],
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  const lang = langOverride ?? getActiveLang();
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const ordered = [...matches].sort((a, b) => a.matchNumber - b.matchNumber);

  return generateDayMatchesPoster(
    settings,
    {
      stageType: lang === 'en' ? 'Group Match' : 'গ্রুপ ম্যাচ',
      dayLabel: pickLang('সকল ম্যাচের স্কোরবোর্ড', 'Full Match Scoreboard', lang),
      dateLabel: pickLang(
        `সম্পন্ন ${ordered.filter((m) => m.completed).length}/${ordered.length} ম্যাচ`,
        `Completed ${ordered.filter((m) => m.completed).length}/${ordered.length} matches`,
        lang
      ),
      rows: ordered.map((m) => ({
        label: `Match ${m.matchNumber}`,
        subLabel: groupMap.get(m.groupId)?.name ?? '',
        teamA: teamMap.get(m.teamAId) ?? null,
        teamB: teamMap.get(m.teamBId) ?? null,
        scoreA: m.scoreA,
        scoreB: m.scoreB,
        sets: m.sets,
        completed: m.completed,
        timeLabel: m.timeLabel,
      })),
    },
    lang
  );
}

/** 6. Generate PNG of the Player / Team Leaderboard */
export async function generateLeaderboardPoster(
  settings: TournamentSettings,
  title: string,
  rows: Array<PlayerLeaderboardRow | TeamStanding>,
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();

  const w = 1200;
  const padX = 56;
  const headerH = 54;
  const rowH = 56;
  const displayRows = rows.slice(0, 16);
  const h = Math.max(660, 250 + headerH + Math.max(1, displayRows.length) * rowH + 145);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    title,
    palette,
    pickLang('সেরা পারফরমারদের লাইভ তালিকা', 'Live ranking of top performers', lang),
    lang
  );

  const cardW = w - padX * 2;
  const y = 250;
  const cardH = headerH + Math.max(1, displayRows.length) * rowH + 16;

  ctx.fillStyle = palette.cardBg;
  roundRectPath(ctx, padX, y, cardW, cardH, 20);
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cols = {
    rank: padX + 34,
    name: padX + 86,
    group: padX + cardW - 440,
    wl: padX + cardW - 315,
    pf: padX + cardW - 220,
    pd: padX + cardW - 125,
    pts: padX + cardW - 30,
  };

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.headerText;
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText(pickLang('ক্রম', '#', lang), cols.rank, y + 28);
  ctx.fillText(pickLang('খেলোয়াড় / দল', 'Player / Team', lang), cols.name, y + 28);
  ctx.textAlign = 'right';
  ctx.fillText(pickLang('গ্রুপ', 'Group', lang), cols.group, y + 28);
  ctx.fillText(pickLang('জয়/ম্যাচ', 'W/P', lang), cols.wl, y + 28);
  ctx.fillText(pickLang('স্কোর (PF)', 'PF', lang), cols.pf, y + 28);
  ctx.fillText(pickLang('ব্যবধান (PD)', 'PD', lang), cols.pd, y + 28);
  ctx.fillText('PTS', cols.pts, y + 28);

  ctx.strokeStyle = palette.cardDivider;
  ctx.beginPath();
  ctx.moveTo(padX + 20, y + headerH);
  ctx.lineTo(padX + cardW - 20, y + headerH);
  ctx.stroke();

  displayRows.forEach((row, idx) => {
    const ry = y + headerH + idx * rowH;
    const midY = ry + rowH / 2;
    const isTeam = 'team' in row;

    if (idx < 3 && row.played > 0) {
      ctx.fillStyle =
        idx === 0 ? palette.rank1Bg : idx === 1 ? palette.rank2Bg : palette.rank3Bg;
      ctx.fillRect(padX + 4, ry + 1, cardW - 8, rowH - 2);
    }

    if (idx > 0) {
      ctx.strokeStyle = palette.rowDivider;
      ctx.beginPath();
      ctx.moveTo(padX + 24, ry);
      ctx.lineTo(padX + cardW - 24, ry);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillStyle = idx === 0 && row.played > 0 ? palette.goldText : palette.neutralText;
    ctx.fillText(`#${row.rank}`, cols.rank, midY);

    const joinWord = pickLang('ও', '&', lang);
    const primary = isTeam ? `${row.team.captainName} ${joinWord} ${row.team.playerName}` : row.name;
    const secondary = isTeam
      ? pickLang('টিম', 'Team', lang)
      : `${row.role === 'captain' ? pickLang('ক্যাপ্টেন', 'Captain', lang) : pickLang('প্লেয়ার', 'Player', lang)} · ${pickLang('পার্টনার', 'Partner', lang)}: ${row.partnerName}`;

    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillStyle = palette.primaryText;
    ctx.fillText(primary, cols.name, midY - 8);
    ctx.font = `400 12px ${FONT_SANS}`;
    ctx.fillStyle = palette.mutedText;
    ctx.fillText(secondary, cols.name, midY + 11);

    ctx.textAlign = 'right';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillStyle = palette.neutralText;
    ctx.fillText(row.groupName, cols.group, midY);

    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillStyle = palette.secondaryText;
    ctx.fillText(`${row.won}/${row.played}`, cols.wl, midY);
    ctx.fillText(String(row.pointsFor), cols.pf, midY);

    ctx.fillStyle =
      row.pointDiff > 0 ? palette.winText : row.pointDiff < 0 ? palette.loseText : palette.neutralText;
    ctx.fillText(row.pointDiff > 0 ? `+${row.pointDiff}` : String(row.pointDiff), cols.pd, midY);

    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillStyle = palette.primaryText;
    ctx.fillText(String(row.matchPoints), cols.pts, midY);
  });

  drawPosterFooter(ctx, w, h, settings, palette, lang);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `badminton-leaderboard-${Date.now()}.png`,
    title,
  };
}

/** 7. Generate PNG of the Semifinals & Final Knockout Bracket */
export async function generateKnockoutPoster(
  settings: TournamentSettings,
  knockout: KnockoutState,
  sf1Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  sf2Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  finalTeams: { a?: Team | null; b?: Team | null },
  champion: Team | null,
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();

  const anyKoSets =
    (Array.isArray(knockout.sf1.sets) && knockout.sf1.sets.length >= 2) ||
    (Array.isArray(knockout.sf2.sets) && knockout.sf2.sets.length >= 2) ||
    (Array.isArray(knockout.final.sets) && knockout.final.sets.length >= 2);
  const w = 1200;
  const boxH = anyKoSets ? 188 : 162;
  const sf1Y = 250;
  const sf2Y = sf1Y + boxH + (anyKoSets ? 28 : 33);
  const finalY = Math.round((sf1Y + sf2Y) / 2);
  const champY = sf2Y + boxH + 34;
  const h = champion ? champY + 170 : sf2Y + boxH + 100;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    pickLang('সেমিফাইনাল ও ফাইনাল', 'Semifinals & Final', lang),
    palette,
    anyKoSets
      ? pickLang('নকআউট পর্বের ফলাফল ও ব্র্যাকেট · ট্রিপল ম্যাচ', 'Knockout results & bracket · Best of 3', lang)
      : pickLang('নকআউট পর্বের ফলাফল ও ব্র্যাকেট', 'Knockout results & bracket', lang),
    lang
  );

  const drawMatchBox = (
    x: number,
    y: number,
    bw: number,
    title: string,
    teamA: Team | null | undefined,
    teamB: Team | null | undefined,
    fallbackA: string,
    fallbackB: string,
    scoreA: number | null,
    scoreB: number | null,
    completed: boolean,
    sets?: GameSetScore[],
    isFinal = false
  ) => {
    const bh = boxH;
    const hasSets = completed && Array.isArray(sets) && sets.length >= 2;
    ctx.fillStyle = isFinal ? palette.finalCardBg : palette.cardBg;
    roundRectPath(ctx, x, y, bw, bh, 18);
    ctx.fill();
    ctx.strokeStyle = isFinal ? palette.goldBorder : palette.cardBorder;
    ctx.lineWidth = isFinal ? 2.2 : 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isFinal ? palette.finalStepText : palette.subtitleColor;
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(title, x + bw / 2, y + 26);

    const drawSide = (
      sy: number,
      team: Team | null | undefined,
      fallback: string,
      score: number | null,
      won: boolean
    ) => {
      ctx.fillStyle = won ? palette.winBg : palette.panelBg;
      roundRectPath(ctx, x + 16, sy, bw - 32, 46, 10);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = won ? palette.winText : palette.primaryText;
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillText(team ? team.captainName : fallback, x + 28, sy + 24);
      if (completed && score !== null) {
        ctx.textAlign = 'right';
        ctx.font = `700 20px ${FONT_MONO}`;
        ctx.fillStyle = won ? palette.winText : palette.statNumText;
        ctx.fillText(String(score), x + bw - 28, sy + 24);
      }
    };

    const aWon = completed && scoreA !== null && scoreB !== null && scoreA > scoreB;
    const bWon = completed && scoreA !== null && scoreB !== null && scoreB > scoreA;
    drawSide(y + 48, teamA, fallbackA, scoreA, aWon);
    drawSide(y + 102, teamB, fallbackB, scoreB, bWon);

    if (hasSets) {
      const setsStr = sets!.map((g, i) => `G${i + 1}: ${g.a}–${g.b}`).join('  ·  ');
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.subLabelColor;
      ctx.font = `600 13px ${FONT_MONO}`;
      ctx.fillText(setsStr, x + bw / 2, y + bh - 20, bw - 32);
    }
  };

  drawMatchBox(
    70,
    sf1Y,
    470,
    pickLang('সেমিফাইনাল - ১', 'Semifinal 1', lang),
    sf1Teams.a,
    sf1Teams.b,
    sf1Teams.labelA,
    sf1Teams.labelB,
    knockout.sf1.scoreA,
    knockout.sf1.scoreB,
    knockout.sf1.completed,
    knockout.sf1.sets
  );
  drawMatchBox(
    70,
    sf2Y,
    470,
    pickLang('সেমিফাইনাল - ২', 'Semifinal 2', lang),
    sf2Teams.a,
    sf2Teams.b,
    sf2Teams.labelA,
    sf2Teams.labelB,
    knockout.sf2.scoreA,
    knockout.sf2.scoreB,
    knockout.sf2.completed,
    knockout.sf2.sets
  );

  const sf1MidY = sf1Y + boxH / 2;
  const sf2MidY = sf2Y + boxH / 2;
  const finalMidY = finalY + boxH / 2;
  ctx.strokeStyle = palette.bracketLine;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(540, sf1MidY);
  ctx.lineTo(600, sf1MidY);
  ctx.lineTo(600, sf2MidY);
  ctx.lineTo(540, sf2MidY);
  ctx.moveTo(600, finalMidY);
  ctx.lineTo(660, finalMidY);
  ctx.stroke();

  drawMatchBox(
    660,
    finalY,
    470,
    pickLang('ফাইনাল (GRAND FINAL)', 'GRAND FINAL', lang),
    finalTeams.a,
    finalTeams.b,
    pickLang('সেমিফাইনাল ১ বিজয়ী', 'SF1 Winner', lang),
    pickLang('সেমিফাইনাল ২ বিজয়ী', 'SF2 Winner', lang),
    knockout.final.scoreA,
    knockout.final.scoreB,
    knockout.final.completed,
    knockout.final.sets,
    true
  );

  if (champion) {
    ctx.fillStyle = palette.goldBg;
    roundRectPath(ctx, 260, champY, 680, 74, 18);
    ctx.fill();
    ctx.strokeStyle = palette.goldBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.goldText;
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillText(
      pickLang(
        `চ্যাম্পিয়ন: ${champion.captainName} ও ${champion.playerName}`,
        `Champion: ${champion.captainName} & ${champion.playerName}`,
        lang
      ),
      w / 2,
      champY + 37
    );
  }

  drawPosterFooter(ctx, w, h, settings, palette, lang);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `badminton-knockout-${Date.now()}.png`,
    title: pickLang('সেমিফাইনাল ও ফাইনাল ব্র্যাকেট', 'Knockout Bracket', lang),
  };
}

export interface ChampionJourneyStep {
  stageLabel: string;
  opponentName: string;
  championScore: number;
  opponentScore: number;
  rallyDiff?: number;
  sets?: GameSetScore[];
  won: boolean;
  dateLabel?: string;
}

export interface ChampionJourneyInput {
  champion: Team;
  runnerUp: Team | null;
  groupName: string;
  groupRank: number;
  totalPlayed: number;
  totalWon: number;
  totalLost: number;
  totalPointDiff: number;
  steps: ChampionJourneyStep[];
}

/** 8. Generate PNG Poster celebrating the Champion Team's Complete Tournament Journey */
export async function generateChampionJourneyPoster(
  settings: TournamentSettings,
  input: ChampionJourneyInput,
  langOverride?: LangCode
): Promise<GeneratedPoster> {
  await waitForFontsSafe();
  const lang = langOverride ?? getActiveLang();
  const palette = getPosterPalette();
  const joinWord = pickLang('ও', '&', lang);

  const w = 1200;
  const stepH = 88;
  const stepGap = 16;
  const stepsTotalH = Math.max(1, input.steps.length) * (stepH + stepGap);
  const h = Math.max(920, 620 + stepsTotalH);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    pickLang('চ্যাম্পিয়ন জার্নি · ফাইনাল বিজয়ী', 'Champion Journey · Final Winner', lang),
    palette,
    `${input.champion.captainName} ${joinWord} ${input.champion.playerName}`,
    lang
  );

  // Champion Hero Spotlight Card
  const cardX = 88;
  const cardW = w - 176;
  const heroY = 260;
  const heroH = 148;
  const heroGrad = ctx.createLinearGradient(cardX, heroY, cardX + cardW, heroY + heroH);
  heroGrad.addColorStop(0, palette.heroGradStart);
  heroGrad.addColorStop(0.5, palette.heroGradMid);
  heroGrad.addColorStop(1, palette.heroGradEnd);
  ctx.fillStyle = heroGrad;
  roundRectPath(ctx, cardX, heroY, cardW, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = palette.goldBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.goldText;
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillText(
    pickLang('CHAMPION · টুর্নামেন্ট চ্যাম্পিয়ন', 'TOURNAMENT CHAMPION', lang),
    w / 2,
    heroY + 38
  );

  const champTitle = `${input.champion.captainName} ${joinWord} ${input.champion.playerName}`;
  ctx.fillStyle = palette.primaryText;
  fitDisplayText(ctx, champTitle, 44, 24, cardW - 60, '700');
  ctx.fillText(champTitle, w / 2, heroY + 86, cardW - 60);

  if (input.runnerUp) {
    ctx.fillStyle = palette.goldSoftText;
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(
      `${pickLang('রানার্স আপ', 'Runner-up', lang)}: ${input.runnerUp.captainName} ${joinWord} ${input.runnerUp.playerName}`,
      w / 2,
      heroY + 124
    );
  }

  // 4 Stats Strip
  const statsY = heroY + heroH + 24;
  const statGap = 16;
  const statW = (cardW - statGap * 3) / 4;
  const statItems = [
    { label: pickLang('মোট ম্যাচ', 'Matches', lang), value: `${input.totalPlayed}`, color: palette.primaryText },
    { label: pickLang('জয় / হার', 'W / L', lang), value: `${input.totalWon} – ${input.totalLost}`, color: palette.winText },
    {
      label: pickLang('পয়েন্ট ব্যবধান', 'Point Diff', lang),
      value: input.totalPointDiff >= 0 ? `+${input.totalPointDiff}` : `${input.totalPointDiff}`,
      color: input.totalPointDiff >= 0 ? palette.winText : palette.loseText,
    },
    { label: `${input.groupName} ${pickLang('অবস্থান', 'Rank', lang)}`, value: `#${input.groupRank}`, color: palette.goldText },
  ];

  statItems.forEach((item, i) => {
    const sx = cardX + i * (statW + statGap);
    ctx.fillStyle = palette.statBoxBg;
    roundRectPath(ctx, sx, statsY, statW, 78, 16);
    ctx.fill();
    ctx.strokeStyle = palette.statBoxBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.mutedText;
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(item.label, sx + statW / 2, statsY + 25);

    ctx.fillStyle = item.color;
    ctx.font = `700 26px ${FONT_MONO}`;
    ctx.fillText(item.value, sx + statW / 2, statsY + 54);
  });

  // Step-by-step Journey Rows
  let ry = statsY + 114;
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.titleColor;
  ctx.font = `700 21px ${FONT_SANS}`;
  ctx.fillText(
    pickLang('ট্রফি জয়ের সম্পূর্ণ পথচলা (Match-by-Match Journey)', 'Match-by-Match Championship Journey', lang),
    cardX,
    ry - 18
  );

  input.steps.forEach((step, idx) => {
    const isFinalRow = isFinalStage(step.stageLabel);
    ctx.fillStyle = isFinalRow
      ? palette.finalRowBg
      : step.won
      ? palette.winBg
      : palette.loseBg;
    roundRectPath(ctx, cardX, ry, cardW, stepH, 16);
    ctx.fill();

    ctx.strokeStyle = isFinalRow
      ? palette.goldBorder
      : step.won
      ? palette.winBorder
      : palette.loseBorder;
    ctx.lineWidth = isFinalRow ? 2 : 1.5;
    ctx.stroke();

    if (idx < input.steps.length - 1) {
      ctx.strokeStyle = palette.connectorLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + 36, ry + stepH);
      ctx.lineTo(cardX + 36, ry + stepH + stepGap);
      ctx.stroke();
    }

    ctx.fillStyle = isFinalRow
      ? palette.stepFinalFill
      : step.won
      ? palette.stepWinFill
      : palette.stepLoseFill;
    ctx.beginPath();
    ctx.arc(cardX + 36, ry + stepH / 2, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.stepNumText;
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText(`${idx + 1}`, cardX + 36, ry + stepH / 2 + 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = isFinalRow ? palette.goldText : palette.mutedText;
    ctx.font = `600 14px ${FONT_SANS}`;
    const metaText = step.dateLabel ? `${step.stageLabel} · ${step.dateLabel}` : step.stageLabel;
    ctx.fillText(metaText, cardX + 74, ry + 29);

    ctx.fillStyle = palette.primaryText;
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText(`${pickLang('বনাম', 'vs', lang)} ${step.opponentName}`, cardX + 74, ry + 59, cardW - 310);

    const hasStepSets = Array.isArray(step.sets) && step.sets.length >= 2;
    const margin =
      step.rallyDiff !== undefined ? step.rallyDiff : step.championScore - step.opponentScore;
    const marginTxt = margin >= 0 ? `+${margin}` : `${margin}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = isFinalRow ? palette.goldText : step.won ? palette.winText : palette.loseText;
    ctx.font = `700 28px ${FONT_MONO}`;
    ctx.fillText(`${step.championScore} – ${step.opponentScore}`, cardX + cardW - 28, ry + 32);

    ctx.font = `600 13px ${FONT_SANS}`;
    const detailText = hasStepSets
      ? `${step.sets!.map((s) => `${s.a}–${s.b}`).join(', ')} · (${marginTxt})`
      : pickLang(
          `${step.won ? 'জয়' : 'হার'} (${marginTxt} ব্যবধান)`,
          `${step.won ? 'WIN' : 'LOSS'} (${marginTxt} diff)`,
          lang
        );
    ctx.fillText(detailText, cardX + cardW - 28, ry + 62, 340);

    ry += stepH + stepGap;
  });

  drawPosterFooter(ctx, w, h, settings, palette, lang);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `champion-journey-${Date.now()}.png`,
    title: pickLang('চ্যাম্পিয়ন টুর্নামেন্ট জার্নি পোস্টার', 'Champion Journey Poster', lang),
  };
}

function triggerDownloadUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadPointsTablePNG(
  settings: TournamentSettings,
  groupTables: Array<{ group: Group; rows: TeamStanding[] }>
) {
  const poster = await generatePointsTablePoster(settings, groupTables);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadScoreboardPNG(
  settings: TournamentSettings,
  groups: Group[],
  teams: Team[],
  matches: Match[]
) {
  const poster = await generateScoreboardPoster(settings, groups, teams, matches);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadLeaderboardPNG(
  settings: TournamentSettings,
  title: string,
  rows: Array<PlayerLeaderboardRow | TeamStanding>
) {
  const poster = await generateLeaderboardPoster(settings, title, rows);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadKnockoutPNG(
  settings: TournamentSettings,
  knockout: KnockoutState,
  sf1Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  sf2Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  finalTeams: { a?: Team | null; b?: Team | null },
  champion: Team | null
) {
  const poster = await generateKnockoutPoster(
    settings,
    knockout,
    sf1Teams,
    sf2Teams,
    finalTeams,
    champion
  );
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}
