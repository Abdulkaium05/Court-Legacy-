import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { ADMIN_EMAIL } from '../firebase';
import type { AuthState, SavedAccountEntry } from '../hooks/useFirebaseAuth';
import { AvatarImage } from './AvatarImage';

interface SwitchAccountPanelProps {
  auth: AuthState;
  isSky?: boolean;
  /** Hide direct role buttons when rendered as a quick-switch list on the signed-out screen */
  showRoleActions?: boolean;
  onOpenPage?: (tab: 'login' | 'signup' | 'admin') => void;
  onSwitched?: (targetRole: 'admin' | 'player') => void;
}

export const SwitchAccountPanel: React.FC<SwitchAccountPanelProps> = ({
  auth,
  isSky = false,
  showRoleActions = true,
  onOpenPage,
  onSwitched,
}) => {
  const { t } = useLanguage();
  const { tx } = useAutoTranslate();
  const {
    user,
    isAdmin,
    savedAccounts,
    switchToAccount,
    removeSavedAccount,
    signInWithGoogle,
    signInWithPhonePassword,
    clearAuthError,
  } = auth;

  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [busyRoleAction, setBusyRoleAction] = useState<'admin' | null>(null);
  const [phonePromptUid, setPhonePromptUid] = useState<string | null>(null);
  const [phonePassword, setPhonePassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const otherAccounts = savedAccounts.filter((acc) => acc.uid !== user?.uid);
  const hasSavedAdmin = otherAccounts.some((acc) => acc.role === 'admin');
  const hasSavedPlayer = otherAccounts.some((acc) => acc.role === 'player');

  const handleSelectAccount = async (acc: SavedAccountEntry) => {
    setLocalError(null);
    clearAuthError();

    // Instant 1-tap switch if Firebase already holds a live session for this account (zero password / zero popup!)
    if (acc.sessionActive) {
      setBusyUid(acc.uid);
      const res = await switchToAccount(acc.uid);
      setBusyUid(null);
      if (res.ok) {
        onSwitched?.(res.role ?? acc.role);
        return;
      }
      // If session unexpectedly expired, fall through to reconnect once below
    }

    if (acc.method === 'google') {
      setBusyUid(acc.uid);
      // Use a fresh isolated slot when already signed in so the current account stays logged in too
      const ok = await signInWithGoogle(acc.identifier || undefined, { newSlot: Boolean(user) });
      setBusyUid(null);
      if (ok) {
        onSwitched?.(acc.role);
      }
      return;
    }

    // Legacy / expired phone account needs one-time password entry to re-establish a live slot
    if (!acc.identifier) {
      onOpenPage?.('login');
      return;
    }
    if (phonePromptUid === acc.uid) {
      setPhonePromptUid(null);
      setPhonePassword('');
    } else {
      setPhonePromptUid(acc.uid);
      setPhonePassword('');
      setShowPassword(false);
    }
  };

  const handleSubmitPhoneSwitch = async (e: React.FormEvent, acc: SavedAccountEntry) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();
    if (phonePassword.length < 6) {
      setLocalError(
        t('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।', 'Password must be at least 6 characters.')
      );
      return;
    }
    setBusyUid(acc.uid);
    const res = await signInWithPhonePassword(acc.identifier, phonePassword, {
      newSlot: Boolean(user),
    });
    setBusyUid(null);
    if (res.ok) {
      setPhonePromptUid(null);
      setPhonePassword('');
      onSwitched?.('player');
    } else {
      setLocalError(res.error || t('লগইন করা যায়নি।', 'Sign-in failed.'));
    }
  };

  const handleQuickAdminAdd = async () => {
    setLocalError(null);
    clearAuthError();
    setBusyRoleAction('admin');
    // Sign in Admin inside a new isolated slot so the active Player stays logged in!
    const ok = await signInWithGoogle(ADMIN_EMAIL, { newSlot: Boolean(user) });
    setBusyRoleAction(null);
    if (ok) {
      onSwitched?.('admin');
    }
  };

  if (otherAccounts.length === 0 && !showRoleActions) {
    return null;
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-3 ${
        isSky
          ? 'border-sky-200 bg-sky-50/70'
          : 'border-purple-500/25 bg-[#0B0714]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            isSky ? 'text-slate-800' : 'text-purple-100'
          }`}
        >
          <ArrowLeftRight
            className={`w-3.5 h-3.5 ${isSky ? 'text-sky-600' : 'text-purple-300'}`}
          />
          <span>
            {user
              ? t('অ্যাকাউন্ট সুইচ করুন', 'Switch Account')
              : t('লগইন করা অ্যাকাউন্ট', 'Signed-in Accounts')}
          </span>
        </div>
        {user && onOpenPage && (
          <button
            type="button"
            onClick={() => onOpenPage(isAdmin ? 'login' : 'admin')}
            className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline ${
              isSky ? 'text-sky-700' : 'text-purple-300'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>{t('অন্য অ্যাকাউন্ট', 'Add Account')}</span>
          </button>
        )}
      </div>

      {localError && (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] ${
            isSky
              ? 'border-rose-300 bg-rose-50 text-rose-800'
              : 'border-rose-400/35 bg-rose-500/12 text-rose-200'
          }`}
        >
          {localError}
        </div>
      )}

      {/* Logged-in accounts list */}
      {otherAccounts.length > 0 && (
        <div className="space-y-2">
          {otherAccounts.map((acc) => {
            const isEntryAdmin = acc.role === 'admin';
            const isBusy = busyUid === acc.uid;
            const isPromptOpen = phonePromptUid === acc.uid;
            const isLive = Boolean(acc.sessionActive);
            return (
              <div
                key={acc.uid}
                className={`rounded-xl border overflow-hidden transition-colors ${
                  isEntryAdmin
                    ? isSky
                      ? 'border-emerald-300 bg-emerald-50/80'
                      : 'border-emerald-500/35 bg-[#06130E]'
                    : isSky
                    ? 'border-sky-200 bg-white'
                    : 'border-purple-500/25 bg-[#140D24]'
                }`}
              >
                <div className="flex items-center gap-2.5 p-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSelectAccount(acc)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-60"
                  >
                    <div className="relative shrink-0">
                      <AvatarImage
                        src={acc.photoUrl}
                        alt={acc.displayName}
                        sizeClass="w-9 h-9"
                      />
                      {isLive && (
                        <span
                          title={t('সরাসরি কানেক্ট হবে', 'Instant switch ready')}
                          className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B0714] absolute -bottom-0.5 -right-0.5"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {isEntryAdmin ? (
                          <ShieldCheck
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSky ? 'text-emerald-600' : 'text-emerald-400'
                            }`}
                          />
                        ) : (
                          <UserCheck
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSky ? 'text-sky-600' : 'text-purple-300'
                            }`}
                          />
                        )}
                        <span
                          className={`text-xs font-bold truncate ${
                            isSky ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {tx(acc.displayName)}
                        </span>
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          isEntryAdmin
                            ? isSky
                              ? 'text-emerald-700'
                              : 'text-emerald-300/80'
                            : isSky
                            ? 'text-slate-500'
                            : 'text-purple-300/70'
                        }`}
                      >
                        {isEntryAdmin ? t('অ্যাডমিন', 'Admin') : t('প্লেয়ার', 'Player')}
                        {isLive
                          ? ` · ${t('লগইন আছে', 'Signed in')}`
                          : acc.identifier
                          ? ` · ${acc.identifier}`
                          : ''}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 ${
                        isEntryAdmin
                          ? 'bg-emerald-600 text-white'
                          : 'bg-purple-600 text-white'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isLive ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <ArrowLeftRight className="w-3 h-3" />
                      )}
                      {isLive ? t('কানেক্ট', 'Switch') : t('সংযুক্ত', 'Connect')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedAccount(acc.uid)}
                    aria-label={t('অ্যাকাউন্ট সরান', 'Remove account')}
                    title={t('অ্যাকাউন্ট সরান', 'Remove account')}
                    className={`p-1.5 rounded-lg cursor-pointer shrink-0 transition-colors ${
                      isSky
                        ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                        : 'text-purple-300/50 hover:text-rose-300 hover:bg-rose-500/15'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Fallback one-time password entry ONLY if this phone slot has no live session yet */}
                {!isLive && isPromptOpen && acc.method === 'phone' && (
                  <form
                    onSubmit={(e) => void handleSubmitPhoneSwitch(e, acc)}
                    className={`px-2.5 pb-2.5 pt-2 border-t flex items-center gap-2 ${
                      isSky ? 'border-sky-100 bg-sky-50/60' : 'border-purple-500/20 bg-[#0D0818]'
                    }`}
                  >
                    <div className="relative flex-1 min-w-0">
                      <Lock
                        className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                          isSky ? 'text-sky-500' : 'text-purple-300/70'
                        }`}
                      />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoFocus
                        value={phonePassword}
                        onChange={(e) => setPhonePassword(e.target.value)}
                        placeholder={t('একবার পাসওয়ার্ড দিন', 'Enter password once')}
                        className={`w-full rounded-lg border pl-8 pr-8 py-1.5 text-xs focus:outline-none ${
                          isSky
                            ? 'bg-white border-sky-200 text-slate-900 focus:border-sky-500'
                            : 'bg-[#0B0714] border-purple-500/35 text-white focus:border-purple-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword
                            ? t('পাসওয়ার্ড লুকান', 'Hide password')
                            : t('পাসওয়ার্ড দেখুন', 'Show password')
                        }
                        className={`absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer ${
                          isSky ? 'text-slate-400' : 'text-purple-300/65'
                        }`}
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="inline-flex items-center gap-1 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        t('প্রবেশ', 'Go')
                      )}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add second role without logging out the current account */}
      {showRoleActions && user && (
        <div className="grid grid-cols-1 gap-2">
          {isAdmin && !hasSavedPlayer && onOpenPage && (
            <button
              type="button"
              onClick={() => onOpenPage('login')}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                isSky
                  ? 'border-sky-300 bg-white hover:bg-sky-50 text-sky-800'
                  : 'border-purple-400/35 bg-purple-600/15 hover:bg-purple-600/25 text-purple-100'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t('প্লেয়ার অ্যাকাউন্ট যোগ করুন', 'Add Player Account')}</span>
            </button>
          )}
          {!isAdmin && !hasSavedAdmin && (
            <button
              type="button"
              disabled={busyRoleAction === 'admin'}
              onClick={() => void handleQuickAdminAdd()}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 ${
                isSky
                  ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                  : 'border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-200'
              }`}
            >
              {busyRoleAction === 'admin' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t('অ্যাডমিন অ্যাকাউন্ট যোগ করুন', 'Add Admin Account')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
