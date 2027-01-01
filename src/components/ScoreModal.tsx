import React, { useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle2, Image as ImageIcon, Minus, Plus, RotateCcw, Trophy, X } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { GameSetScore, Match, MatchFormat, Team, TournamentSettings } from '../types';
import { generateSingleMatchPoster, type GeneratedPoster, type PosterStageType } from '../utils/exportImage';
import {
  validateMatchScore,
  validateTripleMatchScore,
} from '../utils/tournament';
import { VsShield } from './BadmintonArt';

interface ScoreModalProps {
  settings: TournamentSettings;
  stageType: PosterStageType;
  match: Match;
  teamA: Team;
  teamB: Team;
  groupName: string;
  onSave: (
    matchId: string,
    scoreA: number,
    scoreB: number,
    deuceRule: boolean,
    sets?: GameSetScore[],
    completed?: boolean
  ) => void;
  onClear: (matchId: string) => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
  onClose: () => void;
  isCancelled?: boolean;
  onCancelMatch?: () => void;
  onRestoreMatch?: () => void;
}

export const ScoreModal: React.FC<ScoreModalProps> = ({
  settings,
  stageType,
  match,
  teamA,
  teamB,
  groupName,
  onSave,
  onClear,
  onPreviewPoster,
  onClose,
  isCancelled = false,
  onCancelMatch,
  onRestoreMatch,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const isGroupStage = stageType === 'গ্রুপ ম্যাচ' || stageType === 'Group Match';
  const hasExistingSets = Array.isArray(match.sets) && match.sets.length >= 1;
  const activeFormat: MatchFormat = hasExistingSets
    ? 'triple'
    : settings.matchFormat === 'triple'
    ? 'triple'
    : 'single';

  const [scoreA, setScoreA] = useState<string>(match.scoreA !== null ? String(match.scoreA) : '');
  const [scoreB, setScoreB] = useState<string>(match.scoreB !== null ? String(match.scoreB) : '');
  const [setInputs, setSetInputs] = useState<Array<{ a: string; b: string }>>(() => [
    {
      a: match.sets?.[0]?.a !== undefined ? String(match.sets[0].a) : '',
      b: match.sets?.[0]?.b !== undefined ? String(match.sets[0].b) : '',
    },
    {
      a: match.sets?.[1]?.a !== undefined ? String(match.sets[1].a) : '',
      b: match.sets?.[1]?.b !== undefined ? String(match.sets[1].b) : '',
    },
    {
      a: match.sets?.[2]?.a !== undefined ? String(match.sets[2].a) : '',
      b: match.sets?.[2]?.b !== undefined ? String(match.sets[2].b) : '',
    },
  ]);
  const [deuceRule, setDeuceRule] = useState<boolean>(match.deuceRule);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const parsedA = scoreA === '' ? null : Number(scoreA);
  const parsedB = scoreB === '' ? null : Number(scoreB);
  const singleValidation = validateMatchScore(parsedA, parsedB, deuceRule);

  const parsedSets = useMemo(
    () =>
      setInputs.map((s) => ({
        a: s.a === '' ? null : Number(s.a),
        b: s.b === '' ? null : Number(s.b),
      })),
    [setInputs]
  );
  const tripleValidation = useMemo(
    () => validateTripleMatchScore(parsedSets, deuceRule),
    [parsedSets, deuceRule]
  );

  const isTriple = activeFormat === 'triple';
  const canSave = isTriple ? tripleValidation.canSaveProgress : singleValidation.valid;
  const isCompleteSave = isTriple ? tripleValidation.isMatchComplete : singleValidation.valid;

  const stepScore = (side: 'A' | 'B', delta: number) => {
    const maxCap = deuceRule ? 30 : 21;
    if (side === 'A') {
      const next = Math.min(maxCap, Math.max(0, (parsedA ?? 0) + delta));
      setScoreA(String(next));
    } else {
      const next = Math.min(maxCap, Math.max(0, (parsedB ?? 0) + delta));
      setScoreB(String(next));
    }
  };

  const updateSetField = (idx: number, side: 'a' | 'b', val: string) => {
    setSetInputs((prev) => prev.map((row, i) => (i === idx ? { ...row, [side]: val } : row)));
  };

  const setQuickSetScore = (idx: number, a: number, b: number) => {
    setSetInputs((prev) => prev.map((row, i) => (i === idx ? { a: String(a), b: String(b) } : row)));
  };

  const openMatchImage = async (sA: number, sB: number, sets?: GameSetScore[]) => {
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
          scoreA: sA,
          scoreB: sB,
          sets,
        },
        lang
      );
      onPreviewPoster(poster);
    } finally {
      setBusy(false);
    }
  };

  const commitSave = (requireComplete = false) => {
    if (isTriple) {
      if (!tripleValidation.canSaveProgress || !tripleValidation.sets) return null;
      if (requireComplete && !tripleValidation.isMatchComplete) return null;
      onSave(
        match.id,
        tripleValidation.setsWonA,
        tripleValidation.setsWonB,
        deuceRule,
        tripleValidation.sets,
        tripleValidation.isMatchComplete
      );
      return {
        sA: tripleValidation.setsWonA,
        sB: tripleValidation.setsWonB,
        sets: tripleValidation.sets,
      };
    }
    if (!singleValidation.valid || parsedA === null || parsedB === null) return null;
    onSave(match.id, parsedA, parsedB, deuceRule, undefined, true);
    return { sA: parsedA, sB: parsedB, sets: undefined };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitSave(false)) return;
    onClose();
  };

  const handleSaveAndPreview = async () => {
    const saved = commitSave(true);
    if (!saved) return;
    await openMatchImage(saved.sA, saved.sB, saved.sets);
    onClose();
  };

  const anySetInput = setInputs.some((s) => s.a !== '' || s.b !== '');
  const renderSetRow = (idx: number, label: string, accent: 'default' | 'decider' = 'default') => {
    const row = setInputs[idx];
    const pA = parsedSets[idx].a;
    const pB = parsedSets[idx].b;
    const v = validateMatchScore(pA, pB, deuceRule);
    const hasVal = row.a !== '' || row.b !== '';
    const aWonSet = v.valid && v.winner === 'A';
    const bWonSet = v.valid && v.winner === 'B';

    return (
      <div
        key={idx}
        className={`rounded-xl border p-3.5 space-y-2.5 ${
          accent === 'decider'
            ? 'border-amber-400/45 bg-amber-500/8'
            : 'border-purple-500/30 bg-[#0B0714]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <span>{label}</span>
            {v.valid && v.winner && (
              <span className="text-[11px] font-semibold text-emerald-300">
                · {tx(v.winner === 'A' ? teamA.captainName : teamB.captainName)}{' '}
                {t('জয়ী', 'won')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setQuickSetScore(idx, 21, pB !== null && pB < 20 ? pB : 15)}
              className="px-2 py-0.5 rounded-md border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
            >
              A {num(21)}
            </button>
            <button
              type="button"
              onClick={() => setQuickSetScore(idx, pA !== null && pA < 20 ? pA : 15, 21)}
              className="px-2 py-0.5 rounded-md border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
            >
              B {num(21)}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
          <div className="text-center space-y-1">
            <div
              className={`text-[11px] font-medium truncate ${
                aWonSet ? 'text-emerald-300' : 'text-purple-200/80'
              }`}
            >
              {tx(teamA.captainName)}
            </div>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={30}
              value={row.a}
              onChange={(e) => updateSetField(idx, 'a', e.target.value)}
              placeholder="0"
              aria-label={`${label} ${teamA.captainName}`}
              className={`w-full rounded-xl bg-[#160F26] border py-2 text-center font-mono-tabular text-2xl font-bold text-white focus:outline-none ${
                aWonSet
                  ? 'border-emerald-400/60'
                  : 'border-purple-400/35 focus:border-purple-300'
              }`}
            />
          </div>
          <span className="text-purple-400 font-bold text-lg pt-4">–</span>
          <div className="text-center space-y-1">
            <div
              className={`text-[11px] font-medium truncate ${
                bWonSet ? 'text-emerald-300' : 'text-purple-200/80'
              }`}
            >
              {tx(teamB.captainName)}
            </div>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={30}
              value={row.b}
              onChange={(e) => updateSetField(idx, 'b', e.target.value)}
              placeholder="0"
              aria-label={`${label} ${teamB.captainName}`}
              className={`w-full rounded-xl bg-[#160F26] border py-2 text-center font-mono-tabular text-2xl font-bold text-white focus:outline-none ${
                bWonSet
                  ? 'border-emerald-400/60'
                  : 'border-purple-400/35 focus:border-purple-300'
              }`}
            />
          </div>
        </div>

        {hasVal && !v.valid && (
          <div className="text-[11px] text-rose-300 pt-0.5">{v.error}</div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
    >
      <div
        className="court-panel w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl border-purple-400/40 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-purple-500/20">
          <div>
            <h3 id="score-modal-title" className="text-xl font-bold text-white">
              {isGroupStage
                ? t(
                    `Match ${num(match.matchNumber)} স্কোর ইনপুট`,
                    `Match ${match.matchNumber} Score`
                  )
                : t(`${groupName} স্কোর ইনপুট`, `${tx(groupName)} Score`)}
            </h3>
            <p className="text-xs text-purple-300/80 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>{stageType}</span>
              <span>·</span>
              <span>{tx(groupName)}</span>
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
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 mt-5">
          {/* Deuce rule switch */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0714] border border-purple-500/25 px-3.5 py-2.5">
            <div className="text-xs">
              <div className="font-semibold text-purple-50">
                {deuceRule
                  ? t('ডিউস নিয়ম চালু (২১+, ২ লিড, সর্বোচ্চ ৩০)', 'Deuce rule ON (21+, 2-pt lead, max 30)')
                  : t('সহজ নিয়ম (সর্বোচ্চ ২১ পয়েন্ট)', 'Simple rule (first to 21)')}
              </div>
              <div className="text-purple-300/70 mt-0.5">
                {deuceRule
                  ? t('২০–২০ হলে ২ পয়েন্ট ব্যবধানে জিততে হবে', 'At 20–20, must lead by 2 points')
                  : t('যেকোনো দল ২১ পয়েন্টে পৌঁছালেই জয়ী', 'First team to reach 21 wins')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDeuceRule((v) => !v)}
              role="switch"
              aria-checked={deuceRule}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                deuceRule ? 'bg-purple-600' : 'bg-purple-950 border border-purple-500/40'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                  deuceRule ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {(onCancelMatch || onRestoreMatch) && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                isCancelled
                  ? 'border-rose-400/40 bg-rose-500/12 text-rose-100'
                  : 'border-orange-400/30 bg-orange-500/8 text-orange-100'
              }`}
            >
              <div className="inline-flex items-center gap-2 min-w-0">
                <Ban className={`w-4 h-4 shrink-0 ${isCancelled ? 'text-rose-300' : 'text-orange-300'}`} />
                <span>
                  {isCancelled
                    ? t(
                        'এই ম্যাচটি ক্যান্সেল করা হয়েছে। চাইলে আবার চালু করুন বা নতুন স্কোর সেভ করুন।',
                        'This match is cancelled. Restore it or enter a score to reactivate.'
                      )
                    : t(
                        'এই ম্যাচটি না হলে এখান থেকে ক্যান্সেল করতে পারবেন।',
                        'If this match will not be played, cancel it here.'
                      )}
                </span>
              </div>
              {isCancelled ? (
                onRestoreMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreMatch();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-200 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('আবার চালু করুন', 'Restore Match')}
                  </button>
                )
              ) : (
                onCancelMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      onCancelMatch();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 px-3 py-1.5 text-xs font-semibold text-rose-200 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {t('ম্যাচ ক্যান্সেল করুন', 'Cancel Match')}
                  </button>
                )
              )}
            </div>
          )}

          {isTriple ? (
            <div className="space-y-3">
              {/* Live Set Tally Banner */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-purple-500/25 bg-[#120B21] px-4 py-2.5">
                <div className="text-right min-w-0">
                  <div className="text-xs font-bold text-white truncate">{tx(teamA.captainName)}</div>
                  <div className="text-[11px] text-purple-300/70 truncate">{tx(teamA.playerName)}</div>
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-white px-2">
                  <span className={tripleValidation.setsWonA > tripleValidation.setsWonB ? 'text-emerald-300' : ''}>
                    {tripleValidation.setsWonA}
                  </span>
                  <span className="mx-1.5 text-purple-400">–</span>
                  <span className={tripleValidation.setsWonB > tripleValidation.setsWonA ? 'text-emerald-300' : ''}>
                    {tripleValidation.setsWonB}
                  </span>
                </div>
                <div className="text-left min-w-0">
                  <div className="text-xs font-bold text-white truncate">{tx(teamB.captainName)}</div>
                  <div className="text-[11px] text-purple-300/70 truncate">{tx(teamB.playerName)}</div>
                </div>
              </div>

              {renderSetRow(0, t('গেম ১', 'Game 1'))}
              {renderSetRow(1, t('গেম ২', 'Game 2'))}

              {tripleValidation.earlyWin && (
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/40 px-3.5 py-2.5 text-xs text-emerald-200 font-medium">
                  {t(
                    'প্রথম ২টি গেম জিতে ম্যাচ শেষ (২–০)! ৩য় গেম খেলার প্রয়োজন নেই।',
                    'Match finished 2–0 after the first two games! Game 3 is not needed.'
                  )}
                </div>
              )}

              {tripleValidation.needsThird && (
                <>
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2 text-xs text-amber-200">
                    {t(
                      '১–১ সমতা! এখনই এই অবস্থা সেভ করে রাখতে পারেন, অথবা ৩য় গেমের স্কোর দিয়ে ম্যাচ শেষ করুন।',
                      'Tied 1–1! Save progress now or enter Game 3 (decider) to finish.'
                    )}
                  </div>
                  {renderSetRow(2, t('গেম ৩ (ফয়সালা)', 'Game 3 (Decider)'), 'decider')}
                </>
              )}

              {tripleValidation.canSaveProgress && !tripleValidation.isMatchComplete && !tripleValidation.needsThird && (
                <div className="rounded-xl bg-purple-500/12 border border-purple-400/35 px-3.5 py-2.5 text-xs text-purple-100">
                  {t(
                    'গেম ১-এর স্কোর প্রস্তুত! এখনই সেভ করে রাখুন — পরের গেম শেষ হলে আবার খুলে বাকি স্কোর ইনপুট দিতে পারবেন।',
                    'Game 1 is ready! You can save progress now and add Game 2 later.'
                  )}
                </div>
              )}

              {!tripleValidation.valid && !tripleValidation.canSaveProgress && anySetInput && tripleValidation.error && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200">
                  {tripleValidation.error}
                </div>
              )}

              {tripleValidation.valid && tripleValidation.winner && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>
                      {t('বিজয়ী:', 'Winner:')}{' '}
                      {tx(tripleValidation.winner === 'A' ? teamA.captainName : teamB.captainName)} (
                      <span className="font-mono-tabular">
                        {tripleValidation.setsWonA}–{tripleValidation.setsWonB}
                      </span>
                      )
                    </span>
                  </div>
                  {isGroupStage && (
                    <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-emerald-500/20">
                      <div>
                        <span className="text-purple-200/80">{tx(teamA.captainName)}: </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            tripleValidation.winner === 'A' ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {tripleValidation.winner === 'A' ? '+2 pts' : '0 pts'} ·{' '}
                          {tripleValidation.totalA - tripleValidation.totalB >= 0 ? '+' : ''}
                          {tripleValidation.totalA - tripleValidation.totalB}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-purple-200/80">{tx(teamB.captainName)}: </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            tripleValidation.winner === 'B' ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {tripleValidation.winner === 'B' ? '+2 pts' : '0 pts'} ·{' '}
                          {tripleValidation.totalB - tripleValidation.totalA >= 0 ? '+' : ''}
                          {tripleValidation.totalB - tripleValidation.totalA}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Single-game scoreboard counters */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                {/* Team A */}
                <div className="rounded-xl bg-[#0B0714] border border-purple-500/30 p-3.5 text-center space-y-3">
                  <div>
                    <div className="text-sm font-bold text-white truncate">{tx(teamA.captainName)}</div>
                    <div className="text-[11px] text-purple-300/70 truncate">{tx(teamA.playerName)}</div>
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={30}
                    value={scoreA}
                    onChange={(e) => setScoreA(e.target.value)}
                    placeholder="0"
                    aria-label={t(`${teamA.captainName} স্কোর`, `${teamA.captainName} score`)}
                    className="w-full rounded-xl bg-[#160F26] border border-purple-400/40 py-2.5 text-center font-mono-tabular text-3xl font-bold text-white focus:outline-none focus:border-purple-300"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => stepScore('A', -1)}
                      aria-label={t('১ পয়েন্ট কমান', 'Decrease score')}
                      className="min-h-[42px] rounded-lg bg-purple-950/70 hover:bg-purple-900/70 text-purple-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepScore('A', 1)}
                      aria-label={t('১ পয়েন্ট বাড়ান', 'Increase score')}
                      className="min-h-[42px] rounded-lg bg-purple-700 hover:bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <VsShield size="sm" />

                {/* Team B */}
                <div className="rounded-xl bg-[#0B0714] border border-purple-500/30 p-3.5 text-center space-y-3">
                  <div>
                    <div className="text-sm font-bold text-white truncate">{tx(teamB.captainName)}</div>
                    <div className="text-[11px] text-purple-300/70 truncate">{tx(teamB.playerName)}</div>
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={30}
                    value={scoreB}
                    onChange={(e) => setScoreB(e.target.value)}
                    placeholder="0"
                    aria-label={t(`${teamB.captainName} স্কোর`, `${teamB.captainName} score`)}
                    className="w-full rounded-xl bg-[#160F26] border border-purple-400/40 py-2.5 text-center font-mono-tabular text-3xl font-bold text-white focus:outline-none focus:border-purple-300"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => stepScore('B', -1)}
                      aria-label={t('১ পয়েন্ট কমান', 'Decrease score')}
                      className="min-h-[42px] rounded-lg bg-purple-950/70 hover:bg-purple-900/70 text-purple-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepScore('B', 1)}
                      aria-label={t('১ পয়েন্ট বাড়ান', 'Increase score')}
                      className="min-h-[42px] rounded-lg bg-purple-700 hover:bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick preset helper buttons */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-purple-300/70">{t('দ্রুত সেট:', 'Quick set:')}</span>
                <button
                  type="button"
                  onClick={() => {
                    setScoreA('21');
                    setScoreB(String(parsedB !== null && parsedB < 20 ? parsedB : 15));
                  }}
                  className="px-2.5 py-1 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
                >
                  {tx(teamA.captainName)} {num(21)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScoreA(String(parsedA !== null && parsedA < 20 ? parsedA : 15));
                    setScoreB('21');
                  }}
                  className="px-2.5 py-1 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
                >
                  {tx(teamB.captainName)} {num(21)}
                </button>
              </div>

              {/* Validation error OR live point impact preview */}
              {!singleValidation.valid && (scoreA !== '' || scoreB !== '') && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200">
                  {singleValidation.error}
                </div>
              )}

              {singleValidation.valid && singleValidation.winner && singleValidation.margin !== undefined && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>
                      {t('বিজয়ী:', 'Winner:')}{' '}
                      {tx(singleValidation.winner === 'A' ? teamA.captainName : teamB.captainName)} (
                      {t('ব্যবধান', 'margin')}{' '}
                      <span className="font-mono-tabular">+{singleValidation.margin}</span>)
                    </span>
                  </div>
                  {isGroupStage && (
                    <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-emerald-500/20">
                      <div>
                        <span className="text-purple-200/80">{tx(teamA.captainName)}: </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            singleValidation.winner === 'A' ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {singleValidation.winner === 'A' ? '+2 pts' : '0 pts'} ·{' '}
                          {singleValidation.winner === 'A'
                            ? `+${singleValidation.margin}`
                            : `-${singleValidation.margin}`}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-purple-200/80">{tx(teamB.captainName)}: </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            singleValidation.winner === 'B' ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {singleValidation.winner === 'B' ? '+2 pts' : '0 pts'} ·{' '}
                          {singleValidation.winner === 'B'
                            ? `+${singleValidation.margin}`
                            : `-${singleValidation.margin}`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-purple-500/20">
            {match.completed || (Array.isArray(match.sets) && match.sets.length > 0) ? (
              <button
                type="button"
                onClick={() => {
                  onClear(match.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('মুছুন', 'Clear')}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-purple-500/30 text-xs sm:text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer min-h-[40px]"
              >
                {t('বাতিল', 'Cancel')}
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={!isCompleteSave || busy}
                onClick={handleSaveAndPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-400/45 bg-purple-900/45 hover:bg-purple-800/55 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-purple-100 cursor-pointer min-h-[42px]"
              >
                <ImageIcon className="w-4 h-4 text-purple-300" />
                {busy ? t('তৈরি হচ্ছে...', 'Creating...') : t('সেভ ও ছবি', 'Save & PNG')}
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold text-white cursor-pointer min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isTriple && canSave && !isCompleteSave
                  ? t('চলমান স্কোর সেভ', 'Save Progress')
                  : t('সেভ করুন', 'Save')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
