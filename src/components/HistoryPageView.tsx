import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Crown,
  History,
  Medal,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getEmblemBySeason, getEmblemByYear } from '../data/badges';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import type { ArchivedTournament } from '../types/legacy';
import { SeasonEmblemBar } from './BadgeEmblem';

interface HistoryPageViewProps {
  tournaments: ArchivedTournament[];
  currentSeason: number;
}

function resolveTourImage(tour: ArchivedTournament): string {
  if (isValidImageUrl(tour.imageUrl)) return tour.imageUrl!.trim();
  return LEGACY_IMAGES[tour.imageKey] ?? LEGACY_IMAGES.trophy;
}

export const HistoryPageView: React.FC<HistoryPageViewProps> = ({
  tournaments,
  currentSeason,
}) => {
  const { t, num } = useLanguage();
  const [selectedSeason, setSelectedSeason] = useState<number | 'all'>('all');
  const [expandedTournamentId, setExpandedTournamentId] = useState<string | null>(
    tournaments[0]?.id ?? null
  );

  const availableSeasons = useMemo(() => {
    const set = new Set<number>([currentSeason]);
    tournaments.forEach((tr) => set.add(tr.season));
    return Array.from(set).sort((a, b) => b - a);
  }, [currentSeason, tournaments]);

  const filteredTournaments = useMemo(
    () =>
      selectedSeason === 'all'
        ? [...tournaments].sort((a, b) => b.season - a.season || b.year - a.year)
        : tournaments.filter((tr) => tr.season === selectedSeason),
    [tournaments, selectedSeason]
  );

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <History className="w-3.5 h-3.5" />
            <span>{t('আর্কাইভ ও ফলাফল', 'Archive & Results')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('টুর্নামেন্ট হিস্টরি', 'Tournament History')}
          </h1>
          <div className="text-xs text-purple-300/80 font-medium">
            {t(
              `মোট ${num(filteredTournaments.length)}টি সংরক্ষিত আসর`,
              `${filteredTournaments.length} archived tournaments`
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedSeason('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedSeason === 'all' ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
            }`}
          >
            {t('সব', 'All')}
          </button>
          {availableSeasons.map((season) => (
            <button
              key={season}
              type="button"
              onClick={() => setSelectedSeason(season)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedSeason === season ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
              }`}
            >
              S{season}
            </button>
          ))}
        </div>
      </section>

      {/* Tournament Archive List */}
      {filteredTournaments.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
          {t('এই সিজনে এখনো কোনো টুর্নামেন্ট আর্কাইভ করা হয়নি।', 'No tournaments archived for this season yet.')}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTournaments.map((tour) => {
            const isExpanded = expandedTournamentId === tour.id;

            return (
              <div key={tour.id} className="court-panel rounded-2xl overflow-hidden">
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                    <img
                      src={resolveTourImage(tour)}
                      alt={tour.name}
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-28 h-24 sm:h-20 rounded-xl object-cover border border-purple-500/20 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      {(() => {
                        const emb = getEmblemBySeason(tour.season) ?? getEmblemByYear(tour.year);
                        return emb ? (
                          <div className="w-fit max-w-full">
                            <SeasonEmblemBar emblem={emb} size="xs" />
                          </div>
                        ) : null;
                      })()}
                      <div className="text-xs text-purple-300/80 flex flex-wrap items-center gap-2">
                        <span>{t(`সিজন ${num(tour.season)}`, `Season ${tour.season}`)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{num(tour.year)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {tour.dateRange}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white">{tour.name}</h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                          <Crown className="w-3.5 h-3.5 shrink-0" />
                          {tour.champion}
                        </span>
                        <span className="text-purple-300/50" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-purple-200/85">
                          <Medal className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                          {tour.runnerUp}
                        </span>
                        <span className="font-mono-tabular text-xs text-purple-300/80">
                          ({tour.finalScore})
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedTournamentId(isExpanded ? null : tour.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-500/30 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <span>
                      {isExpanded
                        ? t('সংক্ষেপ', 'Hide')
                        : t('বিস্তারিত', 'Details')}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-purple-500/20 bg-[#0A0614] p-4 sm:p-5 space-y-4">
                    {tour.notes && (
                      <p className="text-sm text-purple-100/80 leading-relaxed">{tour.notes}</p>
                    )}

                    <div>
                      <div className="text-xs font-semibold text-purple-300/85 mb-1.5 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {t(
                          `অংশগ্রহণকারী (${num(tour.participants.length)})`,
                          `Participants (${tour.participants.length})`
                        )}
                      </div>
                      <p className="text-sm text-purple-100/90">
                        {tour.participants.join(' · ')}
                      </p>
                    </div>

                    {tour.table.length > 0 && (
                      <div className="overflow-x-auto rounded-xl border border-purple-500/20">
                        <table className="w-full text-left border-collapse min-w-[540px]">
                          <thead>
                            <tr className="border-b border-purple-500/20 bg-[#120A22] text-xs font-semibold text-purple-300/85">
                              <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                              <th className="py-2.5 px-3">{t('দল', 'Team')}</th>
                              <th className="py-2.5 px-3">{t('গ্রুপ', 'Group')}</th>
                              <th className="py-2.5 px-2 text-right">{t('ম্যাচ', 'P')}</th>
                              <th className="py-2.5 px-2 text-right">{t('জয়', 'W')}</th>
                              <th className="py-2.5 px-2 text-right">{t('হার', 'L')}</th>
                              <th className="py-2.5 px-3 text-right">PD</th>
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
                                <td className="py-2.5 px-2 text-right font-mono-tabular text-purple-100">
                                  {row.played}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono-tabular text-emerald-300">
                                  {row.won}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono-tabular text-rose-300">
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
    </div>
  );
};
