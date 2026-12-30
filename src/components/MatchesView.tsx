import React, { useMemo, useState } from 'react';
import { Calendar, CalendarPlus, CheckCircle2, Coins, Download, Eye, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { GameSetScore, Group, Match, MatchFormat, Team, TournamentSettings } from '../types';
import {
  generateDayMatchesPoster,
  generateScoreboardPoster,
  generateSingleMatchPoster,
  type GeneratedPoster,
} from '../utils/exportImage';
import { formatSetsSummary } from '../utils/tournament';
import { VsShield } from './BadmintonArt';
import { MatchDetailModal } from './MatchDetailModal';
import { ScoreModal } from './ScoreModal';

interface MatchesViewProps {
  isAdmin: boolean;
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  defaultDeuceRule: boolean;
  onAddMatch: (input: Omit<Match, 'id' | 'matchNumber' | 'scoreA' | 'scoreB' | 'completed'>) => void;
  onDeleteMatch: (matchId: string) => void;
  onSaveScore: (
    matchId: string,
    scoreA: number,
    scoreB: number,
    deuceRule: boolean,
    sets?: GameSetScore[]
  ) => void;
  onClearScore: (matchId: string) => void;
  onAutoSchedule: (matchesPerDay: number, startDateIso: string, replaceExisting: boolean) => void;
  onChangeMatchFormat?: (format: MatchFormat) => void;
  onOpenCoinToss?: () => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  isAdmin,
  settings,
  groups,
  teams,
  matches,
  defaultDeuceRule,
  onAddMatch,
  onDeleteMatch,
  onSaveScore,
  onClearScore,
  onAutoSchedule,
  onChangeMatchFormat,
  onOpenCoinToss,
  onPreviewPoster,
}) => {
  const { t, num } = useLanguage();
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showManualForm, setShowManualForm] = useState(false);
  const [showAutoForm, setShowAutoForm] = useState(false);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [viewingMatchId, setViewingMatchId] = useState<string | null>(null);
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);
  const [mGroupId, setMGroupId] = useState<string>(sortedGroups[0]?.id ?? '');
  const [mTeamA, setMTeamA] = useState<string>('');
  const [mTeamB, setMTeamB] = useState<string>('');
  const [mDayLabel, setMDayLabel] = useState('Group Stage – Day 1');
  const [mDateLabel, setMDateLabel] = useState('29 December 2026 (Tuesday)');
  const [mTimeLabel, setMTimeLabel] = useState('');

  const [autoPerDay, setAutoPerDay] = useState(3);
  const [autoStartDate, setAutoStartDate] = useState('2026-12-29');
  const [autoReplace, setAutoReplace] = useState(true);
  const currentMatchFormat: MatchFormat = settings.matchFormat === 'triple' ? 'triple' : 'single';

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const effectiveGroupId = groupMap.has(mGroupId) ? mGroupId : sortedGroups[0]?.id ?? '';
  const teamsInSelectedGroup = teams.filter((t) => t.groupId === effectiveGroupId);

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
    const map = new Map<string, { key: string; dayLabel: string; dateLabel: string; items: Match[] }>();
    for (const m of filteredMatches) {
      const key = `${m.dayLabel}|||${m.dateLabel}`;
      const existing = map.get(key);
      if (existing) existing.items.push(m);
      else map.set(key, { key, dayLabel: m.dayLabel, dateLabel: m.dateLabel, items: [m] });
    }
    return Array.from(map.values());
  }, [filteredMatches]);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveGroupId || !mTeamA || !mTeamB || mTeamA === mTeamB) return;
    onAddMatch({
      groupId: effectiveGroupId,
      dayLabel: mDayLabel.trim() || 'Group Stage',
      dateLabel: mDateLabel.trim() || 'TBD',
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
    <div className="space-y-8">
      {/* Header */}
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/22 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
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
                const poster = await generateScoreboardPoster(settings, groups, teams, matches);
                onPreviewPoster(poster);
              } finally {
                setExportingKey(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exportingKey === 'all' ? t('তৈরি হচ্ছে...', 'Exporting...') : t('স্কোরবোর্ড ছবি', 'Export PNG')}
          </button>
          {isAdmin && (
            <>
              {onChangeMatchFormat && (
                <div className="flex items-center p-1 rounded-xl bg-[#100B1B] border border-purple-500/25">
                  <button
                    type="button"
                    onClick={() => onChangeMatchFormat('single')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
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
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      currentMatchFormat === 'triple'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-purple-200/75 hover:text-white'
                    }`}
                  >
                    {t('ট্রিপল (BO3)', 'Triple (BO3)')}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !showAutoForm;
                  if (nextOpen) {
                    setAutoReplace(completedCount === 0);
                  }
                  setShowAutoForm(nextOpen);
                  setShowManualForm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <CalendarPlus className="w-4 h-4 text-purple-300" />
                {t('অটো শিডিউল', 'Auto Schedule')}
              </button>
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
            </>
          )}
        </div>
      </div>

      {/* Auto Round-Robin Panel (Fully Randomized) */}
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
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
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
          <h3 className="text-base font-bold text-white">নতুন ম্যাচ শিডিউল করুন</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>গ্রুপ</span>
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
              <span>দল ১ (Team A)</span>
              <select
                value={mTeamA}
                onChange={(e) => setMTeamA(e.target.value)}
                required
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white"
              >
                <option value="">নির্বাচন করুন...</option>
                {teamsInSelectedGroup.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.captainName} ({t.playerName})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>দল ২ (Team B)</span>
              <select
                value={mTeamB}
                onChange={(e) => setMTeamB(e.target.value)}
                required
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white"
              >
                <option value="">নির্বাচন করুন...</option>
                {teamsInSelectedGroup
                  .filter((t) => t.id !== mTeamA)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.captainName} ({t.playerName})
                    </option>
                  ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>দিন / স্টেজ</span>
              <input
                type="text"
                value={mDayLabel}
                onChange={(e) => setMDayLabel(e.target.value)}
                placeholder="Group Stage – Day 1"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>তারিখ</span>
              <input
                type="text"
                value={mDateLabel}
                onChange={(e) => setMDateLabel(e.target.value)}
                placeholder="29 December 2026 (Tuesday)"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>সময় (ঐচ্ছিক)</span>
              <input
                type="text"
                value={mTimeLabel}
                onChange={(e) => setMTimeLabel(e.target.value)}
                placeholder="7:30 PM"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-purple-200 hover:bg-purple-500/10 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={!mTeamA || !mTeamB || mTeamA === mTeamB}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-sm font-semibold text-white cursor-pointer"
            >
              ম্যাচ যুক্ত করুন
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
              ? isAdmin
                ? t('কোনো ম্যাচ শিডিউল করা হয়নি।', 'No matches scheduled yet.')
                : t('এখনো কোনো ম্যাচ শিডিউল করা হয়নি।', 'No matches scheduled yet.')
              : t('এই ফিল্টারে কোনো ম্যাচ পাওয়া যায়নি।', 'No matches match this filter.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          {dayBuckets.map((bucket) => (
            <div key={bucket.key} className="court-panel rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-purple-500/20">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-white truncate">
                    <Calendar className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="truncate">{bucket.dateLabel}</span>
                  </div>
                  <div className="text-xs text-purple-300/75 mt-0.5">
                    {bucket.dayLabel} · {num(bucket.items.length)} {t('টি ম্যাচ', 'matches')}
                  </div>
                </div>
                  <button
                    type="button"
                    disabled={exportingKey === bucket.key}
                    onClick={async () => {
                      setExportingKey(bucket.key);
                      try {
                        const poster = await generateDayMatchesPoster(settings, {
                          stageType: 'গ্রুপ ম্যাচ',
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
                        });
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

              {/* Match rows */}
              <div className="space-y-3">
                {bucket.items.map((match) => {
                  const teamA = teamMap.get(match.teamAId);
                  const teamB = teamMap.get(match.teamBId);
                  const grp = groupMap.get(match.groupId);
                  if (!teamA || !teamB) return null;

                  const aWon = match.completed && (match.scoreA ?? 0) > (match.scoreB ?? 0);
                  const bWon = match.completed && (match.scoreB ?? 0) > (match.scoreA ?? 0);
                  const setsSummary = formatSetsSummary(match.sets);
                  const isTripleMatch = Array.isArray(match.sets) && match.sets.length >= 2;
                  const margin =
                    match.completed && match.scoreA !== null && match.scoreB !== null
                      ? isTripleMatch
                        ? Math.abs(
                            match.sets!.reduce((s, g) => s + g.a, 0) -
                              match.sets!.reduce((s, g) => s + g.b, 0)
                          )
                        : Math.abs(match.scoreA - match.scoreB)
                      : 0;

                  return (
                    <div
                      key={match.id}
                      className="rounded-xl bg-[#0B0714] border border-purple-500/30 hover:border-purple-400/60 transition-colors overflow-hidden"
                    >
                      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3 pr-2 sm:pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            isAdmin ? setActiveMatchId(match.id) : setViewingMatchId(match.id)
                          }
                          className="self-stretch px-2.5 sm:px-3.5 py-3.5 bg-gradient-to-b from-[#581C87]/90 to-[#3B0764]/90 text-xs font-bold text-purple-50 whitespace-nowrap flex flex-col items-center justify-center cursor-pointer"
                        >
                          <span>Match {match.matchNumber}</span>
                          {grp && (
                            <span className="text-[10px] font-normal text-purple-200/80 mt-0.5">
                              {grp.name}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isAdmin ? setActiveMatchId(match.id) : setViewingMatchId(match.id)
                          }
                          className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-3 text-left min-w-0 cursor-pointer"
                        >
                          <div className="text-right min-w-0">
                            <div
                              className={`text-sm sm:text-base font-semibold truncate ${
                                aWon ? 'text-emerald-300' : 'text-white'
                              }`}
                            >
                              {teamA.captainName}
                            </div>
                            <div className="text-[11px] text-purple-300/65 truncate hidden sm:block">
                              {teamA.playerName}
                            </div>
                          </div>

                          {match.completed && match.scoreA !== null && match.scoreB !== null ? (
                            <div className="flex flex-col items-center px-1 shrink-0">
                              <span className="font-mono-tabular text-sm sm:text-base font-bold text-purple-100 whitespace-nowrap">
                                <span className={aWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                                  {match.scoreA}
                                </span>
                                <span className="mx-1 text-purple-400">–</span>
                                <span className={bWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                                  {match.scoreB}
                                </span>
                              </span>
                              <span className="font-mono-tabular text-[10px] text-purple-300/80 whitespace-nowrap">
                                {setsSummary ? setsSummary : `${t('ব্যবধান', 'diff')} ${margin}`}
                              </span>
                            </div>
                          ) : (
                            <VsShield size="sm" />
                          )}

                          <div className="text-left min-w-0">
                            <div
                              className={`text-sm sm:text-base font-semibold truncate ${
                                bWon ? 'text-emerald-300' : 'text-white'
                              }`}
                            >
                              {teamB.captainName}
                            </div>
                            <div className="text-[11px] text-purple-300/65 truncate hidden sm:block">
                              {teamB.playerName}
                            </div>
                          </div>
                        </button>

                        {/* Action buttons: Download Match Image, Edit/Score, Delete */}
                        <div className="flex items-center gap-1 shrink-0">
                          {match.completed && match.scoreA !== null && match.scoreB !== null && (
                            <button
                              type="button"
                              disabled={exportingKey === match.id}
                              onClick={async () => {
                                setExportingKey(match.id);
                                try {
                                  const poster = await generateSingleMatchPoster(settings, {
                                    stageType: 'গ্রুপ ম্যাচ',
                                    matchTitle: `Match ${match.matchNumber} · ${grp?.name ?? ''}`,
                                    dateLabel: match.dateLabel,
                                    timeLabel: match.timeLabel,
                                    teamA,
                                    teamB,
                                    scoreA: match.scoreA!,
                                    scoreB: match.scoreB!,
                                    sets: match.sets,
                                  });
                                  onPreviewPoster(poster);
                                } finally {
                                  setExportingKey(null);
                                }
                              }}
                              aria-label="ম্যাচের স্কোর ছবি ডাউনলোড"
                              title="ম্যাচের স্কোর ছবি"
                              className="p-2 rounded-lg text-purple-300 hover:text-white hover:bg-purple-500/20 cursor-pointer min-h-[38px] min-w-[34px] flex items-center justify-center"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!isAdmin && (
                            <button
                              type="button"
                              onClick={() => setViewingMatchId(match.id)}
                              aria-label={t('ম্যাচের বিস্তারিত ও ব্যবধান দেখুন', 'View match margins')}
                              title={t('বিস্তারিত ও ব্যবধান', 'Details & Margins')}
                              className="p-2 rounded-lg text-purple-200/85 hover:text-white hover:bg-purple-500/20 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => setActiveMatchId(match.id)}
                                className={`px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[38px] transition-colors ${
                                  match.completed
                                    ? 'text-emerald-300 hover:bg-emerald-500/15 inline-flex items-center gap-1'
                                    : 'bg-purple-600 hover:bg-purple-500 text-white'
                                }`}
                              >
                                {match.completed ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">এডিট</span>
                                  </>
                                ) : (
                                  'স্কোর দিন'
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMatch(match.id)}
                                aria-label={`Match ${match.matchNumber} মুছুন`}
                                className="p-2 rounded-lg text-rose-300/60 hover:text-rose-200 hover:bg-rose-500/15 cursor-pointer min-h-[38px] min-w-[34px] flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {match.timeLabel && (
                        <div className="px-3 pb-2 text-[11px] text-purple-300/60 border-t border-purple-500/10 pt-1">
                          সময়: {match.timeLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Score Input Modal */}
      {isAdmin && activeMatch && activeTeamA && activeTeamB && (
        <ScoreModal
          settings={settings}
          stageType="গ্রুপ ম্যাচ"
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

      {/* Read-only Match Result & Margins Dialog for Players & Viewers */}
      {!isAdmin && viewingMatch && viewingTeamA && viewingTeamB && (
        <MatchDetailModal
          settings={settings}
          stageType="গ্রুপ ম্যাচ"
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
