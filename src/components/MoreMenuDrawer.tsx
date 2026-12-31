import React, { useEffect } from 'react';
import {
  ArrowLeftRight,
  Award,
  CalendarDays,
  Check,
  Coins,
  Crown,
  Globe,
  HardDrive,
  History,
  Home,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  LogIn,
  Palette,
  Settings,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { SavedAccountEntry } from '../hooks/useFirebaseAuth';
import type { AppTab } from '../types';
import { THEME_OPTIONS, type AppTheme } from '../types/theme';
import { AvatarImage } from './AvatarImage';
import { PWAInstallButton } from './PWAControls';

export type { AppTheme } from '../types/theme';
export type AppMode = 'home' | 'players' | 'history' | 'badges' | 'toss' | 'about' | 'tournament' | 'host' | 'admin';

interface MoreMenuDrawerProps {
  open: boolean;
  brandName: string;
  theme: AppTheme;
  appMode: AppMode;
  activeTab: AppTab;
  isSignedIn: boolean;
  isAdmin: boolean;
  pendingCount: number;
  userLabel?: string;
  alternateAccountLabel?: string;
  alternateAccounts?: SavedAccountEntry[];
  onClose: () => void;
  onSelectTheme: (theme: AppTheme) => void;
  onOpenThemePicker: () => void;
  onNavigateMode: (mode: AppMode) => void;
  onNavigateTournament: (tab: AppTab) => void;
  onNavigateHost: (tab?: AppTab) => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onOpenSwitchAccount?: () => void;
  onQuickSwitchAccount?: (uid: string) => void;
}

const TOURNAMENT_LINKS: Array<{
  id: AppTab;
  labelBn: string;
  labelEn: string;
  viewerLabelBn?: string;
  viewerLabelEn?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'draw', labelBn: 'ড্র ও দল', labelEn: 'Draw & Teams', viewerLabelBn: 'দলসমূহ', viewerLabelEn: 'Teams', icon: Shuffle },
  { id: 'groups', labelBn: 'গ্রুপ', labelEn: 'Groups', icon: LayoutGrid },
  { id: 'matches', labelBn: 'ম্যাচ ও স্কোর', labelEn: 'Matches & Scores', icon: CalendarDays },
  { id: 'toss', labelBn: 'কয়েন টস', labelEn: 'Coin Toss', icon: Coins },
  { id: 'standings', labelBn: 'পয়েন্ট টেবিল', labelEn: 'Point Table', icon: Trophy },
  { id: 'knockout', labelBn: 'নকআউট', labelEn: 'Knockout', icon: Crown },
  { id: 'leaderboard', labelBn: 'সেরা খেলোয়াড়', labelEn: 'Top Players', icon: Award },
  { id: 'poster', labelBn: 'পোস্টার ও PDF', labelEn: 'Poster & PDF', icon: ImageIcon },
];

export const MoreMenuDrawer: React.FC<MoreMenuDrawerProps> = ({
  open,
  brandName,
  theme,
  appMode,
  activeTab,
  isSignedIn,
  isAdmin,
  pendingCount,
  userLabel,
  alternateAccountLabel,
  alternateAccounts = [],
  onClose,
  onSelectTheme,
  onOpenThemePicker,
  onNavigateMode,
  onNavigateTournament,
  onNavigateHost,
  onOpenSettings,
  onOpenAuth,
  onOpenSwitchAccount,
  onQuickSwitchAccount,
}) => {
  const { lang, setLang, t, num } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isSky = theme === 'sky';

  const handleModeClick = (mode: AppMode) => {
    onClose();
    onNavigateMode(mode);
  };

  const handleTournamentClick = (tab: AppTab) => {
    onClose();
    onNavigateTournament(tab);
  };

  const handleHostClick = (tab?: AppTab) => {
    onClose();
    onNavigateHost(tab);
  };

  return (
    <div
      className="no-print fixed inset-0 z-[80] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t('মোর মেনু', 'More Menu')}
    >
      <div
        className={`absolute inset-0 backdrop-blur-sm animate-backdrop-fade ${
          isSky ? 'bg-slate-900/35' : 'bg-black/65'
        }`}
        onClick={onClose}
      />

      <aside
        className={`relative z-10 h-full w-[310px] max-w-[86vw] flex flex-col border-l shadow-2xl animate-drawer-slide-in ${
          isSky
            ? 'bg-white border-sky-200 text-slate-900'
            : 'bg-[#0C0716] border-purple-500/30 text-[#F5F3FF]'
        }`}
      >
        <div
          className={`flex items-center justify-between px-5 py-4 border-b shrink-0 ${
            isSky ? 'border-sky-100 bg-sky-50/70' : 'border-purple-500/20 bg-[#0A0613]'
          }`}
        >
          <div>
            <div
              className={`font-script text-2xl leading-none ${
                isSky ? 'text-sky-600' : 'text-[#E9D5FF]'
              }`}
            >
              {brandName}
            </div>
            <div className={`text-[11px] mt-1 ${isSky ? 'text-slate-500' : 'text-purple-300/70'}`}>
              {t('নেভিগেশন ও মেনু', 'Navigation & Menu')}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('মেনু বন্ধ করুন', 'Close menu')}
            className="p-2 rounded-xl text-purple-200/75 hover:text-white hover:bg-purple-500/20 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {/* Account Card + Switch Account Shortcut */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className={`w-full flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left cursor-pointer transition-colors ${
                isSky
                  ? 'border-sky-200 bg-sky-50/70 hover:bg-sky-100/70'
                  : 'border-purple-500/30 bg-[#140D24] hover:border-purple-400/60'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-purple-600/90 text-white flex items-center justify-center shrink-0">
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : isSignedIn ? (
                  <UserCheck className="w-4 h-4" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-bold truncate ${isSky ? 'text-slate-900' : 'text-white'}`}>
                  {isAdmin
                    ? t('অ্যাডমিন অ্যাকাউন্ট', 'Admin Account')
                    : isSignedIn
                    ? userLabel || t('খেলোয়াড় প্রোফাইল', 'Player Profile')
                    : t('সাইন-ইন / সাইন-আপ', 'Sign In / Sign Up')}
                </div>
                <div className={`text-[11px] truncate ${isSky ? 'text-slate-500' : 'text-purple-300/75'}`}>
                  {isAdmin
                    ? t('পূর্ণ এডিট অ্যাক্সেস সক্রিয়', 'Full admin access active')
                    : isSignedIn
                    ? t('খেলোয়াড় প্রোফাইল দেখুন', 'View player profile')
                    : t('মোবাইল ও পাসওয়ার্ড / Google', 'Phone & password / Google')}
                </div>
              </div>
            </button>
            {isSignedIn && alternateAccounts.length > 0 && onQuickSwitchAccount && (
              <div className="space-y-1.5">
                {alternateAccounts.map((acc) => {
                  const isEntryAdmin = acc.role === 'admin';
                  const isLive = Boolean(acc.sessionActive);
                  return (
                    <button
                      key={acc.uid}
                      type="button"
                      onClick={() => {
                        onClose();
                        if (isLive) {
                          onQuickSwitchAccount(acc.uid);
                        } else {
                          onOpenSwitchAccount?.();
                        }
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left cursor-pointer transition-colors ${
                        isEntryAdmin
                          ? isSky
                            ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100'
                            : 'border-emerald-500/35 bg-[#06130E] hover:border-emerald-400/60'
                          : isSky
                          ? 'border-sky-200 bg-white hover:bg-sky-50'
                          : 'border-purple-500/25 bg-[#120B21] hover:border-purple-400/55'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <AvatarImage src={acc.photoUrl} alt={acc.displayName} sizeClass="w-7 h-7" />
                        {isLive && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 border border-[#0B0714] absolute -bottom-0.5 -right-0.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-bold truncate ${isSky ? 'text-slate-900' : 'text-white'}`}>
                          {isEntryAdmin ? t('অ্যাডমিন অ্যাকাউন্ট', 'Admin Account') : acc.displayName}
                        </div>
                        <div className={`text-[10px] truncate ${isSky ? 'text-slate-500' : 'text-purple-300/70'}`}>
                          {isLive ? t('সরাসরি সুইচ (পাসওয়ার্ড লাগবে না)', 'Instant switch') : t('সংযুক্ত করুন', 'Reconnect')}
                        </div>
                      </div>
                      {isLive ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <ArrowLeftRight className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            {isSignedIn && onOpenSwitchAccount && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSwitchAccount();
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  isSky
                    ? 'border-sky-200 bg-white hover:bg-sky-50 text-sky-800'
                    : 'border-purple-500/25 bg-[#120B21] hover:border-purple-400/50 text-purple-100'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                  <span className="truncate">
                    {alternateAccounts.length > 0
                      ? t('অন্য অ্যাকাউন্ট যোগ করুন', 'Add Another Account')
                      : alternateAccountLabel || t('সুইচ অ্যাকাউন্ট', 'Switch Account')}
                  </span>
                </span>
                <span className="text-[10px] opacity-70 shrink-0">
                  {t('বদলান', 'Switch')}
                </span>
              </button>
            )}
          </div>

          {/* Language Switcher — Strictly Bangla & English ONLY */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-purple-300/80">
              <Globe className="w-3.5 h-3.5" />
              <span>{t('ভাষা / Language', 'Language')}</span>
            </div>
            <div
              className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${
                isSky ? 'bg-sky-50 border-sky-200' : 'bg-[#120B21] border-purple-500/25'
              }`}
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  lang === 'bn'
                    ? 'bg-purple-600 text-white'
                    : isSky
                    ? 'text-slate-700 hover:bg-sky-100'
                    : 'text-purple-200/80 hover:text-white'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  lang === 'en'
                    ? 'bg-purple-600 text-white'
                    : isSky
                    ? 'text-slate-700 hover:bg-sky-100'
                    : 'text-purple-200/80 hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Quick Theme Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300/80">
                {t(`অ্যাপ থিম (${num(THEME_OPTIONS.length)})`, `App Theme (${THEME_OPTIONS.length})`)}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenThemePicker();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-300 hover:underline cursor-pointer"
              >
                <Palette className="w-3 h-3" />
                {t('সব থিম', 'All')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                const [bg, card, accent] = opt.swatches;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTheme(opt.id)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left cursor-pointer transition-all ${
                      active
                        ? 'border-purple-400 bg-purple-500/15 ring-2 ring-purple-500/35'
                        : isSky
                        ? 'border-sky-100 bg-sky-50/40 hover:border-sky-300'
                        : 'border-purple-500/25 bg-[#140D24] hover:border-purple-400/60'
                    }`}
                  >
                    <span
                      className="inline-flex h-5 w-5 shrink-0 rounded-full border items-center justify-center"
                      style={{
                        background: `linear-gradient(135deg, ${bg} 50%, ${accent} 50%)`,
                        borderColor: opt.mode === 'light' ? 'rgba(2,132,199,0.4)' : card,
                      }}
                    />
                    <span
                      className={`text-xs font-semibold truncate ${
                        isSky ? 'text-slate-800' : 'text-purple-100'
                      }`}
                    >
                      {lang === 'en' ? opt.labelEn : opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dedicated Pages */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              {t('পেইজসমূহ', 'Pages')}
            </div>
            {[
              { mode: 'home' as AppMode, label: t('হোম (পোস্ট)', 'Home (Posts)'), icon: Home },
              { mode: 'players' as AppMode, label: t('খেলোয়াড়', 'Players'), icon: Users },
              { mode: 'history' as AppMode, label: t('টুর্নামেন্ট হিস্টরি', 'Tournament History'), icon: History },
              { mode: 'badges' as AppMode, label: t('ব্যাচ ও এমব্লেম', 'Badges & Emblems'), icon: Sparkles },
              { mode: 'toss' as AppMode, label: t('কয়েন টস', 'Coin Toss'), icon: Coins },
              { mode: 'about' as AppMode, label: t('অ্যাপ সম্পর্কে', 'About App'), icon: Info },
            ].map((item) => {
              const Icon = item.icon;
              const active = appMode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => handleModeClick(item.mode)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-purple-600 text-white'
                      : isSky
                      ? 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                      : 'text-purple-100/85 hover:bg-purple-500/15 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleModeClick('admin')}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                  appMode === 'admin'
                    ? 'bg-purple-600 text-white'
                    : isSky
                    ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                    : 'text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  {t('অ্যাডমিন স্টুডিও', 'Admin Studio')}
                </span>
                {pendingCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Tournament Section */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              {t('লাইভ টুর্নামেন্ট', 'Live Tournament')}
            </div>
            {TOURNAMENT_LINKS.map((item) => {
              const Icon = item.icon;
              const active = appMode === 'tournament' && activeTab === item.id;
              const label =
                !isAdmin && item.viewerLabelBn
                  ? t(item.viewerLabelBn, item.viewerLabelEn ?? item.labelEn)
                  : t(item.labelBn, item.labelEn);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTournamentClick(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-purple-600 text-white'
                      : isSky
                      ? 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                      : 'text-purple-100/85 hover:bg-purple-500/15 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      !active && item.id === 'knockout'
                        ? isSky
                          ? 'text-amber-500'
                          : 'text-amber-300'
                        : ''
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Offline Host Tournament Section (Available for Everyone) */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300/85 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 shrink-0" />
              <span>{t('হোস্ট টুর্নামেন্ট · অফলাইন', 'Host Tournament · Offline')}</span>
            </div>
            <button
              type="button"
              onClick={() => handleHostClick('draw')}
              className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                appMode === 'host'
                  ? 'bg-amber-500 text-slate-950'
                  : isSky
                  ? 'text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100'
                  : 'text-amber-200 bg-amber-500/10 border border-amber-400/25 hover:bg-amber-500/20'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Trophy className="w-4 h-4 shrink-0" />
                {t('হোস্ট টুর্নামেন্ট চালু করুন', 'Host Tournament')}
              </span>
              <span className="text-[10px] font-medium opacity-80">
                {t('অফলাইন', 'Local')}
              </span>
            </button>
            {appMode === 'host' &&
              TOURNAMENT_LINKS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={`host-${item.id}`}
                    type="button"
                    onClick={() => handleHostClick(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-purple-600 text-white'
                        : isSky
                        ? 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                        : 'text-purple-100/85 hover:bg-purple-500/15 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t(item.labelBn, item.labelEn)}</span>
                  </button>
                );
              })}
          </div>

          {/* Utility Tools */}
          <div className="pt-4 border-t border-purple-500/20 space-y-2">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              {t('টুলস ও সেটিংস', 'Tools & Settings')}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenThemePicker();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                isSky
                  ? 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                  : 'text-purple-100/85 hover:bg-purple-500/15 hover:text-white'
              }`}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>{t('থিম পরিবর্তন করুন', 'Change Theme')}</span>
            </button>
            {(isAdmin || appMode === 'host') && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                  isSky
                    ? 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                    : 'text-purple-100/85 hover:bg-purple-500/15 hover:text-white'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>{t('সেটিংস ও ব্যাকআপ', 'Settings & Backup')}</span>
              </button>
            )}
            <div className="pt-1 px-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
