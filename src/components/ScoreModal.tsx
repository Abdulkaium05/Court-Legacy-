import React, { useEffect, useState } from 'react';
import { CheckCircle2, Image as ImageIcon, Minus, Plus, RotateCcw, Trophy, X } from 'lucide-react';
import type { Match, Team, TournamentSettings } from '../types';
import { generateSingleMatchPoster, type GeneratedPoster } from '../utils/exportImage';
import { toBanglaNum, validateMatchScore } from '../utils/tournament';
import { VsShield } from './BadmintonArt';

interface ScoreModalProps {
  settings: TournamentSettings;
  stageType: 'গ্রুপ ম্যাচ' | 'সেমিফাইনাল' | 'ফাইনাল';
  match: Match;
  teamA: Team;
  teamB: Team;
  groupName: string;
  onSave: (matchId: string, scoreA: number, scoreB: number, deuceRule: boolean) => void;
  onClear: (matchId: string) => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
  onClose: () => void;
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
}) => {
  const [scoreA, setScoreA] = useState<string>(match.scoreA !== null ? String(match.scoreA) : '');
  const [scoreB, setScoreB] = useState<string>(match.scoreB !== null ? String(match.scoreB) : '');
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
  const validation = validateMatchScore(parsedA, parsedB, deuceRule);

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

  const setQuickScore = (a: number, b: number) => {
    setScoreA(String(a));
    setScoreB(String(b));
  };

  const openMatchImage = async (sA: number, sB: number) => {
    setBusy(true);
    try {
      const matchTitle =
        stageType === 'গ্রুপ ম্যাচ'
          ? `Match ${match.matchNumber} · ${groupName}`
          : groupName;
      const poster = await generateSingleMatchPoster(settings, {
        stageType,
        matchTitle,
        dateLabel: match.dateLabel,
        timeLabel: match.timeLabel,
        teamA,
        teamB,
        scoreA: sA,
        scoreB: sB,
      });
      onPreviewPoster(poster);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid || parsedA === null || parsedB === null) return;
    onSave(match.id, parsedA, parsedB, deuceRule);
    onClose();
  };

  const handleSaveAndPreview = async () => {
    if (!validation.valid || parsedA === null || parsedB === null) return;
    onSave(match.id, parsedA, parsedB, deuceRule);
    await openMatchImage(parsedA, parsedB);
    onClose();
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
              {stageType === 'গ্রুপ ম্যাচ' ? `Match ${toBanglaNum(match.matchNumber)} স্কোর ইনপুট` : `${groupName} স্কোর ইনপুট`}
            </h3>
            <p className="text-xs text-purple-300/80 mt-0.5">
              {stageType} · {groupName} · {match.dateLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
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
                {deuceRule ? 'ডিউস নিয়ম চালু (২১+, ২ লিড, সর্বোচ্চ ৩০)' : 'সহজ নিয়ম (সর্বোচ্চ ২১ পয়েন্ট)'}
              </div>
              <div className="text-purple-300/70 mt-0.5">
                {deuceRule ? '২০–২০ হলে ২ পয়েন্ট ব্যবধানে জিততে হবে' : 'যেকোনো দল ২১ পয়েন্টে পৌঁছালেই জয়ী'}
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

          {/* Scoreboard counters */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            {/* Team A */}
            <div className="rounded-xl bg-[#0B0714] border border-purple-500/30 p-3.5 text-center space-y-3">
              <div>
                <div className="text-sm font-bold text-white truncate">{teamA.captainName}</div>
                <div className="text-[11px] text-purple-300/70 truncate">{teamA.playerName}</div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={30}
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                placeholder="0"
                aria-label={`${teamA.captainName} স্কোর`}
                className="w-full rounded-xl bg-[#160F26] border border-purple-400/40 py-2.5 text-center font-mono-tabular text-3xl font-bold text-white focus:outline-none focus:border-purple-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => stepScore('A', -1)}
                  aria-label="১ পয়েন্ট কমান"
                  className="min-h-[42px] rounded-lg bg-purple-950/70 hover:bg-purple-900/70 text-purple-100 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepScore('A', 1)}
                  aria-label="১ পয়েন্ট বাড়ান"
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
                <div className="text-sm font-bold text-white truncate">{teamB.captainName}</div>
                <div className="text-[11px] text-purple-300/70 truncate">{teamB.playerName}</div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={30}
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                placeholder="0"
                aria-label={`${teamB.captainName} স্কোর`}
                className="w-full rounded-xl bg-[#160F26] border border-purple-400/40 py-2.5 text-center font-mono-tabular text-3xl font-bold text-white focus:outline-none focus:border-purple-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => stepScore('B', -1)}
                  aria-label="১ পয়েন্ট কমান"
                  className="min-h-[42px] rounded-lg bg-purple-950/70 hover:bg-purple-900/70 text-purple-100 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepScore('B', 1)}
                  aria-label="১ পয়েন্ট বাড়ান"
                  className="min-h-[42px] rounded-lg bg-purple-700 hover:bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick preset helper buttons */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-purple-300/70">দ্রুত সেট:</span>
            <button
              type="button"
              onClick={() => setQuickScore(21, parsedB !== null && parsedB < 20 ? parsedB : 15)}
              className="px-2.5 py-1 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
            >
              {teamA.captainName} ২১
            </button>
            <button
              type="button"
              onClick={() => setQuickScore(parsedA !== null && parsedA < 20 ? parsedA : 15, 21)}
              className="px-2.5 py-1 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer"
            >
              {teamB.captainName} ২১
            </button>
          </div>

          {/* Validation error OR live point impact preview */}
          {!validation.valid && (scoreA !== '' || scoreB !== '') && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200">
              {validation.error}
            </div>
          )}

          {validation.valid && validation.winner && validation.margin !== undefined && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Trophy className="w-4 h-4 shrink-0" />
                <span>
                  বিজয়ী: {validation.winner === 'A' ? teamA.captainName : teamB.captainName} (ব্যবধান{' '}
                  <span className="font-mono-tabular">+{validation.margin}</span>)
                </span>
              </div>
              {stageType === 'গ্রুপ ম্যাচ' && (
                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-emerald-500/20">
                  <div>
                    <span className="text-purple-200/80">{teamA.captainName}: </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        validation.winner === 'A' ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {validation.winner === 'A' ? '+2 pts' : '0 pts'} ·{' '}
                      {validation.winner === 'A' ? `+${validation.margin}` : `-${validation.margin}`}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-purple-200/80">{teamB.captainName}: </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        validation.winner === 'B' ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {validation.winner === 'B' ? '+2 pts' : '0 pts'} ·{' '}
                      {validation.winner === 'B' ? `+${validation.margin}` : `-${validation.margin}`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-purple-500/20">
            {match.completed ? (
              <button
                type="button"
                onClick={() => {
                  onClear(match.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                মুছুন
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-purple-500/30 text-xs sm:text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer min-h-[40px]"
              >
                বাতিল
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={!validation.valid || busy}
                onClick={handleSaveAndPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-400/45 bg-purple-900/45 hover:bg-purple-800/55 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-purple-100 cursor-pointer min-h-[42px]"
              >
                <ImageIcon className="w-4 h-4 text-purple-300" />
                {busy ? 'তৈরি হচ্ছে...' : 'সেভ ও ছবি'}
              </button>
              <button
                type="submit"
                disabled={!validation.valid}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold text-white cursor-pointer min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                সেভ করুন
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
