import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Image as ImageIcon, Trophy, X } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Match, Team, TournamentSettings } from '../types';
import { generateSingleMatchPoster, type GeneratedPoster } from '../utils/exportImage';
import { VsShield } from './BadmintonArt';

interface MatchDetailModalProps {
  settings: TournamentSettings;
  stageType: 'গ্রুপ ম্যাচ' | 'সেমিফাইনাল' | 'ফাইনাল' | 'Group Match' | 'Semifinal' | 'Final';
  match: Match;
  teamA: Team;
  teamB: Team;
  groupName: string;
  onPreviewPoster: (poster: GeneratedPoster) => void;
  onClose: () => void;
}

export const MatchDetailModal: React.FC<MatchDetailModalProps> = ({
  settings,
  stageType,
  match,
  teamA,
  teamB,
  groupName,
  onPreviewPoster,
  onClose,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const isGroupStage = stageType === 'গ্রুপ ম্যাচ' || stageType === 'Group Match';
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isCompleted = match.completed && match.scoreA !== null && match.scoreB !== null;
  const sets = Array.isArray(match.sets) && match.sets.length >= 1 ? match.sets : null;
  const isInProgress = !isCompleted && Boolean(sets && sets.length > 0 && match.scoreA !== null && match.scoreB !== null);
  const isTriple = Boolean(sets) || (!isCompleted && settings.matchFormat === 'triple');

  const scoreA = match.scoreA ?? 0;
  const scoreB = match.scoreB ?? 0;
  const aWon = isCompleted && scoreA > scoreB;
  const bWon = isCompleted && scoreB > scoreA;
  const winnerTeam = aWon ? teamA : bWon ? teamB : null;

  const totalRallyA = sets ? sets.reduce((sum, g) => sum + g.a, 0) : scoreA;
  const totalRallyB = sets ? sets.reduce((sum, g) => sum + g.b, 0) : scoreB;
  const overallMargin = Math.abs(totalRallyA - totalRallyB);
  const teamADiff = totalRallyA - totalRallyB;
  const teamBDiff = totalRallyB - totalRallyA;

  const formatSigned = (val: number) => `${val >= 0 ? '+' : ''}${num(val)}`;

  const handleExportPoster = async () => {
    if (!isCompleted) return;
    setBusy(true);
    try {
      const matchTitle = isGroupStage
        ? `Match ${match.matchNumber} · ${groupName}`
        : groupName;
      const poster = await generateSingleMatchPoster(
        settings,
        {
          stageType,
          matchTitle,
          dateLabel: match.dateLabel,
          timeLabel: match.timeLabel,
          teamA,
          teamB,
          scoreA,
          scoreB,
          sets: match.sets,
        },
        lang
      );
      onPreviewPoster(poster);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-title"
    >
      <div
        className="court-panel w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl border-purple-400/40 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-purple-500/20">
          <div className="min-w-0">
            <h3 id="match-detail-title" className="text-xl font-bold text-white truncate">
              {isGroupStage
                ? t(
                    `Match ${num(match.matchNumber)} ফলাফল ও ব্যবধান`,
                    `Match ${match.matchNumber} Result & Margins`
                  )
                : t(`${groupName} ফলাফল ও ব্যবধান`, `${tx(groupName)} Result & Margins`)}
            </h3>
            <p className="text-xs text-purple-300/80 mt-1 flex flex-wrap items-center gap-1.5">
              <span>{stageType}</span>
              {groupName && isGroupStage && (
                <>
                  <span>·</span>
                  <span>{tx(groupName)}</span>
                </>
              )}
              <span>·</span>
              <span className={isTriple ? 'text-amber-300 font-semibold' : 'text-purple-200'}>
                {isTriple
                  ? t('ট্রিপল ম্যাচ (বেস্ট অফ ৩)', 'Triple Match (Best of 3)')
                  : t('সিঙ্গেল ম্যাচ', 'Single Match')}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 mt-5">
          {/* Schedule Metadata */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-purple-200/80 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-purple-300" />
              {tx(match.dateLabel)}
            </span>
            {match.timeLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-300" />
                {tx(match.timeLabel)}
              </span>
            )}
          </div>

          {/* Matchup Hero Card */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-[#0B0714] border border-purple-500/30 p-4">
            <div
              className={`rounded-xl p-3 border text-right min-w-0 ${
                aWon
                  ? 'bg-emerald-500/10 border-emerald-400/40'
                  : 'bg-[#140D24] border-purple-500/20'
              }`}
            >
              <div
                className={`text-sm sm:text-base font-bold truncate ${
                  aWon ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {tx(teamA.captainName)}
              </div>
              <div className="text-[11px] text-purple-300/75 truncate mt-0.5">
                {tx(teamA.playerName)}
              </div>
            </div>

            {isCompleted || isInProgress ? (
              <div className="flex flex-col items-center px-1 shrink-0">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-white whitespace-nowrap">
                  <span
                    className={
                      aWon
                        ? 'text-emerald-300'
                        : isInProgress && scoreA > scoreB
                        ? 'text-amber-300'
                        : 'text-purple-200/70'
                    }
                  >
                    {num(scoreA)}
                  </span>
                  <span className="mx-1.5 text-purple-400">–</span>
                  <span
                    className={
                      bWon
                        ? 'text-emerald-300'
                        : isInProgress && scoreB > scoreA
                        ? 'text-amber-300'
                        : 'text-purple-200/70'
                    }
                  >
                    {num(scoreB)}
                  </span>
                </div>
                <span
                  className={`text-[10px] uppercase tracking-wider mt-0.5 ${
                    isInProgress ? 'text-amber-300 font-semibold' : 'text-purple-300/75'
                  }`}
                >
                  {isInProgress
                    ? t('চলমান · সেট', 'In Progress')
                    : sets
                    ? t('সেট জয়', 'Sets Won')
                    : t('চূড়ান্ত স্কোর', 'Final Score')}
                </span>
              </div>
            ) : (
              <VsShield size="sm" />
            )}

            <div
              className={`rounded-xl p-3 border text-left min-w-0 ${
                bWon
                  ? 'bg-emerald-500/10 border-emerald-400/40'
                  : 'bg-[#140D24] border-purple-500/20'
              }`}
            >
              <div
                className={`text-sm sm:text-base font-bold truncate ${
                  bWon ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {tx(teamB.captainName)}
              </div>
              <div className="text-[11px] text-purple-300/75 truncate mt-0.5">
                {tx(teamB.playerName)}
              </div>
            </div>
          </div>

          {isCompleted && winnerTeam ? (
            <>
              {/* Winner Highlight */}
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy className="w-4 h-4 text-emerald-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-emerald-200/80">
                      {t('বিজয়ী দল', 'Match Winner')}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-emerald-300 truncate">
                      {tx(winnerTeam.captainName)} {t('ও', '&')} {tx(winnerTeam.playerName)}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-emerald-200/75">
                    {sets ? t('মোট পয়েন্ট ব্যবধান', 'Total Pt Margin') : t('পয়েন্ট ব্যবধান', 'Point Margin')}
                  </div>
                  <div className="font-mono-tabular text-lg font-extrabold text-emerald-300">
                    +{num(overallMargin)}
                  </div>
                </div>
              </div>

              {/* Triple Match Sets & Game-by-Game Margins */}
              {sets ? (
                <div className="space-y-3">
                  {/* Overall Summary Strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                      <div className="text-[11px] text-purple-300/75">
                        {t('সেট ব্যবধান', 'Set Margin')}
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
                        {num(scoreA)} – {num(scoreB)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                      <div className="text-[11px] text-purple-300/75">
                        {t('মোট পয়েন্ট', 'Total Points')}
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
                        {num(totalRallyA)} – {num(totalRallyB)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                      <div className="text-[11px] text-purple-300/75">
                        {t('পয়েন্ট ব্যবধান', 'Point Diff')}
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-emerald-300 mt-0.5">
                        +{num(overallMargin)}
                      </div>
                    </div>
                  </div>

                  {/* Per-Game Breakdown */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-purple-200/90 px-1">
                      {t('প্রতিটি গেমের স্কোর ও ব্যবধান', 'Game-by-Game Score & Margin')}
                    </div>
                    {sets.map((g, idx) => {
                      const gAWon = g.a > g.b;
                      const gBWon = g.b > g.a;
                      const gMargin = Math.abs(g.a - g.b);
                      const gWinnerName = gAWon ? teamA.captainName : teamB.captainName;
                      const gameTitle =
                        idx === 2
                          ? t('গেম ৩ (ফয়সালা)', 'Game 3 (Decider)')
                          : t(`গেম ${num(idx + 1)}`, `Game ${idx + 1}`);

                      return (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#0B0714] border border-purple-500/25 px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">{gameTitle}</div>
                            <div className="text-[11px] text-purple-300/75 truncate mt-0.5">
                              {tx(gWinnerName)} {t('জয়ী', 'won')}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="font-mono-tabular text-base font-bold text-white">
                              <span className={gAWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                                {num(g.a)}
                              </span>
                              <span className="mx-1.5 text-purple-400">–</span>
                              <span className={gBWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                                {num(g.b)}
                              </span>
                            </div>
                            <div className="font-mono-tabular text-xs font-bold text-emerald-300 min-w-[68px] text-right">
                              {t('ব্যবধান', 'diff')} +{num(gMargin)}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {sets.length === 2 && (
                      <div className="text-[11px] text-purple-300/75 px-1">
                        {t(
                          'প্রথম ২টি গেম জিতে ২–০ ব্যবধানে ম্যাচ শেষ হওয়ায় ৩য় গেম খেলা হয়নি।',
                          'Match ended 2–0 after the first two games, so Game 3 was not needed.'
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Single Match Summary Metrics */
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                    <div className="text-[11px] text-purple-300/75">
                      {t('মোট পয়েন্ট', 'Total Points')}
                    </div>
                    <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
                      {num(scoreA)} – {num(scoreB)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                    <div className="text-[11px] text-purple-300/75">
                      {t('পয়েন্ট ব্যবধান', 'Point Margin')}
                    </div>
                    <div className="font-mono-tabular text-base font-bold text-emerald-300 mt-0.5">
                      +{num(overallMargin)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3 text-center">
                    <div className="text-[11px] text-purple-300/75">
                      {t('নিয়ম', 'Scoring Rule')}
                    </div>
                    <div className="text-xs font-semibold text-purple-100 mt-1">
                      {match.deuceRule ? t('ডিউস চালু', 'Deuce ON') : t('২১ পয়েন্ট', 'First to 21')}
                    </div>
                  </div>
                </div>
              )}

              {/* Team-by-Team Margin & Table Impact */}
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3.5 space-y-2">
                <div className="text-[11px] font-semibold text-purple-300/80">
                  {isGroupStage
                    ? t('পয়েন্ট টেবিল প্রভাব ও দলভিত্তিক ব্যবধান', 'Standings Impact & Team Margins')
                    : t('দলভিত্তিক পয়েন্ট ব্যবধান', 'Team Point Differentials')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[#140D24] px-3 py-2">
                    <span className="text-purple-100 font-medium truncate">
                      {tx(teamA.captainName)}
                    </span>
                    <span
                      className={`font-mono-tabular font-bold shrink-0 ${
                        aWon ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isGroupStage ? (aWon ? '+2 pts · ' : '0 pts · ') : ''}
                      {formatSigned(teamADiff)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[#140D24] px-3 py-2">
                    <span className="text-purple-100 font-medium truncate">
                      {tx(teamB.captainName)}
                    </span>
                    <span
                      className={`font-mono-tabular font-bold shrink-0 ${
                        bWon ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isGroupStage ? (bWon ? '+2 pts · ' : '0 pts · ') : ''}
                      {formatSigned(teamBDiff)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : isInProgress && sets ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-xs text-amber-200">
                {t(
                  'ম্যাচটি চলমান রয়েছে। এখন পর্যন্ত সম্পন্ন হওয়া গেমগুলোর স্কোর নিচে দেওয়া হলো:',
                  'Match is currently in progress. Completed games so far:'
                )}
              </div>
              <div className="space-y-2">
                {sets.map((g, idx) => {
                  const gAWon = g.a > g.b;
                  const gBWon = g.b > g.a;
                  const gMargin = Math.abs(g.a - g.b);
                  const gWinnerName = gAWon ? teamA.captainName : teamB.captainName;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#0B0714] border border-purple-500/25 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          {t(`গেম ${num(idx + 1)}`, `Game ${idx + 1}`)}
                        </div>
                        <div className="text-[11px] text-purple-300/75 truncate mt-0.5">
                          {tx(gWinnerName)} {t('জয়ী', 'won')}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="font-mono-tabular text-base font-bold text-white">
                          <span className={gAWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                            {num(g.a)}
                          </span>
                          <span className="mx-1.5 text-purple-400">–</span>
                          <span className={gBWon ? 'text-emerald-300' : 'text-purple-200/70'}>
                            {num(g.b)}
                          </span>
                        </div>
                        <div className="font-mono-tabular text-xs font-bold text-emerald-300 min-w-[68px] text-right">
                          {t('ব্যবধান', 'diff')} +{num(gMargin)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-4 text-center space-y-1.5">
              <div className="text-sm font-semibold text-purple-100">
                {t('ম্যাচটি এখনো সম্পন্ন হয়নি', 'This match has not been played yet')}
              </div>
              <p className="text-xs text-purple-300/75">
                {t(
                  'খেলা শেষ হলে এখানে বিস্তারিত স্কোর ও প্রতিটি গেমের ব্যবধান দেখা যাবে।',
                  'Detailed scores and game-by-game margins will appear here once completed.'
                )}
              </p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-purple-500/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-purple-500/35 text-xs sm:text-sm font-medium text-purple-100 hover:bg-purple-500/15 cursor-pointer min-h-[44px]"
            >
              {t('বন্ধ করুন', 'Close')}
            </button>
            {isCompleted && (
              <button
                type="button"
                disabled={busy}
                onClick={handleExportPoster}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-xs sm:text-sm font-semibold text-white cursor-pointer min-h-[44px]"
              >
                <ImageIcon className="w-4 h-4" />
                {busy ? t('তৈরি হচ্ছে...', 'Creating...') : t('ফলাফল ছবি', 'Export PNG')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
