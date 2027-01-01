import React, { useMemo, useState } from 'react';
import { Archive, Ban, Check, Clock, Crown, Download, Eye, IdCard, Medal, RotateCcw, Trophy } from 'lucide-react';
import { createDefaultKnockout } from '../data/seed';
import type {
  GameSetScore,
  Group,
  KnockoutFormat,
  KnockoutMatch,
  KnockoutSlotKey,
  KnockoutState,
  Match,
  MatchFormat,
  Team,
  TournamentSettings,
} from '../types';
import type { LegacyPlayer, PredictionChoice } from '../types/legacy';
import type { MatchPredictionSummary } from '../hooks/useMatchPredictions';
import { toPredictionMatchKey } from '../utils/imageTransform';
import {
  generateChampionJourneyPoster,
  generateDayMatchesPoster,
  generateKnockoutPoster,
  generateSingleMatchPoster,
  type ChampionJourneyStep,
  type GeneratedPoster,
} from '../utils/exportImage';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import {
  computeGroupStandings,
  formatIsoToDateLabel,
  formatSetsSummary,
  getTodayIso,
  getTomorrowIso,
  parseDateLabelToIso,
} from '../utils/tournament';
import { VsShield } from './BadmintonArt';
import { MatchDetailModal } from './MatchDetailModal';
import { MatchPredictionStrip } from './MatchPredictionStrip';
import { PlayerNameLink } from './PlayerNameLink';
import { ScoreModal } from './ScoreModal';

interface KnockoutPredictionsProp {
  busyKey: string | null;
  getSummary: (matchId: string) => MatchPredictionSummary;
  castVote: (matchId: string, choice: PredictionChoice) => Promise<{ ok: boolean; error?: string }>;
}

interface KnockoutViewProps {
  isAdmin: boolean;
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  knockout: KnockoutState;
  legacyPlayers?: LegacyPlayer[];
  predictions?: KnockoutPredictionsProp;
  isApprovedPlayer?: boolean;
  onRequirePlayerAuth?: () => void;
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onOpenLinkIds?: () => void;
  autoSavedNotice?: string | null;
  onSetFormat: (format: KnockoutFormat) => void;
  onSetGroups: (group1Id: string, group2Id: string) => void;
  onSetThirdPlaceEnabled: (enabled: boolean) => void;
  onCancelThirdPlace?: (cancelled: boolean) => void;
  onArchiveAndClearLive?: () => Promise<void>;
  archivingLive?: boolean;
  onUpdateSlot: (slot: KnockoutSlotKey, patch: Partial<KnockoutMatch>) => void;
  onSaveScore: (
    slot: KnockoutSlotKey,
    scoreA: number,
    scoreB: number,
    deuceRule: boolean,
    sets?: GameSetScore[],
    completed?: boolean
  ) => void;
  onClearScore: (slot: KnockoutSlotKey) => void;
  onResetScores: () => void;
  onChangeMatchFormat?: (format: MatchFormat) => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

const FORMAT_OPTIONS: Array<{
  id: KnockoutFormat;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
}> = [
  {
    id: 'champion_vs_champion',
    labelBn: 'চ্যাম্পিয়ন vs চ্যাম্পিয়ন',
    labelEn: 'Champion vs Champion',
    descBn: 'সেমি ১: গ্রুপ ১ চ্যাম্পিয়ন vs গ্রুপ ২ চ্যাম্পিয়ন · সেমি ২: গ্রুপ ১ রানার্স আপ vs গ্রুপ ২ রানার্স আপ',
    descEn: 'SF1: Group 1 Champion vs Group 2 Champion · SF2: Group 1 Runner-up vs Group 2 Runner-up',
  },
  {
    id: 'cross',
    labelBn: 'ক্রস ফরম্যাট (১ম vs ২য়)',
    labelEn: 'Cross Format (1st vs 2nd)',
    descBn: 'সেমি ১: গ্রুপ ১ চ্যাম্পিয়ন vs গ্রুপ ২ রানার্স আপ · সেমি ২: গ্রুপ ২ চ্যাম্পিয়ন vs গ্রুপ ১ রানার্স আপ',
    descEn: 'SF1: Group 1 Champion vs Group 2 Runner-up · SF2: Group 2 Champion vs Group 1 Runner-up',
  },
  {
    id: 'custom',
    labelBn: 'কাস্টম ফরম্যাট',
    labelEn: 'Custom Format',
    descBn: 'সেমিফাইনাল ও ফাইনালের প্রতিটি দল নিজের পছন্দমতো নির্বাচন করুন।',
    descEn: 'Manually choose each team for the semifinals and final.',
  },
];

export const KnockoutView: React.FC<KnockoutViewProps> = ({
  isAdmin,
  settings,
  groups,
  teams,
  matches,
  knockout,
  legacyPlayers = [],
  predictions,
  isApprovedPlayer = false,
  onRequirePlayerAuth,
  onSelectPlayer,
  onOpenLinkIds,
  autoSavedNotice,
  onSetFormat,
  onSetGroups,
  onSetThirdPlaceEnabled,
  onCancelThirdPlace,
  onArchiveAndClearLive,
  archivingLive = false,
  onUpdateSlot,
  onSaveScore,
  onClearScore,
  onResetScores,
  onChangeMatchFormat,
  onPreviewPoster,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const isEn = lang === 'en';
  const [activeSlot, setActiveSlot] = useState<KnockoutSlotKey | null>(null);
  const [viewingSlot, setViewingSlot] = useState<KnockoutSlotKey | null>(null);
  const [editingTimeSlot, setEditingTimeSlot] = useState<KnockoutSlotKey | null>(null);
  const [draftSlotTime, setDraftSlotTime] = useState('');
  const [draftSlotDate, setDraftSlotDate] = useState('');
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const currentMatchFormat: MatchFormat = settings.matchFormat === 'triple' ? 'triple' : 'single';

  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const g1 = sortedGroups.find((g) => g.id === knockout.group1Id) ?? sortedGroups[0] ?? null;
  const g2 =
    sortedGroups.find((g) => g.id === knockout.group2Id && g.id !== g1?.id) ??
    sortedGroups.find((g) => g.id !== g1?.id) ??
    null;

  const g1Standings = useMemo(
    () => (g1 ? computeGroupStandings(g1, teams, matches) : []),
    [g1, teams, matches]
  );
  const g2Standings = useMemo(
    () => (g2 ? computeGroupStandings(g2, teams, matches) : []),
    [g2, teams, matches]
  );

  // Group-stage completion gate: do NOT show teams in automatic Knockout until group matches finish
  const getGroupProgress = (groupId: string | null) => {
    if (!groupId) return { total: 0, completed: 0, complete: false };
    const grpMatches = matches.filter((m) => m.groupId === groupId);
    const done = grpMatches.filter((m) => m.completed).length;
    return {
      total: grpMatches.length,
      completed: done,
      complete: grpMatches.length > 0 && done === grpMatches.length,
    };
  };

  const g1Progress = getGroupProgress(g1?.id ?? null);
  const g2Progress = getGroupProgress(g2?.id ?? null);
  const groupsLocked =
    knockout.format !== 'custom' && (!g1Progress.complete || !g2Progress.complete);

  const g1Champ = g1Progress.complete ? g1Standings[0]?.team ?? null : null;
  const g1Runner = g1Progress.complete ? g1Standings[1]?.team ?? null : null;
  const g2Champ = g2Progress.complete ? g2Standings[0]?.team ?? null : null;
  const g2Runner = g2Progress.complete ? g2Standings[1]?.team ?? null : null;

  const resolveSf = (slot: 'sf1' | 'sf2') => {
    const data = knockout[slot];
    const g1Label = g1?.name ?? t('গ্রুপ ১', 'Group 1');
    const g2Label = g2?.name ?? t('গ্রুপ ২', 'Group 2');
    const champWord = t('চ্যাম্পিয়ন', 'Champion');
    const runnerWord = t('রানার্স আপ', 'Runner-up');
    if (knockout.format === 'custom') {
      return {
        a: data.customTeamAId ? teamMap.get(data.customTeamAId) ?? null : null,
        b: data.customTeamBId ? teamMap.get(data.customTeamBId) ?? null : null,
        labelA: t('দল নির্বাচন করুন', 'Select Team'),
        labelB: t('দল নির্বাচন করুন', 'Select Team'),
      };
    }

    if (knockout.format === 'cross') {
      if (slot === 'sf1') {
        return {
          a: g1Champ,
          b: g2Runner,
          labelA: `${g1Label} ${champWord}`,
          labelB: `${g2Label} ${runnerWord}`,
        };
      }
      return {
        a: g2Champ,
        b: g1Runner,
        labelA: `${g2Label} ${champWord}`,
        labelB: `${g1Label} ${runnerWord}`,
      };
    }

    if (slot === 'sf1') {
      return {
        a: g1Champ,
        b: g2Champ,
        labelA: `${g1Label} ${champWord}`,
        labelB: `${g2Label} ${champWord}`,
      };
    }
    return {
      a: g1Runner,
      b: g2Runner,
      labelA: `${g1Label} ${runnerWord}`,
      labelB: `${g2Label} ${runnerWord}`,
    };
  };

  const sf1Resolved = resolveSf('sf1');
  const sf2Resolved = resolveSf('sf2');

  const getWinner = (slotData: KnockoutMatch, a: Team | null, b: Team | null): Team | null => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    if (slotData.scoreA > slotData.scoreB) return a;
    if (slotData.scoreB > slotData.scoreA) return b;
    return null;
  };

  const getLoser = (slotData: KnockoutMatch, a: Team | null, b: Team | null): Team | null => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    if (slotData.scoreA > slotData.scoreB) return b;
    if (slotData.scoreB > slotData.scoreA) return a;
    return null;
  };

  const thirdPlaceEnabled = knockout.enableThirdPlace !== false;
  const thirdPlaceData = knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!;

  const sf1Winner = getWinner(knockout.sf1, sf1Resolved.a, sf1Resolved.b);
  const sf2Winner = getWinner(knockout.sf2, sf2Resolved.a, sf2Resolved.b);
  const sf1Loser = getLoser(knockout.sf1, sf1Resolved.a, sf1Resolved.b);
  const sf2Loser = getLoser(knockout.sf2, sf2Resolved.a, sf2Resolved.b);

  const thirdPlaceResolved =
    knockout.format === 'custom'
      ? {
          a: thirdPlaceData.customTeamAId
            ? teamMap.get(thirdPlaceData.customTeamAId) ?? sf1Loser
            : sf1Loser,
          b: thirdPlaceData.customTeamBId
            ? teamMap.get(thirdPlaceData.customTeamBId) ?? sf2Loser
            : sf2Loser,
        }
      : { a: sf1Loser, b: sf2Loser };

  const thirdPlaceWinner = thirdPlaceEnabled
    ? getWinner(thirdPlaceData, thirdPlaceResolved.a, thirdPlaceResolved.b)
    : null;

  const finalResolved =
    knockout.format === 'custom'
      ? {
          a: knockout.final.customTeamAId ? teamMap.get(knockout.final.customTeamAId) ?? sf1Winner : sf1Winner,
          b: knockout.final.customTeamBId ? teamMap.get(knockout.final.customTeamBId) ?? sf2Winner : sf2Winner,
        }
      : { a: sf1Winner, b: sf2Winner };

  const champion = getWinner(knockout.final, finalResolved.a, finalResolved.b);
  const runnerUp =
    champion && finalResolved.a && finalResolved.b
      ? champion.id === finalResolved.a.id
        ? finalResolved.b
        : finalResolved.a
      : null;

  // Build Champion's complete Tournament Journey (Group Stage + SF + Final)
  const championJourney = useMemo(() => {
    if (!champion) return null;
    const champGroup = groups.find((g) => g.id === champion.groupId) ?? null;
    const champStandings = champGroup ? computeGroupStandings(champGroup, teams, matches) : [];
    const groupRow = champStandings.find((r) => r.team.id === champion.id) ?? null;

    const steps: ChampionJourneyStep[] = [];
    // Group stage matches
    const champGroupMatches = matches
      .filter((m) => m.completed && (m.teamAId === champion.id || m.teamBId === champion.id))
      .sort((a, b) => a.matchNumber - b.matchNumber);

    let totalPointDiff = 0;
    for (const m of champGroupMatches) {
      const isA = m.teamAId === champion.id;
      const opp = teamMap.get(isA ? m.teamBId : m.teamAId);
      const champScore = (isA ? m.scoreA : m.scoreB) ?? 0;
      const oppScore = (isA ? m.scoreB : m.scoreA) ?? 0;
      const orientedSets =
        Array.isArray(m.sets) && m.sets.length >= 2
          ? m.sets.map((g) => (isA ? { a: g.a, b: g.b } : { a: g.b, b: g.a }))
          : undefined;
      const stepRallyDiff = orientedSets
        ? orientedSets.reduce((s, g) => s + (g.a - g.b), 0)
        : champScore - oppScore;
      totalPointDiff += stepRallyDiff;
      steps.push({
        stageLabel: `${champGroup?.name ?? t('গ্রুপ পর্ব', 'Group Stage')} · Match ${m.matchNumber}`,
        opponentName: opp ? `${opp.captainName} ${t('ও', '&')} ${opp.playerName}` : t('প্রতিপক্ষ', 'Opponent'),
        championScore: champScore,
        opponentScore: oppScore,
        rallyDiff: stepRallyDiff,
        sets: orientedSets,
        won: champScore > oppScore,
        dateLabel: m.dateLabel,
      });
    }

    // Semifinal match
    const sfMatches: Array<{ label: string; data: KnockoutMatch; a: Team | null; b: Team | null }> = [
      { label: t('সেমিফাইনাল – ১', 'Semifinal 1'), data: knockout.sf1, a: sf1Resolved.a, b: sf1Resolved.b },
      { label: t('সেমিফাইনাল – ২', 'Semifinal 2'), data: knockout.sf2, a: sf2Resolved.a, b: sf2Resolved.b },
    ];
    for (const sf of sfMatches) {
      if (sf.data.completed && sf.a && sf.b && (sf.a.id === champion.id || sf.b.id === champion.id)) {
        const isA = sf.a.id === champion.id;
        const opp = isA ? sf.b : sf.a;
        const champScore = (isA ? sf.data.scoreA : sf.data.scoreB) ?? 0;
        const oppScore = (isA ? sf.data.scoreB : sf.data.scoreA) ?? 0;
        const orientedSets =
          Array.isArray(sf.data.sets) && sf.data.sets.length >= 2
            ? sf.data.sets.map((g) => (isA ? { a: g.a, b: g.b } : { a: g.b, b: g.a }))
            : undefined;
        const stepRallyDiff = orientedSets
          ? orientedSets.reduce((s, g) => s + (g.a - g.b), 0)
          : champScore - oppScore;
        totalPointDiff += stepRallyDiff;
        steps.push({
          stageLabel: sf.label,
          opponentName: `${opp.captainName} ${t('ও', '&')} ${opp.playerName}`,
          championScore: champScore,
          opponentScore: oppScore,
          rallyDiff: stepRallyDiff,
          sets: orientedSets,
          won: champScore > oppScore,
          dateLabel: sf.data.dateLabel,
        });
      }
    }

    // Final match
    if (
      knockout.final.completed &&
      finalResolved.a &&
      finalResolved.b &&
      (finalResolved.a.id === champion.id || finalResolved.b.id === champion.id)
    ) {
      const isA = finalResolved.a.id === champion.id;
      const opp = isA ? finalResolved.b : finalResolved.a;
      const champScore = (isA ? knockout.final.scoreA : knockout.final.scoreB) ?? 0;
      const oppScore = (isA ? knockout.final.scoreB : knockout.final.scoreA) ?? 0;
      const orientedSets =
        Array.isArray(knockout.final.sets) && knockout.final.sets.length >= 2
          ? knockout.final.sets.map((g) => (isA ? { a: g.a, b: g.b } : { a: g.b, b: g.a }))
          : undefined;
      const stepRallyDiff = orientedSets
        ? orientedSets.reduce((s, g) => s + (g.a - g.b), 0)
        : champScore - oppScore;
      totalPointDiff += stepRallyDiff;
      steps.push({
        stageLabel: t('ফাইনাল (GRAND FINAL)', 'Grand Final'),
        opponentName: `${opp.captainName} ${t('ও', '&')} ${opp.playerName}`,
        championScore: champScore,
        opponentScore: oppScore,
        rallyDiff: stepRallyDiff,
        sets: orientedSets,
        won: champScore > oppScore,
        dateLabel: knockout.final.dateLabel,
      });
    }

    const totalPlayed = steps.length;
    const totalWon = steps.filter((s) => s.won).length;
    const totalLost = totalPlayed - totalWon;

    return {
      champion,
      runnerUp,
      groupName: champGroup?.name ?? t('গ্রুপ পর্ব', 'Group Stage'),
      groupRank: groupRow?.rank ?? 1,
      totalPlayed,
      totalWon,
      totalLost,
      totalPointDiff,
      steps,
    };
  }, [champion, runnerUp, groups, teams, matches, teamMap, knockout, sf1Resolved, sf2Resolved, finalResolved, t]);

  const activeData = activeSlot
    ? activeSlot === 'thirdPlace'
      ? thirdPlaceData
      : knockout[activeSlot]
    : null;
  const activeTeams =
    activeSlot === 'sf1'
      ? sf1Resolved
      : activeSlot === 'sf2'
      ? sf2Resolved
      : activeSlot === 'thirdPlace'
      ? thirdPlaceResolved
      : activeSlot === 'final'
      ? finalResolved
      : null;

  const viewingData = viewingSlot
    ? viewingSlot === 'thirdPlace'
      ? thirdPlaceData
      : knockout[viewingSlot]
    : null;
  const viewingTeams =
    viewingSlot === 'sf1'
      ? sf1Resolved
      : viewingSlot === 'sf2'
      ? sf2Resolved
      : viewingSlot === 'thirdPlace'
      ? thirdPlaceResolved
      : viewingSlot === 'final'
      ? finalResolved
      : null;

  const handleDownloadJourney = async () => {
    if (!championJourney) return;
    setExportingKey('journey');
    try {
      const poster = await generateChampionJourneyPoster(settings, championJourney, lang);
      onPreviewPoster(poster);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadBracket = async () => {
    setExportingKey('bracket');
    try {
      const poster = await generateKnockoutPoster(
        settings,
        knockout,
        sf1Resolved,
        sf2Resolved,
        finalResolved,
        champion,
        lang
      );
      onPreviewPoster(poster);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadSemisDay = async () => {
    setExportingKey('semis');
    try {
      const poster = await generateDayMatchesPoster(
        settings,
        {
          stageType: isEn ? 'Semifinal' : 'সেমিফাইনাল',
          dayLabel: t('সেমিফাইনাল পর্ব', 'Semifinals Stage'),
          dateLabel: knockout.sf1.dateLabel || 'Semifinals Day',
          rows: [
            {
              label: t('সেমিফাইনাল ১', 'Semifinal 1'),
              subLabel: knockout.sf1.timeLabel,
              teamA: sf1Resolved.a,
              teamB: sf1Resolved.b,
              fallbackA: sf1Resolved.labelA,
              fallbackB: sf1Resolved.labelB,
              scoreA: knockout.sf1.scoreA,
              scoreB: knockout.sf1.scoreB,
              sets: knockout.sf1.sets,
              completed: knockout.sf1.completed,
            },
            {
              label: t('সেমিফাইনাল ২', 'Semifinal 2'),
              subLabel: knockout.sf2.timeLabel,
              teamA: sf2Resolved.a,
              teamB: sf2Resolved.b,
              fallbackA: sf2Resolved.labelA,
              fallbackB: sf2Resolved.labelB,
              scoreA: knockout.sf2.scoreA,
              scoreB: knockout.sf2.scoreB,
              sets: knockout.sf2.sets,
              completed: knockout.sf2.completed,
            },
          ],
        },
        lang
      );
      onPreviewPoster(poster);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadFinalDay = async () => {
    setExportingKey('finalday');
    try {
      const rows = [
        ...(thirdPlaceEnabled
          ? [
              {
                label: t('৩য় স্থান নির্ধারণী', '3rd Place Match'),
                subLabel: thirdPlaceData.timeLabel,
                teamA: thirdPlaceResolved.a,
                teamB: thirdPlaceResolved.b,
                fallbackA: t('সেমিফাইনাল ১ পরাজিত', 'SF1 Loser'),
                fallbackB: t('সেমিফাইনাল ২ পরাজিত', 'SF2 Loser'),
                scoreA: thirdPlaceData.scoreA,
                scoreB: thirdPlaceData.scoreB,
                sets: thirdPlaceData.sets,
                completed: thirdPlaceData.completed,
              },
            ]
          : []),
        {
          label: t('ফাইনাল', 'Final'),
          subLabel: knockout.final.timeLabel,
          teamA: finalResolved.a,
          teamB: finalResolved.b,
          fallbackA: t('সেমিফাইনাল ১ বিজয়ী', 'SF1 Winner'),
          fallbackB: t('সেমিফাইনাল ২ বিজয়ী', 'SF2 Winner'),
          scoreA: knockout.final.scoreA,
          scoreB: knockout.final.scoreB,
          sets: knockout.final.sets,
          completed: knockout.final.completed,
        },
      ];
      const poster = await generateDayMatchesPoster(
        settings,
        {
          stageType: isEn ? 'Final' : 'ফাইনাল',
          dayLabel: thirdPlaceEnabled
            ? t('৩য় স্থান ও গ্র্যান্ড ফাইনাল', '3rd Place & Grand Final')
            : t('গ্র্যান্ড ফাইনাল', 'Grand Final'),
          dateLabel: knockout.final.dateLabel || thirdPlaceData.dateLabel || 'Final Day',
          rows,
        },
        lang
      );
      onPreviewPoster(poster);
    } finally {
      setExportingKey(null);
    }
  };

  const renderSlotCard = (
    slot: KnockoutSlotKey,
    title: string,
    teamA: Team | null,
    teamB: Team | null,
    labelA: string,
    labelB: string,
    isFinal = false
  ) => {
    const isThirdPlace = slot === 'thirdPlace';
    const data = isThirdPlace ? thirdPlaceData : knockout[slot];
    const isCancelled = Boolean(isThirdPlace && data.cancelled);
    const aWon = data.completed && data.scoreA !== null && data.scoreB !== null && data.scoreA > data.scoreB;
    const bWon = data.completed && data.scoreA !== null && data.scoreB !== null && data.scoreB > data.scoreA;
    const isInProgress =
      !data.completed &&
      !isCancelled &&
      Array.isArray(data.sets) &&
      data.sets.length >= 1 &&
      data.scoreA !== null &&
      data.scoreB !== null;
    const isEditingTime = editingTimeSlot === slot;
    const ready = Boolean(teamA && teamB);

    return (
      <div
        className={`court-panel rounded-2xl p-5 space-y-4 ${
          isFinal
            ? 'border-amber-300/45 bg-gradient-to-b from-purple-900/35 to-[#0B0714]'
            : isCancelled
            ? 'border-rose-400/35 bg-gradient-to-b from-rose-950/25 to-[#0B0714] opacity-90'
            : isThirdPlace
            ? 'border-orange-400/40 bg-gradient-to-b from-orange-950/35 to-[#0B0714]'
            : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-500/20">
          <div>
            <h3
              className={`text-lg font-bold flex flex-wrap items-center gap-2 ${
                isFinal
                  ? 'text-amber-200'
                  : isCancelled
                  ? 'text-rose-200'
                  : isThirdPlace
                  ? 'text-orange-200'
                  : 'text-white'
              }`}
            >
              {isCancelled ? (
                <Ban className="w-4 h-4 text-rose-300 shrink-0" />
              ) : isThirdPlace ? (
                <Medal className="w-4 h-4 text-orange-300 shrink-0" />
              ) : null}
              <span>{title}</span>
              {isCancelled && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 border border-rose-400/40 text-rose-200">
                  {t('ক্যান্সেল', 'Cancelled')}
                </span>
              )}
            </h3>
            <p className="text-xs text-purple-300/70 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>{tx(data.dateLabel) || t('তারিখ নির্ধারিত নয়', 'Date TBD')}</span>
              {data.timeLabel && <span>· {tx(data.timeLabel)}</span>}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {data.completed && teamA && teamB && data.scoreA !== null && data.scoreB !== null && (
              <button
                type="button"
                disabled={exportingKey === slot}
                onClick={async () => {
                  setExportingKey(slot);
                  try {
                    const poster = await generateSingleMatchPoster(
                      settings,
                      {
                        stageType: isFinal
                          ? isEn
                            ? 'Final'
                            : 'ফাইনাল'
                          : isThirdPlace
                          ? isEn
                            ? '3rd Place'
                            : '৩য় স্থান'
                          : isEn
                          ? 'Semifinal'
                          : 'সেমিফাইনাল',
                        matchTitle: title,
                        dateLabel: data.dateLabel,
                        timeLabel: data.timeLabel,
                        teamA,
                        teamB,
                        scoreA: data.scoreA!,
                        scoreB: data.scoreB!,
                        sets: data.sets,
                      },
                      lang
                    );
                    onPreviewPoster(poster);
                  } finally {
                    setExportingKey(null);
                  }
                }}
                aria-label={t(`${title} ছবি ডাউনলোড`, `Download ${title} PNG`)}
                title={t('এই ম্যাচের ছবি', 'Download Match Poster')}
                className="p-2 rounded-xl border border-purple-500/35 text-purple-200 hover:bg-purple-500/20 cursor-pointer min-h-[38px]"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            {!isAdmin && (ready || data.completed) && (
              <button
                type="button"
                onClick={() => setViewingSlot(slot)}
                aria-label={t(`${title} ফলাফল ও ব্যবধান দেখুন`, `View ${title} margins`)}
                title={t('বিস্তারিত ও ব্যবধান', 'Details & Margins')}
                className="p-2 rounded-xl border border-purple-500/35 text-purple-200 hover:bg-purple-500/20 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (isEditingTime) {
                      setEditingTimeSlot(null);
                    } else {
                      setDraftSlotTime(data.timeLabel ?? '');
                      setDraftSlotDate(parseDateLabelToIso(data.dateLabel ?? '') || getTodayIso());
                      setEditingTimeSlot(slot);
                    }
                  }}
                  aria-label={t(`${title} সময় এডিট করুন`, `Edit ${title} time`)}
                  title={t('সময় ও তারিখ এডিট', 'Edit Date & Time')}
                  className={`p-2 rounded-xl border cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center transition-colors ${
                    isEditingTime
                      ? 'bg-purple-600 border-purple-400 text-white'
                      : 'border-purple-500/35 text-purple-200 hover:bg-purple-500/20'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                </button>
                {isThirdPlace && onCancelThirdPlace && !data.completed && (
                  <button
                    type="button"
                    onClick={() => onCancelThirdPlace(!isCancelled)}
                    title={
                      isCancelled
                        ? t('ম্যাচ আবার চালু করুন', 'Restore Match')
                        : t('৩য় স্থান ম্যাচ ক্যান্সেল করুন', 'Cancel 3rd Place Match')
                    }
                    className={`p-2 rounded-xl border cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center transition-colors ${
                      isCancelled
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        : 'border-rose-400/35 text-rose-200 hover:bg-rose-500/20'
                    }`}
                  >
                    {isCancelled ? <RotateCcw className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => setActiveSlot(slot)}
                  className={`px-3.5 py-2 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[38px] ${
                    isInProgress
                      ? 'border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      : isCancelled
                      ? 'border border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                      : 'bg-purple-600 hover:bg-purple-500 text-white'
                  }`}
                >
                  {data.completed
                    ? t('স্কোর এডিট', 'Edit Score')
                    : isCancelled
                    ? t('স্কোর / চালু', 'Score')
                    : isInProgress
                    ? t('পরের গেম', 'Next Game')
                    : t('স্কোর দিন', 'Score')}
                </button>
              </>
            )}
          </div>
        </div>

        {isAdmin && isEditingTime && (
          <div className="rounded-xl bg-[#0B0714] border border-purple-500/30 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { iso: getTodayIso(), label: t('আজ', 'Today') },
                { iso: getTomorrowIso(), label: t('আগামীকাল', 'Tomorrow') },
              ].map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setDraftSlotDate(d.iso)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border ${
                    draftSlotDate === d.iso
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-[#140D24] border-purple-500/25 text-emerald-200 hover:bg-emerald-500/15'
                  }`}
                >
                  {d.label}
                </button>
              ))}
              {['8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDraftSlotTime(preset)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border ${
                    draftSlotTime === preset
                      ? 'bg-purple-600 border-purple-400 text-white'
                      : 'bg-[#140D24] border-purple-500/25 text-purple-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="date"
                value={draftSlotDate}
                onChange={(e) => setDraftSlotDate(e.target.value)}
                aria-label={t('তারিখ নির্বাচন করুন', 'Select date')}
                className="rounded-lg bg-[#140D24] border border-purple-500/35 px-2.5 py-1.5 text-xs text-white [color-scheme:dark]"
              />
              <input
                type="text"
                value={draftSlotTime}
                onChange={(e) => setDraftSlotTime(e.target.value)}
                placeholder={t('সময় (যেমন 9:00 PM)', 'Time (e.g. 9:00 PM)')}
                className="rounded-lg bg-[#140D24] border border-purple-500/35 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTimeSlot(null)}
                className="px-2.5 py-1 rounded-lg text-xs text-purple-200 hover:bg-purple-500/15 cursor-pointer"
              >
                {t('বাতিল', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextDateLabel = draftSlotDate
                    ? formatIsoToDateLabel(draftSlotDate)
                    : '';
                  onUpdateSlot(slot, {
                    timeLabel: draftSlotTime.trim(),
                    dateLabel: nextDateLabel,
                  });
                  setEditingTimeSlot(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {t('সেভ', 'Save')}
              </button>
            </div>
          </div>
        )}

        {isAdmin && knockout.format === 'custom' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-[11px] text-purple-300 space-y-1">
              <span>{t('দল ১', 'Team 1')}</span>
              <select
                value={data.customTeamAId ?? ''}
                onChange={(e) => onUpdateSlot(slot, { customTeamAId: e.target.value || null })}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              >
                <option value="">{t('নির্বাচন করুন...', 'Select team...')}</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.captainName} ({t.playerName})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] text-purple-300 space-y-1">
              <span>{t('দল ২', 'Team 2')}</span>
              <select
                value={data.customTeamBId ?? ''}
                onChange={(e) => onUpdateSlot(slot, { customTeamBId: e.target.value || null })}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              >
                <option value="">{t('নির্বাচন করুন...', 'Select team...')}</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.captainName} ({t.playerName})
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <div
            role={!isAdmin && (ready || data.completed) ? 'button' : undefined}
            tabIndex={!isAdmin && (ready || data.completed) ? 0 : undefined}
            onClick={() => {
              if (!isAdmin && (ready || data.completed)) setViewingSlot(slot);
            }}
            onKeyDown={(e) => {
              if (!isAdmin && (ready || data.completed) && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                setViewingSlot(slot);
              }
            }}
            className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 ${
              !isAdmin && (ready || data.completed)
                ? 'cursor-pointer rounded-xl transition-opacity hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400'
                : ''
            }`}
          >
            <div
              className={`rounded-xl px-3.5 py-3 border text-right min-w-0 flex flex-col items-end ${
                aWon
                  ? 'bg-emerald-500/12 border-emerald-400/40'
                  : 'bg-[#0B0714] border-purple-500/25'
              }`}
            >
              <div className="text-[10px] text-purple-300/70 truncate max-w-full">{tx(labelA)}</div>
              <div
                className={`text-sm sm:text-base font-bold truncate mt-0.5 max-w-full ${
                  aWon ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {teamA ? (
                  onSelectPlayer ? (
                    <PlayerNameLink
                      name={teamA.captainName}
                      accountId={teamA.captainAccountId}
                      legacyPlayers={legacyPlayers}
                      onSelectPlayer={onSelectPlayer}
                      showIdTag={false}
                    />
                  ) : (
                    tx(teamA.captainName)
                  )
                ) : (
                  t('অপেক্ষমাণ', 'Pending')
                )}
              </div>
              {teamA && (
                <div className="text-[11px] text-purple-300/65 truncate max-w-full">
                  {onSelectPlayer ? (
                    <PlayerNameLink
                      name={teamA.playerName}
                      accountId={teamA.playerAccountId}
                      legacyPlayers={legacyPlayers}
                      onSelectPlayer={onSelectPlayer}
                      showIdTag={false}
                    />
                  ) : (
                    tx(teamA.playerName)
                  )}
                </div>
              )}
            </div>

            {(data.completed || isInProgress) && data.scoreA !== null && data.scoreB !== null ? (
              <div className="flex flex-col items-center gap-1 shrink-0">
                <div className="font-mono-tabular text-base sm:text-lg font-bold text-white bg-purple-900/60 border border-purple-400/40 px-3 py-1.5 rounded-xl">
                  <span
                    className={
                      aWon
                        ? 'text-emerald-300'
                        : isInProgress && data.scoreA > data.scoreB
                        ? 'text-amber-300'
                        : 'text-purple-200/75'
                    }
                  >
                    {data.scoreA}
                  </span>
                  <span className="mx-1 text-purple-400">–</span>
                  <span
                    className={
                      bWon
                        ? 'text-emerald-300'
                        : isInProgress && data.scoreB > data.scoreA
                        ? 'text-amber-300'
                        : 'text-purple-200/75'
                    }
                  >
                    {data.scoreB}
                  </span>
                </div>
                {formatSetsSummary(data.sets) && (
                  <div
                    className={`font-mono-tabular text-[10px] whitespace-nowrap ${
                      isInProgress ? 'text-amber-300 font-semibold' : 'text-purple-200/80'
                    }`}
                  >
                    {isInProgress
                      ? `${t('চলমান', 'Live')} · ${formatSetsSummary(data.sets)}`
                      : formatSetsSummary(data.sets)}
                  </div>
                )}
              </div>
            ) : (
              <VsShield size="sm" />
            )}

            <div
              className={`rounded-xl px-3.5 py-3 border text-left min-w-0 flex flex-col items-start ${
                bWon
                  ? 'bg-emerald-500/12 border-emerald-400/40'
                  : 'bg-[#0B0714] border-purple-500/25'
              }`}
            >
              <div className="text-[10px] text-purple-300/70 truncate max-w-full">{tx(labelB)}</div>
              <div
                className={`text-sm sm:text-base font-bold truncate mt-0.5 max-w-full ${
                  bWon ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {teamB ? (
                  onSelectPlayer ? (
                    <PlayerNameLink
                      name={teamB.captainName}
                      accountId={teamB.captainAccountId}
                      legacyPlayers={legacyPlayers}
                      onSelectPlayer={onSelectPlayer}
                      showIdTag={false}
                    />
                  ) : (
                    tx(teamB.captainName)
                  )
                ) : (
                  t('অপেক্ষমাণ', 'Pending')
                )}
              </div>
              {teamB && (
                <div className="text-[11px] text-purple-300/65 truncate max-w-full">
                  {onSelectPlayer ? (
                    <PlayerNameLink
                      name={teamB.playerName}
                      accountId={teamB.playerAccountId}
                      legacyPlayers={legacyPlayers}
                      onSelectPlayer={onSelectPlayer}
                      showIdTag={false}
                    />
                  ) : (
                    tx(teamB.playerName)
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {knockout.format === 'custom' && data.completed && data.scoreA !== null && data.scoreB !== null && (
          <div className="text-center font-mono-tabular text-sm font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-xl py-2">
            {t('ফলাফল:', 'Result:')} {tx(teamA?.captainName) || '—'} {data.scoreA} – {data.scoreB}{' '}
            {tx(teamB?.captainName) || '—'}
          </div>
        )}

        {predictions && !data.completed && !isCancelled && ready && teamA && teamB && (
          <MatchPredictionStrip
            matchId={`ko-${slot}`}
            teamAName={`${teamA.captainName} & ${teamA.playerName}`}
            teamBName={`${teamB.captainName} & ${teamB.playerName}`}
            summary={predictions.getSummary(`ko-${slot}`)}
            isApprovedPlayer={isApprovedPlayer}
            isBusy={predictions.busyKey === toPredictionMatchKey(`ko-${slot}`)}
            onVote={predictions.castVote}
            onRequirePlayerAuth={onRequirePlayerAuth}
            compact
          />
        )}
      </div>
    );
  };

  const activeFormatMeta = FORMAT_OPTIONS.find((f) => f.id === knockout.format) ?? FORMAT_OPTIONS[0];

  return (
    <div className="space-y-8 min-w-0 max-w-full">
      {/* Simple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('নকআউট পর্ব', 'Knockout Stage')}
          </h2>
          <p className="text-xs sm:text-sm text-purple-300/80 mt-1">
            {t(
              'প্রতি গ্রুপের শীর্ষ ২ দল সেমিফাইনালে উঠবে।',
              'Top 2 teams from each group advance to the semifinals.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full sm:shrink-0">
          {isAdmin &&
            (knockout.sf1.completed ||
              knockout.sf2.completed ||
              thirdPlaceData.completed ||
              knockout.final.completed) && (
            <button
              type="button"
              onClick={onResetScores}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3 py-2 text-xs text-purple-100 cursor-pointer min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('রিসেট', 'Reset')}
            </button>
          )}
          <button
            type="button"
            disabled={exportingKey === 'semis'}
            onClick={handleDownloadSemisDay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3 py-2 text-xs font-medium text-purple-100 cursor-pointer min-h-[38px] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-purple-300" />
            {t('সেমি ছবি', 'Semis PNG')}
          </button>
          <button
            type="button"
            disabled={exportingKey === 'finalday'}
            onClick={handleDownloadFinalDay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-xs font-medium text-amber-200 cursor-pointer min-h-[38px] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {t('ফাইনাল ছবি', 'Final PNG')}
          </button>
          <button
            type="button"
            disabled={exportingKey === 'bracket'}
            onClick={handleDownloadBracket}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer min-h-[38px] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {t('ব্র্যাকেট', 'Bracket')}
          </button>
        </div>
      </div>

      {/* Champion Celebration Banner + Complete Tournament Journey */}
      {champion && championJourney && (
        <section className="court-panel rounded-3xl p-6 sm:p-8 border-amber-300/60 bg-gradient-to-b from-amber-500/12 via-purple-900/30 to-[#0B0714] animate-slot-pop space-y-6">
          <div className="text-center space-y-2.5">
            <Crown className="w-12 h-12 text-amber-300 mx-auto" />
            <div className="text-xs font-semibold text-amber-200 tracking-wide">
              {t('টুর্নামেন্ট চ্যাম্পিয়ন', 'Tournament Champions')}
            </div>
            <h3 className="text-2xl sm:text-4xl font-bold text-white flex flex-wrap items-center justify-center gap-x-2">
              {onSelectPlayer ? (
                <>
                  <PlayerNameLink
                    name={champion.captainName}
                    accountId={champion.captainAccountId}
                    legacyPlayers={legacyPlayers}
                    onSelectPlayer={onSelectPlayer}
                  />
                  <span>{t('ও', '&')}</span>
                  <PlayerNameLink
                    name={champion.playerName}
                    accountId={champion.playerAccountId}
                    legacyPlayers={legacyPlayers}
                    onSelectPlayer={onSelectPlayer}
                  />
                </>
              ) : (
                `${tx(champion.captainName)} ${t('ও', '&')} ${tx(champion.playerName)}`
              )}
            </h3>
            {runnerUp && (
              <p className="text-sm text-purple-200/80">
                {t('ফাইনাল স্কোর:', 'Final Score:')}{' '}
                <span className="font-mono-tabular font-bold text-white">
                  {knockout.final.scoreA} – {knockout.final.scoreB}
                </span>
                {formatSetsSummary(knockout.final.sets) && (
                  <span className="font-mono-tabular text-xs text-purple-200/85 ml-1">
                    ({formatSetsSummary(knockout.final.sets)})
                  </span>
                )}{' '}
                · {t('রানার্স আপ:', 'Runner-up:')} {tx(runnerUp.captainName)} {t('ও', '&')} {tx(runnerUp.playerName)}
              </p>
            )}
            {thirdPlaceEnabled && thirdPlaceWinner && (
              <p className="text-xs sm:text-sm text-orange-200/90 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <Medal className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                <span>{t('৩য় স্থান:', '3rd Place:')}</span>
                <span className="font-semibold text-white">
                  {onSelectPlayer ? (
                    <>
                      <PlayerNameLink
                        name={thirdPlaceWinner.captainName}
                        accountId={thirdPlaceWinner.captainAccountId}
                        legacyPlayers={legacyPlayers}
                        onSelectPlayer={onSelectPlayer}
                        showIdTag={false}
                      />{' '}
                      {t('ও', '&')}{' '}
                      <PlayerNameLink
                        name={thirdPlaceWinner.playerName}
                        accountId={thirdPlaceWinner.playerAccountId}
                        legacyPlayers={legacyPlayers}
                        onSelectPlayer={onSelectPlayer}
                        showIdTag={false}
                      />
                    </>
                  ) : (
                    `${tx(thirdPlaceWinner.captainName)} ${t('ও', '&')} ${tx(thirdPlaceWinner.playerName)}`
                  )}
                </span>
                {thirdPlaceData.scoreA !== null && thirdPlaceData.scoreB !== null && (
                  <span className="font-mono-tabular text-orange-200/85">
                    ({thirdPlaceData.scoreA} – {thirdPlaceData.scoreB}
                    {formatSetsSummary(thirdPlaceData.sets)
                      ? ` · ${formatSetsSummary(thirdPlaceData.sets)}`
                      : ''}
                    )
                  </span>
                )}
              </p>
            )}
            {thirdPlaceEnabled && thirdPlaceData.cancelled && (
              <p className="text-xs sm:text-sm text-rose-200/90 flex items-center justify-center gap-1.5">
                <Ban className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>{t('৩য় স্থান নির্ধারণী ম্যাচ: ক্যান্সেল করা হয়েছে', '3rd Place Match: Cancelled')}</span>
              </p>
            )}
            {autoSavedNotice && (
              <div className="mx-auto max-w-md rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-2 text-xs font-semibold text-emerald-200">
                {autoSavedNotice}
              </div>
            )}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              {isAdmin && onArchiveAndClearLive && (
                <button
                  type="button"
                  disabled={archivingLive}
                  onClick={() => void onArchiveAndClearLive()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  {archivingLive
                    ? t('হিস্টরিতে সরানো হচ্ছে...', 'Moving to History...')
                    : t('হিস্টরিতে সরান ও লাইভ খালি করুন', 'Move to History & Clear Live')}
                </button>
              )}
              <button
                type="button"
                disabled={exportingKey === 'journey'}
                onClick={handleDownloadJourney}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                {exportingKey === 'journey'
                  ? t('পোস্টার তৈরি হচ্ছে...', 'Generating poster...')
                  : t('চ্যাম্পিয়ন জার্নি পোস্টার ডাউনলোড', 'Download Champion Journey Poster')}
              </button>
              {isAdmin && onOpenLinkIds && (
                <button
                  type="button"
                  onClick={onOpenLinkIds}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-sm font-semibold text-emerald-200 cursor-pointer transition-colors"
                >
                  <IdCard className="w-4 h-4" />
                  {t('সাইন-ইন আইডি দিয়ে নাম রিপ্লেস', 'Replace Names with Player IDs')}
                </button>
              )}
            </div>
          </div>

          {/* 4-column Champion Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="court-panel-subtle rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-purple-300/75">{t('মোট ম্যাচ', 'Total Matches')}</div>
              <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                {championJourney.totalPlayed}
              </div>
            </div>
            <div className="court-panel-subtle rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-purple-300/75">{t('জয় / হার', 'Won / Lost')}</div>
              <div className="font-mono-tabular text-2xl font-bold text-emerald-300 mt-0.5">
                {championJourney.totalWon} – {championJourney.totalLost}
              </div>
            </div>
            <div className="court-panel-subtle rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-purple-300/75">{t('পয়েন্ট ব্যবধান', 'Point Margin')}</div>
              <div className="font-mono-tabular text-2xl font-bold text-emerald-300 mt-0.5">
                {championJourney.totalPointDiff >= 0
                  ? `+${championJourney.totalPointDiff}`
                  : championJourney.totalPointDiff}
              </div>
            </div>
            <div className="court-panel-subtle rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-purple-300/75">
                {t(`${championJourney.groupName} অবস্থান`, `${tx(championJourney.groupName)} Rank`)}
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-amber-300 mt-0.5">
                #{championJourney.groupRank}
              </div>
            </div>
          </div>

          {/* Match-by-match Journey Timeline */}
          <div className="space-y-3">
            <div className="text-sm font-bold text-white">
              {t('টুর্নামেন্ট জার্নি (প্রতিটি ম্যাচের ধাপ)', 'Tournament Journey (Match by Match)')}
            </div>
            <div className="space-y-2.5">
              {championJourney.steps.map((step, i) => {
                const lowerStage = step.stageLabel.toLowerCase();
                const isFinalStep =
                  (step.stageLabel.includes('ফাইনাল') && !step.stageLabel.includes('সেমি')) ||
                  (lowerStage.includes('final') && !lowerStage.includes('semi'));
                const margin =
                  step.rallyDiff !== undefined
                    ? step.rallyDiff
                    : step.championScore - step.opponentScore;
                const setsLabel = formatSetsSummary(step.sets);
                return (
                  <div
                    key={`${step.stageLabel}-${i}`}
                    className={`rounded-2xl border px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
                      isFinalStep
                        ? 'border-amber-300/60 bg-amber-500/10'
                        : step.won
                        ? 'border-emerald-400/35 bg-emerald-500/8'
                        : 'border-rose-400/35 bg-rose-500/8'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full font-mono-tabular text-xs font-bold shrink-0 ${
                          isFinalStep
                            ? 'bg-amber-500 text-white'
                            : step.won
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-purple-300/80">
                          {tx(step.stageLabel)}
                          {step.dateLabel ? ` · ${tx(step.dateLabel)}` : ''}
                        </div>
                        <div className="text-sm sm:text-base font-bold text-white truncate">
                          {t('বনাম', 'vs')} {tx(step.opponentName)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-lg font-bold text-white">
                        {step.championScore} – {step.opponentScore}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          isFinalStep
                            ? 'text-amber-300'
                            : step.won
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {setsLabel
                          ? `${setsLabel} · (${margin >= 0 ? `+${margin}` : margin})`
                          : `${step.won ? t('জয়', 'Won') : t('হার', 'Lost')} (${margin >= 0 ? `+${margin}` : margin} ${t('ব্যবধান', 'margin')})`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {isAdmin && (
        <div className="court-panel-subtle rounded-2xl p-4 space-y-4 min-w-0 max-w-full overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0714] border border-purple-500/20 overflow-x-auto max-w-full">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetFormat(opt.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    knockout.format === opt.id
                      ? 'bg-purple-600 text-white'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  {opt.labelEn && isEn ? opt.labelEn : opt.labelBn}
                </button>
              ))}
            </div>

            {knockout.format !== 'custom' && sortedGroups.length >= 2 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-purple-200">
                <span>{t('গ্রুপ ১:', 'Group 1:')}</span>
                <select
                  value={g1?.id ?? ''}
                  onChange={(e) => onSetGroups(e.target.value, g2?.id ?? '')}
                  className="rounded-lg bg-[#0B0714] border border-purple-500/30 px-2.5 py-1.5 text-xs text-white"
                >
                  {sortedGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <span>{t('গ্রুপ ২:', 'Group 2:')}</span>
                <select
                  value={g2?.id ?? ''}
                  onChange={(e) => onSetGroups(g1?.id ?? '', e.target.value)}
                  className="rounded-lg bg-[#0B0714] border border-purple-500/30 px-2.5 py-1.5 text-xs text-white"
                >
                  {sortedGroups
                    .filter((g) => g.id !== g1?.id)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-3 border-t border-purple-500/15 min-w-0">
            <p className="text-xs text-purple-300/80 min-w-0">
              {isEn ? activeFormatMeta.descEn : activeFormatMeta.descBn}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 w-full sm:w-auto min-w-0 max-w-full">
              <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto min-w-0 max-w-full">
                <span className="text-[11px] text-purple-300/80 whitespace-nowrap">
                  {t('৩য় স্থান ম্যাচ:', '3rd Place:')}
                </span>
                <div className="flex items-center p-1 rounded-xl bg-[#0B0714] border border-purple-500/25 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSetThirdPlaceEnabled(true)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      thirdPlaceEnabled
                        ? 'bg-orange-600 text-white'
                        : 'text-purple-200/75 hover:text-white'
                    }`}
                  >
                    {t('চালু', 'ON')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetThirdPlaceEnabled(false)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      !thirdPlaceEnabled
                        ? 'bg-slate-600 text-white'
                        : 'text-purple-200/75 hover:text-white'
                    }`}
                  >
                    {t('বন্ধ', 'OFF')}
                  </button>
                </div>
              </div>
              {onChangeMatchFormat && (
                <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto min-w-0 max-w-full">
                  <span className="text-[11px] text-purple-300/80 whitespace-nowrap">
                    {t('ম্যাচ ফরম্যাট:', 'Match Format:')}
                  </span>
                  <div className="flex items-center p-1 rounded-xl bg-[#0B0714] border border-purple-500/25 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeMatchFormat('single')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        currentMatchFormat === 'single'
                          ? 'bg-purple-600 text-white'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('সিঙ্গেল', 'Single')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMatchFormat('triple')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        currentMatchFormat === 'triple'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('ট্রিপল (BO3)', 'Triple (BO3)')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Group Stage Incomplete Warning Banner */}
      {groupsLocked && (
        <div className="court-panel-subtle rounded-2xl border-amber-300/40 bg-amber-500/10 px-5 py-3.5 text-xs sm:text-sm text-amber-200">
          {t(
            `গ্রুপ স্টেজের সব খেলা শেষ না হওয়া পর্যন্ত নকআউট পর্বে টিম দেখাবে না (${g1?.name ?? 'গ্রুপ ১'}: ${num(g1Progress.completed)}/${num(g1Progress.total)} · ${g2?.name ?? 'গ্রুপ ২'}: ${num(g2Progress.completed)}/${num(g2Progress.total)})।`,
            `Knockout teams stay locked until all group matches finish (${g1?.name ?? 'Group 1'}: ${g1Progress.completed}/${g1Progress.total} · ${g2?.name ?? 'Group 2'}: ${g2Progress.completed}/${g2Progress.total}).`
          )}
        </div>
      )}

      {/* Qualified Top-2 Preview (hidden until each group finishes all matches) */}
      {knockout.format !== 'custom' && g1 && g2 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { grp: g1, list: [g1Champ, g1Runner], progress: g1Progress },
            { grp: g2, list: [g2Champ, g2Runner], progress: g2Progress },
          ].map(({ grp, list, progress }) => (
            <div key={grp.id} className="court-panel-subtle rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-purple-300/75 mb-1">
                  {t(`${grp.name} থেকে কোয়ালিফাইড (টপ ২)`, `Qualified from ${tx(grp.name)} (Top 2)`)}
                </div>
                {progress.complete ? (
                  <div className="space-y-1 text-sm">
                    <div className="text-white font-semibold">
                      {num(1)}. {list[0] ? `${tx(list[0].captainName)} (${tx(list[0].playerName)})` : t('নির্ধারিত হয়নি', 'TBD')}
                    </div>
                    <div className="text-purple-100">
                      {num(2)}. {list[1] ? `${tx(list[1].captainName)} (${tx(list[1].playerName)})` : t('নির্ধারিত হয়নি', 'TBD')}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm font-medium text-purple-200/75">
                    {t(
                      `গ্রুপের খেলা শেষ হয়নি (${num(progress.completed)}/${num(progress.total)} ম্যাচ সম্পন্ন)`,
                      `Group stage in progress (${progress.completed}/${progress.total} matches completed)`
                    )}
                  </div>
                )}
              </div>
              <Trophy className="w-6 h-6 text-purple-400/70 shrink-0" />
            </div>
          ))}
        </div>
      )}

      {/* Bracket Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        <div className="space-y-6">
          {renderSlotCard(
            'sf1',
            t('সেমিফাইনাল – ১', 'Semifinal 1'),
            sf1Resolved.a,
            sf1Resolved.b,
            sf1Resolved.labelA,
            sf1Resolved.labelB
          )}
          {renderSlotCard(
            'sf2',
            t('সেমিফাইনাল – ২', 'Semifinal 2'),
            sf2Resolved.a,
            sf2Resolved.b,
            sf2Resolved.labelA,
            sf2Resolved.labelB
          )}
        </div>

        <div className="space-y-6">
          {renderSlotCard(
            'final',
            t('গ্র্যান্ড ফাইনাল', 'Grand Final'),
            finalResolved.a,
            finalResolved.b,
            t('সেমিফাইনাল ১ বিজয়ী', 'SF1 Winner'),
            t('সেমিফাইনাল ২ বিজয়ী', 'SF2 Winner'),
            true
          )}
          {thirdPlaceEnabled &&
            renderSlotCard(
              'thirdPlace',
              t('৩য় স্থান নির্ধারণী ম্যাচ', '3rd Place Match'),
              thirdPlaceResolved.a,
              thirdPlaceResolved.b,
              t('সেমিফাইনাল ১ পরাজিত', 'SF1 Loser'),
              t('সেমিফাইনাল ২ পরাজিত', 'SF2 Loser')
            )}
        </div>
      </div>

      {/* Score Modal for Knockout matches */}
      {isAdmin && activeSlot && activeData && activeTeams?.a && activeTeams?.b && (
        <ScoreModal
          settings={settings}
          stageType={
            activeSlot === 'final'
              ? isEn
                ? 'Final'
                : 'ফাইনাল'
              : activeSlot === 'thirdPlace'
              ? isEn
                ? '3rd Place'
                : '৩য় স্থান'
              : isEn
              ? 'Semifinal'
              : 'সেমিফাইনাল'
          }
          match={{
            id: activeSlot,
            matchNumber:
              activeSlot === 'sf1' ? 1 : activeSlot === 'sf2' ? 2 : activeSlot === 'thirdPlace' ? 3 : 4,
            groupId: 'knockout',
            dayLabel:
              activeSlot === 'final'
                ? 'Grand Final'
                : activeSlot === 'thirdPlace'
                ? '3rd Place Match'
                : `Semifinal ${activeSlot === 'sf1' ? '1' : '2'}`,
            dateLabel: activeData.dateLabel ?? 'TBD',
            timeLabel: activeData.timeLabel,
            teamAId: activeTeams.a.id,
            teamBId: activeTeams.b.id,
            scoreA: activeData.scoreA,
            scoreB: activeData.scoreB,
            sets: activeData.sets,
            completed: activeData.completed,
            deuceRule: activeData.deuceRule,
          }}
          teamA={activeTeams.a}
          teamB={activeTeams.b}
          groupName={
            activeSlot === 'final'
              ? t('ফাইনাল', 'Final')
              : activeSlot === 'thirdPlace'
              ? t('৩য় স্থান নির্ধারণী', '3rd Place Match')
              : t(`সেমিফাইনাল – ${activeSlot === 'sf1' ? '১' : '২'}`, `Semifinal ${activeSlot === 'sf1' ? '1' : '2'}`)
          }
          onSave={(_, sA, sB, deuce, sets, completed) =>
            onSaveScore(activeSlot, sA, sB, deuce, sets, completed)
          }
          onClear={() => onClearScore(activeSlot)}
          isCancelled={activeSlot === 'thirdPlace' ? Boolean(thirdPlaceData.cancelled) : false}
          onCancelMatch={
            activeSlot === 'thirdPlace' && onCancelThirdPlace
              ? () => onCancelThirdPlace(true)
              : undefined
          }
          onRestoreMatch={
            activeSlot === 'thirdPlace' && onCancelThirdPlace
              ? () => onCancelThirdPlace(false)
              : undefined
          }
          onPreviewPoster={onPreviewPoster}
          onClose={() => setActiveSlot(null)}
        />
      )}

      {/* Read-only Knockout Match Result & Margins Dialog for Players & Viewers */}
      {!isAdmin && viewingSlot && viewingData && viewingTeams?.a && viewingTeams?.b && (
        <MatchDetailModal
          settings={settings}
          stageType={
            viewingSlot === 'final'
              ? isEn
                ? 'Final'
                : 'ফাইনাল'
              : viewingSlot === 'thirdPlace'
              ? isEn
                ? '3rd Place'
                : '৩য় স্থান'
              : isEn
              ? 'Semifinal'
              : 'সেমিফাইনাল'
          }
          match={{
            id: viewingSlot,
            matchNumber:
              viewingSlot === 'sf1' ? 1 : viewingSlot === 'sf2' ? 2 : viewingSlot === 'thirdPlace' ? 3 : 4,
            groupId: 'knockout',
            dayLabel:
              viewingSlot === 'final'
                ? 'Grand Final'
                : viewingSlot === 'thirdPlace'
                ? '3rd Place Match'
                : `Semifinal ${viewingSlot === 'sf1' ? '1' : '2'}`,
            dateLabel: viewingData.dateLabel ?? 'TBD',
            timeLabel: viewingData.timeLabel,
            teamAId: viewingTeams.a.id,
            teamBId: viewingTeams.b.id,
            scoreA: viewingData.scoreA,
            scoreB: viewingData.scoreB,
            sets: viewingData.sets,
            completed: viewingData.completed,
            deuceRule: viewingData.deuceRule,
          }}
          teamA={viewingTeams.a}
          teamB={viewingTeams.b}
          groupName={
            viewingSlot === 'final'
              ? t('গ্র্যান্ড ফাইনাল', 'Grand Final')
              : viewingSlot === 'thirdPlace'
              ? t('৩য় স্থান নির্ধারণী ম্যাচ', '3rd Place Match')
              : t(
                  `সেমিফাইনাল – ${viewingSlot === 'sf1' ? '১' : '২'}`,
                  `Semifinal ${viewingSlot === 'sf1' ? '1' : '2'}`
                )
          }
          onPreviewPoster={onPreviewPoster}
          onClose={() => setViewingSlot(null)}
        />
      )}
    </div>
  );
};
