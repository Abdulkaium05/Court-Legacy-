import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  HardDrive,
  MapPin,
  Trophy,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getEmblemBySeason, getEmblemByYear } from '../data/badges';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import type { Group, KnockoutState, Match, Team } from '../types';
import type { LegacyMemory, LegacyState } from '../types/legacy';
import { formatCountdownParts, getTodayUpcomingMatches } from '../utils/matchTimer';
import { SeasonEmblemBar } from './BadgeEmblem';

interface LegacyHomeViewProps {
  legacy: LegacyState;
  matches?: Match[];
  teams?: Team[];
  groups?: Group[];
  knockout?: KnockoutState;
  defaultMatchTime?: string;
  onEnterTournament: () => void;
  onOpenHost?: () => void;
  onOpenMatches?: () => void;
  onOpenPlayers: () => void;
  onOpenHistory: () => void;
}

function resolveMemoryImage(mem: LegacyMemory): string {
  if (isValidImageUrl(mem.imageUrl)) return mem.imageUrl!.trim();
  return LEGACY_IMAGES[mem.imageKey] ?? LEGACY_IMAGES.hero;
}

export const LegacyHomeView: React.FC<LegacyHomeViewProps> = ({
  legacy,
  matches = [],
  teams = [],
  groups = [],
  knockout,
  defaultMatchTime = '21:00',
  onEnterTournament,
  onOpenHost,
  onOpenMatches,
  onOpenPlayers,
  onOpenHistory,
}) => {
  const { lang, t, num } = useLanguage();
  const { club, players, memories, tournaments } = legacy;
  const [selectedSeason, setSelectedSeason] = useState<number | 'all'>('all');
  const [activeMemory, setActiveMemory] = useState<LegacyMemory | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const todayMatches = useMemo(() => {
    if (!knockout) return [];
    return getTodayUpcomingMatches(
      matches,
      teams,
      groups,
      knockout,
      defaultMatchTime,
      new Date(nowMs)
    );
  }, [matches, teams, groups, knockout, defaultMatchTime, nowMs]);

  useEffect(() => {
    if (todayMatches.length === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [todayMatches.length]);

  const primaryTodayMatch = todayMatches[0] ?? null;
  const countdown = primaryTodayMatch
    ? formatCountdownParts(primaryTodayMatch.targetDate.getTime() - nowMs)
    : null;

  const availableSeasons = useMemo(() => {
    const set = new Set<number>([club.currentSeason]);
    memories.forEach((m) => set.add(m.season));
    return Array.from(set).sort((a, b) => b - a);
  }, [club.currentSeason, memories]);

  const filteredMemories = useMemo(
    () =>
      selectedSeason === 'all'
        ? [...memories].sort((a, b) => b.year - a.year || b.season - a.season)
        : memories.filter((m) => m.season === selectedSeason),
    [memories, selectedSeason]
  );

  const yearsPlaying = Math.max(1, new Date().getFullYear() - club.foundedYear + 1);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Live Countdown Banner for Today's Match (Default 9:00 PM / রাত ৯টা) */}
      {primaryTodayMatch && countdown && (
        <section
          aria-label={t('আজকের ম্যাচের কাউন্টডাউন', "Today's match countdown")}
          className="court-panel rounded-2xl p-5 sm:p-6 border-purple-400/45 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-purple-300">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{t('আজকের ম্যাচ', "Today's Match")}</span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'en' ? primaryTodayMatch.titleEn : primaryTodayMatch.titleBn}</span>
              <span aria-hidden="true">·</span>
              <span>{primaryTodayMatch.groupLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'en'
                  ? primaryTodayMatch.timeDisplayEn
                  : primaryTodayMatch.timeDisplayBn}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white truncate">
              {primaryTodayMatch.teamAName}{' '}
              <span className="text-purple-300 font-medium text-base px-1">vs</span>{' '}
              {primaryTodayMatch.teamBName}
            </h2>
            {todayMatches.length > 1 && (
              <p className="text-xs text-purple-200/75">
                {t(
                  `আজ আরও ${num(todayMatches.length - 1)}টি ম্যাচ নির্ধারিত আছে।`,
                  `${todayMatches.length - 1} more match(es) scheduled today.`
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {countdown.reached ? (
              <div className="text-sm font-semibold text-amber-300">
                {t('ম্যাচ শুরুর সময় হয়েছে · লাইভ দেখুন', 'Match time reached · Watch live')}
              </div>
            ) : (
              <div className="flex items-center gap-2 font-mono-tabular">
                {[
                  { val: countdown.hours, label: t('ঘণ্টা', 'HR') },
                  { val: countdown.minutes, label: t('মিনিট', 'MIN') },
                  { val: countdown.seconds, label: t('সেকেন্ড', 'SEC') },
                ].map((unit, idx) => (
                  <React.Fragment key={unit.label}>
                    {idx > 0 && (
                      <span className="text-lg font-bold text-purple-400 -mt-3">:</span>
                    )}
                    <div className="text-center min-w-[50px]">
                      <div className="rounded-xl border border-purple-500/35 bg-[#0D0818] px-2.5 py-2 text-xl sm:text-2xl font-bold text-white leading-none">
                        {lang === 'en' ? unit.val : num(unit.val)}
                      </div>
                      <div className="text-[10px] font-medium text-purple-300/75 mt-1">
                        {unit.label}
                      </div>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenMatches ?? onEnterTournament}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap min-h-[42px]"
            >
              {t('ম্যাচ দেখুন', 'View Matches')}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Split-Screen Editorial Hero */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2">
            <div className="text-xs sm:text-sm font-medium text-purple-300/90 flex flex-wrap items-center gap-2">
              <span>{t(`শুরু ${num(club.foundedYear)}`, `Est. ${club.foundedYear}`)}</span>
              <span aria-hidden="true">·</span>
              <span>{t(`সিজন ${num(club.currentSeason)}`, `Season ${club.currentSeason}`)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                {club.courtLocation}
              </span>
            </div>

            <div className="space-y-2">
              <div className="font-script text-4xl sm:text-5xl text-[#C084FC]">
                {club.brandName}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight text-balance">
                {club.heroTitle}
              </h1>
            </div>

            <p className="text-sm sm:text-base text-purple-100/80 leading-relaxed max-w-xl">
              {club.introText}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onEnterTournament}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-700 via-purple-600 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 px-6 py-3 text-sm font-semibold text-white transition-all cursor-pointer min-h-[46px]"
              >
                <Trophy className="w-4 h-4" />
                {t('লাইভ টুর্নামেন্টে যান', 'Live Tournament')}
                <ArrowRight className="w-4 h-4" />
              </button>
              {onOpenHost && (
                <button
                  type="button"
                  onClick={onOpenHost}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 hover:bg-amber-500/22 px-5 py-3 text-sm font-semibold text-amber-200 transition-colors cursor-pointer min-h-[46px]"
                >
                  <HardDrive className="w-4 h-4 shrink-0" />
                  {t('হোস্ট টুর্নামেন্ট', 'Host Tournament')}
                </button>
              )}
              <a
                href="#legacy-memories"
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#120B21] hover:bg-purple-900/35 px-5 py-3 text-sm font-medium text-purple-100 transition-colors min-h-[46px]"
              >
                <BookOpen className="w-4 h-4 text-purple-300" />
                {t('সব পোস্ট পড়ুন', 'Read Posts')}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-purple-500/30 bg-[#0D0818] min-h-[260px] lg:min-h-[360px]">
            <img
              src={LEGACY_IMAGES.hero}
              alt={t('Court Legacy রাতের ব্যাডমিন্টন কোর্ট', 'Court Legacy night badminton court')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/85 via-[#07050D]/20 to-transparent" />
            <div className="photo-scrim-text absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
              <div>
                <div className="font-script text-2xl sm:text-3xl text-[#E9D5FF]">
                  {club.tagline}
                </div>
                <div className="text-xs text-purple-200/80 mt-0.5">
                  {t(
                    `সিজন ${num(club.currentSeason)} · ${num(yearsPlaying)} বছরের পথচলা`,
                    `Season ${club.currentSeason} · ${yearsPlaying} years together`
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Quick Heritage Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">{t('যাত্রা শুরু', 'Founded')}</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1">
              {num(club.foundedYear)}
            </div>
          </div>
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">{t('বর্তমান সিজন', 'Current Season')}</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-purple-200 mt-1">
              S{club.currentSeason}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPlayers}
            className="court-panel-subtle hover:border-purple-400/50 rounded-2xl px-5 py-4 text-left cursor-pointer transition-colors"
          >
            <div className="text-xs text-purple-300/75">{t('খেলোয়াড় →', 'Players →')}</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1">
              {num(players.length)}
            </div>
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="court-panel-subtle hover:border-amber-300/50 rounded-2xl px-5 py-4 text-left cursor-pointer transition-colors"
          >
            <div className="text-xs text-purple-300/75">{t('হিস্টরি →', 'History →')}</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-amber-300 mt-1">
              {num(tournaments.length)}
            </div>
          </button>
        </div>
      </section>

      {/* Season Filter Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-y border-purple-500/20 py-4">
        <div className="text-sm font-semibold text-purple-100">
          {t('সিজন অনুযায়ী পোস্ট', 'Posts by Season')}
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedSeason('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedSeason === 'all' ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
            }`}
          >
            {t('সব সিজন', 'All')}
          </button>
          {availableSeasons.map((season) => (
            <button
              key={season}
              type="button"
              onClick={() => setSelectedSeason(season)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedSeason === season ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
              }`}
            >
              {t(`সিজন ${num(season)}`, `Season ${season}`)}
            </button>
          ))}
        </div>
      </section>

      {/* POSTS ONLY FEED */}
      <section id="legacy-memories" className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t('বার্ষিক স্মৃতি ও পোস্ট', 'Season Stories & Posts')}
            </h2>
            <p className="text-sm text-purple-200/75 mt-1">
              {t(
                'প্রতিটি বছরের সেরা মুহূর্ত, ফাইনাল থ্রিলার ও আমাদের কোর্টের গল্প।',
                'Best moments, final thrillers, and stories from our court.'
              )}
            </p>
          </div>
          <span className="text-xs text-purple-300/70 shrink-0 font-mono-tabular">
            {t(`${num(filteredMemories.length)}টি পোস্ট`, `${filteredMemories.length} posts`)}
          </span>
        </div>

        {filteredMemories.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
            {t('এই সিজনে এখনো কোনো পোস্ট প্রকাশ করা হয়নি।', 'No posts published for this season yet.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {filteredMemories.map((mem, idx) => (
              <article
                key={mem.id}
                onClick={() => setActiveMemory(mem)}
                className={`court-panel rounded-2xl overflow-hidden flex flex-col cursor-pointer group hover:border-purple-400/55 transition-colors ${
                  idx === 0 && filteredMemories.length > 2 ? 'md:col-span-2 md:grid md:grid-cols-12' : ''
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-[#0D0818] ${
                    idx === 0 && filteredMemories.length > 2
                      ? 'md:col-span-6 min-h-[220px] md:min-h-[290px]'
                      : 'aspect-[16/9]'
                  }`}
                >
                  <img
                    src={resolveMemoryImage(mem)}
                    alt={mem.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/75 via-transparent to-transparent" />
                </div>

                <div
                  className={`p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                    idx === 0 && filteredMemories.length > 2 ? 'md:col-span-6' : 'flex-1'
                  }`}
                >
                  <div className="space-y-2.5">
                    {(() => {
                      const emblem = getEmblemBySeason(mem.season) ?? getEmblemByYear(mem.year);
                      return emblem ? (
                        <div className="inline-flex">
                          <SeasonEmblemBar emblem={emblem} size="xs" />
                        </div>
                      ) : null;
                    })()}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-purple-300/85 font-medium">
                      <span>{num(mem.year)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t(`সিজন ${num(mem.season)}`, `Season ${mem.season}`)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mem.dateLabel}</span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-purple-200 transition-colors leading-snug">
                      {mem.title}
                    </h3>
                    <p className="text-sm text-purple-100/75 leading-relaxed line-clamp-3">
                      {mem.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-purple-500/15 text-xs">
                    <span className="text-purple-300/80 truncate">{mem.highlight}</span>
                    <span className="text-purple-200 font-semibold whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                      {t('পুরো গল্প →', 'Read more →')}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Memory Story Reading Modal */}
      {activeMemory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setActiveMemory(null)}
          role="dialog"
          aria-modal="true"
        >
          <article
            className="court-panel w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl border-purple-400/45 animate-modal-spring"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#0B0714]">
              <img
                src={resolveMemoryImage(activeMemory)}
                alt={activeMemory.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveMemory(null)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/65 text-white hover:bg-black/85 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0818] via-transparent to-transparent pointer-events-none" />
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              {(() => {
                const emblem =
                  getEmblemBySeason(activeMemory.season) ?? getEmblemByYear(activeMemory.year);
                return emblem ? (
                  <div className="inline-flex">
                    <SeasonEmblemBar emblem={emblem} size="sm" />
                  </div>
                ) : null;
              })()}
              <div className="text-xs text-purple-300/85">
                {num(activeMemory.year)} · {t(`সিজন ${num(activeMemory.season)}`, `Season ${activeMemory.season}`)} · {activeMemory.dateLabel}
              </div>
              <h3 className="text-2xl font-bold text-white leading-snug">{activeMemory.title}</h3>
              <p className="text-sm sm:text-base text-purple-100/85 leading-relaxed whitespace-pre-line">
                {activeMemory.story}
              </p>
              <div className="pt-4 border-t border-purple-500/20 text-xs text-purple-300">
                {t('বিশেষ মুহূর্ত:', 'Highlight:')}{' '}
                <span className="text-purple-100 font-semibold">{activeMemory.highlight}</span>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
