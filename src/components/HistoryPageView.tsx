import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  History,
  IdCard,
  Medal,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { getEmblemBySeason, getEmblemByYear } from '../data/badges';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import type { ArchivedTournament, LegacyPlayer } from '../types/legacy';
import { formatPlayerIdCode, getSignedInPlayersList, resolveSignedInPlayer } from '../utils/playerIdentity';
import { SeasonEmblemBar } from './BadgeEmblem';
import { PlayerNameLink } from './PlayerNameLink';

interface HistoryPageViewProps {
  tournaments: ArchivedTournament[];
  currentSeason: number;
  legacyPlayers?: LegacyPlayer[];
  isAdmin?: boolean;
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onUpdateTournament?: (
    id: string,
    patch: Partial<ArchivedTournament>
  ) => Promise<{ ok: boolean; error?: string }>;
}

function resolveTourImage(tour: ArchivedTournament): string {
  if (isValidImageUrl(tour.imageUrl)) return tour.imageUrl!.trim();
  return LEGACY_IMAGES[tour.imageKey] ?? LEGACY_IMAGES.trophy;
}

export const HistoryPageView: React.FC<HistoryPageViewProps> = ({
  tournaments,
  currentSeason,
  legacyPlayers = [],
  isAdmin = false,
  onSelectPlayer,
  onUpdateTournament,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [selectedSeason, setSelectedSeason] = useState<number | 'all'>('all');
  const [expandedTournamentId, setExpandedTournamentId] = useState<string | null>(
    tournaments[0]?.id ?? null
  );
  const [replacingTourId, setReplacingTourId] = useState<string | null>(null);
  const [participantMap, setParticipantMap] = useState<Record<string, string>>({});
  const [replaceBusy, setReplaceBusy] = useState(false);

  const signedInPlayers = useMemo(() => getSignedInPlayersList(legacyPlayers), [legacyPlayers]);
  const playerById = useMemo(
    () => new Map(signedInPlayers.map((p) => [p.id, p])),
    [signedInPlayers]
  );

  const openHistoryReplace = (tour: ArchivedTournament) => {
    if (replacingTourId === tour.id) {
      setReplacingTourId(null);
      return;
    }
    const init: Record<string, string> = {};
    tour.participants.forEach((name) => {
      const matched = resolveSignedInPlayer(name, undefined, signedInPlayers);
      init[name] = matched?.id ?? '';
    });
    setParticipantMap(init);
    setReplacingTourId(tour.id);
  };

  const applyHistoryReplace = async (tour: ArchivedTournament) => {
    if (!onUpdateTournament) return;
    setReplaceBusy(true);
    try {
      const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nameMapping: Array<[string, string]> = [];
      const nextParticipants = tour.participants.map((origName) => {
        const acctId = participantMap[origName];
        const acct = acctId ? playerById.get(acctId) : undefined;
        if (!acct) return origName;
        if (acct.name !== origName) {
          nameMapping.push([origName, acct.name]);
        }
        return acct.name;
      });

      const replaceText = (text: string) => {
        let out = text;
        for (const [oldName, newName] of nameMapping) {
          const rx = new RegExp(`(^|[\\s·,&(])(${escapeRegExp(oldName)})(?=$|[\\s·,&)])`, 'g');
          out = out.replace(rx, `$1${newName}`);
        }
        return out;
      };

      await onUpdateTournament(tour.id, {
        participants: Array.from(new Set(nextParticipants)),
        champion: replaceText(tour.champion),
        runnerUp: replaceText(tour.runnerUp),
        table: tour.table.map((row) => ({
          ...row,
          teamName: replaceText(row.teamName),
        })),
      });
      setReplacingTourId(null);
    } finally {
      setReplaceBusy(false);
    }
  };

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
                          {tx(tour.dateRange)}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white">{tx(tour.name)}</h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                          <Crown className="w-3.5 h-3.5 shrink-0" />
                          {tx(tour.champion)}
                        </span>
                        <span className="text-purple-300/50" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-purple-200/85">
                          <Medal className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                          {tx(tour.runnerUp)}
                        </span>
                        <span className="font-mono-tabular text-xs text-purple-300/80">
                          ({tx(tour.finalScore)})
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
                      <p className="text-sm text-purple-100/80 leading-relaxed">{tx(tour.notes)}</p>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="text-xs font-semibold text-purple-300/85 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          {t(
                            `অংশগ্রহণকারী (${num(tour.participants.length)})`,
                            `Participants (${tour.participants.length})`
                          )}
                        </div>
                        {isAdmin && onUpdateTournament && signedInPlayers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openHistoryReplace(tour)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 px-2.5 py-1 text-xs font-semibold text-emerald-200 cursor-pointer"
                          >
                            <IdCard className="w-3.5 h-3.5" />
                            {replacingTourId === tour.id
                              ? t('বন্ধ করুন', 'Close')
                              : t('সাইন-ইন আইডি দিয়ে নাম রিপ্লেস', 'Replace Names with Player IDs')}
                          </button>
                        )}
                      </div>

                      {replacingTourId === tour.id ? (
                        <div className="rounded-xl bg-[#120B21] border border-emerald-400/35 p-3.5 space-y-3 mb-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-purple-200/85">
                              {t(
                                'যাদের সাইন-ইন আইডি আছে, তাদের সিলেক্ট করলে নাম রিপ্লেস হবে; যাদের আইডি নেই তাদের নাম অপরিবর্তিত থাকবে।',
                                'Select existing signed-in IDs to replace names; players without an ID remain unchanged.'
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                const next: Record<string, string> = { ...participantMap };
                                tour.participants.forEach((pName) => {
                                  if (!next[pName]) {
                                    const m = resolveSignedInPlayer(pName, undefined, signedInPlayers);
                                    if (m) next[pName] = m.id;
                                  }
                                });
                                setParticipantMap(next);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/15 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              {t('অটো-ম্যাচ', 'Auto-Match')}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {tour.participants.map((pName) => (
                              <div
                                key={pName}
                                className="rounded-lg bg-[#0B0714] border border-purple-500/25 p-2.5 space-y-1.5"
                              >
                                <div className="text-xs font-semibold text-white truncate">{tx(pName)}</div>
                                <select
                                  value={participantMap[pName] ?? ''}
                                  onChange={(e) =>
                                    setParticipantMap((prev) => ({
                                      ...prev,
                                      [pName]: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-lg bg-[#140D24] border border-purple-500/35 px-2 py-1.5 text-xs text-white"
                                >
                                  <option value="">
                                    {t('আইডি নেই — আগের নামই থাকবে', 'No ID — keep existing')}
                                  </option>
                                  {signedInPlayers.map((sp) => (
                                    <option key={sp.id} value={sp.id}>
                                      {sp.name} · {formatPlayerIdCode(sp.id)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setReplacingTourId(null)}
                              className="px-3 py-1.5 rounded-lg text-xs text-purple-200 hover:bg-purple-500/15 cursor-pointer"
                            >
                              {t('বাতিল', 'Cancel')}
                            </button>
                            <button
                              type="button"
                              disabled={replaceBusy}
                              onClick={() => applyHistoryReplace(tour)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-xs font-semibold text-white cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {replaceBusy ? t('সেভ হচ্ছে...', 'Saving...') : t('রিপ্লেস ও সেভ', 'Apply & Save')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-purple-100/90">
                          {tour.participants.map((pName, idx) => (
                            <React.Fragment key={`${pName}-${idx}`}>
                              {idx > 0 && <span className="text-purple-400/50" aria-hidden="true">·</span>}
                              {onSelectPlayer ? (
                                <PlayerNameLink
                                  name={pName}
                                  legacyPlayers={legacyPlayers}
                                  onSelectPlayer={onSelectPlayer}
                                />
                              ) : (
                                <span>{tx(pName)}</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      )}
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
                                  {tx(row.teamName)}
                                </td>
                                <td className="py-2.5 px-3 text-xs text-purple-300/80">
                                  {tx(row.groupName)}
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
