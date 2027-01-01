import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  Eye,
  IdCard,
  MoreVertical,
  Pencil,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { GameSetScore, Group, Match, MatchFormat, Team, TournamentSettings } from '../types';
import type { LegacyPlayer, PredictionChoice } from '../types/legacy';
import type { MatchPredictionSummary } from '../hooks/useMatchPredictions';
import { toPredictionMatchKey } from '../utils/imageTransform';
import {
  generateDayMatchesPoster,
  generateScoreboardPoster,
  generateSingleMatchPoster,
  type GeneratedPoster,
} from '../utils/exportImage';
import {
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

interface MatchPredictionsProp {
  busyKey: string | null;
  getSummary: (matchId: string) => MatchPredictionSummary;
  castVote: (matchId: string, choice: PredictionChoice) => Promise<{ ok: boolean; error?: string }>;
}

interface MatchesViewProps {
  isAdmin: boolean;
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  defaultDeuceRule: boolean;
  legacyPlayers?: LegacyPlayer[];
  predictions?: MatchPredictionsProp;
  isApprovedPlayer?: boolean;
  onRequirePlayerAuth?: () => void;
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onAddMatch: (input: Omit<Match, 'id' | 'matchNumber' | 'scoreA' | 'scoreB' | 'completed'>) => void;
  onUpdateMatchMeta?: (
    matchId: string,
    patch: Partial<Pick<Match, 'dayLabel' | 'dateLabel' | 'timeLabel'>>
  ) => void;
  onDeleteMatch: (matchId: string) => void;
  onSaveScore: (
    matchId: string,
    scoreA: number,
    scoreB: number,
    deuceRule: boolean,
    sets?: GameSetScore[],
    completed?: boolean
  ) => void;
  onClearScore: (matchId: string) => void;
  onAutoSchedule: (matchesPerDay: number, startDateIso: string, replaceExisting: boolean) => void;
  onChangeMatchFormat?: (format: MatchFormat) => void;
  onOpenCoinToss?: () => void;
  onOpenLinkIds?: () => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

const TIME_PRESETS = ['7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'];

export const MatchesView: React.FC<MatchesViewProps> = ({
  isAdmin,
  settings,
  groups,
  teams,
  matches,
  defaultDeuceRule,
  legacyPlayers = [],
  predictions,
  isApprovedPlayer = false,
  onRequirePlayerAuth,
  onSelectPlayer,
  onAddMatch,
  onUpdateMatchMeta,
  onDeleteMatch,
  onSaveScore,
  onClearScore,
  onAutoSchedule,
  onChangeMatchFormat,
  onOpenCoinToss,
  onOpenLinkIds,
  onPreviewPoster,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showManualForm, setShowManualForm] = useState(false);
  const [showAutoForm, setShowAutoForm] = useState(false);
  const [showHeaderMore, setShowHeaderMore] = useState(false);
  const [openMenuMatchId, setOpenMenuMatchId] = useState<string | null>(null);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [viewingMatchId, setViewingMatchId] = useState<string | null>(null);
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [draftTimeLabel, setDraftTimeLabel] = useState('');
  const [draftDateIso, setDraftDateIso] = useState('');
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const headerMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuMatchId && !showHeaderMore) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (openMenuMatchId && !target.closest('[data-match-menu]')) {
        setOpenMenuMatchId(null);
      }
      if (showHeaderMore && headerMoreRef.current && !headerMoreRef.current.contains(target)) {
        setShowHeaderMore(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuMatchId(null);
        setShowHeaderMore(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenuMatchId, showHeaderMore]);

  const todayIso = useMemo(() => getTodayIso(), []);
  const tomorrowIso = useMemo(() => getTomorrowIso(), []);

  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);
  const [mGroupId, setMGroupId] = useState<string>(sortedGroups[0]?.id ?? '');
  const [mTeamA, setMTeamA] = useState<string>('');
  const [mTeamB, setMTeamB] = useState<string>('');
  const [mDayLabel, setMDayLabel] = useState('Group Stage – Day 1');
  const [mDateIso, setMDateIso] = useState(() => getTodayIso());
  const [mTimeLabel, setMTimeLabel] = useState('');

  const [autoPerDay, setAutoPerDay] = useState(3);
  const [autoStartDate, setAutoStartDate] = useState(() => getTodayIso());
  const [autoReplace, setAutoReplace] = useState(true);
  const currentMatchFormat: MatchFormat = settings.matchFormat === 'triple' ? 'triple' : 'single';
  const groupStageLabel: 'গ্রুপ ম্যাচ' | 'Group Match' = lang === 'en' ? 'Group Match' : 'গ্রুপ ম্যাচ';

  const teamMap = useMemo(() => new Map(teams.map((tm) => [tm.id, tm])), [teams]);
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const effectiveGroupId = groupMap.has(mGroupId) ? mGroupId : sortedGroups[0]?.id ?? '';
  const teamsInSelectedGroup = teams.filter((tm) => tm.groupId === effectiveGroupId);

  const existingScheduleDays = useMemo(() => {
    const map = new Map<string, { iso: string; dateLabel: string; dayLabel: string; count: number }>();
    for (const m of matches) {
      const iso = parseDateLabelToIso(m.dateLabel);
      if (!iso) continue;
      const existing = map.get(iso);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(iso, {
          iso,
          dateLabel: formatIsoToDateLabel(iso),
          dayLabel: m.dayLabel,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.iso.localeCompare(b.iso));
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches
      .filter((m) => {
        if (groupFilter !== 'all' && m.groupId !== groupFilter) return false;
        if (statusFilter === 'pending' && m.completed) return false;
        if (statusFilter === 'completed' && !m.completed) return false;
        return true;
      })
      .sort((a, b) => a.matchNumber - b.matchNumber);
  }, [matches, groupFilter, statusFilter]);

  const dayBuckets = useMemo(() => {
    const map = new Map<
      string,
      { key: string; iso: string; dayLabel: string; dateLabel: string; items: Match[] }
    >();
    for (const m of filteredMatches) {
      const iso = parseDateLabelToIso(m.dateLabel);
      const key = iso || m.dateLabel || m.dayLabel;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(m);
      } else {
        map.set(key, {
          key,
          iso,
          dayLabel: m.dayLabel,
          dateLabel: iso ? formatIsoToDateLabel(iso) : m.dateLabel,
          items: [m],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.iso && b.iso) return a.iso.localeCompare(b.iso);
      if (a.iso) return -1;
      if (b.iso) return 1;
      return a.dateLabel.localeCompare(b.dateLabel);
    });
  }, [filteredMatches]);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveGroupId || !mTeamA || !mTeamB || mTeamA === mTeamB) return;
    const matchedDay = mDateIso
      ? existingScheduleDays.find((d) => d.iso === mDateIso)
      : undefined;
    const formattedDate = mDateIso ? formatIsoToDateLabel(mDateIso) : 'TBD';
    onAddMatch({
      groupId: effectiveGroupId,
      dayLabel: matchedDay?.dayLabel || mDayLabel.trim() || 'Group Stage',
      dateLabel: formattedDate,
      ...(mTimeLabel.trim() ? { timeLabel: mTimeLabel.trim() } : {}),
      teamAId: mTeamA,
      teamBId: mTeamB,
      deuceRule: defaultDeuceRule,
    });
    setMTeamA('');
    setMTeamB('');
    setMTimeLabel('');
    setShowManualForm(false);
  };

  const handleAutoRun = (e: React.FormEvent) => {
    e.preventDefault();
    onAutoSchedule(autoPerDay, autoStartDate, autoReplace);
    setShowAutoForm(false);
  };

  const activeMatch = activeMatchId ? matches.find((m) => m.id === activeMatchId) : null;
  const activeTeamA = activeMatch ? teamMap.get(activeMatch.teamAId) : null;
  const activeTeamB = activeMatch ? teamMap.get(activeMatch.teamBId) : null;

  const viewingMatch = viewingMatchId ? matches.find((m) => m.id === viewingMatchId) : null;
  const viewingTeamA = viewingMatch ? teamMap.get(viewingMatch.teamAId) : null;
  const viewingTeamB = viewingMatch ? teamMap.get(viewingMatch.teamBId) : null;

  const completedCount = matches.filter((m) => m.completed).length;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('ম্যাচ ও স্কোর', 'Matches & Scores')}
          </h2>
          <div className="text-xs sm:text-sm text-purple-300/80 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>
              {t(
                `মোট ${num(matches.length)} · সম্পন্ন ${num(completedCount)} · বাকি ${num(matches.length - completedCount)}`,
                `Total ${matches.length} · Done ${completedCount} · Pending ${matches.length - completedCount}`
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span className={currentMatchFormat === 'triple' ? 'text-amber-300 font-medium' : ''}>
              {currentMatchFormat === 'triple'
                ? t('ট্রিপল ম্যাচ (বেস্ট অফ ৩)', 'Triple Match (Best of 3)')
                : t('সিঙ্গেল ম্যাচ', 'Single Match')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenCoinToss && (
            <button
              type="button"
              onClick={onOpenCoinToss}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/22 px-3 py-2 text-xs sm:text-sm font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Coins className="w-4 h-4 text-amber-300" />
              {t('কয়েন টস', 'Coin Toss')}
            </button>
          )}
          <button
            type="button"
            disabled={exportingKey === 'all' || matches.length === 0}
            onClick={async () => {
              setExportingKey('all');
              try {
                const poster = await generateScoreboardPoster(settings, groups, teams, matches, lang);
                onPreviewPoster(poster);
              } finally {
                setExportingKey(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-3 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exportingKey === 'all' ? t('তৈরি হচ্ছে...', 'Exporting...') : t('স্কোরবোর্ড', 'PNG')}
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowManualForm((v) => !v);
                  setShowAutoForm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                {t('নতুন ম্যাচ', 'Add Match')}
              </button>

              {/* Consolidated Admin Tools More Menu */}
              <div ref={headerMoreRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowHeaderMore((v) => !v)}
                  aria-label={t('অ্যাডমিন টুলস', 'More tools')}
                  aria-expanded={showHeaderMore}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 h-10 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                    showHeaderMore
                      ? 'border-purple-400 bg-purple-600/25 text-white'
                      : 'border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 text-purple-100'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 text-purple-300" />
                  <span className="hidden sm:inline">{t('আরও অপশন', 'Tools')}</span>
                </button>

                {showHeaderMore && (
                  <div className="absolute right-0 top-full mt-2 z-40 w-64 rounded-2xl border border-purple-500/40 bg-[#140D24] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.85)] p-2 space-y-1">
                    {onChangeMatchFormat && (
                      <div className="px-2 pt-1.5 pb-2 border-b border-purple-500/20 space-y-2">
                        <div className="text-[11px] font-semibold text-purple-300/80 uppercase tracking-wide">
                          {t('ম্যাচ ফরম্যাট', 'Match Format')}
                        </div>
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0714] border border-purple-500/25">
                          <button
                            type="button"
                            onClick={() => {
                              onChangeMatchFormat('single');
                              setShowHeaderMore(false);
                            }}
                            className={`px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              currentMatchFormat === 'single'
                                ? 'bg-purple-600 text-white'
                                : 'text-purple-200/75 hover:text-white'
                            }`}
                          >
                            {t('সিঙ্গেল', 'Single')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onChangeMatchFormat('triple');
                              setShowHeaderMore(false);
                            }}
                            className={`px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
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

                    <button
                      type="button"
                      onClick={() => {
                        setAutoReplace(completedCount === 0);
                        setShowAutoForm(true);
                        setShowManualForm(false);
                        setShowHeaderMore(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium text-purple-100 hover:bg-purple-500/18 cursor-pointer transition-colors"
                    >
                      <CalendarPlus className="w-4 h-4 text-purple-300 shrink-0" />
                      <span>{t('র‍্যান্ডম অটো শিডিউল', 'Auto Schedule')}</span>
                    </button>

                    {onOpenLinkIds && teams.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderMore(false);
                          onOpenLinkIds();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium text-emerald-200 hover:bg-emerald-500/15 cursor-pointer transition-colors"
                      >
                        <IdCard className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>{t('প্লেয়ার আইডি রিপ্লেস করুন', 'Link Player IDs')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Auto Round-Robin Panel */}
      {isAdmin && showAutoForm && (
        <form onSubmit={handleAutoRun} className="court-panel rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Shuffle className="w-4 h-4 text-purple-300" />
              {t('র‍্যান্ডম অটো শিডিউল', 'Randomized Auto Schedule')}
            </h3>
            <p className="text-xs text-purple-300/80">
              {t(
                'প্রতিটি ম্যাচ নিজ নিজ গ্রুপের মধ্যেই থাকবে, তবে কোনদিন কোন গ্রুপের ও কার সাথে খেলা হবে তা প্রতিবার সম্পূর্ণ র‍্যান্ডমভাবে সাজানো হবে।',
                'Matches stay strictly within each group, while which group and matchup plays on each day is completely randomized every time.'
              )}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('শুরুর তারিখ', 'Start Date')}</span>
              <input
                type="date"
                value={autoStartDate}
                onChange={(e) => setAutoStartDate(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white [color-scheme:dark]"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('প্রতিদিন কয়টি ম্যাচ', 'Matches per Day')}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={autoPerDay}
                onChange={(e) => setAutoPerDay(Math.max(1, Number(e.target.value) || 3))}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
              />
            </label>
            <label className="flex items-center gap-2.5 text-xs text-purple-200 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoReplace}
                onChange={(e) => setAutoReplace(e.target.checked)}
                className="accent-purple-600 w-4 h-4"
              />
              <span>{t('আগের ম্যাচ মুছে নতুন র‍্যান্ডম শিডিউল বানান', 'Replace existing with fresh random schedule')}</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAutoForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-purple-200 hover:bg-purple-500/10 cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {t('র‍্যান্ডম শিডিউল তৈরি করুন', 'Generate Random Schedule')}
            </button>
          </div>
        </form>
      )}

      {/* Manual Match Creator */}
      {isAdmin && showManualForm && (
        <form onSubmit={handleManualAdd} className="court-panel rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white">
            {t('নতুন ম্যাচ শিডিউল করুন', 'Schedule a New Match')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('গ্রুপ', 'Group')}</span>
              <select
                value={effectiveGroupId}
                onChange={(e) => {
                  setMGroupId(e.target.value);
                  setMTeamA('');
                  setMTeamB('');
                }}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white"
              >
                {sortedGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('দল ১ (Team A)', 'Team A')}</span>
              <select
                value={mTeamA}
                onChange={(e) => setMTeamA(e.target.value)}
                required
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white"
              >
                <option value="">{t('নির্বাচন করুন...', 'Select team...')}</option>
                {teamsInSelectedGroup.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.captainName} ({tm.playerName})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('দল ২ (Team B)', 'Team B')}</span>
              <select
                value={mTeamB}
                onChange={(e) => setMTeamB(e.target.value)}
                required
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white"
              >
                <option value="">{t('নির্বাচন করুন...', 'Select team...')}</option>
                {teamsInSelectedGroup
                  .filter((tm) => tm.id !== mTeamA)
                  .map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.captainName} ({tm.playerName})
                    </option>
                  ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('তারিখ (ক্যালেন্ডার)', 'Date (Calendar)')}</span>
              <input
                type="date"
                required
                value={mDateIso}
                onChange={(e) => {
                  const nextIso = e.target.value;
                  setMDateIso(nextIso);
                  const matched = existingScheduleDays.find((d) => d.iso === nextIso);
                  if (matched) setMDayLabel(matched.dayLabel);
                }}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/35 px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-400 [color-scheme:dark]"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMDateIso(todayIso);
                    const matched = existingScheduleDays.find((d) => d.iso === todayIso);
                    if (matched) setMDayLabel(matched.dayLabel);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                    mDateIso === todayIso
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-[#0B0714] border-purple-500/25 text-purple-200 hover:bg-purple-500/15'
                  }`}
                >
                  {t('আজ', 'Today')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMDateIso(tomorrowIso);
                    const matched = existingScheduleDays.find((d) => d.iso === tomorrowIso);
                    if (matched) setMDayLabel(matched.dayLabel);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                    mDateIso === tomorrowIso
                      ? 'bg-purple-600 border-purple-400 text-white'
                      : 'bg-[#0B0714] border-purple-500/25 text-purple-200 hover:bg-purple-500/15'
                  }`}
                >
                  {t('আগামীকাল', 'Tomorrow')}
                </button>
              </div>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('দিন / স্টেজ', 'Day / Stage')}</span>
              <input
                type="text"
                value={mDayLabel}
                onChange={(e) => setMDayLabel(e.target.value)}
                placeholder="Group Stage – Day 1"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('সময় (ঐচ্ছিক)', 'Time (Optional)')}</span>
              <input
                type="text"
                value={mTimeLabel}
                onChange={(e) => setMTimeLabel(e.target.value)}
                placeholder="7:30 PM"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {TIME_PRESETS.slice(0, 4).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setMTimeLabel(p)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium border cursor-pointer ${
                      mTimeLabel === p
                        ? 'bg-purple-600 border-purple-400 text-white'
                        : 'bg-[#0B0714] border-purple-500/25 text-purple-200/85'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-purple-200 hover:bg-purple-500/10 cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={!mTeamA || !mTeamB || mTeamA === mTeamB}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-sm font-semibold text-white cursor-pointer"
            >
              {t('ম্যাচ যুক্ত করুন', 'Add Match')}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      {matches.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setGroupFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                groupFilter === 'all' ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
              }`}
            >
              {t('সব গ্রুপ', 'All Groups')}
            </button>
            {sortedGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  groupFilter === g.id ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20">
            {([
              ['all', t('সব', 'All')],
              ['pending', t('বাকি', 'Pending')],
              ['completed', t('সম্পন্ন', 'Done')],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  statusFilter === key ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Day Schedule Panels */}
      {dayBuckets.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center space-y-2">
          <Calendar className="w-7 h-7 text-purple-400/50 mx-auto" />
          <p className="text-sm text-purple-200/75">
            {matches.length === 0
              ? t('এখনো কোনো ম্যাচ শিডিউল করা হয়নি।', 'No matches scheduled yet.')
              : t('এই ফিল্টারে কোনো ম্যাচ পাওয়া যায়নি।', 'No matches match this filter.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          {dayBuckets.map((bucket) => {
            const hasOpenMenu = bucket.items.some((m) => m.id === openMenuMatchId);
            return (
            <div
              key={bucket.key}
              className={`court-panel relative rounded-2xl p-4 sm:p-5 ${hasOpenMenu ? 'z-30' : ''}`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-purple-500/20">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-white flex-wrap">
                    <Calendar className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="truncate">{tx(bucket.dateLabel)}</span>
                    {bucket.iso === todayIso && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/18 border border-emerald-400/45 text-[10px] font-bold text-emerald-300 shrink-0">
                        {t('আজকের ম্যাচ', 'TODAY')}
                      </span>
                    )}
                    {bucket.iso === tomorrowIso && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-[10px] font-bold text-amber-200 shrink-0">
                        {t('আগামীকাল', 'TOMORROW')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-purple-300/75 mt-0.5">
                    {tx(bucket.dayLabel)} · {num(bucket.items.length)}{' '}
                    {t('টি ম্যাচ', bucket.items.length === 1 ? 'match' : 'matches')}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exportingKey === bucket.key}
                  onClick={async () => {
                    setExportingKey(bucket.key);
                    try {
                      const poster = await generateDayMatchesPoster(
                        settings,
                        {
                          stageType: groupStageLabel,
                          dayLabel: bucket.dayLabel,
                          dateLabel: bucket.dateLabel,
                          rows: bucket.items.map((m) => ({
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
                      onPreviewPoster(poster);
                    } finally {
                      setExportingKey(null);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-400/35 bg-purple-900/25 hover:bg-purple-800/45 px-2.5 py-1.5 text-xs font-medium text-purple-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-purple-300" />
                  {exportingKey === bucket.key ? '...' : t('ছবি', 'PNG')}
                </button>
              </div>

              {/* Clean Match Rows with single More (⋮) Menu */}
              <div className="space-y-3">
                {bucket.items.map((match) => {
                  const teamA = teamMap.get(match.teamAId);
                  const teamB = teamMap.get(match.teamBId);
                  const grp = groupMap.get(match.groupId);
                  if (!teamA || !teamB) return null;

                  const aWon = match.completed && (match.scoreA ?? 0) > (match.scoreB ?? 0);
                  const bWon = match.completed && (match.scoreB ?? 0) > (match.scoreA ?? 0);
                  const setsSummary = formatSetsSummary(match.sets);
                  const isTripleMatch = Array.isArray(match.sets) && match.sets.length >= 1;
                  const isInProgress =
                    !match.completed &&
                    isTripleMatch &&
                    match.scoreA !== null &&
                    match.scoreB !== null;
                  const isEditingMeta = editingMetaId === match.id;
                  const isMenuOpen = openMenuMatchId === match.id;
                  const margin =
                    match.completed && match.scoreA !== null && match.scoreB !== null
                      ? isTripleMatch
                        ? Math.abs(
                            match.sets!.reduce((s, g) => s + g.a, 0) -
                              match.sets!.reduce((s, g) => s + g.b, 0)
                          )
                        : Math.abs(match.scoreA - match.scoreB)
                      : 0;

                  const showPrediction = Boolean(predictions && !match.completed);
                  const hasFooterStrip =
                    Boolean(match.timeLabel) ||
                    Boolean(setsSummary) ||
                    isInProgress ||
                    (match.completed && margin > 0);

                  return (
                    <div
                      key={match.id}
                      className={`relative rounded-xl bg-[#0B0714] border transition-colors ${
                        isMenuOpen
                          ? 'border-purple-400/70 z-30'
                          : 'border-purple-500/30 hover:border-purple-400/60'
                      }`}
                    >
                      <div className="flex items-stretch min-h-[64px]">
                        {/* Left Match Badge */}
                        <button
                          type="button"
                          onClick={() =>
                            isAdmin ? setActiveMatchId(match.id) : setViewingMatchId(match.id)
                          }
                          className={`w-[78px] sm:w-[92px] shrink-0 px-2 py-3 bg-gradient-to-b from-[#581C87]/90 to-[#3B0764]/90 text-xs font-bold text-purple-50 flex flex-col items-center justify-center cursor-pointer ${
                            isEditingMeta || hasFooterStrip || showPrediction ? 'rounded-tl-xl' : 'rounded-l-xl'
                          }`}
                        >
                          <span className="whitespace-nowrap">
                            {t(`ম্যাচ ${num(match.matchNumber)}`, `Match ${match.matchNumber}`)}
                          </span>
                          {grp && (
                            <span className="text-[10px] font-normal text-purple-200/80 mt-0.5 truncate max-w-full">
                              {tx(grp.name)}
                            </span>
                          )}
                        </button>

                        {/* Center Matchup & Score (guaranteed zero overlap) */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            isAdmin ? setActiveMatchId(match.id) : setViewingMatchId(match.id)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (isAdmin) setActiveMatchId(match.id);
                              else setViewingMatchId(match.id);
                            }
                          }}
                          className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-400"
                        >
                          <div className="text-right min-w-0 flex flex-col items-end">
                            <div
                              className={`text-xs sm:text-sm font-semibold truncate max-w-full ${
                                aWon ? 'text-emerald-300' : 'text-white'
                              }`}
                            >
                              {onSelectPlayer ? (
                                <PlayerNameLink
                                  name={teamA.captainName}
                                  accountId={teamA.captainAccountId}
                                  legacyPlayers={legacyPlayers}
                                  onSelectPlayer={onSelectPlayer}
                                  showIdTag={false}
                                />
                              ) : (
                                tx(teamA.captainName)
                              )}
                            </div>
                            <div className="text-[10px] sm:text-[11px] text-purple-300/65 truncate max-w-full">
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
                          </div>

                          {(match.completed || isInProgress) &&
                          match.scoreA !== null &&
                          match.scoreB !== null ? (
                            <div className="flex flex-col items-center justify-center px-1.5 py-0.5 rounded-lg bg-[#140D24] border border-purple-500/25 shrink-0 min-w-[54px]">
                              <span className="font-mono-tabular text-sm sm:text-base font-bold leading-tight whitespace-nowrap">
                                <span
                                  className={
                                    aWon
                                      ? 'text-emerald-300'
                                      : isInProgress && match.scoreA > match.scoreB
                                      ? 'text-amber-300'
                                      : 'text-purple-200/75'
                                  }
                                >
                                  {match.scoreA}
                                </span>
                                <span className="mx-1 text-purple-400">–</span>
                                <span
                                  className={
                                    bWon
                                      ? 'text-emerald-300'
                                      : isInProgress && match.scoreB > match.scoreA
                                      ? 'text-amber-300'
                                      : 'text-purple-200/75'
                                  }
                                >
                                  {match.scoreB}
                                </span>
                              </span>
                            </div>
                          ) : (
                            <VsShield size="sm" />
                          )}

                          <div className="text-left min-w-0 flex flex-col items-start">
                            <div
                              className={`text-xs sm:text-sm font-semibold truncate max-w-full ${
                                bWon ? 'text-emerald-300' : 'text-white'
                              }`}
                            >
                              {onSelectPlayer ? (
                                <PlayerNameLink
                                  name={teamB.captainName}
                                  accountId={teamB.captainAccountId}
                                  legacyPlayers={legacyPlayers}
                                  onSelectPlayer={onSelectPlayer}
                                  showIdTag={false}
                                />
                              ) : (
                                tx(teamB.captainName)
                              )}
                            </div>
                            <div className="text-[10px] sm:text-[11px] text-purple-300/65 truncate max-w-full">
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
                          </div>
                        </div>

                        {/* Single crisp More (⋮) Action Button */}
                        <div data-match-menu className="relative flex items-center pr-1.5 sm:pr-2 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuMatchId((cur) => (cur === match.id ? null : match.id));
                            }}
                            aria-label={t('মোর অপশন', 'More options')}
                            aria-expanded={isMenuOpen}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                              isMenuOpen
                                ? 'bg-purple-600 text-white'
                                : 'text-purple-300/80 hover:text-white hover:bg-purple-500/20'
                            }`}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-xl border border-purple-400/40 bg-[#140D24] shadow-[0_18px_44px_-10px_rgba(0,0,0,0.9)] p-1.5 space-y-0.5"
                            >
                              {isAdmin ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMatchId(null);
                                      setActiveMatchId(match.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-semibold text-white hover:bg-purple-600/35 cursor-pointer transition-colors"
                                  >
                                    {match.completed ? (
                                      <Pencil className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                    )}
                                    <span>
                                      {match.completed
                                        ? t('স্কোর এডিট করুন', 'Edit Score')
                                        : isInProgress
                                        ? t('পরের গেম দিন', 'Next Game Score')
                                        : t('স্কোর দিন', 'Enter Score')}
                                    </span>
                                  </button>

                                  {onUpdateMatchMeta && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuMatchId(null);
                                        setDraftTimeLabel(match.timeLabel ?? '');
                                        setDraftDateIso(
                                          parseDateLabelToIso(match.dateLabel) || todayIso
                                        );
                                        setEditingMetaId(match.id);
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-purple-100 hover:bg-purple-500/20 cursor-pointer transition-colors"
                                    >
                                      <Clock className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                      <span>{t('তারিখ ও সময় পরিবর্তন', 'Edit Date & Time')}</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMatchId(null);
                                      setViewingMatchId(match.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-purple-100 hover:bg-purple-500/20 cursor-pointer transition-colors"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                    <span>{t('বিস্তারিত ও ব্যবধান', 'View Details & Margins')}</span>
                                  </button>

                                  {match.completed && match.scoreA !== null && match.scoreB !== null && (
                                    <button
                                      type="button"
                                      disabled={exportingKey === match.id}
                                      onClick={async () => {
                                        setOpenMenuMatchId(null);
                                        setExportingKey(match.id);
                                        try {
                                          const poster = await generateSingleMatchPoster(
                                            settings,
                                            {
                                              stageType: groupStageLabel,
                                              matchTitle: `Match ${match.matchNumber} · ${grp?.name ?? ''}`,
                                              dateLabel: match.dateLabel,
                                              timeLabel: match.timeLabel,
                                              teamA,
                                              teamB,
                                              scoreA: match.scoreA!,
                                              scoreB: match.scoreB!,
                                              sets: match.sets,
                                            },
                                            lang
                                          );
                                          onPreviewPoster(poster);
                                        } finally {
                                          setExportingKey(null);
                                        }
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-purple-100 hover:bg-purple-500/20 cursor-pointer transition-colors disabled:opacity-50"
                                    >
                                      <Download className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                      <span>{t('ম্যাচ PNG ডাউনলোড', 'Download Match PNG')}</span>
                                    </button>
                                  )}

                                  <div className="my-1 border-t border-purple-500/20" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMatchId(null);
                                      onDeleteMatch(match.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-rose-300 hover:bg-rose-500/18 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t('ম্যাচ মুছুন', 'Delete Match')}</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMatchId(null);
                                      setViewingMatchId(match.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-purple-100 hover:bg-purple-500/20 cursor-pointer transition-colors"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                    <span>{t('বিস্তারিত ও ব্যবধান', 'View Details & Margins')}</span>
                                  </button>
                                  {match.completed && match.scoreA !== null && match.scoreB !== null && (
                                    <button
                                      type="button"
                                      disabled={exportingKey === match.id}
                                      onClick={async () => {
                                        setOpenMenuMatchId(null);
                                        setExportingKey(match.id);
                                        try {
                                          const poster = await generateSingleMatchPoster(
                                            settings,
                                            {
                                              stageType: groupStageLabel,
                                              matchTitle: `Match ${match.matchNumber} · ${grp?.name ?? ''}`,
                                              dateLabel: match.dateLabel,
                                              timeLabel: match.timeLabel,
                                              teamA,
                                              teamB,
                                              scoreA: match.scoreA!,
                                              scoreB: match.scoreB!,
                                              sets: match.sets,
                                            },
                                            lang
                                          );
                                          onPreviewPoster(poster);
                                        } finally {
                                          setExportingKey(null);
                                        }
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium text-purple-100 hover:bg-purple-500/20 cursor-pointer transition-colors disabled:opacity-50"
                                    >
                                      <Download className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                      <span>{t('ম্যাচ PNG ডাউনলোড', 'Download Match PNG')}</span>
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Clean Metadata Sub-Strip (sets, margin, live status, time) — zero overlap */}
                      {!isEditingMeta && hasFooterStrip && (
                        <div
                          className={`px-3 py-1.5 border-t border-purple-500/15 bg-[#0F0A1B]/70 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] ${
                            showPrediction ? '' : 'rounded-b-xl'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular min-w-0">
                            {isInProgress && (
                              <span className="font-semibold text-amber-300">
                                {t('চলমান', 'LIVE')}
                              </span>
                            )}
                            {setsSummary ? (
                              <span className={isInProgress ? 'text-amber-200/90' : 'text-purple-200/85'}>
                                {setsSummary}
                              </span>
                            ) : match.completed && margin > 0 ? (
                              <span className="text-purple-300/80">
                                {t(`ব্যবধান ${num(margin)}`, `Margin ${margin}`)}
                              </span>
                            ) : null}
                          </div>

                          {match.timeLabel && (
                            <span className="inline-flex items-center gap-1 text-purple-300/75 ml-auto shrink-0">
                              <Clock className="w-3 h-3 text-purple-300/65" />
                              {tx(match.timeLabel)}
                            </span>
                          )}
                        </div>
                      )}

                      {!isEditingMeta && showPrediction && predictions && (
                        <div className="px-2.5 pb-2.5 pt-2 border-t border-purple-500/15 bg-[#0D0817] rounded-b-xl">
                          <MatchPredictionStrip
                            matchId={match.id}
                            teamAName={`${teamA.captainName} & ${teamA.playerName}`}
                            teamBName={`${teamB.captainName} & ${teamB.playerName}`}
                            summary={predictions.getSummary(match.id)}
                            isApprovedPlayer={isApprovedPlayer}
                            isBusy={predictions.busyKey === toPredictionMatchKey(match.id)}
                            onVote={predictions.castVote}
                            onRequirePlayerAuth={onRequirePlayerAuth}
                            compact
                          />
                        </div>
                      )}

                      {/* Inline Date & Time Editor (opened from More menu) */}
                      {isAdmin && isEditingMeta && onUpdateMatchMeta && (
                        <div className="px-3.5 pb-3 pt-2.5 border-t border-purple-500/20 bg-[#120B21] rounded-b-xl space-y-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-purple-300/80 mr-0.5">
                              {t('তারিখ পরিবর্তন:', 'Move to:')}
                            </span>
                            <button
                              type="button"
                              onClick={() => setDraftDateIso(todayIso)}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer border transition-colors ${
                                draftDateIso === todayIso
                                  ? 'bg-emerald-600 border-emerald-400 text-white'
                                  : 'bg-[#0B0714] border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/15'
                              }`}
                            >
                              {t('আজকে আনুন', 'Today')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDraftDateIso(tomorrowIso)}
                              className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border transition-colors ${
                                draftDateIso === tomorrowIso
                                  ? 'bg-purple-600 border-purple-400 text-white'
                                  : 'bg-[#0B0714] border-purple-500/25 text-purple-200 hover:bg-purple-500/15'
                              }`}
                            >
                              {t('আগামীকাল', 'Tomorrow')}
                            </button>
                            {existingScheduleDays
                              .filter((d) => d.iso !== todayIso && d.iso !== tomorrowIso)
                              .slice(0, 4)
                              .map((d) => (
                                <button
                                  key={d.iso}
                                  type="button"
                                  onClick={() => setDraftDateIso(d.iso)}
                                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border transition-colors ${
                                    draftDateIso === d.iso
                                      ? 'bg-purple-600 border-purple-400 text-white'
                                      : 'bg-[#0B0714] border-purple-500/25 text-purple-200 hover:bg-purple-500/15'
                                  }`}
                                >
                                  {tx(d.dayLabel.replace(/^Group Stage\s*[–-]\s*/i, ''))}
                                </button>
                              ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-purple-300/80 mr-0.5">
                              {t('সময়:', 'Presets:')}
                            </span>
                            {TIME_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setDraftTimeLabel(preset)}
                                className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border transition-colors ${
                                  draftTimeLabel === preset
                                    ? 'bg-purple-600 border-purple-400 text-white'
                                    : 'bg-[#0B0714] border-purple-500/25 text-purple-200 hover:bg-purple-500/15'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="space-y-1 text-[10px] text-purple-300/80">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {t('ক্যালেন্ডার থেকে তারিখ নির্বাচন', 'Pick Date')}
                              </span>
                              <input
                                type="date"
                                value={draftDateIso}
                                onChange={(e) => setDraftDateIso(e.target.value)}
                                aria-label={t('ম্যাচের তারিখ', 'Match Date')}
                                className="w-full rounded-lg bg-[#0B0714] border border-purple-500/35 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-300 [color-scheme:dark]"
                              />
                            </label>
                            <label className="space-y-1 text-[10px] text-purple-300/80">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {t('ম্যাচের সময়', 'Match Time')}
                              </span>
                              <input
                                type="text"
                                value={draftTimeLabel}
                                onChange={(e) => setDraftTimeLabel(e.target.value)}
                                placeholder={t('যেমন: 9:00 PM', 'e.g. 9:00 PM')}
                                aria-label={t('ম্যাচের সময়', 'Match Time')}
                                className="w-full rounded-lg bg-[#0B0714] border border-purple-500/35 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-300"
                              />
                            </label>
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMetaId(null)}
                              className="px-2.5 py-1.5 rounded-lg text-xs text-purple-200 hover:bg-purple-500/15 cursor-pointer"
                            >
                              {t('বাতিল', 'Cancel')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const targetDateIso = draftDateIso.trim();
                                const formattedDate = targetDateIso
                                  ? formatIsoToDateLabel(targetDateIso)
                                  : undefined;
                                const matchedExisting = targetDateIso
                                  ? existingScheduleDays.find((d) => d.iso === targetDateIso)
                                  : undefined;
                                onUpdateMatchMeta(match.id, {
                                  timeLabel: draftTimeLabel.trim(),
                                  ...(formattedDate ? { dateLabel: formattedDate } : {}),
                                  ...(matchedExisting ? { dayLabel: matchedExisting.dayLabel } : {}),
                                });
                                setEditingMetaId(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {t('তারিখ ও সময় সেভ', 'Save Schedule')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Score Input Modal */}
      {isAdmin && activeMatch && activeTeamA && activeTeamB && (
        <ScoreModal
          settings={settings}
          stageType={groupStageLabel}
          match={activeMatch}
          teamA={activeTeamA}
          teamB={activeTeamB}
          groupName={groupMap.get(activeMatch.groupId)?.name ?? ''}
          onSave={onSaveScore}
          onClear={onClearScore}
          onPreviewPoster={onPreviewPoster}
          onClose={() => setActiveMatchId(null)}
        />
      )}

      {/* Read-only Match Result & Margins Dialog for Viewers */}
      {viewingMatch && viewingTeamA && viewingTeamB && (
        <MatchDetailModal
          settings={settings}
          stageType={groupStageLabel}
          match={viewingMatch}
          teamA={viewingTeamA}
          teamB={viewingTeamB}
          groupName={groupMap.get(viewingMatch.groupId)?.name ?? ''}
          onPreviewPoster={onPreviewPoster}
          onClose={() => setViewingMatchId(null)}
        />
      )}
    </div>
  );
};
