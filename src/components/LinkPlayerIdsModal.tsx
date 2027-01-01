import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, IdCard, Sparkles, UserCheck, Users, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Team } from '../types';
import type { LegacyPlayer } from '../types/legacy';
import {
  formatPlayerIdCode,
  getLinkablePlayersList,
  isSignedInAccountPlayer,
  resolveSignedInPlayer,
} from '../utils/playerIdentity';

export interface TeamAccountLinkUpdate {
  teamId: string;
  captainAccountId: string | null;
  captainName?: string;
  playerAccountId: string | null;
  playerName?: string;
}

interface LinkPlayerIdsModalProps {
  teams: Team[];
  legacyPlayers: LegacyPlayer[];
  tournamentEnded?: boolean;
  onApplyLinks: (updates: TeamAccountLinkUpdate[]) => void;
  onClose: () => void;
}

export const LinkPlayerIdsModal: React.FC<LinkPlayerIdsModalProps> = ({
  teams,
  legacyPlayers,
  tournamentEnded = false,
  onApplyLinks,
  onClose,
}) => {
  const { t, num } = useLanguage();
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

  // Per team mapping state: teamId -> { capAcctId, plrAcctId }
  const [draft, setDraft] = useState<Record<string, { cap: string; plr: string }>>(() => {
    const init: Record<string, { cap: string; plr: string }> = {};
    for (const tm of teams) {
      const capMatch = resolveSignedInPlayer(tm.captainName, tm.captainAccountId, legacyPlayers);
      const plrMatch = resolveSignedInPlayer(tm.playerName, tm.playerAccountId, legacyPlayers);
      init[tm.id] = {
        cap: capMatch?.id ?? '',
        plr: plrMatch?.id ?? '',
      };
    }
    return init;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleAutoMatch = () => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const tm of teams) {
        const capCur = next[tm.id]?.cap || '';
        const plrCur = next[tm.id]?.plr || '';
        const capMatched = capCur
          ? playerById.get(capCur) ?? null
          : resolveSignedInPlayer(tm.captainName, undefined, linkablePlayers);
        const plrMatched = plrCur
          ? playerById.get(plrCur) ?? null
          : resolveSignedInPlayer(tm.playerName, undefined, linkablePlayers);
        next[tm.id] = {
          cap: capMatched?.id ?? '',
          plr: plrMatched?.id ?? '',
        };
      }
      return next;
    });
  };

  const linkedSlotsCount = useMemo(() => {
    let count = 0;
    for (const tm of teams) {
      const row = draft[tm.id];
      if (row?.cap) count += 1;
      if (row?.plr) count += 1;
    }
    return count;
  }, [draft, teams]);

  const handleApply = () => {
    const updates: TeamAccountLinkUpdate[] = teams.map((tm) => {
      const row = draft[tm.id] ?? { cap: '', plr: '' };
      const capAcct = row.cap ? playerById.get(row.cap) : undefined;
      const plrAcct = row.plr ? playerById.get(row.plr) : undefined;
      return {
        teamId: tm.id,
        captainAccountId: capAcct ? capAcct.id : null,
        ...(capAcct ? { captainName: capAcct.name } : {}),
        playerAccountId: plrAcct ? plrAcct.id : null,
        ...(plrAcct ? { playerName: plrAcct.name } : {}),
      };
    });
    onApplyLinks(updates);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-ids-modal-title"
    >
      <div
        className="court-panel w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 border-purple-400/45 space-y-5 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-purple-500/20 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-1">
              <IdCard className="w-3.5 h-3.5" />
              <span>
                {tournamentEnded
                  ? t('টুর্নামেন্ট সম্পন্ন — আইডি রিপ্লেস করুন', 'Tournament Complete — Replace Names with IDs')
                  : t('চলমান টুর্নামেন্টে আইডি রিপ্লেস', 'Replace Names with IDs Live')}
              </span>
            </div>
            <h3 id="link-ids-modal-title" className="text-xl font-bold text-white">
              {t('নাম পরিবর্তন করে প্লেয়ার আইডি বসান', 'Replace Player Names with Player IDs')}
            </h3>
            <p className="text-xs text-purple-200/80 mt-1">
              {t(
                'স্কোর অপরিবর্তিত রেখে সাইন-ইন করা বা অ্যাডমিনের যোগ করা যেকোনো প্লেয়ার আইডি নামের সাথে রিপ্লেস করতে পারবেন। আইডি সংযুক্ত থাকলে নামটি আলাদা রঙে দেখাবে।',
                'Replace typed names with any signed-in or admin-added player ID anytime without losing scores. Linked names appear in a distinct accent color.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {linkablePlayers.length === 0 ? (
          <div className="rounded-2xl bg-[#0B0714] border border-purple-500/25 p-6 text-center space-y-2">
            <Users className="w-7 h-7 text-purple-300/60 mx-auto" />
            <div className="text-sm font-semibold text-white">
              {t('কোনো প্লেয়ার প্রোফাইল বা আইডি পাওয়া যায়নি', 'No player profiles or IDs found yet')}
            </div>
            <p className="text-xs text-purple-300/75">
              {t(
                'অ্যাডমিন প্যানেল থেকে খেলোয়াড় যোগ বা সাইন-ইন অ্যাকাউন্ট অনুমোদন করলে এখানে তাদের আইডি দেখা যাবে।',
                'Add players or approve player sign-in accounts in Admin Studio to see their IDs here.'
              )}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0B0714] border border-purple-500/25 px-4 py-3">
              <div className="text-xs text-purple-200/85">
                {t(
                  `মোট ${num(linkablePlayers.length)}টি প্লেয়ার আইডি (${num(signedInGroup.length)} সাইন-ইন · ${num(adminAddedGroup.length)} অ্যাডমিন) · ${num(linkedSlotsCount)}/${num(teams.length * 2)} জন লিঙ্কড`,
                  `${linkablePlayers.length} player IDs (${signedInGroup.length} signed-in · ${adminAddedGroup.length} admin) · ${linkedSlotsCount}/${teams.length * 2} linked`
                )}
              </div>
              <button
                type="button"
                onClick={handleAutoMatch}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 px-3 py-1.5 text-xs font-semibold text-emerald-200 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t('নাম অনুযায়ী অটো-ম্যাচ', 'Auto-Match by Name')}
              </button>
            </div>

            <div className="space-y-3">
              {teams.map((tm, idx) => {
                const row = draft[tm.id] ?? { cap: '', plr: '' };
                const capLinked = row.cap ? playerById.get(row.cap) : null;
                const plrLinked = row.plr ? playerById.get(row.plr) : null;

                return (
                  <div
                    key={tm.id}
                    className="rounded-2xl bg-[#0B0714] border border-purple-500/25 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-purple-200">
                      <span>
                        {t(`দল #${num(idx + 1)}`, `Team #${idx + 1}`)} · {tm.name}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Captain Slot */}
                      <div className="rounded-xl bg-[#140D24] border border-purple-500/20 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-purple-300/80 font-medium">
                            {t('ক্যাপ্টেন:', 'Captain:')} <strong className="text-white">{tm.captainName}</strong>
                          </span>
                          {capLinked && (
                            <span className="font-mono-tabular text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                              <UserCheck className="w-3 h-3" />
                              {formatPlayerIdCode(capLinked.id)}
                            </span>
                          )}
                        </div>
                        <select
                          value={row.cap}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [tm.id]: { ...(prev[tm.id] ?? { cap: '', plr: '' }), cap: e.target.value },
                            }))
                          }
                          aria-label={t(
                            `${tm.captainName} সাইন-ইন আইডি`,
                            `${tm.captainName} signed-in ID`
                          )}
                          className="w-full rounded-xl bg-[#0B0714] border border-purple-500/35 px-2.5 py-2 text-xs sm:text-sm text-white"
                        >
                          <option value="">
                            {t('আইডি নেই — আগের নামেই থাকবে', 'No ID — keep typed name')}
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

                      {/* Partner Slot */}
                      <div className="rounded-xl bg-[#140D24] border border-purple-500/20 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-purple-300/80 font-medium">
                            {t('পার্টনার:', 'Partner:')} <strong className="text-white">{tm.playerName}</strong>
                          </span>
                          {plrLinked && (
                            <span className="font-mono-tabular text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                              <UserCheck className="w-3 h-3" />
                              {formatPlayerIdCode(plrLinked.id)}
                            </span>
                          )}
                        </div>
                        <select
                          value={row.plr}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [tm.id]: { ...(prev[tm.id] ?? { cap: '', plr: '' }), plr: e.target.value },
                            }))
                          }
                          aria-label={t(
                            `${tm.playerName} সাইন-ইন আইডি`,
                            `${tm.playerName} signed-in ID`
                          )}
                          className="w-full rounded-xl bg-[#0B0714] border border-purple-500/35 px-2.5 py-2 text-xs sm:text-sm text-white"
                        >
                          <option value="">
                            {t('আইডি নেই — আগের নামেই থাকবে', 'No ID — keep typed name')}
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
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-purple-500/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-purple-500/35 text-xs sm:text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer min-h-[42px]"
          >
            {t('বাতিল', 'Cancel')}
          </button>
          {linkablePlayers.length > 0 && (
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-semibold text-white cursor-pointer min-h-[42px]"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t('আইডি ও নাম সেভ করুন', 'Apply IDs & Save')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
