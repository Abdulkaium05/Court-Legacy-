import React, { useMemo, useState } from 'react';
import { Award, Crown, Download, Medal, Trophy } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Group, Match, Team, TournamentSettings } from '../types';
import type { LegacyPlayer } from '../types/legacy';
import { generateLeaderboardPoster, type GeneratedPoster } from '../utils/exportImage';
import { computeAllTeamStandings, computePlayerLeaderboard } from '../utils/tournament';
import { PlayerNameLink } from './PlayerNameLink';

interface LeaderboardViewProps {
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  legacyPlayers?: LegacyPlayer[];
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

type LeaderboardFilter = 'all' | 'captains' | 'players' | 'teams';
type SortKey = 'points' | 'diff' | 'scored' | 'winRate';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  settings,
  groups,
  teams,
  matches,
  legacyPlayers = [],
  onSelectPlayer,
  onPreviewPoster,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [filter, setFilter] = useState<LeaderboardFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('points');
  const [exporting, setExporting] = useState(false);

  const teamMap = useMemo(() => new Map(teams.map((tm) => [tm.id, tm])), [teams]);

  const playerRows = useMemo(
    () => computePlayerLeaderboard(groups, teams, matches),
    [groups, teams, matches]
  );

  const teamRows = useMemo(
    () => computeAllTeamStandings(groups, teams, matches),
    [groups, teams, matches]
  );

  const sortedPlayers = useMemo(() => {
    const base = playerRows.filter((p) => {
      if (filter === 'captains') return p.role === 'captain';
      if (filter === 'players') return p.role === 'player';
      return true;
    });

    const copy = [...base];
    copy.sort((a, b) => {
      if (sortBy === 'diff') {
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
        if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
      } else if (sortBy === 'scored') {
        if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      } else if (sortBy === 'winRate') {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      } else {
        if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
        if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
      }
      return a.name.localeCompare(b.name, 'bn');
    });
    return copy.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [playerRows, filter, sortBy]);

  const sortedTeams = useMemo(() => {
    const copy = [...teamRows];
    copy.sort((a, b) => {
      if (sortBy === 'diff') {
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
        if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
      } else if (sortBy === 'scored') {
        if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      } else if (sortBy === 'winRate') {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      } else {
        if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
        if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
      }
      return a.team.captainName.localeCompare(b.team.captainName, 'bn');
    });
    return copy.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [teamRows, sortBy]);

  const podiumItems = (filter === 'teams' ? sortedTeams : sortedPlayers)
    .filter((i) => i.played > 0)
    .slice(0, 3);
  const hasPlayedAnyMatch = matches.some((m) => m.completed);

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('সেরা খেলোয়াড় ও দল', 'Leaderboard')}
          </h2>
          <p className="text-xs sm:text-sm text-purple-300/80 mt-1">
            {t('সব গ্রুপ মিলিয়ে লাইভ র‍্যাংকিং।', 'Live rankings across all groups.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl bg-[#100B1B] border border-purple-500/30 px-3 py-2 text-xs sm:text-sm text-purple-50 focus:outline-none focus:border-purple-400 cursor-pointer"
          >
            <option value="points">{t('পয়েন্ট (PTS)', 'Points (PTS)')}</option>
            <option value="diff">{t('ব্যবধান (PD)', 'Diff (PD)')}</option>
            <option value="scored">{t('স্কোর (PF)', 'Scored (PF)')}</option>
            <option value="winRate">{t('জয়ের হার (%)', 'Win Rate (%)')}</option>
          </select>
          <button
            type="button"
            disabled={exporting || (filter === 'teams' ? sortedTeams.length === 0 : sortedPlayers.length === 0)}
            onClick={async () => {
              setExporting(true);
              try {
                const label =
                  filter === 'teams'
                    ? t('সেরা দল লিডারবোর্ড', 'Top Teams Leaderboard')
                    : filter === 'captains'
                    ? t('সেরা ক্যাপ্টেন লিডারবোর্ড', 'Top Captains Leaderboard')
                    : filter === 'players'
                    ? t('সেরা প্লেয়ার লিডারবোর্ড', 'Top Players Leaderboard')
                    : t('লিডারবোর্ড ও সেরা খেলোয়াড়', 'Leaderboard & Top Players');
                const poster = await generateLeaderboardPoster(
                  settings,
                  label,
                  filter === 'teams' ? sortedTeams : sortedPlayers
                );
                onPreviewPoster(poster);
              } finally {
                setExporting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exporting ? t('তৈরি হচ্ছে...', 'Exporting...') : t('ছবি', 'PNG')}
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
        {([
          ['all', t('সব খেলোয়াড়', 'All Players')],
          ['captains', t('ক্যাপ্টেন', 'Captains')],
          ['players', t('পার্টনার', 'Partners')],
          ['teams', t('দল', 'Teams')],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filter === key
                ? 'bg-purple-600 text-white'
                : 'text-purple-200/75 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Compact Top 3 Podium */}
      {hasPlayedAnyMatch && podiumItems.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {podiumItems.map((item, idx) => {
            const name = 'team' in item ? item.team.captainName : item.name;
            const sub =
              'team' in item
                ? `${tx(item.team.playerName)} · ${tx(item.groupName)}`
                : `${item.role === 'captain' ? t('ক্যাপ্টেন', 'Captain') : t('পার্টনার', 'Partner')} · ${tx(item.partnerName)}`;

            return (
              <div
                key={'team' in item ? item.team.id : item.id}
                className={`court-panel rounded-2xl p-4 flex items-center justify-between gap-3 ${
                  idx === 0 ? 'border-amber-300/45' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-300">
                    {idx === 0 ? (
                      <Crown className="w-4 h-4 text-amber-300" />
                    ) : idx === 1 ? (
                      <Medal className="w-4 h-4 text-slate-200" />
                    ) : (
                      <Award className="w-4 h-4 text-amber-600" />
                    )}
                    <span>#{num(idx + 1)}</span>
                  </div>
                  <div className="text-base font-bold text-white truncate mt-1">
                    {onSelectPlayer ? (
                      <PlayerNameLink
                        name={name}
                        accountId={
                          'team' in item
                            ? item.team.captainAccountId
                            : item.role === 'captain'
                            ? teamMap.get(item.teamId)?.captainAccountId
                            : teamMap.get(item.teamId)?.playerAccountId
                        }
                        legacyPlayers={legacyPlayers}
                        onSelectPlayer={onSelectPlayer}
                      />
                    ) : (
                      tx(name)
                    )}
                  </div>
                  <div className="text-xs text-purple-300/75 truncate">{sub}</div>
                </div>
                <div className="text-right font-mono-tabular shrink-0">
                  <div className="text-xl font-bold text-white">{item.matchPoints}</div>
                  <div
                    className={`text-xs font-semibold ${
                      item.pointDiff > 0 ? 'text-emerald-300' : item.pointDiff < 0 ? 'text-rose-300' : 'text-purple-200'
                    }`}
                  >
                    {item.pointDiff > 0 ? `+${item.pointDiff}` : item.pointDiff} PD
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Clean Ranked Table */}
      <section className="court-panel rounded-2xl overflow-hidden">
        {(filter === 'teams' ? sortedTeams.length : sortedPlayers.length) === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Trophy className="w-7 h-7 text-purple-400/50 mx-auto" />
            <p className="text-sm text-purple-200/75">
              {t('এখনো কোনো পরিসংখ্যান যুক্ত হয়নি।', 'No stats available yet.')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-purple-500/15 bg-[#0D0818] text-[11px] font-semibold uppercase tracking-wider text-purple-300/75">
                  <th className="py-2.5 pl-4 sm:pl-5 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">{filter === 'teams' ? t('দল', 'Team') : t('খেলোয়াড়', 'Player')}</th>
                  <th className="py-2.5 px-3">{t('গ্রুপ', 'Group')}</th>
                  <th className="py-2.5 px-2 text-right">{t('ম্যাচ', 'P')}</th>
                  <th className="py-2.5 px-2 text-right">{t('জয়', 'W')}</th>
                  <th className="py-2.5 px-2 text-right">PD</th>
                  <th className="py-2.5 px-3 text-right">PTS</th>
                  <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">{t('জয়%', 'Win%')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/12">
                {filter === 'teams'
                  ? sortedTeams.map((row) => (
                      <tr key={row.team.id} className="hover:bg-purple-500/8 transition-colors">
                        <td className="py-3 pl-4 sm:pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                          {row.rank}
                        </td>
                        <td className="py-3 px-3 text-sm font-semibold text-white">
                          <span className="inline-flex flex-wrap items-center gap-x-1.5">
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
                            <span className="text-xs font-normal text-purple-300/65 inline-flex items-center gap-1">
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
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-purple-300/80">{tx(row.groupName)}</td>
                        <td className="py-3 px-2 text-right font-mono-tabular text-sm text-purple-100">
                          {row.played}
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                          {row.won}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-mono-tabular text-sm font-bold ${
                            row.pointDiff > 0 ? 'text-emerald-300' : row.pointDiff < 0 ? 'text-rose-300' : 'text-purple-200/70'
                          }`}
                        >
                          {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tabular text-base font-bold text-white">
                          {row.matchPoints}
                        </td>
                        <td className="py-3 pl-2 pr-4 sm:pr-5 text-right font-mono-tabular text-xs text-purple-200">
                          {row.winRate}%
                        </td>
                      </tr>
                    ))
                  : sortedPlayers.map((row) => {
                      const rowTeam = teamMap.get(row.teamId);
                      const rowAcctId =
                        row.role === 'captain' ? rowTeam?.captainAccountId : rowTeam?.playerAccountId;
                      return (
                      <tr key={row.id} className="hover:bg-purple-500/8 transition-colors">
                        <td className="py-3 pl-4 sm:pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                          {row.rank}
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-sm font-semibold text-white">
                            {onSelectPlayer ? (
                              <PlayerNameLink
                                name={row.name}
                                accountId={rowAcctId}
                                legacyPlayers={legacyPlayers}
                                onSelectPlayer={onSelectPlayer}
                              />
                            ) : (
                              tx(row.name)
                            )}
                          </span>
                          <span className="text-xs text-purple-300/65 ml-1.5">
                            · {tx(row.partnerName)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-purple-300/80">{tx(row.groupName)}</td>
                        <td className="py-3 px-2 text-right font-mono-tabular text-sm text-purple-100">
                          {row.played}
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                          {row.won}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-mono-tabular text-sm font-bold ${
                            row.pointDiff > 0 ? 'text-emerald-300' : row.pointDiff < 0 ? 'text-rose-300' : 'text-purple-200/70'
                          }`}
                        >
                          {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tabular text-base font-bold text-white">
                          {row.matchPoints}
                        </td>
                        <td className="py-3 pl-2 pr-4 sm:pr-5 text-right font-mono-tabular text-xs text-purple-200">
                          {row.winRate}%
                        </td>
                      </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
