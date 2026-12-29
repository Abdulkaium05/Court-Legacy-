import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Crown,
  MapPin,
  Medal,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { LEGACY_IMAGES } from '../data/legacyMock';
import type {
  ArchivedTournament,
  LegacyMemory,
  LegacyPlayer,
  LegacyState,
} from '../types/legacy';
import { toBanglaNum } from '../utils/tournament';

interface LegacyHomeViewProps {
  legacy: LegacyState;
  onEnterTournament: () => void;
}

export const LegacyHomeView: React.FC<LegacyHomeViewProps> = ({
  legacy,
  onEnterTournament,
}) => {
  const { club, players, memories, tournaments } = legacy;
  const [selectedSeason, setSelectedSeason] = useState<number | 'all'>('all');
  const [activeMemory, setActiveMemory] = useState<LegacyMemory | null>(null);
  const [activePlayer, setActivePlayer] = useState<LegacyPlayer | null>(null);
  const [expandedTournamentId, setExpandedTournamentId] = useState<string | null>(
    tournaments[0]?.id ?? null
  );

  const availableSeasons = useMemo(() => {
    const set = new Set<number>([club.currentSeason]);
    memories.forEach((m) => set.add(m.season));
    tournaments.forEach((t) => set.add(t.season));
    players.forEach((p) => p.seasonsPlayed.forEach((s) => set.add(s)));
    return Array.from(set).sort((a, b) => b - a);
  }, [club.currentSeason, memories, tournaments, players]);

  const filteredMemories = useMemo(
    () =>
      selectedSeason === 'all'
        ? [...memories].sort((a, b) => b.year - a.year)
        : memories.filter((m) => m.season === selectedSeason),
    [memories, selectedSeason]
  );

  const filteredPlayers = useMemo(
    () =>
      selectedSeason === 'all'
        ? players
        : players.filter((p) => p.seasonsPlayed.includes(selectedSeason)),
    [players, selectedSeason]
  );

  const filteredTournaments = useMemo(
    () =>
      selectedSeason === 'all'
        ? [...tournaments].sort((a, b) => b.season - a.season)
        : tournaments.filter((t) => t.season === selectedSeason),
    [tournaments, selectedSeason]
  );

  const yearsPlaying = Math.max(1, new Date().getFullYear() - club.foundedYear + 1);

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* Split-Screen Editorial Hero */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Typographic Column */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2">
            <div className="text-xs sm:text-sm font-medium text-purple-300/90 flex flex-wrap items-center gap-2">
              <span>শুরু {toBanglaNum(club.foundedYear)}</span>
              <span aria-hidden="true">·</span>
              <span>সিজন {toBanglaNum(club.currentSeason)} চলছে</span>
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
                চলমান টুর্নামেন্টে যান
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#legacy-memories"
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#120B21] hover:bg-purple-900/35 px-5 py-3 text-sm font-medium text-purple-100 transition-colors min-h-[46px]"
              >
                <BookOpen className="w-4 h-4 text-purple-300" />
                আমাদের স্মৃতি পড়ুন
              </a>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-purple-500/30 bg-[#0D0818] min-h-[260px] lg:min-h-[380px]">
            <img
              src={LEGACY_IMAGES.hero}
              alt="Court Legacy রাতের ব্যাডমিন্টন কোর্ট"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/85 via-[#07050D]/20 to-transparent" />
            <div className="photo-scrim-text absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
              <div>
                <div className="font-script text-2xl sm:text-3xl text-[#E9D5FF]">
                  {club.tagline}
                </div>
                <div className="text-xs text-purple-200/80 mt-0.5">
                  সিজন {toBanglaNum(club.currentSeason)} · {toBanglaNum(yearsPlaying)} বছরের পথচলা
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Heritage KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">যাত্রা শুরু</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1">
              {club.foundedYear}
            </div>
          </div>
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">বর্তমান সিজন</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-purple-200 mt-1">
              S{club.currentSeason}
            </div>
          </div>
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">মোট খেলোয়াড়</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-1">
              {players.length}
            </div>
          </div>
          <div className="court-panel-subtle rounded-2xl px-5 py-4">
            <div className="text-xs text-purple-300/75">সম্পন্ন টুর্নামেন্ট</div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-amber-300 mt-1">
              {tournaments.length}
            </div>
          </div>
        </div>
      </section>

      {/* Season Filter Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-y border-purple-500/20 py-4">
        <div className="text-sm font-semibold text-purple-100">
          সিজন অনুযায়ী ইতিহাস ঘুরে দেখুন
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedSeason('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedSeason === 'all' ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
            }`}
          >
            সব সিজন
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
              সিজন {toBanglaNum(season)}
            </button>
          ))}
        </div>
      </section>

      {/* Section 1: Yearly Memories & Blog Posts */}
      <section id="legacy-memories" className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              বার্ষিক স্মৃতি ও গল্প
            </h2>
            <p className="text-sm text-purple-200/75 mt-1">
              প্রতিটি বছরের সেরা মুহূর্ত, ফাইনাল থ্রিলার ও আমাদের রাতের আড্ডার ব্লগ।
            </p>
          </div>
          <span className="text-xs text-purple-300/70 shrink-0">
            {toBanglaNum(filteredMemories.length)}টি পোস্ট
          </span>
        </div>

        {filteredMemories.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
            এই সিজনে এখনো কোনো স্মৃতি যোগ করা হয়নি।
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
                      ? 'md:col-span-6 min-h-[220px] md:min-h-[280px]'
                      : 'aspect-[16/9]'
                  }`}
                >
                  <img
                    src={LEGACY_IMAGES[mem.imageKey] ?? LEGACY_IMAGES.hero}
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
                    <div className="flex flex-wrap items-center gap-2 text-xs text-purple-300/85 font-medium">
                      <span>{mem.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>সিজন {toBanglaNum(mem.season)}</span>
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
                      পুরো গল্প →
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Players Directory */}
      <section id="legacy-players" className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              আমাদের খেলোয়াড়েরা
            </h2>
            <p className="text-sm text-purple-200/75 mt-1">
              প্রতি সিজনে খেলা খেলোয়াড়দের পরিচয়, খেলার ধরন ও অর্জনের তালিকা।
            </p>
          </div>
          <span className="text-xs text-purple-300/70 shrink-0">
            {toBanglaNum(filteredPlayers.length)} জন খেলোয়াড়
          </span>
        </div>

        {filteredPlayers.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
            এই সিজনে কোনো খেলোয়াড় তালিকাভুক্ত নেই।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {filteredPlayers.map((player) => (
              <button
                key={player.id}
                type="button"
                onClick={() => setActivePlayer(player)}
                className="court-panel rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-purple-400/55 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-700 to-purple-950 border border-purple-400/40 flex items-center justify-center text-lg font-bold text-purple-100 shrink-0">
                    {player.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-white truncate">{player.name}</h3>
                    <div className="text-xs text-purple-300/80 mt-0.5 truncate">{player.role}</div>
                    <div className="text-[11px] text-purple-300/60 mt-1">
                      যোগদান: সিজন {toBanglaNum(player.joinedSeason)} · মোট{' '}
                      {toBanglaNum(player.seasonsPlayed.length)} সিজন
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-purple-500/15 text-xs">
                  <span className="text-purple-200/75 truncate max-w-[65%]">
                    পছন্দের শট: {player.favoriteShot}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-amber-300 shrink-0">
                    <Trophy className="w-3.5 h-3.5" />
                    {player.titles}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Past Tournaments Archive */}
      <section id="legacy-archive" className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              বিগত টুর্নামেন্ট আর্কাইভ
            </h2>
            <p className="text-sm text-purple-200/75 mt-1">
              প্রতিটি টুর্নামেন্টের বিজয়ী, রানার্স আপ, অংশগ্রহণকারী খেলোয়াড় ও সংরক্ষিত পয়েন্ট টেবিল।
            </p>
          </div>
        </div>

        {filteredTournaments.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
            এই সিজনে এখনো কোনো টুর্নামেন্ট আর্কাইভ করা হয়নি।
          </div>
        ) : (
          <div className="space-y-5">
            {filteredTournaments.map((tour: ArchivedTournament) => {
              const isExpanded = expandedTournamentId === tour.id;

              return (
                <div key={tour.id} className="court-panel rounded-2xl overflow-hidden">
                  <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                      <img
                        src={LEGACY_IMAGES[tour.imageKey] ?? LEGACY_IMAGES.trophy}
                        alt={tour.name}
                        referrerPolicy="no-referrer"
                        className="w-full sm:w-28 h-24 sm:h-20 rounded-xl object-cover border border-purple-500/25 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs text-purple-300/80 flex flex-wrap items-center gap-2">
                          <span>সিজন {toBanglaNum(tour.season)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tour.year}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {tour.dateRange}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-white">{tour.name}</h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm pt-0.5">
                          <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                            <Crown className="w-4 h-4 shrink-0" />
                            বিজয়ী: {tour.champion}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-purple-200/85">
                            <Medal className="w-4 h-4 text-purple-300 shrink-0" />
                            রানার্স আপ: {tour.runnerUp}
                          </span>
                          <span className="font-mono-tabular text-xs text-purple-300/80">
                            ফাইনাল: {tour.finalScore}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTournamentId(isExpanded ? null : tour.id)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
                    >
                      <span>{isExpanded ? 'সংক্ষেপ করুন' : 'পয়েন্ট টেবিল ও বিস্তারিত'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-purple-500/20 bg-[#0A0614] p-5 sm:p-6 space-y-5">
                      {tour.notes && (
                        <p className="text-sm text-purple-100/80 leading-relaxed">{tour.notes}</p>
                      )}

                      <div>
                        <div className="text-xs font-semibold text-purple-300/85 mb-2 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          অংশগ্রহণকারী ({toBanglaNum(tour.participants.length)} জন)
                        </div>
                        <p className="text-sm text-purple-100/90">
                          {tour.participants.join(' · ')}
                        </p>
                      </div>

                      {tour.table.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-purple-500/20">
                          <table className="w-full text-left border-collapse min-w-[560px]">
                            <thead>
                              <tr className="border-b border-purple-500/20 bg-[#120A22] text-xs font-semibold text-purple-300/85">
                                <th className="py-2.5 pl-4 pr-2 w-12">#</th>
                                <th className="py-2.5 px-3">দল</th>
                                <th className="py-2.5 px-3">গ্রুপ</th>
                                <th className="py-2.5 px-2.5 text-right">ম্যাচ</th>
                                <th className="py-2.5 px-2.5 text-right">জয়</th>
                                <th className="py-2.5 px-2.5 text-right">হার</th>
                                <th className="py-2.5 px-3 text-right">ব্যবধান (PD)</th>
                                <th className="py-2.5 pl-3 pr-4 text-right">PTS</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-purple-500/12">
                              {tour.table.map((row) => (
                                <tr key={`${row.rank}-${row.teamName}`} className="text-sm">
                                  <td className="py-2.5 pl-4 pr-2 font-mono-tabular text-purple-200 font-bold">
                                    {row.rank}
                                  </td>
                                  <td className="py-2.5 px-3 text-white font-semibold">
                                    {row.teamName}
                                  </td>
                                  <td className="py-2.5 px-3 text-xs text-purple-300/80">
                                    {row.groupName}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-purple-100">
                                    {row.played}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-300">
                                    {row.won}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-rose-300">
                                    {row.lost}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 text-right font-mono-tabular font-bold ${
                                      row.pointDiff > 0
                                        ? 'text-emerald-300'
                                        : row.pointDiff < 0
                                        ? 'text-rose-300'
                                        : 'text-purple-200'
                                    }`}
                                  >
                                    {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                                  </td>
                                  <td className="py-2.5 pl-3 pr-4 text-right font-mono-tabular font-bold text-white">
                                    {row.matchPoints}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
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
                src={LEGACY_IMAGES[activeMemory.imageKey] ?? LEGACY_IMAGES.hero}
                alt={activeMemory.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveMemory(null)}
                aria-label="বন্ধ করুন"
                className="absolute top-4 right-4 p-2 rounded-full bg-black/65 text-white hover:bg-black/85 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0818] via-transparent to-transparent pointer-events-none" />
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="text-xs text-purple-300/85">
                {activeMemory.year} · সিজন {toBanglaNum(activeMemory.season)} · {activeMemory.dateLabel}
              </div>
              <h3 className="text-2xl font-bold text-white leading-snug">{activeMemory.title}</h3>
              <p className="text-sm sm:text-base text-purple-100/85 leading-relaxed whitespace-pre-line">
                {activeMemory.story}
              </p>
              <div className="pt-4 border-t border-purple-500/20 text-xs text-purple-300">
                বিশেষ মুহূর্ত: <span className="text-purple-100 font-semibold">{activeMemory.highlight}</span>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Player Profile Detail Modal */}
      {activePlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setActivePlayer(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="court-panel w-full max-w-lg rounded-3xl p-6 sm:p-7 border-purple-400/45 space-y-5 animate-modal-spring"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-950 border border-purple-400/40 flex items-center justify-center text-2xl font-bold text-white shrink-0">
                  {activePlayer.name.slice(0, 1)}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{activePlayer.name}</h3>
                  <div className="text-sm text-purple-300">{activePlayer.role}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePlayer(null)}
                aria-label="বন্ধ করুন"
                className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-purple-100/85 leading-relaxed">{activePlayer.bio}</p>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3">
                <div className="text-[11px] text-purple-300/70">শিরোপা</div>
                <div className="font-mono-tabular text-2xl font-bold text-amber-300 mt-0.5">
                  {activePlayer.titles}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3">
                <div className="text-[11px] text-purple-300/70">রানার্স আপ</div>
                <div className="font-mono-tabular text-2xl font-bold text-purple-100 mt-0.5">
                  {activePlayer.runnersUp}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/25 p-3">
                <div className="text-[11px] text-purple-300/70">সিজন খেলেছেন</div>
                <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                  {activePlayer.seasonsPlayed.length}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-purple-500/20 text-xs text-purple-200/85">
              <div>
                <span className="text-purple-300/70">যোগদানের সিজন: </span>
                সিজন {toBanglaNum(activePlayer.joinedSeason)}
              </div>
              <div>
                <span className="text-purple-300/70">অংশগ্রহণকৃত সিজনসমূহ: </span>
                {activePlayer.seasonsPlayed.map((s) => `S${s}`).join(', ')}
              </div>
              <div>
                <span className="text-purple-300/70">পছন্দের শট: </span>
                {activePlayer.favoriteShot}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
