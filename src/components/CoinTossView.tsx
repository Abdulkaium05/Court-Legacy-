import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { LegacyPlayer } from '../types/legacy';
import type { Match, Team, TournamentState } from '../types';
import { computeGroupStandings } from '../utils/tournament';

export type CoinSide = 'racket' | 'shuttle';

interface ScheduledTossMatch {
  id: string;
  stageLabel: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  timeLabel?: string;
  teamA: Team;
  teamB: Team;
}

interface TossHistoryEntry {
  id: string;
  matchTitle: string;
  racketTeam: string;
  shuttleTeam: string;
  resultSide: CoinSide;
  winnerName: string;
  decision?: 'serve' | 'side';
  timestamp: number;
}

interface CoinTossViewProps {
  liveState: TournamentState;
  hostState: TournamentState;
  initialSource?: 'live' | 'host';
  legacyPlayers?: LegacyPlayer[];
  onBack?: () => void;
  backLabel?: string;
}

const TOSS_HISTORY_STORAGE_KEY = 'court_legacy_coin_toss_history_v1';

function secureRandomSide(): CoinSide {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % 2 === 0 ? 'racket' : 'shuttle';
  }
  return Math.random() < 0.5 ? 'racket' : 'shuttle';
}

function playCoinAudio(kind: 'launch' | 'land', ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const triggerPing = (delay: number, baseFreq: number, duration: number, gainPeak: number) => {
      const now = ctx.currentTime + delay;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc2.frequency.setValueAtTime(baseFreq * 1.52, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration + 0.02);
    };

    if (kind === 'launch') {
      triggerPing(0, 2950, 0.22, 0.12);
      triggerPing(0.015, 4280, 0.16, 0.06);
    } else {
      triggerPing(0, 2150, 0.16, 0.11);
      triggerPing(0.09, 2540, 0.14, 0.07);
      triggerPing(0.17, 3120, 0.18, 0.05);
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

function extractScheduledMatches(state: TournamentState, isEn: boolean): ScheduledTossMatch[] {
  const list: ScheduledTossMatch[] = [];
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));
  const groupMap = new Map(state.groups.map((g) => [g.id, g]));

  const pendingGroupMatches = [...state.matches]
    .filter((m: Match) => !m.completed)
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const m of pendingGroupMatches) {
    const teamA = teamMap.get(m.teamAId);
    const teamB = teamMap.get(m.teamBId);
    if (!teamA || !teamB) continue;
    const grp = groupMap.get(m.groupId);
    list.push({
      id: `group:${m.id}`,
      stageLabel: grp?.name ?? (isEn ? 'Group Match' : 'গ্রুপ ম্যাচ'),
      title: `Match ${m.matchNumber}`,
      subtitle: grp?.name ?? 'Group Stage',
      dateLabel: m.dateLabel,
      timeLabel: m.timeLabel,
      teamA,
      teamB,
    });
  }

  // Also include ready, uncompleted Knockout matches
  const sortedGroups = [...state.groups].sort((a, b) => a.order - b.order);
  const g1 = sortedGroups.find((g) => g.id === state.knockout.group1Id) ?? sortedGroups[0] ?? null;
  const g2 =
    sortedGroups.find((g) => g.id === state.knockout.group2Id && g.id !== g1?.id) ??
    sortedGroups.find((g) => g.id !== g1?.id) ??
    null;

  const isGroupComplete = (groupId: string | null) => {
    if (!groupId) return false;
    const gm = state.matches.filter((m) => m.groupId === groupId);
    return gm.length > 0 && gm.every((m) => m.completed);
  };

  const g1Done = isGroupComplete(g1?.id ?? null);
  const g2Done = isGroupComplete(g2?.id ?? null);
  const g1Standings = g1 ? computeGroupStandings(g1, state.teams, state.matches) : [];
  const g2Standings = g2 ? computeGroupStandings(g2, state.teams, state.matches) : [];

  const g1Champ = g1Done ? g1Standings[0]?.team ?? null : null;
  const g1Runner = g1Done ? g1Standings[1]?.team ?? null : null;
  const g2Champ = g2Done ? g2Standings[0]?.team ?? null : null;
  const g2Runner = g2Done ? g2Standings[1]?.team ?? null : null;

  const resolveSf = (slot: 'sf1' | 'sf2'): { a: Team | null; b: Team | null } => {
    const data = state.knockout[slot];
    if (state.knockout.format === 'custom') {
      return {
        a: data.customTeamAId ? teamMap.get(data.customTeamAId) ?? null : null,
        b: data.customTeamBId ? teamMap.get(data.customTeamBId) ?? null : null,
      };
    }
    if (state.knockout.format === 'cross') {
      return slot === 'sf1' ? { a: g1Champ, b: g2Runner } : { a: g2Champ, b: g1Runner };
    }
    return slot === 'sf1' ? { a: g1Champ, b: g2Champ } : { a: g1Runner, b: g2Runner };
  };

  const sf1Res = resolveSf('sf1');
  const sf2Res = resolveSf('sf2');

  if (!state.knockout.sf1.completed && sf1Res.a && sf1Res.b) {
    list.push({
      id: 'ko:sf1',
      stageLabel: isEn ? 'Semifinal 1' : 'সেমিফাইনাল – ১',
      title: isEn ? 'Semifinal 1' : 'সেমিফাইনাল ১',
      subtitle: isEn ? 'Knockout Stage' : 'নকআউট পর্ব',
      dateLabel: state.knockout.sf1.dateLabel || 'Semi-Final 1',
      timeLabel: state.knockout.sf1.timeLabel,
      teamA: sf1Res.a,
      teamB: sf1Res.b,
    });
  }

  if (!state.knockout.sf2.completed && sf2Res.a && sf2Res.b) {
    list.push({
      id: 'ko:sf2',
      stageLabel: isEn ? 'Semifinal 2' : 'সেমিফাইনাল – ২',
      title: isEn ? 'Semifinal 2' : 'সেমিফাইনাল ২',
      subtitle: isEn ? 'Knockout Stage' : 'নকআউট পর্ব',
      dateLabel: state.knockout.sf2.dateLabel || 'Semi-Final 2',
      timeLabel: state.knockout.sf2.timeLabel,
      teamA: sf2Res.a,
      teamB: sf2Res.b,
    });
  }

  const getWinner = (slotData: TournamentState['knockout']['sf1'], a: Team | null, b: Team | null) => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    return slotData.scoreA > slotData.scoreB ? a : slotData.scoreB > slotData.scoreA ? b : null;
  };

  const getLoser = (slotData: TournamentState['knockout']['sf1'], a: Team | null, b: Team | null) => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    return slotData.scoreA > slotData.scoreB ? b : slotData.scoreB > slotData.scoreA ? a : null;
  };

  const sf1Win = getWinner(state.knockout.sf1, sf1Res.a, sf1Res.b);
  const sf2Win = getWinner(state.knockout.sf2, sf2Res.a, sf2Res.b);
  const sf1Loser = getLoser(state.knockout.sf1, sf1Res.a, sf1Res.b);
  const sf2Loser = getLoser(state.knockout.sf2, sf2Res.a, sf2Res.b);

  if (state.knockout.enableThirdPlace !== false && state.knockout.thirdPlace) {
    const tp = state.knockout.thirdPlace;
    const thirdA =
      state.knockout.format === 'custom' && tp.customTeamAId
        ? teamMap.get(tp.customTeamAId) ?? sf1Loser
        : sf1Loser;
    const thirdB =
      state.knockout.format === 'custom' && tp.customTeamBId
        ? teamMap.get(tp.customTeamBId) ?? sf2Loser
        : sf2Loser;
    if (!tp.completed && thirdA && thirdB) {
      list.push({
        id: 'ko:thirdPlace',
        stageLabel: isEn ? '3rd Place Match' : '৩য় স্থান নির্ধারণী',
        title: isEn ? '3rd Place Match' : '৩য় স্থান নির্ধারণী ম্যাচ',
        subtitle: isEn ? 'Knockout Stage' : 'নকআউট পর্ব',
        dateLabel: tp.dateLabel || '3rd Place Match',
        timeLabel: tp.timeLabel,
        teamA: thirdA,
        teamB: thirdB,
      });
    }
  }

  const finalA =
    state.knockout.format === 'custom' && state.knockout.final.customTeamAId
      ? teamMap.get(state.knockout.final.customTeamAId) ?? sf1Win
      : sf1Win;
  const finalB =
    state.knockout.format === 'custom' && state.knockout.final.customTeamBId
      ? teamMap.get(state.knockout.final.customTeamBId) ?? sf2Win
      : sf2Win;

  if (!state.knockout.final.completed && finalA && finalB) {
    list.push({
      id: 'ko:final',
      stageLabel: isEn ? 'Grand Final' : 'গ্র্যান্ড ফাইনাল',
      title: isEn ? 'Grand Final' : 'গ্র্যান্ড ফাইনাল',
      subtitle: isEn ? 'Championship Match' : 'চ্যাম্পিয়নশিপ ম্যাচ',
      dateLabel: state.knockout.final.dateLabel || 'Grand Final',
      timeLabel: state.knockout.final.timeLabel,
      teamA: finalA,
      teamB: finalB,
    });
  }

  return list;
}

/** Precision Gold Badminton Racket Medallion SVG (Front Face) */
const RacketFaceArtwork: React.FC<{ bottomLabel: string }> = ({ bottomLabel }) => (
  <svg viewBox="0 0 240 240" className="w-full h-full select-none" aria-hidden="true">
    <defs>
      <radialGradient id="coinGoldRim" cx="35%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="28%" stopColor="#FACC15" />
        <stop offset="68%" stopColor="#CA8A04" />
        <stop offset="100%" stopColor="#713F12" />
      </radialGradient>
      <radialGradient id="coinGoldCore" cx="42%" cy="34%" r="68%">
        <stop offset="0%" stopColor="#2A1C08" />
        <stop offset="62%" stopColor="#160E04" />
        <stop offset="100%" stopColor="#090602" />
      </radialGradient>
      <linearGradient id="racketMetal" x1="35" y1="35" x2="205" y2="205" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="45%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <path id="racketTopArc" d="M 38,120 A 82,82 0 0,1 202,120" />
      <path id="racketBotArc" d="M 202,120 A 82,82 0 0,1 38,120" />
    </defs>

    {/* Outer brushed metallic coin rim */}
    <circle cx="120" cy="120" r="118" fill="url(#coinGoldRim)" />
    {/* Milled reeded ridges around coin edge */}
    <g opacity="0.55">
      {Array.from({ length: 60 }).map((_, i) => {
        const ang = (i * 6 * Math.PI) / 180;
        const x1 = 120 + Math.cos(ang) * 111;
        const y1 = 120 + Math.sin(ang) * 111;
        const x2 = 120 + Math.cos(ang) * 117.5;
        const y2 = 120 + Math.sin(ang) * 117.5;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 2 === 0 ? '#FEF08A' : '#451A03'}
            strokeWidth="1.6"
          />
        );
      })}
    </g>

    {/* Inner beveled metallic collar */}
    <circle cx="120" cy="120" r="106" fill="#78350F" />
    <circle cx="120" cy="120" r="102" fill="url(#coinGoldCore)" stroke="#FDE047" strokeWidth="1.8" strokeOpacity="0.85" />
    <circle cx="120" cy="120" r="95" fill="none" stroke="#F59E0B" strokeWidth="0.9" strokeDasharray="3 3" strokeOpacity="0.5" />

    {/* Engraved Rim Typography */}
    <text fill="#FDE68A" fontSize="10.5" fontWeight="700" letterSpacing="3.2" opacity="0.9">
      <textPath href="#racketTopArc" startOffset="50%" textAnchor="middle">
        BADMINTON RACKET
      </textPath>
    </text>
    <text fill="#FCD34D" fontSize="11" fontWeight="700" letterSpacing="2" opacity="0.9">
      <textPath href="#racketBotArc" startOffset="50%" textAnchor="middle">
        {bottomLabel}
      </textPath>
    </text>

    {/* Central Isometric Badminton Racket Emblem */}
    <g transform="rotate(-38 120 120)">
      {/* Subtle halo behind racket head */}
      <ellipse cx="120" cy="84" rx="34" ry="42" fill="#F59E0B" fillOpacity="0.08" />

      {/* Fine racket strings */}
      <g stroke="#FEF3C7" strokeOpacity="0.48" strokeWidth="0.9">
        <line x1="98" y1="62" x2="98" y2="108" />
        <line x1="105" y1="53" x2="105" y2="117" />
        <line x1="112" y1="48" x2="112" y2="122" />
        <line x1="120" y1="46" x2="120" y2="123" />
        <line x1="128" y1="48" x2="128" y2="122" />
        <line x1="135" y1="53" x2="135" y2="117" />
        <line x1="142" y1="62" x2="142" y2="108" />

        <line x1="94" y1="62" x2="146" y2="62" />
        <line x1="90" y1="71" x2="150" y2="71" />
        <line x1="89" y1="80" x2="151" y2="80" />
        <line x1="89" y1="89" x2="151" y2="89" />
        <line x1="91" y1="98" x2="149" y2="98" />
        <line x1="95" y1="107" x2="145" y2="107" />
        <line x1="103" y1="115" x2="137" y2="115" />
      </g>

      {/* Oval Racket Head Frame */}
      <ellipse
        cx="120"
        cy="84"
        rx="32"
        ry="40"
        fill="none"
        stroke="url(#racketMetal)"
        strokeWidth="5.5"
      />
      <ellipse
        cx="120"
        cy="84"
        rx="29"
        ry="37"
        fill="none"
        stroke="#FEF9C3"
        strokeWidth="1"
        strokeOpacity="0.65"
      />

      {/* T-joint / Throat */}
      <path d="M111 122 L120 132 L129 122" fill="none" stroke="url(#racketMetal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

      {/* Tapered Shaft */}
      <line x1="120" y1="124" x2="120" y2="165" stroke="url(#racketMetal)" strokeWidth="4.2" strokeLinecap="round" />
      <line x1="119" y1="125" x2="119" y2="164" stroke="#FEF9C3" strokeWidth="1" strokeOpacity="0.7" />

      {/* Handle Cone & Grip */}
      <path d="M116 164 L124 164 L126 172 L114 172 Z" fill="#D97706" />
      <rect x="113.5" y="171" width="13" height="29" rx="3.5" fill="url(#racketMetal)" stroke="#FEF08A" strokeWidth="1" />
      {/* Grip Wrap Stripes */}
      <path d="M114 176 L126 181 M114 183 L126 188 M114 190 L126 195" stroke="#451A03" strokeWidth="1.6" strokeOpacity="0.7" />
      <rect x="112.5" y="198" width="15" height="4.5" rx="2" fill="#FEF08A" />
    </g>
  </svg>
);

/** Precision Platinum-Silver Shuttlecock Medallion SVG (Back Face) */
const ShuttleFaceArtwork: React.FC<{ bottomLabel: string }> = ({ bottomLabel }) => (
  <svg viewBox="0 0 240 240" className="w-full h-full select-none" aria-hidden="true">
    <defs>
      <radialGradient id="coinSilverRim" cx="35%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="30%" stopColor="#E2E8F0" />
        <stop offset="72%" stopColor="#94A3B8" />
        <stop offset="100%" stopColor="#334155" />
      </radialGradient>
      <radialGradient id="coinSilverCore" cx="42%" cy="34%" r="68%">
        <stop offset="0%" stopColor="#1E1B4B" />
        <stop offset="64%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#040814" />
      </radialGradient>
      <linearGradient id="featherBlade" x1="65" y1="45" x2="175" y2="145" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
      <linearGradient id="corkDome" x1="100" y1="145" x2="145" y2="190" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
      <path id="shuttleTopArc" d="M 38,120 A 82,82 0 0,1 202,120" />
      <path id="shuttleBotArc" d="M 202,120 A 82,82 0 0,1 38,120" />
    </defs>

    {/* Outer brushed platinum metallic rim */}
    <circle cx="120" cy="120" r="118" fill="url(#coinSilverRim)" />
    {/* Milled reeded ridges around coin edge */}
    <g opacity="0.55">
      {Array.from({ length: 60 }).map((_, i) => {
        const ang = (i * 6 * Math.PI) / 180;
        const x1 = 120 + Math.cos(ang) * 111;
        const y1 = 120 + Math.sin(ang) * 111;
        const x2 = 120 + Math.cos(ang) * 117.5;
        const y2 = 120 + Math.sin(ang) * 117.5;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 2 === 0 ? '#FFFFFF' : '#1E293B'}
            strokeWidth="1.6"
          />
        );
      })}
    </g>

    {/* Inner beveled metallic collar */}
    <circle cx="120" cy="120" r="106" fill="#475569" />
    <circle cx="120" cy="120" r="102" fill="url(#coinSilverCore)" stroke="#E2E8F0" strokeWidth="1.8" strokeOpacity="0.9" />
    <circle cx="120" cy="120" r="95" fill="none" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="3 3" strokeOpacity="0.5" />

    {/* Engraved Rim Typography */}
    <text fill="#F8FAFC" fontSize="10.5" fontWeight="700" letterSpacing="3.4" opacity="0.92">
      <textPath href="#shuttleTopArc" startOffset="50%" textAnchor="middle">
        SHUTTLECOCK
      </textPath>
    </text>
    <text fill="#CBD5E1" fontSize="11.5" fontWeight="700" letterSpacing="2" opacity="0.92">
      <textPath href="#shuttleBotArc" startOffset="50%" textAnchor="middle">
        {bottomLabel}
      </textPath>
    </text>

    {/* Central Feathered Shuttlecock Emblem */}
    <g transform="rotate(28 120 120)">
      {/* Ambient glow behind shuttle */}
      <polygon points="75,55 165,55 138,150 102,150" fill="#E2E8F0" fillOpacity="0.06" />

      {/* Outer Left & Right Feathers */}
      <path d="M102 142 L68 56 Q80 46 92 56 L110 142 Z" fill="url(#featherBlade)" fillOpacity="0.86" />
      <path d="M138 142 L172 56 Q160 46 148 56 L130 142 Z" fill="url(#featherBlade)" fillOpacity="0.86" />

      {/* Mid Left & Right Feathers */}
      <path d="M108 142 L86 50 Q98 41 109 50 L116 142 Z" fill="url(#featherBlade)" fillOpacity="0.95" />
      <path d="M132 142 L154 50 Q142 41 131 50 L124 142 Z" fill="url(#featherBlade)" fillOpacity="0.95" />

      {/* Center Primary Feather */}
      <path d="M113 142 L106 47 Q120 38 134 47 L127 142 Z" fill="#FFFFFF" />

      {/* Feather Quills (Rachis) */}
      <g stroke="#334155" strokeWidth="1.2" strokeOpacity="0.55" strokeLinecap="round">
        <line x1="80" y1="54" x2="106" y2="140" />
        <line x1="98" y1="49" x2="112" y2="140" />
        <line x1="120" y1="45" x2="120" y2="140" />
        <line x1="142" y1="49" x2="128" y2="140" />
        <line x1="160" y1="54" x2="134" y2="140" />
      </g>

      {/* Double Woven Thread Stitching Rings */}
      <path d="M84 96 Q120 88 156 96" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M84 96 Q120 88 156 96" fill="none" stroke="#F8FAFC" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M94 118 Q120 112 146 118" fill="none" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M94 118 Q120 112 146 118" fill="none" stroke="#F8FAFC" strokeWidth="1" strokeDasharray="3 3" />

      {/* Gold Collar Trim */}
      <rect x="102" y="139" width="36" height="8" rx="3" fill="#0F172A" stroke="#FACC15" strokeWidth="1.5" />

      {/* Natural Rounded Cork Base */}
      <path d="M103 147 H137 L135 164 A16 16 0 0 1 105 164 Z" fill="url(#corkDome)" stroke="#FEF08A" strokeWidth="1" />
      <ellipse cx="114" cy="158" rx="4.5" ry="7" fill="#FFFFFF" fillOpacity="0.24" transform="rotate(-14 114 158)" />
    </g>
  </svg>
);

export const CoinTossView: React.FC<CoinTossViewProps> = ({
  liveState,
  hostState,
  initialSource = 'live',
  legacyPlayers = [],
  onBack,
  backLabel,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const isEn = lang === 'en';

  const liveScheduled = useMemo(() => extractScheduledMatches(liveState, isEn), [liveState, isEn]);
  const hostScheduled = useMemo(() => extractScheduledMatches(hostState, isEn), [hostState, isEn]);

  const [source, setSource] = useState<'live' | 'host'>(() => {
    if (initialSource === 'host' && hostScheduled.length > 0) return 'host';
    if (liveScheduled.length > 0) return 'live';
    if (hostScheduled.length > 0) return 'host';
    return initialSource;
  });

  useEffect(() => {
    if (initialSource === 'host' && hostScheduled.length > 0) {
      setSource('host');
    } else if (initialSource === 'live' && liveScheduled.length > 0) {
      setSource('live');
    }
  }, [initialSource, hostScheduled.length, liveScheduled.length]);

  const scheduledMatches = source === 'host' ? hostScheduled : liveScheduled;

  const [tossMode, setTossMode] = useState<'scheduled' | 'custom'>(() =>
    liveScheduled.length > 0 || hostScheduled.length > 0 ? 'scheduled' : 'custom'
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => scheduledMatches[0]?.id ?? '');

  // Side assignment for scheduled matches: which team chose Racket ('A' or 'B')
  const [racketHolder, setRacketHolder] = useState<'A' | 'B'>('A');

  // Custom / out-of-schedule inputs bound directly to Racket & Shuttlecock faces
  const [customRacketName, setCustomRacketName] = useState('');
  const [customShuttleName, setCustomShuttleName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Audio & animation state
  const [soundOn, setSoundOn] = useState(true);
  const [isFlipping, setIsFlipping] = useState(false);
  const [outcomeSide, setOutcomeSide] = useState<CoinSide>('racket');
  const [lastResult, setLastResult] = useState<{
    matchTitle: string;
    racketTeam: string;
    shuttleTeam: string;
    resultSide: CoinSide;
    winnerName: string;
    loserName: string;
    decision?: 'serve' | 'side';
  } | null>(null);

  const [history, setHistory] = useState<TossHistoryEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(TOSS_HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TOSS_HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  // Keep selected match valid when schedule changes
  useEffect(() => {
    if (scheduledMatches.length === 0) {
      setSelectedMatchId('');
      return;
    }
    if (!scheduledMatches.some((m) => m.id === selectedMatchId)) {
      setSelectedMatchId(scheduledMatches[0].id);
    }
  }, [scheduledMatches, selectedMatchId]);

  const selectedMatch = useMemo(
    () => scheduledMatches.find((m) => m.id === selectedMatchId) ?? scheduledMatches[0] ?? null,
    [scheduledMatches, selectedMatchId]
  );

  // Refs for ultra-high-FPS direct DOM transform animation (zero React re-renders per frame!)
  const coinMoverRef = useRef<HTMLDivElement | null>(null);
  const coinRotatorRef = useRef<HTMLDivElement | null>(null);
  const coinGlintRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentBaseDegRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Derive active Racket vs Shuttlecock teams
  const activeAssignment = useMemo(() => {
    if (tossMode === 'scheduled' && selectedMatch) {
      const nameA = `${selectedMatch.teamA.captainName} ${t('ও', '&')} ${selectedMatch.teamA.playerName}`;
      const nameB = `${selectedMatch.teamB.captainName} ${t('ও', '&')} ${selectedMatch.teamB.playerName}`;
      return {
        ready: true,
        matchTitle: `${selectedMatch.title} · ${selectedMatch.stageLabel}`,
        racketTeam: racketHolder === 'A' ? nameA : nameB,
        shuttleTeam: racketHolder === 'A' ? nameB : nameA,
        shortRacket:
          racketHolder === 'A' ? selectedMatch.teamA.captainName : selectedMatch.teamB.captainName,
        shortShuttle:
          racketHolder === 'A' ? selectedMatch.teamB.captainName : selectedMatch.teamA.captainName,
      };
    }

    const rName = customRacketName.trim();
    const sName = customShuttleName.trim();
    return {
      ready: rName.length > 0 && sName.length > 0,
      matchTitle: t('কাস্টম টস', 'Custom Match Toss'),
      racketTeam: rName || t('ব্যাট পক্ষ', 'Racket Side'),
      shuttleTeam: sName || t('কর্ক পক্ষ', 'Shuttle Side'),
      shortRacket: rName || t('ব্যাট', 'Racket'),
      shortShuttle: sName || t('কর্ক', 'Shuttle'),
    };
  }, [tossMode, selectedMatch, racketHolder, customRacketName, customShuttleName, t]);

  const playerSuggestions = useMemo(() => {
    const names = new Set<string>();
    legacyPlayers.forEach((p) => {
      if (p.name.trim()) names.add(p.name.trim());
    });
    liveState.captains.forEach((c) => {
      if (c.name.trim()) names.add(c.name.trim());
    });
    liveState.players.forEach((p) => {
      if (p.name.trim()) names.add(p.name.trim());
    });
    hostState.captains.forEach((c) => {
      if (c.name.trim()) names.add(c.name.trim());
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [legacyPlayers, liveState.captains, liveState.players, hostState.captains]);

  const applyIdleCoinPose = useCallback((side: CoinSide) => {
    const deg = side === 'racket' ? 0 : 180;
    currentBaseDegRef.current = deg;
    if (coinMoverRef.current) {
      coinMoverRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    }
    if (coinRotatorRef.current) {
      coinRotatorRef.current.style.transform = `rotateY(${deg}deg) rotateX(0deg) rotateZ(0deg)`;
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = 'scale(1)';
      shadowRef.current.style.opacity = '0.68';
    }
    if (coinGlintRef.current) {
      coinGlintRef.current.style.opacity = '0.18';
      coinGlintRef.current.style.transform = 'translateX(-15%) rotate(22deg)';
    }
  }, []);

  const handleToss = useCallback(() => {
    if (isFlipping) return;

    if (tossMode === 'scheduled' && !selectedMatch) {
      setFormError(
        t(
          'শিডিউলে কোনো বাকি ম্যাচ নেই। কাস্টম টস ব্যবহার করুন অথবা ম্যাচ শিডিউল করুন।',
          'No scheduled pending matches found. Switch to Custom Toss or schedule a match.'
        )
      );
      return;
    }

    if (tossMode === 'custom') {
      if (!customRacketName.trim() || !customShuttleName.trim()) {
        setFormError(
          t(
            'অনুগ্রহ করে ব্যাট (Racket) এবং কর্ক (Shuttlecock) উভয় পক্ষের প্লেয়ার বা টিমের নাম লিখুন।',
            'Please enter the player or team name for both Racket and Shuttlecock sides.'
          )
        );
        return;
      }
    }

    setFormError(null);
    setLastResult(null);
    setIsFlipping(true);

    const targetSide = secureRandomSide();
    const startDeg = currentBaseDegRef.current;
    // Normalize current orientation parity and add 7 full spins (2520 deg) cleanly to target face
    const currentParity = ((Math.round(startDeg / 180) % 2) + 2) % 2;
    const targetParity = targetSide === 'racket' ? 0 : 1;
    const halfTurns = 14 + (currentParity === targetParity ? 0 : 1); // 7 to 7.5 full rotations
    const endDeg = startDeg + halfTurns * 180;

    if (soundOn) {
      playCoinAudio('launch', audioCtxRef);
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finishFlip = () => {
      applyIdleCoinPose(targetSide);
      setOutcomeSide(targetSide);
      setIsFlipping(false);

      const winnerName =
        targetSide === 'racket' ? activeAssignment.racketTeam : activeAssignment.shuttleTeam;
      const loserName =
        targetSide === 'racket' ? activeAssignment.shuttleTeam : activeAssignment.racketTeam;

      const entry: TossHistoryEntry = {
        id: `toss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        matchTitle: activeAssignment.matchTitle,
        racketTeam: activeAssignment.racketTeam,
        shuttleTeam: activeAssignment.shuttleTeam,
        resultSide: targetSide,
        winnerName,
        timestamp: Date.now(),
      };

      setLastResult({
        matchTitle: activeAssignment.matchTitle,
        racketTeam: activeAssignment.racketTeam,
        shuttleTeam: activeAssignment.shuttleTeam,
        resultSide: targetSide,
        winnerName,
        loserName,
      });
      setHistory((prev) => [entry, ...prev].slice(0, 8));
    };

    if (prefersReduced) {
      window.setTimeout(() => {
        if (soundOn) playCoinAudio('land', audioCtxRef);
        finishFlip();
      }, 280);
      return;
    }

    const duration = 2450; // 2.45s cinematic high-FPS physical toss
    const startTime = performance.now();
    let landSoundPlayed = false;

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / duration);

      // Parabolic flight arc (0 -> 0.84) + damped bounce on felt court (0.84 -> 1.0)
      let heightPx = 0;
      if (rawT < 0.84) {
        const u = rawT / 0.84;
        heightPx = 152 * 4 * u * (1 - u);
      } else {
        const b = (rawT - 0.84) / 0.16;
        heightPx = Math.abs(Math.sin(b * Math.PI * 1.5)) * (1 - b) * 24;
      }

      if (!landSoundPlayed && rawT >= 0.84) {
        landSoundPlayed = true;
        if (soundOn) playCoinAudio('land', audioCtxRef);
      }

      // Smooth quintic deceleration for rotation angle
      const rotEase = 1 - Math.pow(1 - rawT, 3.4);
      const degY = startDeg + (endDeg - startDeg) * rotEase;
      const wobbleX = Math.sin(rawT * Math.PI * 3.5) * (1 - rawT) * 22;
      const twistZ = Math.sin(rawT * Math.PI * 2.2) * (1 - rawT) * 14;
      const heightRatio = heightPx / 152;
      const scale = 1 + heightRatio * 0.25;

      if (coinMoverRef.current) {
        coinMoverRef.current.style.transform = `translate3d(0px, ${-heightPx.toFixed(1)}px, 0px) scale(${scale.toFixed(3)})`;
      }
      if (coinRotatorRef.current) {
        coinRotatorRef.current.style.transform = `rotateY(${degY.toFixed(1)}deg) rotateX(${wobbleX.toFixed(1)}deg) rotateZ(${twistZ.toFixed(1)}deg)`;
      }
      if (shadowRef.current) {
        const shScale = Math.max(0.52, 1 - heightRatio * 0.44);
        const shOpacity = Math.max(0.18, 0.72 - heightRatio * 0.5);
        shadowRef.current.style.transform = `scale(${shScale.toFixed(3)})`;
        shadowRef.current.style.opacity = shOpacity.toFixed(2);
      }
      if (coinGlintRef.current) {
        const sweep = ((degY % 360) / 360) * 160 - 80;
        coinGlintRef.current.style.opacity = (0.14 + Math.abs(Math.cos((degY * Math.PI) / 180)) * 0.32).toFixed(2);
        coinGlintRef.current.style.transform = `translateX(${sweep.toFixed(1)}%) rotate(22deg)`;
      }

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        finishFlip();
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [
    isFlipping,
    tossMode,
    selectedMatch,
    customRacketName,
    customShuttleName,
    soundOn,
    applyIdleCoinPose,
    activeAssignment,
    t,
  ]);

  const handleSetDecision = (decision: 'serve' | 'side') => {
    setLastResult((prev) => (prev ? { ...prev, decision } : null));
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      return [{ ...latest, decision }, ...rest];
    });
  };

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Stacked 3D coin thickness plates to create a solid physical metallic edge
  const rimDepthLayers = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300/85 hover:text-white mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {backLabel || t('ম্যাচ তালিকায় ফিরুন', 'Back to Matches')}
            </button>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Coins className="w-7 h-7 text-amber-300 shrink-0" />
            <span>{t('কয়েন টস', 'Coin Toss')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-1">
            {t(
              'শিডিউল করা ম্যাচ অথবা শিডিউলের বাইরের যেকোনো ম্যাচের জন্য ব্যাডমিন্টন ব্যাট বনাম কর্ক কয়েন টস করুন।',
              'Toss the Racket vs Shuttlecock coin for any scheduled or custom match.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3.5 py-2 text-xs font-medium text-purple-100 cursor-pointer min-h-[40px]"
            aria-label={soundOn ? t('সাউন্ড বন্ধ করুন', 'Mute coin audio') : t('সাউন্ড চালু করুন', 'Enable coin audio')}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-purple-300/60" />
            )}
            <span>{soundOn ? t('সাউন্ড চালু', 'Sound ON') : t('সাউন্ড বন্ধ', 'Muted')}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Controls (Left) + 3D Coin Stage (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Match Source, Mode & Side Assignment */}
        <div className="lg:col-span-5 space-y-5">
          {/* Segmented Mode Selector: Scheduled vs Custom */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#100B1B] border border-purple-500/25">
            <button
              type="button"
              disabled={isFlipping}
              onClick={() => {
                setTossMode('scheduled');
                setFormError(null);
              }}
              className={`rounded-lg py-2.5 px-3 text-xs sm:text-sm font-semibold cursor-pointer transition-colors min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap ${
                tossMode === 'scheduled'
                  ? 'bg-purple-600 text-white'
                  : 'text-purple-200/80 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>
                {t('শিডিউল করা ম্যাচ', 'Scheduled')} ({num(scheduledMatches.length)})
              </span>
            </button>
            <button
              type="button"
              disabled={isFlipping}
              onClick={() => {
                setTossMode('custom');
                setFormError(null);
              }}
              className={`rounded-lg py-2.5 px-3 text-xs sm:text-sm font-semibold cursor-pointer transition-colors min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap ${
                tossMode === 'custom'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-purple-200/80 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>{t('শিডিউলের বাইরে / কাস্টম', 'Custom Toss')}</span>
            </button>
          </div>

          {tossMode === 'scheduled' ? (
            <div className="court-panel rounded-2xl p-4 sm:p-5 space-y-4">
              {/* Source switcher if both Live & Host have matches (or allow checking either) */}
              {(liveScheduled.length > 0 || hostScheduled.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-purple-500/20">
                  <span className="text-xs font-semibold text-purple-200/85">
                    {t('শিডিউল তালিকা', 'Schedule Source')}
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0714] border border-purple-500/25">
                    <button
                      type="button"
                      onClick={() => setSource('live')}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        source === 'live'
                          ? 'bg-purple-600 text-white'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('লাইভ', 'Live')} ({num(liveScheduled.length)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSource('host')}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        source === 'host'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('হোস্ট (অফলাইন)', 'Host (Local)')} ({num(hostScheduled.length)})
                    </button>
                  </div>
                </div>
              )}

              {scheduledMatches.length === 0 ? (
                <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-5 text-center space-y-3">
                  <p className="text-sm font-medium text-purple-100">
                    {t(
                      'বর্তমানে শিডিউল করা কোনো বাকি ম্যাচ নেই।',
                      'There are no pending scheduled matches right now.'
                    )}
                  </p>
                  <p className="text-xs text-purple-300/70 leading-relaxed">
                    {t(
                      'যেকোনো দুটি দল বা প্লেয়ারের জন্য কাস্টম টস করতে "শিডিউলের বাইরে / কাস্টম" অপশনে যান।',
                      'Switch to Custom Toss to run a coin toss for any players outside the schedule.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTossMode('custom')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer min-h-[40px]"
                  >
                    <Users className="w-4 h-4" />
                    {t('কাস্টম টস খুলুন', 'Open Custom Toss')}
                  </button>
                </div>
              ) : (
                <>
                  {/* Pending Scheduled Match Picker */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-purple-200/90">
                      {t(
                        'টসের জন্য শিডিউল করা ম্যাচ নির্বাচন করুন',
                        'Select a scheduled match to toss'
                      )}
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                      {scheduledMatches.map((m) => {
                        const isSelected = selectedMatch?.id === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={isFlipping}
                            onClick={() => {
                              setSelectedMatchId(m.id);
                              setLastResult(null);
                              setFormError(null);
                            }}
                            className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer min-h-[56px] ${
                              isSelected
                                ? 'bg-purple-600/20 border-purple-400/70'
                                : 'bg-[#0B0714] border-purple-500/25 hover:border-purple-400/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-300">
                                {tx(m.title)} · {tx(m.stageLabel)}
                              </span>
                              {m.timeLabel && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-purple-300/75">
                                  <Clock className="w-3 h-3" />
                                  {tx(m.timeLabel)}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-semibold text-white mt-1 truncate">
                              {tx(m.teamA.captainName)} ({tx(m.teamA.playerName)}){' '}
                              <span className="text-purple-400 font-normal">vs</span>{' '}
                              {tx(m.teamB.captainName)} ({tx(m.teamB.playerName)})
                            </div>
                            <div className="text-[11px] text-purple-300/65 mt-0.5 truncate">
                              {tx(m.dateLabel)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Team-to-Coin-Face Selector */}
                  {selectedMatch && (
                    <div className="pt-3 border-t border-purple-500/20 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-purple-200/90">
                          {t('কোন দল কোন চিহ্ন সিলেক্ট করেছে?', 'Which team chose which side?')}
                        </span>
                        <button
                          type="button"
                          disabled={isFlipping}
                          onClick={() => setRacketHolder((h) => (h === 'A' ? 'B' : 'A'))}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer min-h-[32px] px-2 rounded-lg hover:bg-amber-500/10"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          {t('অদলবদল', 'Swap')}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="rounded-xl border border-amber-400/40 bg-[#0B0714] p-3 space-y-1.5">
                          <div className="text-[11px] font-bold text-amber-300">
                            {t('ব্যাডমিন্টন ব্যাট (Racket)', 'Badminton Racket')}
                          </div>
                          <div className="text-sm font-bold text-white truncate">
                            {tx(activeAssignment.racketTeam)}
                          </div>
                          <div className="grid grid-cols-2 gap-1 pt-1">
                            <button
                              type="button"
                              disabled={isFlipping}
                              onClick={() => setRacketHolder('A')}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                                racketHolder === 'A'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-[#140D24] text-purple-200/80 hover:text-white'
                              }`}
                            >
                              {tx(selectedMatch.teamA.captainName)}
                            </button>
                            <button
                              type="button"
                              disabled={isFlipping}
                              onClick={() => setRacketHolder('B')}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                                racketHolder === 'B'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-[#140D24] text-purple-200/80 hover:text-white'
                              }`}
                            >
                              {tx(selectedMatch.teamB.captainName)}
                            </button>
                          </div>
                        </div>

                        <div className="rounded-xl border border-purple-400/35 bg-[#0B0714] p-3 space-y-1.5">
                          <div className="text-[11px] font-bold text-purple-100">
                            {t('কর্ক (Shuttlecock)', 'Shuttlecock')}
                          </div>
                          <div className="text-sm font-bold text-white truncate">
                            {tx(activeAssignment.shuttleTeam)}
                          </div>
                          <div className="grid grid-cols-2 gap-1 pt-1">
                            <button
                              type="button"
                              disabled={isFlipping}
                              onClick={() => setRacketHolder('B')}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                                racketHolder === 'B'
                                  ? 'bg-slate-200 text-slate-950'
                                  : 'bg-[#140D24] text-purple-200/80 hover:text-white'
                              }`}
                            >
                              {tx(selectedMatch.teamA.captainName)}
                            </button>
                            <button
                              type="button"
                              disabled={isFlipping}
                              onClick={() => setRacketHolder('A')}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                                racketHolder === 'A'
                                  ? 'bg-slate-200 text-slate-950'
                                  : 'bg-[#140D24] text-purple-200/80 hover:text-white'
                              }`}
                            >
                              {tx(selectedMatch.teamB.captainName)}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            /* Custom / Out-of-schedule Toss Form */
            <div className="court-panel rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-purple-500/20">
                <div>
                  <h2 className="text-base font-bold text-white">
                    {t('কাস্টম টস — চিহ্ন ও প্লেয়ারের নাম', 'Custom Toss — Assign Players')}
                  </h2>
                  <p className="text-xs text-purple-300/75 mt-0.5">
                    {t(
                      'ব্যাট ও কর্ক চিহ্নের বিপরীতে প্লেয়ার বা টিমের নাম লিখুন।',
                      'Enter player or team names for Racket and Shuttlecock.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isFlipping}
                  onClick={() => {
                    setCustomRacketName(customShuttleName);
                    setCustomShuttleName(customRacketName);
                  }}
                  title={t('অদলবদল করুন', 'Swap names')}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-500/35 px-2.5 py-1.5 text-xs font-medium text-purple-200 hover:bg-purple-500/15 cursor-pointer min-h-[38px]"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t('অদলবদল', 'Swap')}</span>
                </button>
              </div>

              <datalist id="toss-player-suggestions">
                {playerSuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>

              <div className="space-y-3">
                <label className="block rounded-xl border border-amber-400/40 bg-[#0B0714] p-3.5 space-y-2">
                  <span className="flex items-center justify-between text-xs font-bold text-amber-300">
                    <span>{t('ব্যাডমিন্টন ব্যাট (Racket) পক্ষ', 'Badminton Racket Side')}</span>
                    <span className="text-[11px] font-normal text-amber-200/70">
                      {t('গোল্ড ফেস', 'Gold Face')}
                    </span>
                  </span>
                  <input
                    type="text"
                    list="toss-player-suggestions"
                    disabled={isFlipping}
                    value={customRacketName}
                    onChange={(e) => {
                      setCustomRacketName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={t('ব্যাট সিলেক্ট করা প্লেয়ার / টিমের নাম...', 'Player or team choosing Racket...')}
                    className="w-full rounded-xl bg-[#160F26] border border-purple-400/35 px-3.5 py-2.5 text-sm text-white placeholder:text-purple-300/45 focus:outline-none focus:border-amber-400"
                  />
                </label>

                <label className="block rounded-xl border border-purple-400/35 bg-[#0B0714] p-3.5 space-y-2">
                  <span className="flex items-center justify-between text-xs font-bold text-purple-100">
                    <span>{t('কর্ক (Shuttlecock) পক্ষ', 'Shuttlecock Side')}</span>
                    <span className="text-[11px] font-normal text-purple-300/75">
                      {t('সিলভার ফেস', 'Silver Face')}
                    </span>
                  </span>
                  <input
                    type="text"
                    list="toss-player-suggestions"
                    disabled={isFlipping}
                    value={customShuttleName}
                    onChange={(e) => {
                      setCustomShuttleName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={t('কর্ক সিলেক্ট করা প্লেয়ার / টিমের নাম...', 'Player or team choosing Shuttlecock...')}
                    className="w-full rounded-xl bg-[#160F26] border border-purple-400/35 px-3.5 py-2.5 text-sm text-white placeholder:text-purple-300/45 focus:outline-none focus:border-slate-300"
                  />
                </label>
              </div>
            </div>
          )}

          {formError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-4 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}

          {/* Recent Tosses Log */}
          {history.length > 0 && (
            <div className="court-panel-subtle rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-purple-200/90">
                  {t('সাম্প্রতিক টস ফলাফল', 'Recent Toss History')}
                </span>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-300/80 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  {t('মুছুন', 'Clear')}
                </button>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#0B0714] border border-purple-500/20 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-emerald-300 truncate">
                        {tx(item.winnerName)}
                      </div>
                      <div className="text-[11px] text-purple-300/70 truncate">
                        {tx(item.matchTitle)} ·{' '}
                        {item.resultSide === 'racket'
                          ? t('ব্যাট (Racket)', 'Racket')
                          : t('কর্ক (Shuttle)', 'Shuttlecock')}
                        {item.decision &&
                          ` · ${
                            item.decision === 'serve'
                              ? t('সার্ভ', 'Serve')
                              : t('সাইড', 'Court Side')
                          }`}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[10px] text-purple-300/60 shrink-0">
                      {formatTime(item.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Ultra-High-Quality 3D Coin Toss Arena */}
        <div className="lg:col-span-7">
          <div className="court-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden flex flex-col items-center justify-between min-h-[540px] sm:min-h-[600px]">
            {/* Ambient Stage Lighting */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(250, 204, 21, 0.14), transparent 46%), radial-gradient(circle at 50% 88%, rgba(168, 85, 247, 0.16), transparent 55%)',
              }}
            />

            {/* Top Matchup Summary Bar */}
            <div className="relative z-10 w-full grid grid-cols-[1fr_auto_1fr] items-center gap-3 pb-4 border-b border-purple-500/20">
              <div
                className={`rounded-xl border px-3 py-2.5 text-right min-w-0 transition-colors ${
                  lastResult?.resultSide === 'racket'
                    ? 'bg-amber-500/15 border-amber-400/70'
                    : 'bg-[#0B0714] border-amber-400/30'
                }`}
              >
                <div className="text-[11px] font-bold text-amber-300">
                  {t('ব্যাডমিন্টন ব্যাট', 'Racket')}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {tx(activeAssignment.racketTeam)}
                </div>
              </div>

              <div className="text-xs font-bold text-purple-300/75 px-1">VS</div>

              <div
                className={`rounded-xl border px-3 py-2.5 text-left min-w-0 transition-colors ${
                  lastResult?.resultSide === 'shuttle'
                    ? 'bg-purple-500/20 border-purple-300/70'
                    : 'bg-[#0B0714] border-purple-400/30'
                }`}
              >
                <div className="text-[11px] font-bold text-purple-100">
                  {t('কর্ক', 'Shuttlecock')}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {tx(activeAssignment.shuttleTeam)}
                </div>
              </div>
            </div>

            {/* Center 3D Perspective Stage */}
            <div className="relative z-10 flex-1 w-full flex flex-col items-center justify-center py-10 sm:py-12">
              {/* Spotlight Glow Halo */}
              <div
                className={`pointer-events-none absolute w-72 h-72 rounded-full blur-3xl transition-opacity duration-500 ${
                  isFlipping ? 'opacity-65' : lastResult ? 'opacity-55' : 'opacity-25'
                }`}
                style={{
                  background:
                    outcomeSide === 'racket'
                      ? 'radial-gradient(circle, rgba(250,204,21,0.35), transparent 70%)'
                      : 'radial-gradient(circle, rgba(226,232,240,0.32), transparent 70%)',
                }}
              />

              {/* 3D Perspective Container */}
              <div
                className="relative flex flex-col items-center justify-center"
                style={{ perspective: '1400px' }}
              >
                <div
                  ref={coinMoverRef}
                  onClick={handleToss}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToss();
                    }
                  }}
                  aria-label={t('কয়েন টস করতে ক্লিক করুন', 'Click coin to toss')}
                  className="relative w-52 h-52 sm:w-64 sm:h-64 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-full"
                  style={{
                    transformStyle: 'preserve-3d',
                    willChange: 'transform',
                  }}
                >
                  <div
                    ref={coinRotatorRef}
                    className="relative w-full h-full"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: 'rotateY(0deg) rotateX(0deg) rotateZ(0deg)',
                      willChange: 'transform',
                    }}
                  >
                    {/* Volumetric Metallic Coin Rim Thickness Plates */}
                    {rimDepthLayers.map((z) => (
                      <div
                        key={z}
                        className="absolute inset-0 rounded-full pointer-events-none"
                        style={{
                          transform: `translateZ(${z}px)`,
                          background:
                            z % 2 === 0
                              ? 'linear-gradient(135deg, #D97706 0%, #92400E 50%, #FDE047 100%)'
                              : 'linear-gradient(135deg, #78350F 0%, #B45309 50%, #451A03 100%)',
                          boxShadow:
                            z === 0 ? 'inset 0 0 0 2px rgba(254, 240, 138, 0.35)' : undefined,
                        }}
                      />
                    ))}

                    {/* Front Face: Badminton Racket */}
                    <div
                      className="absolute inset-0 rounded-full overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.65)]"
                      style={{
                        transform: 'rotateY(0deg) translateZ(6px)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <RacketFaceArtwork bottomLabel={t('ব্যাডমিন্টন ব্যাট', 'GOLD MEDALLION')} />
                      <div
                        ref={coinGlintRef}
                        className="pointer-events-none absolute inset-[-35%] w-[45%] bg-gradient-to-r from-transparent via-white/35 to-transparent"
                        style={{ transform: 'translateX(-15%) rotate(22deg)', opacity: 0.18 }}
                      />
                    </div>

                    {/* Back Face: Shuttlecock */}
                    <div
                      className="absolute inset-0 rounded-full overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.65)]"
                      style={{
                        transform: 'rotateY(180deg) translateZ(6px)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <ShuttleFaceArtwork bottomLabel={t('কর্ক', 'SILVER MEDALLION')} />
                      <div
                        className="pointer-events-none absolute inset-[-35%] w-[45%] bg-gradient-to-r from-transparent via-white/30 to-transparent"
                        style={{ transform: 'translateX(20%) rotate(22deg)', opacity: 0.2 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Dynamic Ground Shadow */}
                <div
                  ref={shadowRef}
                  className="mt-7 w-40 sm:w-48 h-5 rounded-full blur-md pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0) 72%)',
                    opacity: 0.68,
                    willChange: 'transform, opacity',
                  }}
                />
              </div>

              {/* Manual Preview Flip Helpers (only when idle so user can inspect both coin faces!) */}
              {!isFlipping && (
                <div className="mt-4 flex items-center gap-3 text-xs text-purple-300/75">
                  <button
                    type="button"
                    onClick={() => {
                      setOutcomeSide('racket');
                      applyIdleCoinPose('racket');
                    }}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      outcomeSide === 'racket'
                        ? 'text-amber-300 font-semibold bg-amber-500/10'
                        : 'hover:text-white'
                    }`}
                  >
                    {t('ব্যাট পাশ দেখুন', 'Preview Racket')}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOutcomeSide('shuttle');
                      applyIdleCoinPose('shuttle');
                    }}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      outcomeSide === 'shuttle'
                        ? 'text-purple-100 font-semibold bg-purple-500/20'
                        : 'hover:text-white'
                    }`}
                  >
                    {t('কর্ক পাশ দেখুন', 'Preview Shuttlecock')}
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Outcome Reveal & Primary Toss Trigger */}
            <div className="relative z-10 w-full space-y-4">
              {lastResult && !isFlipping && (
                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/45 p-4 sm:p-5 space-y-3 animate-slot-pop">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                        <Trophy className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-emerald-200/85 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {t('টস ফলাফল:', 'Toss Outcome:')}{' '}
                            {lastResult.resultSide === 'racket'
                              ? t('ব্যাডমিন্টন ব্যাট (Racket)', 'Badminton Racket')
                              : t('কর্ক (Shuttlecock)', 'Shuttlecock')}
                          </span>
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-white truncate">
                          {t('টস বিজয়ী:', 'Toss Winner:')}{' '}
                          <span className="text-emerald-300">{tx(lastResult.winnerName)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Courtside Choice Note */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-500/20 text-xs">
                    <span className="text-emerald-100/80">
                      {lastResult.decision
                        ? lastResult.decision === 'serve'
                          ? t(
                              `${lastResult.winnerName} প্রথমে সার্ভ করার সিদ্ধান্ত নিয়েছে।`,
                              `${tx(lastResult.winnerName)} chose to Serve first.`
                            )
                          : t(
                              `${lastResult.winnerName} পছন্দের কোর্ট সাইড বেছে নিয়েছে।`,
                              `${tx(lastResult.winnerName)} chose Court Side.`
                            )
                        : t(
                            'টস বিজয়ী সার্ভ অথবা কোর্ট সাইড বেছে নিতে পারবে:',
                            'Winner chooses Serve or Court Side:'
                          )}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSetDecision('serve')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer min-h-[34px] transition-colors ${
                          lastResult.decision === 'serve'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/20'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {lastResult.decision === 'serve' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {t('সার্ভ', 'Serve')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetDecision('side')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer min-h-[34px] transition-colors ${
                          lastResult.decision === 'side'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/20'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {lastResult.decision === 'side' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {t('সাইড', 'Court Side')}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  disabled={isFlipping || (tossMode === 'scheduled' && !selectedMatch)}
                  onClick={handleToss}
                  className="w-full flex-1 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed px-6 py-4 text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 cursor-pointer min-h-[54px] transition-transform active:scale-[0.99]"
                >
                  <Coins className="w-5 h-5" />
                  <span>
                    {isFlipping
                      ? t('কয়েন ঘুরছে...', 'Flipping Coin...')
                      : lastResult
                      ? t('পুনরায় টস করুন', 'Toss Again')
                      : t('টস করুন', 'Toss Coin')}
                  </span>
                </button>

                {lastResult && !isFlipping && (
                  <button
                    type="button"
                    onClick={() => setLastResult(null)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-2xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-4 text-sm font-medium text-purple-100 cursor-pointer min-h-[54px]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{t('রিসেট', 'Reset')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
