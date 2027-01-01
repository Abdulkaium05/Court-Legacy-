import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  History,
  IdCard,
  Medal,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { getEmblemBySeason, getEmblemByYear } from '../data/badges';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import type { ArchivedTournament, LegacyPlayer } from '../types/legacy';
import { getImageTransformStyle } from '../utils/imageTransform';
import {
  formatPlayerIdCode,
  getLinkablePlayersList,
  isSignedInAccountPlayer,
  resolveSignedInPlayer,
} from '../utils/playerIdentity';
import { AvatarImage } from './AvatarImage';
import { SeasonEmblemBar } from './BadgeEmblem';
import { PlayerNameLink } from './PlayerNameLink';
import { WingedCrestFrame } from './WingedCrestFrame';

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
  const [expandedTournamentId, setExpandedTournamentId] = useState<string | null>(null);
  const [replacingTourId, setReplacingTourId] = useState<string | null>(null);
  const [participantMap, setParticipantMap] = useState<Record<string, string>>({});
  const [replaceBusy, setReplaceBusy] = useState(false);

  const linkablePlayers = useMemo(() => getLinkablePlayersList(legacyPlayers), [legacyPlayers]);
  const signedInGroup = useMemo(
    () => linkablePlayers.filter(isSignedInAccountPlayer),
    [linkablePlayers]
  );
  const adminAddedGroup = useMemo(
    () => linkablePlayers.filter((p) => !isSignedInAccountPlayer(p)),
    [linkablePlayers]
  );
  const playerById = useMemo(
    () => new Map(linkablePlayers.map((p) => [p.id, p])),
    [linkablePlayers]
  );
  const allPlayerById = useMemo(
    () => new Map(legacyPlayers.map((p) => [p.id, p])),
    [legacyPlayers]
  );

  const openHistoryReplace = (tour: ArchivedTournament) => {
    if (replacingTourId === tour.id) {
      setReplacingTourId(null);
      return;
    }
    const init: Record<string, string> = {};
    tour.participants.forEach((name) => {
      const matched = resolveSignedInPlayer(name, undefined, linkablePlayers);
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
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0 flex-1">
                      <div className="w-full sm:w-32 h-28 sm:h-22 rounded-xl overflow-hidden border border-purple-500/20 shrink-0 bg-[#0B0714]">
                        <img
                          src={resolveTourImage(tour)}
                          alt={tour.name}
                          referrerPolicy="no-referrer"
                          style={getImageTransformStyle(tour.imageTransform)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 space-y-1.5 flex-1">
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
                        <h2 className="text-lg font-bold text-white leading-snug">{tx(tour.name)}</h2>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-purple-200/80">
                          {tour.finalScore && tour.finalScore !== '-' && (
                            <span className="font-mono-tabular">
                              {t('ফাইনাল স্কোর:', 'Final:')} <strong className="text-white">{tx(tour.finalScore)}</strong>
                            </span>
                          )}
                          {tour.thirdPlaceStatus === 'played' && (
                            <span className="inline-flex items-center gap-1 text-orange-300 font-semibold">
                              <Medal className="w-3 h-3 shrink-0" />
                              {tour.thirdPlaceWinner
                                ? t(
                                    `৩য় স্থান: ${tx(tour.thirdPlaceWinner)}${tour.thirdPlaceScore ? ` (${tx(tour.thirdPlaceScore)})` : ''}`,
                                    `3rd: ${tx(tour.thirdPlaceWinner)}${tour.thirdPlaceScore ? ` (${tx(tour.thirdPlaceScore)})` : ''}`
                                  )
                                : t('৩য় স্থান ম্যাচ অনুষ্ঠিত', '3rd Place Played')}
                            </span>
                          )}
                          {tour.thirdPlaceStatus === 'cancelled' && (
                            <span className="inline-flex items-center gap-1 text-rose-300/90 font-semibold">
                              <Ban className="w-3 h-3 shrink-0" />
                              {t('৩য় স্থান ম্যাচ ক্যান্সেল', '3rd Place Cancelled')}
                            </span>
                          )}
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

                  {/* Golden & Silver Bird-Wing Frames for Champion & Runner-Up Team Names */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <WingedCrestFrame
                      variant="gold"
                      label={t('চ্যাম্পিয়ন', 'Champion')}
                      teamName={tx(tour.champion)}
                    />
                    <WingedCrestFrame
                      variant="silver"
                      label={t('রানার্স আপ', 'Runner-Up')}
                      teamName={tx(tour.runnerUp)}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-purple-500/20 bg-[#0A0614] p-4 sm:p-5 space-y-5">
                    {tour.notes && (
                      <p className="text-sm text-purple-100/80 leading-relaxed">{tx(tour.notes)}</p>
                    )}

                    {/* Champions & Runner-Up Animated Photo Frames + MVP / Team Carry Honors */}
                    {(() => {
                      const hasChampPhoto = isValidImageUrl(tour.championPhotoUrl);
                      const hasRunnerPhoto = isValidImageUrl(tour.runnerUpPhotoUrl);
                      const mvpPlayer = tour.mvpPlayerId ? allPlayerById.get(tour.mvpPlayerId) : undefined;
                      const mvpDisplayName = mvpPlayer?.name || tour.mvpName?.trim() || '';
                      const carryPlayer = tour.teamCarryPlayerId
                        ? allPlayerById.get(tour.teamCarryPlayerId)
                        : undefined;
                      const carryDisplayName = carryPlayer?.name || tour.teamCarryName?.trim() || '';
                      const hasHonors = Boolean(mvpDisplayName || carryDisplayName);

                      return (
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                            {/* Champion Card — Animated Golden 16:9 Horizontal Trophy Frame */}
                            <div className="relative rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-500/10 via-[#120B1E] to-[#0A0612] p-4 sm:p-5 flex flex-col items-center text-center gap-3.5 overflow-hidden">
                              <div
                                aria-hidden="true"
                                className="champion-frame-aura pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-72 h-56 rounded-full blur-2xl"
                              />
                              <div className="relative z-10 w-full mt-1">
                                <div className="champion-frame-ring rounded-[20px] overflow-hidden relative">
                                  <div
                                    aria-hidden="true"
                                    className="champion-frame-orbit pointer-events-none absolute -inset-[60%]"
                                  />
                                  <div className="relative z-10 aspect-[16/9] w-full rounded-[17px] overflow-hidden bg-[#120B1C]">
                                    {hasChampPhoto ? (
                                      <img
                                        src={tour.championPhotoUrl!.trim()}
                                        alt={tour.champion}
                                        referrerPolicy="no-referrer"
                                        style={getImageTransformStyle(tour.championPhotoTransform)}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-amber-500/20 via-[#181020] to-amber-900/30">
                                        <Crown className="w-12 h-12 text-amber-300 drop-shadow-[0_4px_16px_rgba(251,191,36,0.5)]" />
                                        <span className="text-[10px] font-bold tracking-widest uppercase text-amber-200/80">
                                          {t('ট্রফি ফটো ফ্রেম (১৬:৯)', 'Trophy Frame (16:9)')}
                                        </span>
                                      </div>
                                    )}
                                    <div aria-hidden="true" className="champion-frame-sheen" />
                                  </div>
                                </div>

                                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 text-slate-950 shadow-[0_6px_16px_rgba(245,158,11,0.65)] ring-2 ring-[#0A0612]">
                                  <Crown className="w-4 h-4 fill-slate-950/20" />
                                </div>

                                <div className="champion-theme-ribbon relative z-20 -mt-3.5 mx-auto w-fit px-4 py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold tracking-[0.2em] uppercase whitespace-nowrap">
                                  Champion
                                </div>
                              </div>

                              <div className="relative z-10 space-y-0.5 min-w-0 w-full">
                                <div className="text-base sm:text-lg font-extrabold text-amber-200 break-words leading-snug">
                                  {tx(tour.champion)}
                                </div>
                                <div className="text-[11px] font-mono-tabular text-amber-300/75">
                                  {t(`সিজন ${num(tour.season)} · ${num(tour.year)}`, `Season ${tour.season} · ${tour.year}`)}
                                  {tour.finalScore && tour.finalScore !== '-' ? ` · ${tx(tour.finalScore)}` : ''}
                                </div>
                              </div>
                            </div>

                            {/* Runner-Up Card — Silver Metallic 16:9 Horizontal Trophy Frame */}
                            <div className="relative rounded-2xl border border-slate-300/25 bg-gradient-to-b from-slate-300/8 via-[#100B1B] to-[#0A0612] p-4 sm:p-5 flex flex-col items-center text-center gap-3.5 overflow-hidden">
                              <div className="relative z-10 w-full mt-1">
                                <div className="runnerup-frame-ring rounded-[20px] overflow-hidden relative">
                                  <div className="relative z-10 aspect-[16/9] w-full rounded-[17px] overflow-hidden bg-[#0E131D]">
                                    {hasRunnerPhoto ? (
                                      <img
                                        src={tour.runnerUpPhotoUrl!.trim()}
                                        alt={tour.runnerUp}
                                        referrerPolicy="no-referrer"
                                        style={getImageTransformStyle(tour.runnerUpPhotoTransform)}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-400/20 via-[#121622] to-slate-700/30">
                                        <Medal className="w-12 h-12 text-slate-200 drop-shadow-[0_4px_14px_rgba(203,213,225,0.45)]" />
                                        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-300/80">
                                          {t('মেডেল ফটো ফ্রেম (১৬:৯)', 'Medal Frame (16:9)')}
                                        </span>
                                      </div>
                                    )}
                                    <div aria-hidden="true" className="runnerup-frame-sheen" />
                                  </div>
                                </div>

                                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-white via-slate-200 to-slate-500 text-slate-950 shadow-[0_6px_14px_rgba(148,163,184,0.5)] ring-2 ring-[#0A0612]">
                                  <Medal className="w-4 h-4" />
                                </div>

                                <div className="runnerup-theme-ribbon relative z-20 -mt-3.5 mx-auto w-fit px-4 py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold tracking-[0.18em] uppercase whitespace-nowrap">
                                  Runner-Up
                                </div>
                              </div>

                              <div className="relative z-10 space-y-0.5 min-w-0 w-full">
                                <div className="text-base sm:text-lg font-bold text-slate-100 break-words leading-snug">
                                  {tx(tour.runnerUp)}
                                </div>
                                <div className="text-[11px] text-slate-300/70">
                                  {t('ফাইনালিস্ট · রানার্স আপ', 'Finalist · Runner-Up')}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 3rd Place Match Outcome Banner inside expanded Details */}
                          {(tour.thirdPlaceStatus === 'played' || tour.thirdPlaceStatus === 'cancelled') && (
                            <div
                              className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${
                                tour.thirdPlaceStatus === 'cancelled'
                                  ? 'border-rose-400/35 bg-rose-500/10 text-rose-200'
                                  : 'border-orange-400/35 bg-orange-500/10 text-orange-100'
                              }`}
                            >
                              <div className="inline-flex items-center gap-2 font-semibold">
                                {tour.thirdPlaceStatus === 'cancelled' ? (
                                  <Ban className="w-4 h-4 text-rose-300 shrink-0" />
                                ) : (
                                  <Medal className="w-4 h-4 text-orange-300 shrink-0" />
                                )}
                                <span>
                                  {tour.thirdPlaceStatus === 'cancelled'
                                    ? t('৩য় স্থান নির্ধারণী ম্যাচ: ক্যান্সেল করা হয়েছে', '3rd Place Match: Cancelled')
                                    : t('৩য় স্থান নির্ধারণী ম্যাচ বিজয়ী:', '3rd Place Match Winner:')}
                                </span>
                                {tour.thirdPlaceStatus === 'played' && tour.thirdPlaceWinner && (
                                  <strong className="text-white">{tx(tour.thirdPlaceWinner)}</strong>
                                )}
                              </div>
                              {tour.thirdPlaceStatus === 'played' && tour.thirdPlaceScore && (
                                <span className="font-mono-tabular font-bold text-orange-200">
                                  {tx(tour.thirdPlaceScore)}
                                </span>
                              )}
                            </div>
                          )}

                          {/* MVP & Team Carry Honors Strip */}
                          {hasHonors && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {mvpDisplayName && (
                                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-3 flex items-center gap-3 min-w-0">
                                  <AvatarImage
                                    src={mvpPlayer?.photoUrl}
                                    alt={mvpDisplayName}
                                    sizeClass="w-11 h-11"
                                    textClass="text-base"
                                    transform={mvpPlayer?.photoTransform}
                                    className="ring-2 ring-amber-400/60"
                                  />
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                      <Sparkles className="w-3 h-3 shrink-0" />
                                      <span>{t('টুর্নামেন্ট MVP', 'Tournament MVP')}</span>
                                    </div>
                                    <div className="text-sm font-bold text-white truncate">
                                      {mvpPlayer && onSelectPlayer ? (
                                        <PlayerNameLink
                                          name={mvpPlayer.name}
                                          accountId={mvpPlayer.id.startsWith('acct_') ? mvpPlayer.id.slice(5) : undefined}
                                          legacyPlayers={legacyPlayers}
                                          onSelectPlayer={onSelectPlayer}
                                          showIdTag={false}
                                        />
                                      ) : (
                                        tx(mvpDisplayName)
                                      )}
                                    </div>
                                    {mvpPlayer && (
                                      <div className="inline-flex items-center gap-1 text-[10px] font-mono-tabular font-semibold text-amber-200/85">
                                        <IdCard className="w-3 h-3 shrink-0" />
                                        <span>{formatPlayerIdCode(mvpPlayer.id)}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {carryDisplayName && (
                                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-3 flex items-center gap-3 min-w-0">
                                  <AvatarImage
                                    src={carryPlayer?.photoUrl}
                                    alt={carryDisplayName}
                                    sizeClass="w-11 h-11"
                                    textClass="text-base"
                                    transform={carryPlayer?.photoTransform}
                                    className="ring-2 ring-emerald-400/60"
                                  />
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                                      <Shield className="w-3 h-3 shrink-0" />
                                      <span>{t('টিম ক্যারি (Team Carry)', 'Team Carry')}</span>
                                    </div>
                                    <div className="text-sm font-bold text-white truncate">
                                      {carryPlayer && onSelectPlayer ? (
                                        <PlayerNameLink
                                          name={carryPlayer.name}
                                          accountId={carryPlayer.id.startsWith('acct_') ? carryPlayer.id.slice(5) : undefined}
                                          legacyPlayers={legacyPlayers}
                                          onSelectPlayer={onSelectPlayer}
                                          showIdTag={false}
                                        />
                                      ) : (
                                        tx(carryDisplayName)
                                      )}
                                    </div>
                                    {carryPlayer && (
                                      <div className="inline-flex items-center gap-1 text-[10px] font-mono-tabular font-semibold text-emerald-200/85">
                                        <IdCard className="w-3 h-3 shrink-0" />
                                        <span>{formatPlayerIdCode(carryPlayer.id)}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="text-xs font-semibold text-purple-300/85 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          {t(
                            `অংশগ্রহণকারী (${num(tour.participants.length)})`,
                            `Participants (${tour.participants.length})`
                          )}
                        </div>
                        {isAdmin && onUpdateTournament && linkablePlayers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openHistoryReplace(tour)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 px-2.5 py-1 text-xs font-semibold text-emerald-200 cursor-pointer"
                          >
                            <IdCard className="w-3.5 h-3.5" />
                            {replacingTourId === tour.id
                              ? t('বন্ধ করুন', 'Close')
                              : t('প্লেয়ার আইডি দিয়ে নাম রিপ্লেস', 'Replace Names with Player IDs')}
                          </button>
                        )}
                      </div>

                      {replacingTourId === tour.id ? (
                        <div className="rounded-xl bg-[#120B21] border border-emerald-400/35 p-3.5 space-y-3 mb-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-purple-200/85">
                              {t(
                                'সাইন-ইন করা বা অ্যাডমিনের যোগ করা যেকোনো প্লেয়ার আইডি সিলেক্ট করলে নাম রিপ্লেস হবে; যাদের আইডি নেই তাদের নাম অপরিবর্তিত থাকবে।',
                                'Select any signed-in or admin-added player ID to replace names; players without an ID remain unchanged.'
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                const next: Record<string, string> = { ...participantMap };
                                tour.participants.forEach((pName) => {
                                  if (!next[pName]) {
                                    const m = resolveSignedInPlayer(pName, undefined, linkablePlayers);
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
                                  {signedInGroup.length > 0 && (
                                    <optgroup label={t('সাইন-ইন প্লেয়ার আইডি', 'Signed-in Player IDs')}>
                                      {signedInGroup.map((sp) => (
                                        <option key={sp.id} value={sp.id}>
                                          {sp.name} · {formatPlayerIdCode(sp.id)}
                                        </option>
                                      ))}
                                    </optgroup>
                                  )}
                                  {adminAddedGroup.length > 0 && (
                                    <optgroup label={t('অ্যাডমিন যোগ করা প্লেয়ার আইডি', 'Admin Player IDs')}>
                                      {adminAddedGroup.map((sp) => (
                                        <option key={sp.id} value={sp.id}>
                                          {sp.name} · {formatPlayerIdCode(sp.id)}
                                        </option>
                                      ))}
                                    </optgroup>
                                  )}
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
