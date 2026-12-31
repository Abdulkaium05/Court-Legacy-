import React, { useState } from 'react';
import { ArrowRight, Check, Edit3, FolderPlus, LayoutGrid, Trash2, Users } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Group, Match, Team } from '../types';

interface GroupsViewProps {
  isAdmin: boolean;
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
  isAdmin,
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
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
  const unassignedTeams = teams.filter((tm) => !tm.groupId || !groups.some((g) => g.id === tm.groupId));

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = `Group ${String.fromCharCode(65 + groups.length)}`;
    const name = newGroupName.trim() || fallbackName;
    onAddGroup(name);
    setNewGroupName('');
  };

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {isAdmin ? t('গ্রুপ ম্যানেজমেন্ট', 'Groups') : t('গ্রুপসমূহ', 'Groups')}
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
            {isAdmin
              ? t(
                  'গ্রুপ তৈরি করুন এবং দলগুলোকে গ্রুপে সাজান।',
                  'Create groups and assign teams.'
                )
              : t(
                  'প্রতিটি গ্রুপের দল ও ম্যাচ সংখ্যা।',
                  'Teams and match count per group.'
                )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              disabled={groups.length === 0 || teams.length === 0}
              onClick={onAutoBalance}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-100 cursor-pointer min-h-[40px]"
            >
              <LayoutGrid className="w-4 h-4 text-purple-300" />
              {t('অটো বণ্টন', 'Auto Balance')}
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateToMatches}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer min-h-[40px]"
          >
            {isAdmin ? t('ম্যাচ শিডিউল', 'Schedule Matches') : t('ম্যাচ দেখুন', 'View Matches')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Add Group Form (Admin only) */}
      {isAdmin && (
        <form
          onSubmit={handleCreateGroup}
          className="court-panel-subtle rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
        >
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder={t(
              `নতুন গ্রুপ (যেমন: Group ${String.fromCharCode(65 + groups.length)})`,
              `New group (e.g. Group ${String.fromCharCode(65 + groups.length)})`
            )}
            className="flex-1 min-w-0 rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <FolderPlus className="w-4 h-4" />
            {t('যোগ করুন', 'Add Group')}
          </button>
        </form>
      )}

      {/* Clean Group Cards */}
      {sortedGroups.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center">
          <Users className="w-7 h-7 text-purple-400/50 mx-auto mb-2" />
          <p className="text-sm text-purple-200/75">
            {t('এখনো কোনো গ্রুপ তৈরি করা হয়নি।', 'No groups created yet.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {sortedGroups.map((group) => {
            const groupTeams = teams.filter((tm) => tm.groupId === group.id);
            const groupMatchCount = matches.filter((m) => m.groupId === group.id).length;

            return (
              <div key={group.id} className="court-panel rounded-2xl p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-purple-500/20">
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
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <h3 className="text-lg font-bold text-white truncate">{tx(group.name)}</h3>
                      <span className="text-xs text-purple-300/75 whitespace-nowrap">
                        {num(groupTeams.length)} {t('দল', 'teams')} · {num(groupMatchCount)} {t('ম্যাচ', 'matches')}
                      </span>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGroupId(group.id);
                          setEditingName(group.name);
                        }}
                        aria-label={t('নাম পরিবর্তন', 'Rename group')}
                        className="p-1.5 rounded-lg text-purple-300/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGroup(group.id)}
                        aria-label={t('মুছুন', 'Delete group')}
                        className="p-1.5 rounded-lg text-rose-300/70 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {groupTeams.length === 0 ? (
                  <div className="py-6 text-center text-xs text-purple-200/55">
                    {t('এই গ্রুপে এখনো কোনো দল নেই।', 'No teams in this group yet.')}
                  </div>
                ) : (
                  <ol className="divide-y divide-purple-500/15 mt-1 flex-1">
                    {groupTeams.map((team, idx) => (
                      <li key={team.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono-tabular text-xs text-purple-300 font-semibold w-5 shrink-0">
                            {num(idx + 1)}.
                          </span>
                          <div className="min-w-0">
                            <span className="text-sm sm:text-base font-semibold text-white">
                              {tx(team.captainName)}
                            </span>
                            <span className="text-xs text-purple-300/70 ml-2">
                              {tx(team.playerName)}
                            </span>
                          </div>
                        </div>
                        {isAdmin && (
                          <select
                            aria-label={t('গ্রুপ পরিবর্তন', 'Change group')}
                            value={team.groupId ?? ''}
                            onChange={(e) =>
                              onAssignTeamToGroup(team.id, e.target.value || null)
                            }
                            className="shrink-0 rounded-lg bg-[#0B0714] border border-purple-500/30 px-2 py-1 text-xs text-purple-100 cursor-pointer"
                          >
                            <option value="">{t('গ্রুপহীন', 'Unassigned')}</option>
                            {sortedGroups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      )}

      {unassignedTeams.length > 0 && (
        <section className="court-panel-subtle rounded-2xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-amber-200">
            {t(`গ্রুপবিহীন দল (${num(unassignedTeams.length)})`, `Unassigned Teams (${unassignedTeams.length})`)}
          </h3>
          <div className="divide-y divide-purple-500/15">
            {unassignedTeams.map((team) => (
              <div key={team.id} className="flex items-center justify-between gap-3 py-2">
                <div className="text-sm font-semibold text-white truncate">{tx(team.name)}</div>
                {isAdmin && (
                  <select
                    value=""
                    onChange={(e) => onAssignTeamToGroup(team.id, e.target.value || null)}
                    className="shrink-0 rounded-lg bg-[#0B0714] border border-purple-500/30 px-2.5 py-1 text-xs text-purple-100 cursor-pointer"
                  >
                    <option value="">{t('গ্রুপ বাছুন...', 'Assign group...')}</option>
                    {sortedGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
