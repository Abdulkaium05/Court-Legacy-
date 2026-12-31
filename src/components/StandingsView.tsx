import React, { useMemo, useState } from 'react';
import { ArrowRight, Crown, Download, IdCard, Trophy } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Group, Match, Team, TournamentSettings } from '../types';
import type { LegacyPlayer } from '../types/legacy';
import {
  generatePointsTablePoster,
  generateSingleGroupPoster,
  type GeneratedPoster,
} from '../utils/exportImage';
import { computeGroupStandings } from '../utils/tournament';
import { PlayerNameLink } from './PlayerNameLink';

interface StandingsViewProps {
  isAdmin: boolean;
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  legacyPlayers?: LegacyPlayer[];
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onOpenLinkIds?: () => void;
  onNavigateToMatches: () => void;
  onNavigateToKnockout: () => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

export const StandingsView: React.FC<StandingsViewProps> = ({
  isAdmin,
  settings,
  groups,
  teams,
  matches,
  legacyPlayers = [],
  onSelectPlayer,
  onOpenLinkIds,
  onNavigateToMatches,
  onNavigateToKnockout,
  onPreviewPoster,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [exportingId, setExportingId] = useState<string | null>(null);
  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);

  const groupTables = useMemo(
    () =>
      sortedGroups.map((group) => ({
        group,
        rows: computeGroupStandings(group, teams, matches),
        totalMatches: matches.filter((m) => m.groupId === group.id).length,
        completedMatches: matches.filter((m) => m.groupId === group.id && m.completed).length,
      })),
    [sortedGroups, teams, matches]
  );

  const handleDownloadAll = async () => {
    setExportingId('all');
    try {
      const poster = await generatePointsTablePoster(settings, groupTables);
      onPreviewPoster(poster);
    } finally {
      setExportingId(null);
    }
  };

  const handleDownloadGroup = async (group: Group, rows: ReturnType<typeof computeGroupStandings>) => {
    setExportingId(group.id);
    try {
      const poster = await generateSingleGroupPoster(settings, group, rows);
      onPreviewPoster(poster);
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('পয়েন্ট টেবিল', 'Point Table')}
          </h2>
          <p className="text-xs sm:text-sm text-purple-300/80 mt-1">
            {t('জয় +2 · হার 0 · টাই-ব্রেকার: PTS → PD → PF', 'Win +2 · Loss 0 · Tie-break: PTS → PD → PF')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && onOpenLinkIds && teams.length > 0 && (
            <button
              type="button"
              onClick={onOpenLinkIds}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-200 whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              <IdCard className="w-4 h-4" />
              {t('আইডি রিপ্লেস', 'Replace IDs')}
            </button>
          )}
          <button
            type="button"
            disabled={exportingId === 'all' || groupTables.length === 0}
            onClick={handleDownloadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exportingId === 'all' ? t('তৈরি হচ্ছে...', 'Exporting...') : t('ছবি ডাউনলোড', 'Export Image')}
          </button>
          <button
            type="button"
            onClick={onNavigateToKnockout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-200 whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Crown className="w-4 h-4" />
            {t('নকআউট', 'Knockout')}
          </button>
          <button
            type="button"
            onClick={onNavigateToMatches}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            {isAdmin ? t('স্কোর দিন', 'Enter Scores') : t('ম্যাচ', 'Matches')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Group Tables */}
      {groupTables.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center">
          <Trophy className="w-7 h-7 text-purple-400/50 mx-auto mb-2" />
          <p className="text-sm text-purple-200/75">
            {t('এখনো কোনো গ্রুপ তৈরি করা হয়নি।', 'No groups created yet.')}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupTables.map(({ group, rows, totalMatches, completedMatches }) => (
            <section key={group.id} className="court-panel rounded-2xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-purple-500/20">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="text-base sm:text-lg font-bold text-white">{tx(group.name)}</h3>
                  <span className="text-xs text-purple-300/75">
                    {num(completedMatches)}/{num(totalMatches)} {t('ম্যাচ', 'played')}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={exportingId === group.id}
                  onClick={() => handleDownloadGroup(group, rows)}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-400/30 bg-purple-900/25 hover:bg-purple-800/40 disabled:opacity-40 px-2.5 py-1 text-xs font-medium text-purple-100 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  {t('ছবি', 'PNG')}
                </button>
              </div>

              {rows.length === 0 ? (
                <div className="px-5 py-7 text-center text-xs text-purple-200/55">
                  {t('এই গ্রুপে এখনো কোনো দল নেই।', 'No teams in this group yet.')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[540px]">
                    <thead>
                      <tr className="border-b border-purple-500/15 bg-[#0D0818] text-[11px] font-semibold uppercase tracking-wider text-purple-300/75">
                        <th className="py-2.5 pl-4 sm:pl-5 pr-2 w-10">#</th>
                        <th className="py-2.5 px-3">{t('দল', 'Team')}</th>
                        <th className="py-2.5 px-2 text-right">{t('ম্যাচ', 'P')}</th>
                        <th className="py-2.5 px-2 text-right">{t('জয়', 'W')}</th>
                        <th className="py-2.5 px-2 text-right">{t('হার', 'L')}</th>
                        <th className="py-2.5 px-2 text-right">PD</th>
                        <th className="py-2.5 px-3 text-right">PTS</th>
                        <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">{t('ফর্ম', 'Form')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-500/12">
                      {rows.map((row) => {
                        const isLeader = row.rank === 1 && row.played > 0;
                        return (
                          <tr
                            key={row.team.id}
                            className={`hover:bg-purple-500/8 transition-colors ${
                              isLeader ? 'bg-purple-600/8' : ''
                            }`}
                          >
                            <td className="py-3 pl-4 sm:pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                              {row.rank}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2 min-w-0">
                                {isLeader && (
                                  <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                )}
                                <div className="min-w-0 flex flex-wrap items-center gap-x-1.5">
                                  <span className="text-sm font-semibold text-white">
                                    {onSelectPlayer ? (
                                      <PlayerNameLink
                                        name={row.team.captainName}
                                        accountId={row.team.captainAccountId}
                                        legacyPlayers={legacyPlayers}
                                        onSelectPlayer={onSelectPlayer}
                                        showIdTag={false}
                                      />
                                    ) : (
                                      tx(row.team.captainName)
                                    )}
                                  </span>
                                  <span className="text-xs text-purple-300/65 inline-flex items-center gap-1">
                                    &amp;{' '}
                                    {onSelectPlayer ? (
                                      <PlayerNameLink
                                        name={row.team.playerName}
                                        accountId={row.team.playerAccountId}
                                        legacyPlayers={legacyPlayers}
                                        onSelectPlayer={onSelectPlayer}
                                        showIdTag={false}
                                      />
                                    ) : (
                                      tx(row.team.playerName)
                                    )}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-2 text-right font-mono-tabular text-sm text-purple-100">
                              {row.played}
                            </td>
                            <td className="py-3 px-2 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                              {row.won}
                            </td>
                            <td className="py-3 px-2 text-right font-mono-tabular text-sm text-rose-300">
                              {row.lost}
                            </td>
                            <td className="py-3 px-2 text-right font-mono-tabular text-sm font-bold">
                              <span
                                className={
                                  row.pointDiff > 0
                                    ? 'text-emerald-300'
                                    : row.pointDiff < 0
                                    ? 'text-rose-300'
                                    : 'text-purple-200/70'
                                }
                              >
                                {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-mono-tabular text-base font-bold text-white">
                              {row.matchPoints}
                            </td>
                            <td className="py-3 pl-2 pr-4 sm:pr-5 text-right">
                              {row.recentForm.length === 0 ? (
                                <span className="text-xs text-purple-300/40">—</span>
                              ) : (
                                <div className="inline-flex items-center gap-1 font-mono-tabular text-xs font-bold">
                                  {row.recentForm.slice(-5).map((res, i) => (
                                    <span
                                      key={i}
                                      className={
                                        res === 'W' ? 'text-emerald-300' : 'text-rose-300'
                                      }
                                    >
                                      {res}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
