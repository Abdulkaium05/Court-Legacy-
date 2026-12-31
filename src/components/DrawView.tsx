import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Edit3,
  IdCard,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Group, PlayerEntry, Team } from '../types';
import type { LegacyPlayer } from '../types/legacy';
import { generateRandomTeams } from '../utils/tournament';
import { PlayerNameLink } from './PlayerNameLink';
import { SpinWheelModal } from './SpinWheelModal';

interface DrawViewProps {
  isAdmin: boolean;
  captains: PlayerEntry[];
  players: PlayerEntry[];
  teams: Team[];
  groups: Group[];
  hasCompletedMatches: boolean;
  legacyPlayers?: LegacyPlayer[];
  onSelectPlayer?: (player: LegacyPlayer) => void;
  onOpenLinkIds?: () => void;
  onAddCaptain: (name: string) => void;
  onAddCaptainsBulk: (names: string[]) => void;
  onRemoveCaptain: (id: string) => void;
  onUpdateCaptainName: (id: string, name: string) => void;
  onAddPlayer: (name: string) => void;
  onAddPlayersBulk: (names: string[]) => void;
  onRemovePlayer: (id: string) => void;
  onUpdatePlayerName: (id: string, name: string) => void;
  onCommitTeams: (teams: Team[], clearMatches: boolean) => void;
  onAddManualTeam: (input: {
    captainName: string;
    playerName: string;
    teamName?: string;
    groupId: string | null;
  }) => void;
  onUpdateTeamFull: (
    teamId: string,
    patch: {
      captainName?: string;
      playerName?: string;
      captainAccountId?: string | null;
      playerAccountId?: string | null;
      name?: string;
      groupId?: string | null;
    }
  ) => void;
  onDeleteTeam: (teamId: string) => void;
  onSwapPartners: (teamAId: string, teamBId: string) => void;
  onNavigateToGroups: () => void;
}

interface RosterColumnProps {
  title: string;
  subtitle: string;
  placeholder: string;
  items: PlayerEntry[];
  onAdd: (name: string) => void;
  onBulkAdd: (names: string[]) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

const RosterColumn: React.FC<RosterColumnProps> = ({
  title,
  subtitle,
  placeholder,
  items,
  onAdd,
  onBulkAdd,
  onRemove,
  onRename,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [inputValue, setInputValue] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || items.length >= 10) return;
    onAdd(inputValue.trim());
    setInputValue('');
  };

  const handleBulkSubmit = () => {
    const names = bulkText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length > 0) {
      onBulkAdd(names);
      setBulkText('');
      setBulkMode(false);
    }
  };

  const startEdit = (item: PlayerEntry) => {
    setEditingId(item.id);
    setEditingText(item.name);
  };

  const saveEdit = () => {
    if (editingId && editingText.trim()) {
      onRename(editingId, editingText.trim());
    }
    setEditingId(null);
    setEditingText('');
  };

  return (
    <div className="court-panel rounded-2xl p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-semibold text-[#F5F3FF]">{title}</h3>
          <p className="text-xs text-[#A78BFA] mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono-tabular text-sm font-semibold text-[#E9D5FF]">
            {items.length}/10
          </div>
          <button
            type="button"
            onClick={() => setBulkMode((v) => !v)}
            className="text-xs text-[#C084FC] hover:text-white underline underline-offset-2 mt-0.5 whitespace-nowrap cursor-pointer"
          >
            {bulkMode ? t('একটি করে লিখুন', 'Single Entry') : t('একসাথে পেস্ট', 'Bulk Paste')}
          </button>
        </div>
      </div>

      {!bulkMode ? (
        <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={items.length >= 10 ? t('সর্বোচ্চ ১০ জন যুক্ত হয়েছে', 'Maximum 10 added') : placeholder}
            disabled={items.length >= 10}
            className="flex-1 min-w-0 rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2.5 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || items.length >= 10}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            {t('যোগ', 'Add')}
          </button>
        </form>
      ) : (
        <div className="mb-4 space-y-2">
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={3}
            placeholder={t('প্রতি লাইনে বা কমা দিয়ে নাম লিখুন (যেমন: রাকিব, সাকিব, তামিম)', 'Enter names separated by lines or commas (e.g. Rakib, Sakib, Tamim)')}
            className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2.5 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400 resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBulkMode(false)}
              className="px-3 py-1.5 text-xs text-purple-200 hover:text-white cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={handleBulkSubmit}
              className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
            >
              {t('তালিকায় যুক্ত করুন', 'Add to List')}
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-sm text-purple-200/50 border border-dashed border-purple-500/20 rounded-xl">
          <Users className="w-6 h-6 mb-2 opacity-60" />
          <span>{t('কমপক্ষে ৪ জন এবং সর্বোচ্চ ১০ জনের নাম যুক্ত করুন', 'Add between 4 and 10 names')}</span>
        </div>
      ) : (
        <ul className="divide-y divide-purple-500/15 -mx-1">
          {items.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center gap-3 px-2 py-2.5 hover:bg-purple-500/5 rounded-lg transition-colors"
            >
              <span className="font-mono-tabular text-xs text-purple-300/70 w-5 shrink-0">
                {num(idx + 1)}.
              </span>
              {editingId === item.id ? (
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit();
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    autoFocus
                    className="flex-1 min-w-0 rounded-lg bg-[#0B0714] border border-purple-400 px-2.5 py-1 text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={saveEdit}
                    aria-label={t('নাম সংরক্ষণ করুন', 'Save name')}
                    className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium text-[#F5F3FF] truncate">
                    {tx(item.name)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={t(`${item.name} সম্পাদনা করুন`, `Edit ${item.name}`)}
                    className="p-1.5 rounded-lg text-purple-300/60 hover:text-purple-100 hover:bg-purple-500/15 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={t(`${item.name} মুছুন`, `Remove ${item.name}`)}
                    className="p-1.5 rounded-lg text-rose-300/60 hover:text-rose-200 hover:bg-rose-500/15 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const DrawView: React.FC<DrawViewProps> = ({
  isAdmin,
  captains,
  players,
  teams,
  groups,
  hasCompletedMatches,
  legacyPlayers = [],
  onSelectPlayer,
  onOpenLinkIds,
  onAddCaptain,
  onAddCaptainsBulk,
  onRemoveCaptain,
  onUpdateCaptainName,
  onAddPlayer,
  onAddPlayersBulk,
  onRemovePlayer,
  onUpdatePlayerName,
  onCommitTeams,
  onAddManualTeam,
  onUpdateTeamFull,
  onDeleteTeam,
  onSwapPartners,
  onNavigateToGroups,
}) => {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [spinModalTeams, setSpinModalTeams] = useState<Team[] | null>(null);
  const [drawMessage, setDrawMessage] = useState<string | null>(null);
  const [pendingConfirmRedraw, setPendingConfirmRedraw] = useState<'spin' | 'instant' | null>(null);
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);

  // Manual team creator state
  const [showManualForm, setShowManualForm] = useState(false);
  const [manCaptain, setManCaptain] = useState('');
  const [manPlayer, setManPlayer] = useState('');
  const [manTeamName, setManTeamName] = useState('');
  const [manGroupId, setManGroupId] = useState<string>(groups[0]?.id ?? '');

  // Full inline edit state for existing teams
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editCap, setEditCap] = useState('');
  const [editPlr, setEditPlr] = useState('');
  const [editName, setEditName] = useState('');
  const [editGroupId, setEditGroupId] = useState<string>('');

  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);
  const groupNameMap = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);

  const minCount = Math.min(captains.length, players.length);
  const canDraw = captains.length >= 4 && players.length >= 4 && minCount >= 4;
  const countMismatch = captains.length !== players.length && captains.length >= 4 && players.length >= 4;

  const executeSpinDraw = () => {
    setPendingConfirmRedraw(null);
    setSwapSourceId(null);
    setDrawMessage(null);
    const finalTeams = generateRandomTeams(captains, players, groups);
    onCommitTeams(finalTeams, true);
    setSpinModalTeams(finalTeams);
    setDrawMessage(
      t(
        `${num(finalTeams.length)}টি দল সফলভাবে তৈরি হয়েছে এবং গ্রুপে বণ্টন করা হয়েছে।`,
        `${finalTeams.length} teams successfully created and assigned to groups.`
      )
    );
  };

  const executeInstantDraw = () => {
    setPendingConfirmRedraw(null);
    setSwapSourceId(null);
    const finalTeams = generateRandomTeams(captains, players, groups);
    onCommitTeams(finalTeams, true);
    setDrawMessage(
      t(
        `${num(finalTeams.length)}টি দল তাৎক্ষণিকভাবে তৈরি হয়েছে এবং গ্রুপে বণ্টন করা হয়েছে।`,
        `${finalTeams.length} teams created instantly and assigned to groups.`
      )
    );
  };

  const requestDraw = (mode: 'spin' | 'instant') => {
    if (!canDraw) return;
    if (hasCompletedMatches) {
      setPendingConfirmRedraw(mode);
      return;
    }
    if (mode === 'spin') executeSpinDraw();
    else executeInstantDraw();
  };

  const handleAddManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manCaptain.trim() || !manPlayer.trim()) return;
    onAddManualTeam({
      captainName: manCaptain.trim(),
      playerName: manPlayer.trim(),
      teamName: manTeamName.trim() || undefined,
      groupId: manGroupId || null,
    });
    setManCaptain('');
    setManPlayer('');
    setManTeamName('');
    setShowManualForm(false);
    setDrawMessage(t('নতুন ম্যানুয়াল দল সফলভাবে যুক্ত হয়েছে।', 'New manual team added successfully.'));
  };

  const startTeamEdit = (team: Team) => {
    setEditingTeamId(team.id);
    setEditCap(team.captainName);
    setEditPlr(team.playerName);
    setEditName(team.name);
    setEditGroupId(team.groupId ?? '');
  };

  const saveTeamEdit = (teamId: string) => {
    onUpdateTeamFull(teamId, {
      captainName: editCap,
      playerName: editPlr,
      name: editName,
      groupId: editGroupId || null,
    });
    setEditingTeamId(null);
  };

  return (
    <div className="space-y-8">
      {/* Header summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-purple-500/20 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {isAdmin ? t('স্পিন ড্র ও দল', 'Draw & Teams') : t('দলসমূহ', 'Teams')}
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
            {isAdmin
              ? t(
                  'র‍্যান্ডম স্পিন ড্র অথবা ম্যানুয়ালি দল তৈরি করুন।',
                  'Run a random spin draw or create teams manually.'
                )
              : t(
                  'অংশগ্রহণকারী দল, ক্যাপ্টেন ও পার্টনার।',
                  'Participating teams, captains, and partners.'
                )}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-purple-300/80 mt-1.5 font-medium">
            {isAdmin && (
              <>
                <span>{t(`ক্যাপ্টেন ${num(captains.length)}/১০`, `Captains ${captains.length}/10`)}</span>
                <span aria-hidden="true">·</span>
                <span>{t(`প্লেয়ার ${num(players.length)}/১০`, `Players ${players.length}/10`)}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{t(`মোট দল ${num(teams.length)}টি`, `${teams.length} teams`)}</span>
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm font-medium text-purple-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              <UserPlus className="w-4 h-4 text-purple-300" />
              {t('ম্যানুয়াল দল যোগ', 'Add Manual Team')}
            </button>
            <button
              type="button"
              disabled={!canDraw}
              onClick={() => requestDraw('instant')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-medium text-purple-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              <Zap className="w-4 h-4 text-purple-300" />
              {t('তাৎক্ষণিক ড্র', 'Instant Draw')}
            </button>
            <button
              type="button"
              disabled={!canDraw}
              onClick={() => requestDraw('spin')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-700 via-purple-600 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-semibold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              <Shuffle className="w-4 h-4" />
              {t('স্পিন ড্র শুরু করুন', 'Start Spin Draw')}
            </button>
          </div>
        )}
      </div>

      {/* Manual Team Creation Form */}
      {isAdmin && showManualForm && (
        <form onSubmit={handleAddManualSubmit} className="court-panel rounded-2xl p-5 space-y-4 animate-slot-pop">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-purple-300" />
                {t('নিজের পছন্দমতো দল তৈরি করুন', 'Create a Custom Team')}
              </h3>
              <p className="text-xs text-purple-300/75 mt-0.5">
                {t('তালিকা থেকে নির্বাচন করুন অথবা সরাসরি নতুন নাম টাইপ করুন।', 'Pick from the roster or type new names directly.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="p-1.5 rounded-lg text-purple-300/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <datalist id="captain-suggestions">
            {captains.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          <datalist id="player-suggestions">
            {players.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('ক্যাপ্টেনের নাম *', 'Captain Name *')}</span>
              <input
                type="text"
                list="captain-suggestions"
                value={manCaptain}
                onChange={(e) => setManCaptain(e.target.value)}
                required
                placeholder={t('নাম লিখুন বা বেছে নিন', 'Type or select a name')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('পার্টনারের নাম *', 'Partner Name *')}</span>
              <input
                type="text"
                list="player-suggestions"
                value={manPlayer}
                onChange={(e) => setManPlayer(e.target.value)}
                required
                placeholder={t('নাম লিখুন বা বেছে নিন', 'Type or select a name')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('দলের নাম (ঐচ্ছিক)', 'Team Name (Optional)')}</span>
              <input
                type="text"
                value={manTeamName}
                onChange={(e) => setManTeamName(e.target.value)}
                placeholder={t('ফাঁকা রাখলে স্বয়ংক্রিয়', 'Auto-generated if empty')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </label>
            <label className="space-y-1.5 text-xs text-purple-200">
              <span>{t('গ্রুপ', 'Group')}</span>
              <select
                value={manGroupId}
                onChange={(e) => setManGroupId(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              >
                <option value="">{t('গ্রুপহীন', 'Unassigned')}</option>
                {sortedGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-purple-200 hover:bg-purple-500/10 cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={!manCaptain.trim() || !manPlayer.trim()}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-sm font-semibold text-white cursor-pointer"
            >
              {t('দল যুক্ত করুন', 'Add Team')}
            </button>
          </div>
        </form>
      )}

      {/* Inline confirmation if completed matches exist */}
      {pendingConfirmRedraw && (
        <div className="court-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-amber-400/40 bg-amber-950/20">
          <p className="text-sm text-amber-100">
            {t(
              'নতুন করে ড্র দিলে আগের ম্যাচ শিডিউল, স্কোর ও নকআউট ফলাফল মুছে যাবে। আপনি কি নতুন দল তৈরি করতে চান?',
              'Re-drawing teams will clear existing match schedules, scores, and knockout results. Proceed?'
            )}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingConfirmRedraw(null)}
              className="px-4 py-2 rounded-xl border border-purple-500/30 text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer"
            >
              {t('না, রাখুন', 'No, Keep')}
            </button>
            <button
              type="button"
              onClick={() =>
                pendingConfirmRedraw === 'spin' ? executeSpinDraw() : executeInstantDraw()
              }
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
            >
              {t('হ্যাঁ, নতুন ড্র দিন', 'Yes, Re-Draw')}
            </button>
          </div>
        </div>
      )}

      {isAdmin && (
        <>
          {/* Warnings & messages */}
          {!canDraw && (
            <div className="text-sm text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl px-4 py-3">
              {t(
                'স্পিন ড্র চালু করতে কমপক্ষে ৪ জন ক্যাপ্টেন এবং ৪ জন সাধারণ প্লেয়ার যুক্ত করুন — অথবা উপরের “ম্যানুয়াল দল যোগ” ব্যবহার করুন।',
                'Add at least 4 captains and 4 players to start the spin draw — or use "Add Manual Team" above.'
              )}
            </div>
          )}
          {countMismatch && (
            <div className="text-sm text-purple-200 bg-purple-500/10 border border-purple-400/25 rounded-xl px-4 py-3">
              {t(
                `ক্যাপ্টেন (${num(captains.length)}) ও প্লেয়ার (${num(players.length)}) সংখ্যা সমান নয় — ড্র দিলে প্রথম ${num(minCount)} জন করে পেয়ার তৈরি হবে।`,
                `Captain (${captains.length}) and player (${players.length}) counts differ — the draw will pair the first ${minCount} from each list.`
              )}
            </div>
          )}
          {drawMessage && !spinModalTeams && (
            <div className="text-sm text-emerald-200 bg-emerald-500/10 border border-emerald-400/30 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <span>{drawMessage}</span>
              <button
                type="button"
                onClick={onNavigateToGroups}
                className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold hover:text-white cursor-pointer"
              >
                {t('গ্রুপ দেখুন', 'View Groups')} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Two input columns: Captains & Normal Players */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <RosterColumn
              title={t('ক্যাপ্টেন তালিকা', 'Captains Roster')}
              subtitle={t('প্রতি দলের নেতৃত্ব দেবেন (৪–১০ জন)', 'Team leaders (4–10 players)')}
              placeholder={t('ক্যাপ্টেনের নাম লিখুন...', 'Enter captain name...')}
              items={captains}
              onAdd={onAddCaptain}
              onBulkAdd={onAddCaptainsBulk}
              onRemove={onRemoveCaptain}
              onRename={onUpdateCaptainName}
            />
            <RosterColumn
              title={t('সাধারণ প্লেয়ার তালিকা', 'Players Roster')}
              subtitle={t('স্পিন ড্র-এর মাধ্যমে ক্যাপ্টেনের সাথে পেয়ার হবেন (৪–১০ জন)', 'Paired with captains via spin draw (4–10 players)')}
              placeholder={t('প্লেয়ারের নাম লিখুন...', 'Enter player name...')}
              items={players}
              onAdd={onAddPlayer}
              onBulkAdd={onAddPlayersBulk}
              onRemove={onRemovePlayer}
              onRename={onUpdatePlayerName}
            />
          </div>
        </>
      )}

      {/* Drawn & Manually Created Teams */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-500/20 pb-3">
          <div>
            <h3 className="text-lg font-bold text-white">
              {t('তৈরি হওয়া দলসমূহ', 'Tournament Teams')}
            </h3>
            {isAdmin && swapSourceId && (
              <p className="text-xs text-purple-300/80 mt-0.5">
                {t('পার্টনার অদলবদল করতে অন্য একটি দলে ক্লিক করুন।', 'Click another team to swap partners.')}
              </p>
            )}
          </div>
          {teams.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {isAdmin && onOpenLinkIds && (
                <button
                  type="button"
                  onClick={onOpenLinkIds}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 px-3 py-1.5 text-xs font-semibold text-emerald-200 cursor-pointer transition-colors"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  {t('আইডি রিপ্লেস / লিঙ্ক', 'Replace Name with ID')}
                </button>
              )}
              {isAdmin && swapSourceId && (
                <button
                  type="button"
                  onClick={() => setSwapSourceId(null)}
                  className="text-xs text-purple-300 hover:text-white underline cursor-pointer"
                >
                  {t('অদলবদল বাতিল', 'Cancel swap')}
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateToGroups}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-purple-200 hover:text-white cursor-pointer"
              >
                {isAdmin ? t('গ্রুপ সাজান', 'Manage Groups') : t('গ্রুপ দেখুন', 'View Groups')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {teams.length === 0 ? (
          <div className="court-panel-subtle rounded-2xl p-10 text-center">
            <RefreshCw className="w-7 h-7 text-purple-400/50 mx-auto mb-2" />
            <p className="text-sm text-purple-200/75">
              {isAdmin
                ? t('এখনো কোনো দল তৈরি হয়নি।', 'No teams created yet.')
                : t('এখনো কোনো দল ঘোষণা করা হয়নি।', 'No teams announced yet.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {teams.map((team, idx) => {
              const isSwapSelected = swapSourceId === team.id;
              const isEditing = editingTeamId === team.id;

              return (
                <div
                  key={team.id}
                  onClick={() => {
                    if (!swapSourceId || isEditing) return;
                    if (swapSourceId === team.id) {
                      setSwapSourceId(null);
                    } else {
                      onSwapPartners(swapSourceId, team.id);
                      setSwapSourceId(null);
                    }
                  }}
                  className={`court-panel rounded-2xl p-4 animate-slot-pop transition-colors ${
                    isSwapSelected
                      ? 'border-purple-400 bg-purple-900/30'
                      : swapSourceId
                      ? 'cursor-pointer hover:border-purple-400/70'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="text-xs text-purple-300/80 font-medium">
                      <span>{t(`দল #${num(idx + 1)}`, `Team #${idx + 1}`)}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>
                        {team.groupId
                          ? tx(groupNameMap.get(team.groupId)) || t('গ্রুপহীন', 'Unassigned')
                          : t('গ্রুপহীন', 'Unassigned')}
                      </span>
                    </div>
                    {isAdmin && !isEditing && (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startTeamEdit(team);
                          }}
                          aria-label={t('দল এডিট করুন', 'Edit team')}
                          title={t('দল এডিট করুন', 'Edit team')}
                          className="p-1.5 rounded-lg text-purple-300/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSwapSourceId(isSwapSelected ? null : team.id);
                          }}
                          aria-label={t('পার্টনার অদলবদল করুন', 'Swap partner')}
                          title={t('পার্টনার অদলবদল করুন', 'Swap partner')}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isSwapSelected
                              ? 'bg-purple-500 text-white'
                              : 'text-purple-300/70 hover:text-white hover:bg-purple-500/20'
                          }`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTeam(team.id);
                          }}
                          aria-label={t('দল মুছুন', 'Delete team')}
                          title={t('দল মুছুন', 'Delete team')}
                          className="p-1.5 rounded-lg text-rose-300/60 hover:text-rose-200 hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isAdmin && isEditing ? (
                    <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-[11px] text-purple-300">
                        {t('ক্যাপ্টেন', 'Captain')}
                        <input
                          type="text"
                          value={editCap}
                          onChange={(e) => setEditCap(e.target.value)}
                          className="mt-1 w-full rounded-lg bg-[#0B0714] border border-purple-400/50 px-2.5 py-1.5 text-sm text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-purple-300">
                        {t('পার্টনার', 'Partner')}
                        <input
                          type="text"
                          value={editPlr}
                          onChange={(e) => setEditPlr(e.target.value)}
                          className="mt-1 w-full rounded-lg bg-[#0B0714] border border-purple-400/50 px-2.5 py-1.5 text-sm text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-purple-300">
                        {t('দলের নাম', 'Team Name')}
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="mt-1 w-full rounded-lg bg-[#0B0714] border border-purple-400/50 px-2.5 py-1.5 text-sm text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-purple-300">
                        {t('গ্রুপ', 'Group')}
                        <select
                          value={editGroupId}
                          onChange={(e) => setEditGroupId(e.target.value)}
                          className="mt-1 w-full rounded-lg bg-[#0B0714] border border-purple-400/50 px-2.5 py-1.5 text-sm text-white"
                        >
                          <option value="">{t('গ্রুপহীন', 'Unassigned')}</option>
                          {sortedGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingTeamId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs text-purple-200 hover:bg-purple-500/15 cursor-pointer"
                        >
                          {t('বাতিল', 'Cancel')}
                        </button>
                        <button
                          type="button"
                          onClick={() => saveTeamEdit(team.id)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {t('সংরক্ষণ', 'Save')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-base font-bold text-white mb-2 truncate">{tx(team.name)}</div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-purple-500/15 text-xs">
                        <span className="text-purple-100 truncate flex items-center gap-1 min-w-0">
                          <span className="text-purple-300/65 shrink-0">{t('ক্যাপ্টেন:', 'C:')}</span>
                          <strong className="font-semibold text-white truncate">
                            {onSelectPlayer ? (
                              <PlayerNameLink
                                name={team.captainName}
                                accountId={team.captainAccountId}
                                legacyPlayers={legacyPlayers}
                                onSelectPlayer={onSelectPlayer}
                              />
                            ) : (
                              tx(team.captainName)
                            )}
                          </strong>
                        </span>
                        <span className="text-purple-200 truncate flex items-center gap-1 min-w-0">
                          <span className="text-purple-300/65 shrink-0">{t('পার্টনার:', 'P:')}</span>
                          {onSelectPlayer ? (
                            <PlayerNameLink
                              name={team.playerName}
                              accountId={team.playerAccountId}
                              legacyPlayers={legacyPlayers}
                              onSelectPlayer={onSelectPlayer}
                            />
                          ) : (
                            tx(team.playerName)
                          )}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* High-quality Spin Wheel & Grand Animated Reveal Popup */}
      {spinModalTeams && (
        <SpinWheelModal
          teams={spinModalTeams}
          groups={groups}
          onClose={() => setSpinModalTeams(null)}
          onRespin={() => {
            const next = generateRandomTeams(captains, players, groups);
            onCommitTeams(next, true);
            setSpinModalTeams(next);
          }}
          onNavigateToGroups={onNavigateToGroups}
        />
      )}
    </div>
  );
};
