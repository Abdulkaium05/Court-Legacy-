import React, { useMemo, useState } from 'react';
import { Award, Crown, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import {
  ACHIEVEMENT_BADGES,
  getPlayerEarnedBadges,
  SEASON_EMBLEMS,
  TIER_META,
  type AchievementBadgeDef,
  type BadgeCategory,
  type SeasonEmblem,
} from '../data/badges';
import type { ArchivedTournament, LegacyPlayer } from '../types/legacy';
import { AvatarImage } from './AvatarImage';
import { AchievementBadgeChip, SeasonEmblemBar } from './BadgeEmblem';

interface BadgesPageViewProps {
  players: LegacyPlayer[];
  tournaments: ArchivedTournament[];
  currentSeason: number;
}

export const BadgesPageView: React.FC<BadgesPageViewProps> = ({
  players,
  tournaments,
  currentSeason,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [eraFilter, setEraFilter] = useState<'all' | 'active' | 'future'>('all');
  const [seasonSort, setSeasonSort] = useState<'rarest' | 'chronological'>('chronological');
  const [badgeCategory, setBadgeCategory] = useState<'all' | BadgeCategory>('all');
  const [selectedEmblem, setSelectedEmblem] = useState<SeasonEmblem | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadgeDef | null>(null);

  const filteredEmblems = useMemo(() => {
    const base =
      eraFilter === 'active'
        ? SEASON_EMBLEMS.filter((e) => e.era !== 'future')
        : eraFilter === 'future'
        ? SEASON_EMBLEMS.filter((e) => e.era === 'future')
        : SEASON_EMBLEMS;
    if (seasonSort === 'rarest') {
      return [...base].sort((a, b) => a.rarityRank - b.rarityRank);
    }
    return [...base].sort((a, b) => a.season - b.season);
  }, [eraFilter, seasonSort]);

  const filteredBadges = useMemo(() => {
    const base =
      badgeCategory === 'all'
        ? ACHIEVEMENT_BADGES
        : ACHIEVEMENT_BADGES.filter((b) => b.category === badgeCategory);
    return [...base].sort(
      (a, b) => TIER_META[b.tier].rank - TIER_META[a.tier].rank || b.prestigeScore - a.prestigeScore
    );
  }, [badgeCategory]);

  const playersBySeason = useMemo(() => {
    const map = new Map<number, LegacyPlayer[]>();
    for (const s of SEASON_EMBLEMS) {
      map.set(
        s.season,
        players.filter((p) => p.seasonsPlayed.includes(s.season))
      );
    }
    return map;
  }, [players]);

  const playersByBadge = useMemo(() => {
    const map = new Map<string, Array<{ player: LegacyPlayer; count?: number }>>();
    for (const b of ACHIEVEMENT_BADGES) map.set(b.id, []);
    for (const p of players) {
      const earned = getPlayerEarnedBadges(p);
      for (const entry of earned) {
        map.get(entry.def.id)?.push({ player: p, count: entry.count });
      }
    }
    return map;
  }, [players]);

  return (
    <div className="space-y-10">
      {/* Page Hero */}
      <section className="court-panel rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Sparkles className="w-4 h-4" />
            <span>{t('Court Legacy কালেকশন · ২০১৮–২০৩৩ (১৫ বছর)', 'Court Legacy Collection · 2018–2033 (15 Years)')}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {t('সিজন এমব্লেম ও অ্যাচিভমেন্ট ব্যাচ', 'Season Emblems & Prestige Titles')}
          </h1>
          <p className="text-sm text-purple-200/80 leading-relaxed">
            {t(
              '২০১৮ থেকে ২০৩৩ সাল পর্যন্ত ১৫ বছরের প্রতিটি সিজনের প্রিমিয়াম টাইটেল-বার এমব্লেম এবং প্রাক্তন, পরিশ্রমী, প্রতিভাবান ও চ্যাম্পিয়ন খেলোয়াড়দের উচ্চ-মূল্যের সম্মাননা ব্যাচসমূহ।',
              'Premium animated title-bar emblems spanning 15 years (2018–2033) alongside high-value honor titles for champions, alumni legends, hardworking, and talented players.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-2xl border border-purple-500/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-purple-300/75">{t('এমব্লেম', 'Emblems')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">
              {num(SEASON_EMBLEMS.length)}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-amber-200/80">{t('ব্যাচ', 'Titles')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-amber-300">
              {num(ACHIEVEMENT_BADGES.length)}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-400/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-emerald-200/80">{t('চলমান', 'Active')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-emerald-300">
              S{currentSeason}
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: 2018-2033 Season Title-Bar Emblems */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-purple-300" />
              <span>{t('সিজন টাইটেল-বার এমব্লেম (২০১৮–২০৩৩)', 'Season Title-Bar Emblems (2018–2033)')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
              {t(
                'যেকোনো এমব্লেমে ক্লিক করে দেখুন এর মূল্য (VP) এবং কারা সেই সিজনে খেলেছেন।',
                'Click any emblem to view its prestige value (VP) and players who earned it.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
              {([
                ['chronological', t('২০১৮ → ২০৩৩', '2018 → 2033')],
                ['rarest', t('সবচেয়ে বিরল আগে', 'Rarest First')],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSeasonSort(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    seasonSort === key
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
              {([
                ['all', t('সব (২০১৮–২০৩৩)', 'All (2018–2033)')],
                ['active', t('অর্জিত ও চলমান', 'Earned & Active')],
                ['future', t('আগামী (২০২৭–২০৩৩)', 'Upcoming (2027–2033)')],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setEraFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    eraFilter === key
                      ? 'bg-purple-600 text-white'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Rarity Tier Context Callout */}
        <div className="rounded-2xl border border-amber-400/30 bg-[#100B1B] px-4 py-3 text-xs text-purple-200/85 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="font-bold text-amber-300">
              {t('ঐতিহাসিক বিরলতা ক্রম:', 'Club Rarity Hierarchy:')}
            </span>{' '}
            <span>
              {t(
                '#১ সিজন ১ (২০১৮) — অপ্রতিদ্বন্দ্বী প্রতিষ্ঠাকালীন ব্যাচ · #২–৩ সিজন ৩–৪ (২০২০ ও ২০২১) — খেলোয়াড় সংকটের কঠিন সময়ে কোর্ট টিকিয়ে রাখার বিরলতম অর্জন।',
                '#1 Season 1 (2018) Unobtainable Founding Vault · #2–3 Seasons 3–4 (2020–2021) Drought-Era Survivor Relics — strictly rarer than 2019 & 2022–2033.'
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmblems.map((emblem) => {
            const earners = playersBySeason.get(emblem.season) ?? [];
            const yearTours = tournaments.filter(
              (tr) => tr.season === emblem.season || tr.year === emblem.year
            );
            const tierInfo = TIER_META[emblem.tier];
            return (
              <div
                key={emblem.season}
                className={`court-panel rounded-2xl p-3.5 space-y-2.5 hover:border-purple-400/50 transition-colors ${
                  emblem.rarityRank === 1
                    ? 'border-amber-400/50'
                    : emblem.rarityRank <= 3
                    ? 'border-teal-400/40'
                    : ''
                }`}
              >
                <SeasonEmblemBar
                  emblem={emblem}
                  size="md"
                  showSubtitle
                  onClick={() => setSelectedEmblem(emblem)}
                />
                <p className="text-[11px] text-purple-200/75 px-1 line-clamp-1">
                  {lang === 'en' ? emblem.rarityNoteEn : emblem.rarityNoteBn}
                </p>
                <div className="flex items-center justify-between gap-2 px-1 text-xs text-purple-200/80">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold" style={{ color: tierInfo.accent }}>
                      {lang === 'en' ? tierInfo.labelEn : tierInfo.labelBn}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-white">{num(earners.length)}</strong>{' '}
                      {t('জন', 'players')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEmblem(emblem)}
                    className="text-purple-300 hover:text-white font-semibold cursor-pointer"
                  >
                    {yearTours.length > 0
                      ? t('বিস্তারিত →', 'Details →')
                      : t('দেখুন →', 'View →')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Achievement, Alumni & Special Character Titles */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-amber-300" />
              <span>{t('টুর্নামেন্ট, প্রাক্তন ও বিশেষ টাইটেল', 'Tournament, Alumni & Character Titles')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
              {t(
                'চ্যাম্পিয়ন, প্রাক্তন কিংবদন্তি, পরিশ্রমী, প্রতিভাবান ও নিয়মিত খেলোয়াড়দের জন্য সম্মাননা ব্যাচ।',
                'High-value honor titles for champions, alumni legends, hardworking, talented, and consistent players.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
            {([
              ['all', t('সব', 'All')],
              ['tournament', t('টুর্নামেন্ট', 'Tournament')],
              ['loyalty', t('আনুগত্য', 'Loyalty')],
              ['alumni', t('প্রাক্তন', 'Alumni')],
              ['skill', t('দক্ষতা ও চরিত্র', 'Skill & Spirit')],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBadgeCategory(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  badgeCategory === key
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-200/75 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBadges.map((badge) => {
            const earners = playersByBadge.get(badge.id) ?? [];
            const tierInfo = TIER_META[badge.tier];
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setSelectedBadge(badge)}
                className="court-panel rounded-2xl p-5 text-left space-y-3 hover:border-purple-400/55 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <AchievementBadgeChip badge={badge} />
                    <span className="font-mono-tabular text-[11px] font-bold shrink-0" style={{ color: tierInfo.accent }}>
                      {num(badge.prestigeScore)} VP
                    </span>
                  </div>
                  <p className="text-xs text-purple-200/80 leading-relaxed">
                    {lang === 'en' ? badge.descEn : badge.descBn}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-purple-500/15 text-xs">
                  <span className="text-purple-300/80 flex items-center gap-1.5">
                    <span className="font-semibold" style={{ color: tierInfo.accent }}>
                      {lang === 'en' ? tierInfo.labelEn : tierInfo.labelBn}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-white">{num(earners.length)}</strong>{' '}
                      {t('জন', 'earned')}
                    </span>
                  </span>
                  <span className="text-purple-200 font-semibold">{t('তালিকা →', 'View →')}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Season Emblem Detail Modal */}
      {selectedEmblem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelectedEmblem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="court-panel w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-3xl p-6 space-y-5 animate-modal-spring"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <SeasonEmblemBar emblem={selectedEmblem} size="md" showSubtitle />
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmblem(null)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-2 rounded-xl text-purple-200/75 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const yearTours = tournaments.filter(
                (tr) => tr.season === selectedEmblem.season || tr.year === selectedEmblem.year
              );
              const earners = playersBySeason.get(selectedEmblem.season) ?? [];
              return (
                <>
                  <div className="rounded-xl border border-purple-500/20 bg-[#0B0714] px-4 py-3 text-xs text-purple-200/90 flex items-center justify-between gap-3">
                    <span>
                      {lang === 'en' ? selectedEmblem.rarityNoteEn : selectedEmblem.rarityNoteBn}
                    </span>
                    <span className="font-mono-tabular font-bold text-amber-300 shrink-0">
                      #{num(selectedEmblem.rarityRank)} / {num(SEASON_EMBLEMS.length)}
                    </span>
                  </div>
                  {yearTours.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" />
                        {t('এই সিজনের টুর্নামেন্ট', 'Tournament This Season')}
                      </div>
                      {yearTours.map((tr) => (
                        <div
                          key={tr.id}
                          className="rounded-xl border border-amber-400/25 bg-[#0B0714] px-4 py-3 text-xs space-y-1"
                        >
                          <div className="text-sm font-bold text-white">{tx(tr.name)}</div>
                          <div className="text-amber-300 flex items-center gap-1">
                            <Crown className="w-3.5 h-3.5" /> {t('চ্যাম্পিয়ন:', 'Champion:')} {tx(tr.champion)}
                          </div>
                          <div className="text-purple-200/75">
                            {t('রানার্স আপ:', 'Runner-up:')} {tx(tr.runnerUp)} · {t('ফাইনাল:', 'Final:')} {tx(tr.finalScore)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-purple-300">
                      {t(
                        `এই এমব্লেম অর্জনকারী খেলোয়াড় (${num(earners.length)} জন)`,
                        `Players Holding This Emblem (${earners.length})`
                      )}
                    </div>
                    {earners.length === 0 ? (
                      <div className="rounded-xl border border-purple-500/20 bg-[#0B0714] p-4 text-center text-xs text-purple-200/70">
                        {selectedEmblem.era === 'future'
                          ? t(
                              'এই সিজনটি এখনো শুরু হয়নি — ভবিষ্যতে খেলোয়াড়েরা এটি অর্জন করবেন!',
                              'This future season has not started yet.'
                            )
                          : t(
                              'এখনো কোনো খেলোয়াড় এই সিজনে যুক্ত হননি।',
                              'No players assigned to this season yet.'
                            )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {earners.map((pl) => (
                          <div
                            key={pl.id}
                            className="rounded-xl border border-purple-500/20 bg-[#0B0714] p-2.5 flex items-center gap-3"
                          >
                            <AvatarImage src={pl.photoUrl} alt={pl.name} sizeClass="w-10 h-10" />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-white truncate">{tx(pl.name)}</div>
                              <div className="text-[11px] text-purple-300/75 truncate">{tx(pl.role)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Achievement Badge Detail Modal */}
      {selectedBadge && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelectedBadge(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="court-panel w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-3xl p-6 space-y-5 animate-modal-spring"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <AchievementBadgeChip badge={selectedBadge} />
                  <span
                    className="font-mono-tabular text-xs font-bold"
                    style={{ color: TIER_META[selectedBadge.tier].accent }}
                  >
                    {lang === 'en'
                      ? TIER_META[selectedBadge.tier].labelEn
                      : TIER_META[selectedBadge.tier].labelBn}{' '}
                    · {num(selectedBadge.prestigeScore)} VP
                  </span>
                </div>
                <p className="text-xs text-purple-200/80 leading-relaxed">
                  {lang === 'en' ? selectedBadge.descEn : selectedBadge.descBn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBadge(null)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-2 rounded-xl text-purple-200/75 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const earners = playersByBadge.get(selectedBadge.id) ?? [];
              return earners.length === 0 ? (
                <div className="rounded-xl border border-purple-500/20 bg-[#0B0714] p-5 text-center text-xs text-purple-200/70">
                  {t(
                    'এখনো কোনো খেলোয়াড় এই ব্যাচ অর্জন করেননি। অ্যাডমিন চাইলে প্লেয়ার এডিট থেকে এই টাইটেল দিতে পারবেন।',
                    'No players hold this title yet. Admins can assign it from Player Edit.'
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-purple-300">
                    {t(
                      `অর্জনকারী খেলোয়াড় (${num(earners.length)} জন)`,
                      `Title Holders (${earners.length})`
                    )}
                  </div>
                  {earners.map(({ player, count }) => (
                    <div
                      key={player.id}
                      className="rounded-xl border border-purple-500/20 bg-[#0B0714] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarImage src={player.photoUrl} alt={player.name} sizeClass="w-10 h-10" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{tx(player.name)}</div>
                          <div className="text-[11px] text-purple-300/75 truncate">{tx(player.role)}</div>
                        </div>
                      </div>
                      {count !== undefined && count > 1 && (
                        <span className="font-mono-tabular text-xs font-bold text-amber-300 shrink-0">
                          ×{num(count)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
