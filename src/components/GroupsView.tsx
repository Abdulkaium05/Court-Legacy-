import React, { useState } from 'react';
import { ArrowRight, Check, Edit3, FolderPlus, LayoutGrid, Trash2, Users } from 'lucide-react';
import type { Group, Match, Team } from '../types';
import { toBanglaNum } from '../utils/tournament';

interface GroupsViewProps {
  groups: Group[];
  teams: Team[];
  matches: Match[];
  onAddGroup: (name: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onAssignTeamToGroup: (teamId: string, groupId: string | null) => void;
  onAutoBalance: () => void;
  onNavigateToMatches: () => void;
}

export const GroupsView: React.FC<GroupsViewProps> = ({
  groups,
  teams,
  matches,
  onAddGroup,
  onRenameGroup,
  onDeleteGroup,
  onAssignTeamToGroup,
  onAutoBalance,
  onNavigateToMatches,
}) => {
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
  const unassignedTeams = teams.filter((t) => !t.groupId || !groups.some((g) => g.id === t.groupId));

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = `Group ${String.fromCharCode(65 + groups.length)}`;
    const name = newGroupName.trim() || fallbackName;
    onAddGroup(name);
    setNewGroupName('');
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            গ্রুপ ম্যানেজমেন্ট
          </h2>
          <p className="text-sm text-purple-200/75 mt-1">
            ইচ্ছেমতো গ্রুপ তৈরি করুন এবং ড্র হওয়া দলগুলোকে সমানভাবে বা নিজের পছন্দে গ্রুপে ভাগ করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={groups.length === 0 || teams.length === 0}
            onClick={onAutoBalance}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-4 py-2.5 text-sm font-medium text-purple-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <LayoutGrid className="w-4 h-4 text-purple-300" />
            অটো গ্রুপ বণ্টন
          </button>
          <button
            type="button"
            onClick={onNavigateToMatches}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            ম্যাচ শিডিউল করুন
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Add Group Form */}
      <form
        onSubmit={handleCreateGroup}
        className="court-panel-subtle rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <input
          type="text"
          value={newGroupName}
          onChange={(e) => setNewGroupName(e.target.value)}
          placeholder={`নতুন গ্রুপের নাম (যেমন: Group ${String.fromCharCode(65 + groups.length)})`}
          className="flex-1 min-w-0 rounded-xl bg-[#0B0714] border border-purple-500/30 px-4 py-2.5 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <FolderPlus className="w-4 h-4" />
          গ্রুপ যোগ করুন
        </button>
      </form>

      {/* Poster-styled Group Cards */}
      {sortedGroups.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center">
          <Users className="w-8 h-8 text-purple-400/50 mx-auto mb-3" />
          <p className="text-sm text-purple-200/75">এখনো কোনো গ্রুপ তৈরি করা হয়নি। উপরে প্রথম গ্রুপ তৈরি করুন।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {sortedGroups.map((group) => {
            const groupTeams = teams.filter((t) => t.groupId === group.id);
            const groupMatchCount = matches.filter((m) => m.groupId === group.id).length;

            return (
              <div key={group.id} className="court-panel rounded-2xl p-5 flex flex-col">
                {/* Poster-inspired centered group header bar */}
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-purple-500/20">
                  {editingGroupId === group.id ? (
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onRenameGroup(group.id, editingName);
                            setEditingGroupId(null);
                          }
                          if (e.key === 'Escape') setEditingGroupId(null);
                        }}
                        autoFocus
                        className="flex-1 min-w-0 rounded-lg bg-[#0B0714] border border-purple-400 px-3 py-1 text-base font-bold text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onRenameGroup(group.id, editingName);
                          setEditingGroupId(null);
                        }}
                        className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/15 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <h3 className="inline-block rounded-lg bg-gradient-to-r from-[#581C87] to-[#7E22CE] px-4 py-1 text-lg font-bold text-white tracking-wide">
                        {group.name}
                      </h3>
                      <div className="text-xs text-purple-300/75 mt-1.5">
                        {toBanglaNum(groupTeams.length)}টি দল · {toBanglaNum(groupMatchCount)}টি ম্যাচ
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroupId(group.id);
                        setEditingName(group.name);
                      }}
                      aria-label={`${group.name} নাম পরিবর্তন`}
                      className="p-2 rounded-lg text-purple-300/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGroup(group.id)}
                      aria-label={`${group.name} মুছুন`}
                      className="p-2 rounded-lg text-rose-300/70 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Teams inside group */}
                {groupTeams.length === 0 ? (
                  <div className="py-8 text-center text-sm text-purple-200/50">
                    এই গ্রুপে এখনো কোনো দল নেই।
                  </div>
                ) : (
                  <ol className="divide-y divide-purple-500/15 mt-2 flex-1">
                    {groupTeams.map((team, idx) => (
                      <li
                        key={team.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono-tabular text-sm text-purple-300 font-semibold shrink-0">
                            {toBanglaNum(idx + 1)}.
                          </span>
                          <div className="min-w-0">
                            <div className="text-base font-semibold text-white truncate">
                              {team.captainName}
                            </div>
                            <div className="text-xs text-purple-300/75 truncate">
                              পার্টনার: {team.playerName}
                            </div>
                          </div>
                        </div>
                        <select
                          aria-label={`${team.captainName} দলের গ্রুপ পরিবর্তন`}
                          value={team.groupId ?? ''}
                          onChange={(e) =>
                            onAssignTeamToGroup(team.id, e.target.value || null)
                          }
                          className="shrink-0 rounded-lg bg-[#0B0714] border border-purple-500/30 px-2.5 py-1.5 text-xs text-purple-100 focus:outline-none focus:border-purple-400 cursor-pointer"
                        >
                          <option value="">গ্রুপহীন</option>
                          {sortedGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Unassigned Teams */}
      {unassignedTeams.length > 0 && (
        <section className="court-panel-subtle rounded-2xl p-5 space-y-3">
          <h3 className="text-base font-semibold text-amber-200">
            গ্রুপবিহীন দল ({toBanglaNum(unassignedTeams.length)}টি)
          </h3>
          <div className="divide-y divide-purple-500/15">
            {unassignedTeams.map((team) => (
              <div key={team.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{team.name}</div>
                </div>
                <select
                  value=""
                  onChange={(e) => onAssignTeamToGroup(team.id, e.target.value || null)}
                  className="shrink-0 rounded-lg bg-[#0B0714] border border-purple-500/30 px-3 py-1.5 text-xs text-purple-100 cursor-pointer"
                >
                  <option value="">গ্রুপ নির্বাচন করুন...</option>
                  {sortedGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
