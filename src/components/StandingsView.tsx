import React, { useMemo, useState } from 'react';
import { ArrowRight, Crown, Download, Trophy } from 'lucide-react';
import type { Group, Match, Team, TournamentSettings } from '../types';
import {
  generatePointsTablePoster,
  generateSingleGroupPoster,
  type GeneratedPoster,
} from '../utils/exportImage';
import { computeGroupStandings, toBanglaNum } from '../utils/tournament';

interface StandingsViewProps {
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  onNavigateToMatches: () => void;
  onNavigateToKnockout: () => void;
  onPreviewPoster: (poster: GeneratedPoster) => void;
}

export const StandingsView: React.FC<StandingsViewProps> = ({
  settings,
  groups,
  teams,
  matches,
  onNavigateToMatches,
  onNavigateToKnockout,
  onPreviewPoster,
}) => {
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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            গ্রুপ পয়েন্ট টেবিল
          </h2>
          <p className="text-sm text-purple-200/75 mt-1">
            প্রতিটি ম্যাচ স্কোর সেভ করার সাথে সাথে পয়েন্ট ও ব্যবধান আপডেট হয় — যেকোনো গ্রুপের আলাদা ছবি ডাউনলোড করুন।
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-purple-300/85 mt-2">
            <span>জয় = +2 পয়েন্ট</span>
            <span aria-hidden="true">·</span>
            <span>হার = 0 পয়েন্ট</span>
            <span aria-hidden="true">·</span>
            <span>ব্যবধান (PD) = জিতলে +মার্জিন, হারলে -মার্জিন</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={exportingId === 'all' || groupTables.length === 0}
            onClick={handleDownloadAll}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-4 py-2.5 text-sm font-medium text-purple-100 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <Download className="w-4 h-4 text-purple-300" />
            {exportingId === 'all' ? 'তৈরি হচ্ছে...' : 'সব গ্রুপের ছবি'}
          </button>
          <button
            type="button"
            onClick={onNavigateToKnockout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-2.5 text-sm font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <Crown className="w-4 h-4" />
            সেমি ও ফাইনাল
          </button>
          <button
            type="button"
            onClick={onNavigateToMatches}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            ম্যাচ স্কোর দিন
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Group Tables */}
      {groupTables.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center">
          <Trophy className="w-8 h-8 text-purple-400/50 mx-auto mb-3" />
          <p className="text-sm text-purple-200/75">এখনো কোনো গ্রুপ তৈরি করা হয়নি।</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupTables.map(({ group, rows, totalMatches, completedMatches }) => (
            <section key={group.id} className="court-panel rounded-2xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-purple-500/20">
                <div className="flex items-center gap-3">
                  <h3 className="rounded-lg bg-gradient-to-r from-[#581C87] to-[#7E22CE] px-3.5 py-1 text-base font-bold text-white">
                    {group.name}
                  </h3>
                  <span className="text-xs text-purple-300/80">
                    {toBanglaNum(rows.length)}টি দল · সম্পন্ন {toBanglaNum(completedMatches)}/
                    {toBanglaNum(totalMatches)} ম্যাচ
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-purple-300/65 hidden sm:inline">
                    টাই-ব্রেকার: পয়েন্ট → PD → PF
                  </span>
                  <button
                    type="button"
                    disabled={exportingId === group.id}
                    onClick={() => handleDownloadGroup(group, rows)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-900/35 hover:bg-purple-800/50 disabled:opacity-40 px-3 py-1.5 text-xs font-medium text-purple-100 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-purple-300" />
                    {exportingId === group.id ? 'তৈরি হচ্ছে...' : `${group.name} ছবি`}
                  </button>
                </div>
              </div>

              {rows.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-purple-200/50">
                  এই গ্রুপে এখনো কোনো দল যুক্ত হয়নি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-purple-500/20 bg-[#0D0818] text-xs font-semibold text-purple-300/80">
                        <th className="py-3 pl-5 pr-2 w-12">#</th>
                        <th className="py-3 px-3">দল / ক্যাপ্টেন</th>
                        <th className="py-3 px-2.5 text-right">ম্যাচ</th>
                        <th className="py-3 px-2.5 text-right">জয়</th>
                        <th className="py-3 px-2.5 text-right">হার</th>
                        <th className="py-3 px-2.5 text-right">PF</th>
                        <th className="py-3 px-2.5 text-right">PA</th>
                        <th className="py-3 px-3 text-right">ব্যবধান (PD)</th>
                        <th className="py-3 px-3 text-right">পয়েন্ট</th>
                        <th className="py-3 pl-3 pr-5 text-right">ফর্ম</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-500/12">
                      {rows.map((row) => {
                        const isLeader = row.rank === 1 && row.played > 0;
                        return (
                          <tr
                            key={row.team.id}
                            className={`hover:bg-purple-500/8 transition-colors ${
                              isLeader ? 'bg-purple-600/10' : ''
                            }`}
                          >
                            <td className="py-3.5 pl-5 pr-2 font-mono-tabular text-sm font-bold text-purple-200">
                              {row.rank}
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2 min-w-0">
                                {isLeader && (
                                  <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="text-sm sm:text-base font-semibold text-white truncate">
                                    {row.team.captainName}
                                  </div>
                                  <div className="text-xs text-purple-300/65 truncate">
                                    পার্টনার: {row.team.playerName}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-100">
                              {row.played}
                            </td>
                            <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-emerald-300 font-semibold">
                              {row.won}
                            </td>
                            <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-rose-300">
                              {row.lost}
                            </td>
                            <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-200/80">
                              {row.pointsFor}
                            </td>
                            <td className="py-3.5 px-2.5 text-right font-mono-tabular text-sm text-purple-200/80">
                              {row.pointsAgainst}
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
                            <td className="py-3.5 px-3 text-right font-mono-tabular text-base font-bold text-purple-100">
                              {row.matchPoints}
                            </td>
                            <td className="py-3.5 pl-3 pr-5 text-right">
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

      {/* Dual Scoring Explanation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="court-panel-subtle rounded-2xl p-4">
          <div className="font-semibold text-purple-100 mb-1">১. ম্যাচ পয়েন্ট সিস্টেম (PTS)</div>
          <p className="text-xs text-purple-200/75 leading-relaxed">
            প্রতিটি ম্যাচ জয়ের জন্য বিজয়ী দল <span className="font-mono-tabular text-emerald-300 font-semibold">+2</span> পয়েন্ট পাবে এবং পরাজিত দল <span className="font-mono-tabular text-rose-300 font-semibold">0</span> পয়েন্ট পাবে।
          </p>
        </div>
        <div className="court-panel-subtle rounded-2xl p-4">
          <div className="font-semibold text-purple-100 mb-1">২. পয়েন্ট ব্যবধান সিস্টেম (PD)</div>
          <p className="text-xs text-purple-200/75 leading-relaxed">
            কোনো দল যদি ২১–১৫ স্কোরে জিতে, তবে বিজয়ী দলের নেট পয়েন্টে <span className="font-mono-tabular text-emerald-300 font-semibold">+6</span> যোগ হবে এবং পরাজিত দলের নেট পয়েন্ট থেকে <span className="font-mono-tabular text-rose-300 font-semibold">-6</span> বিয়োগ হবে।
          </p>
        </div>
      </div>
    </div>
  );
};
