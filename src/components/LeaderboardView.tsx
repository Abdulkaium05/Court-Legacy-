import React, { useMemo, useState } from 'react';
import { Award, Crown, Download, Medal, Trophy } from 'lucide-react';
import type { Group, Match, Team, TournamentSettings } from '../types';
import { generateLeaderboardPoster, type GeneratedPoster } from '../utils/exportImage';
import { computeAllTeamStandings, computePlayerLeaderboard, toBanglaNum } from '../utils/tournament';

interface LeaderboardViewProps {
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

type LeaderboardFilter = 'all' | 'captains' | 'players' | 'teams';
type SortKey = 'points' | 'diff' | 'scored' | 'winRate';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  settings,
  groups,
  teams,
  matches,
  onPreviewPoster,
}) => {
  const [filter, setFilter] = useState<LeaderboardFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('points');
  const [exporting, setExporting] = useState(false);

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

  const topThreeTeams = sortedTeams.filter((t) => t.played > 0).slice(0, 3);
  const topThreePlayers = sortedPlayers.filter((p) => p.played > 0).slice(0, 3);
  const podiumItems = filter === 'teams' ? topThreeTeams : topThreePlayers;

  const hasPlayedAnyMatch = matches.some((m) => m.completed);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            লিডারবোর্ড ও সেরা খেলোয়াড়
          </h2>
          <p className="text-sm text-purple-200/75 mt-1">
            সব গ্রুপ মিলিয়ে সেরা খেলোয়াড়, ক্যাপ্টেন এবং দলগুলোর লাইভ র‍্যাংকিং।
          </p>
        </div>

        {/* Sort selector + Download PNG */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="flex items-center gap-2 text-xs text-purple-200 shrink-0">
            <span>ক্রম:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl bg-[#100B1B] border border-purple-500/30 px-3 py-2 text-sm text-purple-50 focus:outline-none focus:border-purple-400 cursor-pointer"
            >
              <option value="points">পয়েন্ট ও ব্যবধান</option>
              <option value="diff">সর্বোচ্চ নেট ব্যবধান (PD)</option>
              <option value="scored">সর্বোচ্চ স্কোর (PF)</option>
              <option value="winRate">জয়ের হার (%)</option>
            </select>
          </label>
          <button
            type="button"
            disabled={exporting || (filter === 'teams' ? sortedTeams.length === 0 : sortedPlayers.length === 0)}
            onClick={async () => {
              setExporting(true);
              try {
                const label =
                  filter === 'teams'
                    ? 'সেরা দল লিডারবোর্ড'
                    : filter === 'captains'
                    ? 'সেরা ক্যাপ্টেন লিডারবোর্ড'
                    : filter === 'players'
                    ? 'সেরা প্লেয়ার লিডারবোর্ড'
                    : 'লিডারবোর্ড ও সেরা খেলোয়াড়';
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
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-4 py-2 text-xs sm:text-sm font-medium text-purple-100 whitespace-nowrap cursor-pointer min-h-[42px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exporting ? 'তৈরি হচ্ছে...' : 'ছবি ডাউনলোড'}
          </button>
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
        {([
          ['all', 'সব খেলোয়াড়'],
          ['captains', 'শুধু ক্যাপ্টেন'],
          ['players', 'সাধারণ প্লেয়ার'],
          ['teams', 'সেরা দল'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filter === key
                ? 'bg-purple-600 text-white'
                : 'text-purple-200/75 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Top 3 Podium */}
      {hasPlayedAnyMatch && podiumItems.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {podiumItems.map((item, idx) => {
            const isFirst = idx === 0;
            const name = 'team' in item ? item.team.captainName : item.name;
            const sub =
              'team' in item
                ? `পার্টনার: ${item.team.playerName} · ${item.groupName}`
                : `${item.role === 'captain' ? 'ক্যাপ্টেন' : 'প্লেয়ার'} · পার্টনার: ${item.partnerName}`;

            return (
              <div
                key={'team' in item ? item.team.id : item.id}
                className={`court-panel rounded-2xl p-5 flex flex-col justify-between ${
                  isFirst ? 'border-amber-300/45 bg-gradient-to-b from-purple-900/40 to-[#0B0714]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-purple-300">
                      #{toBanglaNum(idx + 1)} অবস্থান
                    </span>
                    {idx === 0 ? (
                      <Crown className="w-5 h-5 text-amber-300" />
                    ) : idx === 1 ? (
                      <Medal className="w-5 h-5 text-slate-200" />
                    ) : (
                      <Award className="w-5 h-5 text-amber-600" />
                    )}
                  </div>
                  <div className="text-xl font-bold text-white truncate">{name}</div>
                  <div className="text-xs text-purple-300/75 mt-1 truncate">{sub}</div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-purple-500/20">
                  <div>
                    <div className="text-[11px] text-purple-300/65">পয়েন্ট</div>
                    <div className="font-mono-tabular text-lg font-bold text-white">
                      {item.matchPoints}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-purple-300/65">ব্যবধান</div>
                    <div
                      className={`font-mono-tabular text-lg font-bold ${
                        item.pointDiff > 0
                          ? 'text-emerald-300'
                          : item.pointDiff < 0
                          ? 'text-rose-300'
                          : 'text-purple-200'
                      }`}
                    >
                      {item.pointDiff > 0 ? `+${item.pointDiff}` : item.pointDiff}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-purple-300/65">জয়/ম্যাচ</div>
                    <div className="font-mono-tabular text-lg font-bold text-purple-100">
                      {item.won}/{item.played}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Ranked Table */}
      <section className="court-panel rounded-2xl overflow-hidden">
        {(filter === 'teams' ? sortedTeams.length : sortedPlayers.length) === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Trophy className="w-8 h-8 text-purple-400/50 mx-auto" />
            <p className="text-sm text-purple-200/75">
              এখনো কোনো দল বা খেলোয়াড় যুক্ত নেই। প্রথমে “ড্র” ট্যাবে গিয়ে দল তৈরি করুন।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-purple-500/20 bg-[#0D0818] text-xs font-semibold text-purple-300/80">
                  <th className="py-3 pl-5 pr-2 w-12">ক্রম</th>
                  <th className="py-3 px-3">{filter === 'teams' ? 'দল' : 'খেলোয়াড়'}</th>
                  <th className="py-3 px-3">গ্রুপ</th>
                  <th className="py-3 px-2.5 text-right">ম্যাচ</th>
                  <th className="py-3 px-2.5 text-right">জয়</th>
                  <th className="py-3 px-2.5 text-right">হার</th>
                  <th className="py-3 px-2.5 text-right">স্কোর (PF)</th>
                  <th className="py-3 px-3 text-right">ব্যবধান (PD)</th>
                  <th className="py-3 px-3 text-right">পয়েন্ট</th>
                  <th className="py-3 pl-3 pr-5 text-right">জয়ের হার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/12">
                {filter === 'teams'
                  ? sortedTeams.map((row) => (
                      <tr key={row.team.id} className="hover:bg-purple-500/8 transition-colors">
                        <td className="py-3.5 pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                          {row.rank}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-sm font-semibold text-white">
                            {row.team.captainName} ও {row.team.playerName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-purple-300/80">{row.groupName}</td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-100">
                          {row.played}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                          {row.won}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-rose-300">
                          {row.lost}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-200/85">
                          {row.pointsFor}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-tabular text-sm font-bold">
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
                        <td className="py-3.5 px-3 text-right font-mono-tabular text-base font-bold text-white">
                          {row.matchPoints}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono-tabular text-sm text-purple-200">
                          {row.winRate}%
                        </td>
                      </tr>
                    ))
                  : sortedPlayers.map((row) => (
                      <tr key={row.id} className="hover:bg-purple-500/8 transition-colors">
                        <td className="py-3.5 pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                          {row.rank}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-sm font-semibold text-white">{row.name}</div>
                          <div className="text-xs text-purple-300/65">
                            {row.role === 'captain' ? 'ক্যাপ্টেন' : 'প্লেয়ার'} · পার্টনার:{' '}
                            {row.partnerName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-purple-300/80">{row.groupName}</td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-100">
                          {row.played}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                          {row.won}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-rose-300">
                          {row.lost}
                        </td>
                        <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-200/85">
                          {row.pointsFor}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-tabular text-sm font-bold">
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
                        <td className="py-3.5 px-3 text-right font-mono-tabular text-base font-bold text-white">
                          {row.matchPoints}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono-tabular text-sm text-purple-200">
                          {row.winRate}%
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
