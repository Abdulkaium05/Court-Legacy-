import React, { useEffect } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  Crown,
  History,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Palette,
  Settings,
  Shuffle,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { AppTab } from '../types';
import { THEME_OPTIONS, type AppTheme } from '../types/theme';
import { PWAInstallButton } from './PWAControls';

export type { AppTheme } from '../types/theme';
export type AppMode = 'home' | 'tournament';

interface MoreMenuDrawerProps {
  open: boolean;
  brandName: string;
  theme: AppTheme;
  appMode: AppMode;
  activeTab: AppTab;
  onClose: () => void;
  onSelectTheme: (theme: AppTheme) => void;
  onOpenThemePicker: () => void;
  onNavigateHome: (sectionId?: string) => void;
  onNavigateTournament: (tab: AppTab) => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
}

const TOURNAMENT_LINKS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'draw', label: 'ড্র ও দল', icon: Shuffle },
  { id: 'groups', label: 'গ্রুপ', icon: LayoutGrid },
  { id: 'matches', label: 'ম্যাচ ও স্কোর', icon: CalendarDays },
  { id: 'standings', label: 'পয়েন্ট টেবিল', icon: Trophy },
  { id: 'knockout', label: 'নকআউট (সেমি ও ফাইনাল)', icon: Crown },
  { id: 'leaderboard', label: 'সেরা খেলোয়াড়', icon: Award },
  { id: 'poster', label: 'পোস্টার ভিউ ও PDF', icon: ImageIcon },
];

export const MoreMenuDrawer: React.FC<MoreMenuDrawerProps> = ({
  open,
  brandName,
  theme,
  appMode,
  activeTab,
  onClose,
  onSelectTheme,
  onOpenThemePicker,
  onNavigateHome,
  onNavigateTournament,
  onOpenSettings,
  onOpenAdmin,
}) => {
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

  const handleHomeClick = (sectionId?: string) => {
    onClose();
    onNavigateHome(sectionId);
  };

  const handleTournamentClick = (tab: AppTab) => {
    onClose();
    onNavigateTournament(tab);
  };

  return (
    <div
      className="no-print fixed inset-0 z-[80] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="মোর মেনু"
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 backdrop-blur-sm animate-backdrop-fade ${
          isSky ? 'bg-slate-900/35' : 'bg-black/65'
        }`}
        onClick={onClose}
      />

      {/* Slide-in Panel */}
      <aside
        className={`relative z-10 h-full w-[310px] max-w-[86vw] flex flex-col border-l shadow-2xl animate-drawer-slide-in ${
          isSky
            ? 'bg-white border-sky-200 text-slate-900'
            : 'bg-[#0C0716] border-purple-500/30 text-[#F5F3FF]'
        }`}
      >
        {/* Header */}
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
              নেভিগেশন ও মেনু
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="মেনু বন্ধ করুন"
            className="p-2 rounded-xl text-purple-200/75 hover:text-white hover:bg-purple-500/20 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {/* Quick 4-Theme Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300/80">
                অ্যাপ থিম ({THEME_OPTIONS.length})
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
                বড় ভিউ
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
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Home Section */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              হোম ও আর্কাইভ
            </div>
            {[
              { label: 'হোমপেজ', icon: Home, section: undefined },
              { label: 'স্মৃতি ও ব্লগ', icon: BookOpen, section: 'legacy-memories' },
              { label: 'খেলোয়াড় তালিকা', icon: Users, section: 'legacy-players' },
              { label: 'বিগত টুর্নামেন্ট আর্কাইভ', icon: History, section: 'legacy-archive' },
            ].map((item) => {
              const Icon = item.icon;
              const active = appMode === 'home' && item.section === undefined;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleHomeClick(item.section)}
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
          </div>

          {/* Tournament Section */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              লাইভ টুর্নামেন্ট
            </div>
            {TOURNAMENT_LINKS.map((item) => {
              const Icon = item.icon;
              const active = appMode === 'tournament' && activeTab === item.id;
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
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Utility Tools */}
          <div className="pt-4 border-t border-purple-500/20 space-y-2">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
              টুলস ও সেটিংস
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
              <span>থিম পরিবর্তন করুন</span>
            </button>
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
              <span>সেটিংস ও ব্যাকআপ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                isSky
                  ? 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                  : 'text-purple-200/75 hover:bg-purple-500/15 hover:text-white'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>অ্যাডমিন প্যানেল</span>
            </button>
            <div className="pt-1 px-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
