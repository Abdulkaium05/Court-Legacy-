import React, { useState } from 'react';
import { Check, Lock, Sparkles, Users } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { MatchPredictionSummary } from '../hooks/useMatchPredictions';
import type { PredictionChoice } from '../types/legacy';
import { toPredictionMatchKey } from '../utils/imageTransform';

interface MatchPredictionStripProps {
  matchId: string;
  teamAName: string;
  teamBName: string;
  summary: MatchPredictionSummary;
  isApprovedPlayer: boolean;
  isBusy?: boolean;
  compact?: boolean;
  onVote: (matchId: string, choice: PredictionChoice) => Promise<{ ok: boolean; error?: string }>;
  onRequirePlayerAuth?: () => void;
}

export const MatchPredictionStrip: React.FC<MatchPredictionStripProps> = ({
  matchId,
  teamAName,
  teamBName,
  summary,
  isApprovedPlayer,
  isBusy = false,
  compact = false,
  onVote,
  onRequirePlayerAuth,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [notice, setNotice] = useState<string | null>(null);

  const matchKey = toPredictionMatchKey(matchId);

  const handleSelect = async (choice: PredictionChoice) => {
    setNotice(null);
    if (!isApprovedPlayer) {
      setNotice(
        t(
          'শুধু অনুমোদিত প্লেয়াররা প্রেডিকশন ভোট দিতে পারবেন।',
          'Only approved players can vote on match predictions.'
        )
      );
      return;
    }
    const res = await onVote(matchKey, choice);
    if (!res.ok && res.error) {
      setNotice(res.error);
    }
  };

  return (
    <div
      className={`rounded-xl border border-purple-500/25 bg-[#0B0714]/80 ${
        compact ? 'p-3 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex items-center gap-1.5 font-semibold text-purple-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{t('ম্যাচ প্রেডিকশন (প্লেয়ার পোল)', 'Match Prediction')}</span>
        </div>
        <div className="inline-flex items-center gap-1.5 text-purple-300/75 font-mono-tabular">
          <Users className="w-3 h-3 shrink-0" />
          <span>
            {summary.total > 0
              ? t(`${num(summary.total)} ভোট`, `${summary.total} ${summary.total === 1 ? 'vote' : 'votes'}`)
              : t('এখনো ভোট নেই', 'No votes yet')}
          </span>
          {!isApprovedPlayer && (
            <span className="inline-flex items-center gap-0.5 text-amber-300/85 ml-1">
              <Lock className="w-3 h-3" />
              <span>{t('প্লেয়ার', 'Players')}</span>
            </span>
          )}
        </div>
      </div>

      {/* Two Choice Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSelect('A')}
          className={`relative overflow-hidden rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
            summary.myChoice === 'A'
              ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-100 ring-1 ring-emerald-400/40'
              : 'border-purple-500/25 bg-[#120B21]/80 text-white hover:border-purple-400/55 hover:bg-purple-500/12'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold truncate">{tx(teamAName)}</span>
            <span className="font-mono-tabular text-[11px] font-bold shrink-0 flex items-center gap-0.5">
              {summary.myChoice === 'A' && <Check className="w-3 h-3 text-emerald-300" />}
              {summary.total > 0 ? `${num(summary.pctA)}%` : '—'}
            </span>
          </div>
          {summary.total > 0 && (
            <div className="mt-1.5 h-1 w-full rounded-full bg-purple-950/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  summary.myChoice === 'A' ? 'bg-emerald-400' : 'bg-purple-400'
                }`}
                style={{ width: `${summary.pctA}%` }}
              />
            </div>
          )}
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSelect('B')}
          className={`relative overflow-hidden rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
            summary.myChoice === 'B'
              ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-100 ring-1 ring-emerald-400/40'
              : 'border-purple-500/25 bg-[#120B21]/80 text-white hover:border-purple-400/55 hover:bg-purple-500/12'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold truncate">{tx(teamBName)}</span>
            <span className="font-mono-tabular text-[11px] font-bold shrink-0 flex items-center gap-0.5">
              {summary.myChoice === 'B' && <Check className="w-3 h-3 text-emerald-300" />}
              {summary.total > 0 ? `${num(summary.pctB)}%` : '—'}
            </span>
          </div>
          {summary.total > 0 && (
            <div className="mt-1.5 h-1 w-full rounded-full bg-purple-950/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  summary.myChoice === 'B' ? 'bg-emerald-400' : 'bg-fuchsia-400'
                }`}
                style={{ width: `${summary.pctB}%` }}
              />
            </div>
          )}
        </button>
      </div>

      {/* Subtle status / player-only prompt */}
      {notice ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-1.5">
          <span>{notice}</span>
          {!isApprovedPlayer && onRequirePlayerAuth && (
            <button
              type="button"
              onClick={onRequirePlayerAuth}
              className="underline font-semibold text-amber-100 hover:text-white cursor-pointer"
            >
              {t('সাইন-ইন করুন', 'Sign in')}
            </button>
          )}
        </div>
      ) : summary.myChoice ? (
        <div className="text-[10px] text-emerald-300/90 flex items-center justify-between gap-2">
          <span>
            {t(
              `আপনার ভোট: ${summary.myChoice === 'A' ? teamAName : teamBName} (আবার ক্লিক করলে সরানো যাবে)`,
              `Your pick: ${summary.myChoice === 'A' ? tx(teamAName) : tx(teamBName)} (tap again to clear)`
            )}
          </span>
        </div>
      ) : null}
    </div>
  );
};
