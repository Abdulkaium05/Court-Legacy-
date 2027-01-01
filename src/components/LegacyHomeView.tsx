import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  HardDrive,
  MapPin,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { getEmblemBySeason, getEmblemByYear } from '../data/badges';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import type { Group, KnockoutState, Match, Team } from '../types';
import type { LegacyMemory, LegacyState, PredictionChoice } from '../types/legacy';
import type { MatchPredictionSummary } from '../hooks/useMatchPredictions';
import { getImageTransformStyle, toPredictionMatchKey } from '../utils/imageTransform';
import { formatCountdownParts, getTodayUpcomingMatches } from '../utils/matchTimer';
import { SeasonEmblemBar } from './BadgeEmblem';
import { MatchPredictionStrip } from './MatchPredictionStrip';

interface LegacyHomePredictionsProps {
  busyKey: string | null;
  getSummary: (matchId: string) => MatchPredictionSummary;
  castVote: (matchId: string, choice: PredictionChoice) => Promise<{ ok: boolean; error?: string }>;
}

interface LegacyHomeViewProps {
  legacy: LegacyState;
  matches?: Match[];
  teams?: Team[];
  groups?: Group[];
  knockout?: KnockoutState;
  defaultMatchTime?: string;
  predictions?: LegacyHomePredictionsProps;
  isApprovedPlayer?: boolean;
  onRequirePlayerAuth?: () => void;
  onEnterTournament: () => void;
  onOpenHost?: () => void;
  onOpenMatches?: () => void;
  onOpenKnockout?: () => void;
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
  predictions,
  isApprovedPlayer = false,
  onRequirePlayerAuth,
  onEnterTournament,
  onOpenHost,
  onOpenMatches,
  onOpenKnockout,
  onOpenPlayers,
  onOpenHistory,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const { club, players, memories, tournaments } = legacy;
  const [selectedSeason, setSelectedSeason] = useState<number | 'all'>('all');
  const [activeMemory, setActiveMemory] = useState<LegacyMemory | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const clubHeroImage = isValidImageUrl(club.heroImageUrl)
    ? club.heroImageUrl!.trim()
    : LEGACY_IMAGES.hero;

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
  const featuredMemory = filteredMemories.length > 2 ? filteredMemories[0] : null;
  const gridMemories = featuredMemory ? filteredMemories.slice(1) : filteredMemories;

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Live Countdown Strip for Today's Match */}
      {primaryTodayMatch && countdown && (
        <section
          aria-label={t('আজকের ম্যাচের কাউন্টডাউন', "Today's match countdown")}
          className="court-panel relative overflow-hidden rounded-3xl p-5 sm:p-6 border-purple-400/40"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-purple-600/15 blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-purple-300">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {t('আজকের ম্যাচ', "TODAY'S MATCH")}
                </span>
                <span aria-hidden="true" className="text-purple-500/60">•</span>
                <span>{lang === 'en' ? primaryTodayMatch.titleEn : primaryTodayMatch.titleBn}</span>
                <span aria-hidden="true" className="text-purple-500/60">•</span>
                <span className="text-purple-200/80">
                  {lang === 'en'
                    ? tx(primaryTodayMatch.groupLabel)
                    : primaryTodayMatch.groupLabelBn ?? tx(primaryTodayMatch.groupLabel)}
                </span>
                <span aria-hidden="true" className="text-purple-500/60">•</span>
                <span className="font-mono-tabular text-purple-100">
                  {lang === 'en'
                    ? primaryTodayMatch.timeDisplayEn
                    : primaryTodayMatch.timeDisplayBn}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-white tracking-tight leading-snug break-words">
                {tx(primaryTodayMatch.teamAName)}
                <span className="mx-2 text-sm font-semibold text-purple-400 uppercase">vs</span>
                {tx(primaryTodayMatch.teamBName)}
              </h2>
              {todayMatches.length > 1 && (
                <p className="text-xs text-purple-200/70">
                  {t(
                    `আজ আরও ${num(todayMatches.length - 1)}টি ম্যাচ নির্ধারিত আছে।`,
                    `${todayMatches.length - 1} more ${todayMatches.length - 1 === 1 ? 'match' : 'matches'} scheduled today.`
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              {countdown.reached ? (
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>{t('ম্যাচ শুরুর সময় হয়েছে · লাইভ দেখুন', 'Match time reached · Watch live')}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 font-mono-tabular">
                  {[
                    { val: countdown.hours, label: t('ঘণ্টা', 'HRS') },
                    { val: countdown.minutes, label: t('মিনিট', 'MIN') },
                    { val: countdown.seconds, label: t('সেকেন্ড', 'SEC') },
                  ].map((unit, idx) => (
                    <React.Fragment key={unit.label}>
                      {idx > 0 && (
                        <span className="text-base font-bold text-purple-400/80 -mt-3.5">:</span>
                      )}
                      <div className="text-center min-w-[52px]">
                        <div className="rounded-xl border border-purple-400/30 bg-[#0B0714]/90 px-2.5 py-2 text-xl sm:text-2xl font-bold text-white leading-none shadow-inner">
                          {lang === 'en' ? unit.val : num(unit.val)}
                        </div>
                        <div className="text-[10px] font-semibold tracking-wider text-purple-300/70 mt-1.5">
                          {unit.label}
                        </div>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={
                  primaryTodayMatch.isKnockout
                    ? onOpenKnockout ?? onOpenMatches ?? onEnterTournament
                    : onOpenMatches ?? onEnterTournament
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap min-h-[42px] transition-colors"
              >
                {t('ম্যাচ দেখুন', 'View Matches')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {predictions && (
            <div className="relative z-10 mt-4 pt-4 border-t border-purple-500/20">
              <MatchPredictionStrip
                matchId={primaryTodayMatch.id}
                teamAName={primaryTodayMatch.teamAName}
                teamBName={primaryTodayMatch.teamBName}
                summary={predictions.getSummary(primaryTodayMatch.id)}
                isApprovedPlayer={isApprovedPlayer}
                isBusy={predictions.busyKey === toPredictionMatchKey(primaryTodayMatch.id)}
                onVote={predictions.castVote}
                onRequirePlayerAuth={onRequirePlayerAuth}
                compact
              />
            </div>
          )}
        </section>
      )}

      {/* Editorial Split Hero */}
      <section className="space-y-6">
        <div className="court-panel relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -top-32 -left-24 w-80 h-80 rounded-full bg-purple-600/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-0 w-96 h-96 rounded-full bg-fuchsia-600/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wide text-purple-300/90 uppercase">
                <span>{t(`প্রতিষ্ঠা ${num(club.foundedYear)}`, `Est. ${club.foundedYear}`)}</span>
                <span aria-hidden="true" className="text-purple-500/70">·</span>
                <span>{t(`সিজন ${num(club.currentSeason)}`, `Season ${club.currentSeason}`)}</span>
                <span aria-hidden="true" className="text-purple-500/70">·</span>
                <span className="inline-flex items-center gap-1 normal-case tracking-normal font-medium text-purple-200/85">
                  <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  {tx(club.courtLocation)}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="font-script text-4xl sm:text-5xl text-[#C084FC] leading-none">
                  {tx(club.brandName)}
                </div>
                <h1 className="text-3xl sm:text-4xl xl:text-[2.85rem] font-bold text-white leading-[1.14] tracking-tight text-balance">
                  {tx(club.heroTitle)}
                </h1>
              </div>

              <p className="text-sm sm:text-base text-purple-100/78 leading-relaxed max-w-xl">
                {tx(club.introText)}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onEnterTournament}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-700 via-purple-600 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 px-6 py-3 text-sm font-semibold text-white transition-all cursor-pointer min-h-[46px] shadow-[0_10px_28px_-10px_rgba(168,85,247,0.7)]"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  {t('লাইভ টুর্নামেন্টে যান', 'Live Tournament')}
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                {onOpenHost && (
                  <button
                    type="button"
                    onClick={onOpenHost}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 px-5 py-3 text-sm font-semibold text-amber-200 transition-colors cursor-pointer min-h-[46px]"
                  >
                    <HardDrive className="w-4 h-4 shrink-0" />
                    {t('হোস্ট টুর্নামেন্ট', 'Host Mode')}
                  </button>
                )}
                <a
                  href="#legacy-memories"
                  className="inline-flex items-center gap-2 rounded-xl border border-purple-500/30 bg-[#120B21]/80 hover:bg-purple-900/35 px-4 py-3 text-sm font-medium text-purple-100 transition-colors min-h-[46px]"
                >
                  <BookOpen className="w-4 h-4 text-purple-300 shrink-0" />
                  {t('সব পোস্ট পড়ুন', 'Stories')}
                </a>
              </div>
            </div>

            {/* Right Showcase Photo */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-purple-400/25 bg-[#0D0818] aspect-[4/3] lg:aspect-[5/4] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]">
                <img
                  src={clubHeroImage}
                  alt={t('Court Legacy ব্যাডমিন্টন কোর্ট', 'Court Legacy badminton court')}
                  referrerPolicy="no-referrer"
                  style={getImageTransformStyle(club.heroImageTransform)}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/90 via-[#07050D]/20 to-transparent" />
                <div className="photo-scrim-text absolute bottom-0 inset-x-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-script text-2xl sm:text-3xl text-[#E9D5FF] leading-tight">
                      {tx(club.tagline)}
                    </div>
                    <div className="text-xs text-purple-200/80 mt-1">
                      {t(
                        `সিজন ${num(club.currentSeason)} · ${num(yearsPlaying)} বছরের পথচলা`,
                        `Season ${club.currentSeason} · ${yearsPlaying} ${yearsPlaying === 1 ? 'year' : 'years'} together`
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right border-l border-white/20 pl-4">
                    <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-white leading-none">
                      {num(yearsPlaying)}+
                    </div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-purple-200/75 mt-1">
                      {t('বছর', 'Years')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Heritage KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="court-panel-subtle rounded-2xl px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-purple-300/75">{t('যাত্রা শুরু', 'Founded')}</div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1 leading-none">
                {num(club.foundedYear)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/12 border border-purple-500/25 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-purple-300" />
            </div>
          </div>

          <div className="court-panel-subtle rounded-2xl px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-purple-300/75">{t('বর্তমান সিজন', 'Current Season')}</div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-purple-200 mt-1 leading-none">
                S{club.currentSeason}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-fuchsia-300" />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPlayers}
            className="court-panel-subtle group hover:border-purple-400/55 rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <div>
              <div className="text-xs font-medium text-purple-300/75 inline-flex items-center gap-1 group-hover:text-purple-200 transition-colors">
                <span>{t('খেলোয়াড়', 'Players')}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1 leading-none">
                {num(players.length)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/12 border border-purple-500/25 group-hover:border-purple-400/45 flex items-center justify-center shrink-0 transition-colors">
              <Users className="w-4 h-4 text-purple-300" />
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="court-panel-subtle group hover:border-amber-300/55 rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <div>
              <div className="text-xs font-medium text-purple-300/75 inline-flex items-center gap-1 group-hover:text-amber-200 transition-colors">
                <span>{t('টুর্নামেন্ট হিস্টরি', 'History')}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-amber-300 mt-1 leading-none">
                {num(tournaments.length)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/30 group-hover:border-amber-300/50 flex items-center justify-center shrink-0 transition-colors">
              <Trophy className="w-4 h-4 text-amber-300" />
            </div>
          </button>
        </div>
      </section>

      {/* Editorial Stories & Memories Section */}
      <section id="legacy-memories" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-purple-300/80 mb-1">
              {t('ক্লাব ক্রনিকল', 'Club Chronicle')}
            </div>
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

          <div className="flex items-center gap-3 self-start sm:self-end max-w-full">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/25 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setSelectedSeason('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedSeason === 'all'
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-200/75 hover:text-white'
                }`}
              >
                {t('সব', 'All')}
              </button>
              {availableSeasons.map((season) => (
                <button
                  key={season}
                  type="button"
                  onClick={() => setSelectedSeason(season)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedSeason === season
                      ? 'bg-purple-600 text-white'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  {t(`সিজন ${num(season)}`, `S${season}`)}
                </button>
              ))}
            </div>
            <span className="hidden md:inline text-xs text-purple-300/70 font-mono-tabular whitespace-nowrap shrink-0">
              {t(
                `${num(filteredMemories.length)}টি পোস্ট`,
                `${filteredMemories.length} ${filteredMemories.length === 1 ? 'post' : 'posts'}`
              )}
            </span>
          </div>
        </div>

        {filteredMemories.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-12 text-center text-sm text-purple-200/65">
            {t('এই সিজনে এখনো কোনো পোস্ট প্রকাশ করা হয়নি।', 'No posts published for this season yet.')}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Lead Featured Story Card */}
            {featuredMemory && (
              <article
                onClick={() => setActiveMemory(featuredMemory)}
                className="court-panel rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer group hover:border-purple-400/55 transition-colors"
              >
                <div className="lg:col-span-7 relative overflow-hidden bg-[#0D0818] aspect-[16/10] lg:aspect-auto lg:min-h-[320px]">
                  <img
                    src={resolveMemoryImage(featuredMemory)}
                    alt={featuredMemory.title}
                    referrerPolicy="no-referrer"
                    style={getImageTransformStyle(featuredMemory.imageTransform)}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/70 via-transparent to-transparent" />
                </div>

                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-purple-300/90 font-semibold">
                      <span className="uppercase tracking-wider text-amber-300">
                        {t('সেরা গল্প', 'Featured')}
                      </span>
                      <span aria-hidden="true" className="text-purple-500/60">·</span>
                      <span>{num(featuredMemory.year)}</span>
                      <span aria-hidden="true" className="text-purple-500/60">·</span>
                      <span>{t(`সিজন ${num(featuredMemory.season)}`, `Season ${featuredMemory.season}`)}</span>
                    </div>
                    {(() => {
                      const emblem =
                        getEmblemBySeason(featuredMemory.season) ?? getEmblemByYear(featuredMemory.year);
                      return emblem ? (
                        <div className="inline-flex">
                          <SeasonEmblemBar emblem={emblem} size="xs" />
                        </div>
                      ) : null;
                    })()}
                    <h3 className="text-xl sm:text-2xl font-bold text-white group-hover:text-purple-200 transition-colors leading-snug">
                      {tx(featuredMemory.title)}
                    </h3>
                    <p className="text-sm text-purple-100/78 leading-relaxed line-clamp-4">
                      {tx(featuredMemory.summary)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-purple-500/15 text-xs">
                    <span className="text-purple-300/80 truncate">{tx(featuredMemory.highlight)}</span>
                    <span className="inline-flex items-center gap-1 text-purple-200 font-semibold whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                      {t('পুরো গল্প', 'Read Story')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            )}

            {/* Balanced Story Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {gridMemories.map((mem) => (
                <article
                  key={mem.id}
                  onClick={() => setActiveMemory(mem)}
                  className="court-panel rounded-2xl overflow-hidden flex flex-col cursor-pointer group hover:border-purple-400/55 transition-all hover:-translate-y-0.5"
                >
                  <div className="relative overflow-hidden bg-[#0D0818] aspect-[16/9]">
                    <img
                      src={resolveMemoryImage(mem)}
                      alt={mem.title}
                      referrerPolicy="no-referrer"
                      style={getImageTransformStyle(mem.imageTransform)}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/70 via-transparent to-transparent" />
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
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
                        <span aria-hidden="true" className="text-purple-500/60">·</span>
                        <span>{t(`সিজন ${num(mem.season)}`, `Season ${mem.season}`)}</span>
                        <span aria-hidden="true" className="text-purple-500/60">·</span>
                        <span>{tx(mem.dateLabel)}</span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-purple-200 transition-colors leading-snug">
                        {tx(mem.title)}
                      </h3>
                      <p className="text-sm text-purple-100/75 leading-relaxed line-clamp-3">
                        {tx(mem.summary)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-purple-500/15 text-xs">
                      <span className="text-purple-300/80 truncate">{tx(mem.highlight)}</span>
                      <span className="inline-flex items-center gap-1 text-purple-200 font-semibold whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                        {t('পুরো গল্প', 'Read more')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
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
                style={getImageTransformStyle(activeMemory.imageTransform)}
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
              <div className="text-xs text-purple-300/85 font-medium">
                {num(activeMemory.year)} · {t(`সিজন ${num(activeMemory.season)}`, `Season ${activeMemory.season}`)} · {tx(activeMemory.dateLabel)}
              </div>
              <h3 className="text-2xl font-bold text-white leading-snug">{tx(activeMemory.title)}</h3>
              <p className="text-sm sm:text-base text-purple-100/85 leading-relaxed whitespace-pre-line">
                {tx(activeMemory.story)}
              </p>
              <div className="pt-4 border-t border-purple-500/20 text-xs text-purple-300">
                {t('বিশেষ মুহূর্ত:', 'Highlight:')}{' '}
                <span className="text-purple-100 font-semibold">{tx(activeMemory.highlight)}</span>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
