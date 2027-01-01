import React, { useEffect } from 'react';
import { Award, Check, Copy, IdCard, ShieldCheck, Trophy, X } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { getPlayerEarnedBadges, getPlayerSeasonEmblems, TIER_META } from '../data/badges';
import type { LegacyPlayer } from '../types/legacy';
import { formatPlayerIdCode, isSignedInAccountPlayer } from '../utils/playerIdentity';
import { AchievementBadgeChip, SeasonEmblemBar } from './BadgeEmblem';
import { AvatarImage } from './AvatarImage';

interface PlayerQuickProfileModalProps {
  player: LegacyPlayer;
  onClose: () => void;
}

export const PlayerQuickProfileModal: React.FC<PlayerQuickProfileModalProps> = ({
  player,
  onClose,
}) => {
  const { t, num, lang } = useLanguage();
  const { tx } = useAutoTranslate();
  const [copied, setCopied] = React.useState(false);
  const playerCode = formatPlayerIdCode(player.id);
  const isSignedIn = isSignedInAccountPlayer(player);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const earned = getPlayerEarnedBadges(player);
  const seasonEmblems = getPlayerSeasonEmblems(player);
  const totalVP =
    earned.reduce((sum, e) => sum + e.def.prestigeScore * (e.count ?? 1), 0) +
    seasonEmblems.reduce((sum, s) => sum + s.prestigeScore, 0);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(playerCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-player-modal-title"
    >
      <div
        className="court-panel w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl p-6 border-purple-400/45 space-y-5 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarImage
              src={player.photoUrl}
              alt={player.name}
              sizeClass="w-16 h-16 sm:w-18 sm:h-18"
              textClass="text-2xl"
              transform={player.photoTransform}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="quick-player-modal-title"
                  className="text-xl sm:text-2xl font-bold text-white truncate"
                >
                  {tx(player.name)}
                </h3>
                {isSignedIn && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('ভেরিফায়েড', 'Verified')}
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm text-purple-300 mt-0.5 truncate">
                {tx(player.role)}
              </div>
              <div className="text-xs text-purple-300/70 mt-1">
                {t(`যোগদান: সিজন ${num(player.joinedSeason)}`, `Joined: Season ${player.joinedSeason}`)} ·{' '}
                {tx(player.favoriteShot)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Signed-in Player ID Card */}
        <div className="rounded-2xl bg-[#0B0714] border border-emerald-400/35 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <IdCard className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-emerald-200/75 font-medium">
                {t('খেলোয়াড়ের সাইন-ইন আইডি', 'Signed-in Player ID')}
              </div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-white tracking-wider truncate">
                {playerCode}
              </div>
              <div className="font-mono-tabular text-[10px] text-purple-300/55 truncate">
                {player.id}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/22 px-3 py-1.5 text-xs font-semibold text-emerald-200 cursor-pointer shrink-0 min-h-[36px]"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t('কপি হয়েছে', 'Copied') : t('আইডি কপি', 'Copy ID')}
          </button>
        </div>

        {player.bio && (
          <p className="text-sm text-purple-100/85 leading-relaxed">{tx(player.bio)}</p>
        )}

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
            <div className="text-[11px] text-purple-300/70">{t('শিরোপা', 'Titles')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-amber-300 mt-0.5 flex items-center justify-center gap-1">
              <Trophy className="w-4 h-4" />
              {num(player.titles)}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
            <div className="text-[11px] text-purple-300/70">{t('রানার্স আপ', 'Runner-up')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-purple-100 mt-0.5 flex items-center justify-center gap-1">
              <Award className="w-4 h-4" />
              {num(player.runnersUp)}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
            <div className="text-[11px] text-purple-300/70">{t('সিজন', 'Seasons')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
              {num(player.seasonsPlayed.length)}
            </div>
          </div>
        </div>

        {(earned.length > 0 || seasonEmblems.length > 0) && (
          <div className="space-y-4 pt-3 border-t border-purple-500/20">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-purple-300">
                {t('সম্মাননা ও প্রোফাইল ভ্যালু', 'Honors & Prestige Value')}
              </span>
              <span className="font-mono-tabular font-bold text-amber-300">
                {num(totalVP)} VP
              </span>
            </div>

            {earned.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {earned.map((e) => (
                  <div
                    key={e.def.id}
                    title={
                      lang === 'en'
                        ? `${e.def.descEn} (${TIER_META[e.def.tier].labelEn})`
                        : `${e.def.descBn} (${TIER_META[e.def.tier].labelBn})`
                    }
                  >
                    <AchievementBadgeChip badge={e.def} count={e.count} />
                  </div>
                ))}
              </div>
            )}

            {seasonEmblems.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-purple-300">
                  {t(
                    `সিজন এমব্লেম (${num(seasonEmblems.length)})`,
                    `Season Emblems (${seasonEmblems.length})`
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {seasonEmblems.map((emb) => (
                    <SeasonEmblemBar key={emb.season} emblem={emb} size="xs" />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
