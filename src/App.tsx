import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Eye,
  HardDrive,
  History,
  Image as ImageIcon,
  LogIn,
  MoreVertical,
  Palette,
  Pencil,
  Radio,
  Settings,
  ShieldCheck,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { AboutAppPage } from './components/AboutAppPage';
import { AdminStudioPage } from './components/AdminStudioPage';
import { AuthModal } from './components/AuthModal';
import { AuthPage } from './components/AuthPage';
import { BadgesPageView } from './components/BadgesPageView';
import { CourtNetSilhouette, ShuttlecockArt } from './components/BadmintonArt';
import { CoinTossView } from './components/CoinTossView';
import { DrawView } from './components/DrawView';
import { GroupsView } from './components/GroupsView';
import { HistoryPageView } from './components/HistoryPageView';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { IntroSplash } from './components/IntroSplash';
import { KnockoutView } from './components/KnockoutView';
import { LeaderboardView } from './components/LeaderboardView';
import { LegacyHomeView } from './components/LegacyHomeView';
import { LinkPlayerIdsModal, type TeamAccountLinkUpdate } from './components/LinkPlayerIdsModal';
import { MatchesView } from './components/MatchesView';
import { MoreMenuDrawer, type AppMode, type AppTheme } from './components/MoreMenuDrawer';
import { PlayerQuickProfileModal } from './components/PlayerQuickProfileModal';
import { PlayersPageView } from './components/PlayersPageView';
import { PosterView } from './components/PosterView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SettingsModal } from './components/SettingsModal';
import { StandingsView } from './components/StandingsView';
import { ThemePickerModal } from './components/ThemePickerModal';
import { useAutoTranslate } from './context/AutoTranslateContext';
import { useLanguage } from './context/LanguageContext';
import { useFirebaseAuth } from './hooks/useFirebaseAuth';
import { useLegacyStore } from './hooks/useLegacyStore';
import { useLocalTournamentStore } from './hooks/useLocalTournamentStore';
import { useMatchPredictions } from './hooks/useMatchPredictions';
import { usePlayerApprovals } from './hooks/usePlayerApprovals';
import { useTournamentStore } from './hooks/useTournamentStore';
import type { AppTab, GameSetScore, KnockoutSlotKey } from './types';
import type { LegacyPlayer } from './types/legacy';
import type { GeneratedPoster } from './utils/exportImage';
import { buildArchivedTournamentInput, getAutoArchiveId } from './utils/tournament';

const THEME_STORAGE_KEY = 'court_legacy_theme_v1';
const VIEWER_MODE_KEY = 'court_legacy_viewer_mode';

const VALID_THEMES: AppTheme[] = ['dark', 'sky', 'emerald', 'sunset', 'crimson', 'ocean', 'admin'];

const TOURNAMENT_NAV_ITEMS: Array<{
  id: AppTab;
  labelBn: string;
  labelEn: string;
  viewerLabelBn?: string;
  viewerLabelEn?: string;
}> = [
  { id: 'draw', labelBn: 'ড্র ও দল', labelEn: 'Draw', viewerLabelBn: 'দলসমূহ', viewerLabelEn: 'Teams' },
  { id: 'groups', labelBn: 'গ্রুপ', labelEn: 'Groups' },
  { id: 'matches', labelBn: 'ম্যাচ', labelEn: 'Matches' },
  { id: 'toss', labelBn: 'কয়েন টস', labelEn: 'Coin Toss' },
  { id: 'standings', labelBn: 'পয়েন্ট', labelEn: 'Points' },
  { id: 'knockout', labelBn: 'নকআউট', labelEn: 'Knockout' },
  { id: 'leaderboard', labelBn: 'সেরা', labelEn: 'Top' },
];

export default function App() {
  const { t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const auth = useFirebaseAuth();
  const { isAdmin, user, playerAccount, isApprovedPlayer } = auth;

  const store = useTournamentStore(isAdmin, auth.activeSlotId);
  const localStore = useLocalTournamentStore();
  const legacyStore = useLegacyStore(isAdmin, auth.activeSlotId);
  const { state } = store;
  const { legacy } = legacyStore;
  const approvals = usePlayerApprovals(isAdmin, legacy.club.currentSeason, auth.activeSlotId);
  const predictions = useMatchPredictions(
    user?.uid ?? null,
    isApprovedPlayer,
    playerAccount,
    auth.activeSlotId
  );

  const [showIntro, setShowIntro] = useState(true);
  const [appMode, setAppMode] = useState<AppMode>('home');
  const [activeTab, setActiveTab] = useState<AppTab>('matches');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAuthPage, setShowAuthPage] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'signup' | 'admin'>('login');
  const [authForceSwitch, setAuthForceSwitch] = useState(false);
  const [viewerMode, setViewerMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(VIEWER_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [previewPoster, setPreviewPoster] = useState<GeneratedPoster | null>(null);
  const [selectedQuickPlayer, setSelectedQuickPlayer] = useState<LegacyPlayer | null>(null);
  const [showLinkIdsModal, setShowLinkIdsModal] = useState(false);
  const [autoSavedNotice, setAutoSavedNotice] = useState<string | null>(null);
  const [archivingLive, setArchivingLive] = useState(false);
  const [lastArchivedBanner, setLastArchivedBanner] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [theme, setTheme] = useState<AppTheme>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as AppTheme | null;
      return saved && VALID_THEMES.includes(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  const handleContinueAsViewer = useCallback(() => {
    setViewerMode(true);
    setShowAuthPage(false);
    try {
      window.sessionStorage.setItem(VIEWER_MODE_KEY, '1');
    } catch {
      // sessionStorage unavailable
    }
  }, []);

  const handleOpenAccount = useCallback(() => {
    if (user) {
      setShowAuthModal(true);
    } else {
      setAuthForceSwitch(false);
      setAuthInitialTab('login');
      setShowAuthPage(true);
    }
  }, [user]);

  const handleOpenSwitchPage = useCallback((tab: 'login' | 'signup' | 'admin') => {
    setShowAuthModal(false);
    setAuthInitialTab(tab);
    setAuthForceSwitch(true);
    setShowAuthPage(true);
  }, []);

  const handleAccountSwitched = useCallback(
    (targetRole: 'admin' | 'player') => {
      setAuthForceSwitch(false);
      setShowAuthPage(false);
      setShowAuthModal(false);
      if (targetRole === 'player' && appMode === 'admin') {
        setAppMode('home');
      }
    },
    [appMode]
  );

  const handleOpenAdminLogin = useCallback(() => {
    if (user) {
      setShowAuthModal(true);
    } else {
      setAuthForceSwitch(false);
      setAuthInitialTab('admin');
      setShowAuthPage(true);
    }
  }, [user]);

  // Reset viewer mode when a previously signed-in user logs out
  const prevUserUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!auth.authReady) return;
    const currentUid = user?.uid ?? null;
    if (prevUserUidRef.current && !currentUid) {
      setViewerMode(false);
      setShowAuthModal(false);
      setShowAuthPage(false);
      try {
        window.sessionStorage.removeItem(VIEWER_MODE_KEY);
      } catch {
        // ignore
      }
    }
    prevUserUidRef.current = currentUid;
  }, [auth.authReady, user]);

  const handleIntroComplete = useCallback(() => setShowIntro(false), []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // localStorage unavailable
    }
  }, [theme]);

  const navigateMode = useCallback((mode: AppMode) => {
    setEditingTitle(false);
    setAppMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enterTournament = useCallback((tab?: AppTab) => {
    setEditingTitle(false);
    if (tab) setActiveTab(tab);
    setAppMode('tournament');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enterHostTournament = useCallback(
    (tab?: AppTab) => {
      setEditingTitle(false);
      if (tab) {
        setActiveTab(tab);
      } else {
        setActiveTab(localStore.state.teams.length > 0 ? 'standings' : 'draw');
      }
      setAppMode('host');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [localStore.state.teams.length]
  );

  const handleArchiveLiveTournament = useCallback(async (): Promise<string> => {
    const input = buildArchivedTournamentInput(state, legacy.club.currentSeason);
    const res = await legacyStore.upsertTournament(
      getAutoArchiveId(state, legacy.club.currentSeason),
      input
    );

    return res.ok
      ? t(
          'চলমান টুর্নামেন্টের স্ন্যাপশট সফলভাবে হিস্টরিতে ও Firebase-এ সংরক্ষিত হয়েছে!',
          'Live tournament snapshot saved to History and Firebase!'
        )
      : res.error || t('স্ন্যাপশট সংরক্ষণ করা যায়নি।', 'Could not save snapshot.');
  }, [state, legacy.club.currentSeason, legacyStore, t]);

  const isHostMode = appMode === 'host';
  const isTournamentLike = appMode === 'tournament' || appMode === 'host';
  const activeStore = isHostMode ? localStore : store;
  const activeState = activeStore.state;
  const canEditTournament = isHostMode ? true : isAdmin;

  const finalizeLiveTournament = useCallback(
    async (
      nextState: typeof state,
      options?: { forceClear?: boolean }
    ) => {
      if (isHostMode || !isAdmin) return;
      setArchivingLive(true);
      try {
        const archiveId = getAutoArchiveId(nextState, legacy.club.currentSeason);
        const input = buildArchivedTournamentInput(nextState, legacy.club.currentSeason);
        const res = await legacyStore.upsertTournament(archiveId, input);
        if (!res.ok) {
          setAutoSavedNotice(
            res.error ||
              t(
                'হিস্টরিতে সংরক্ষণ করা যায়নি, তাই লাইভ টুর্নামেন্ট মুছে ফেলা হয়নি।',
                'Could not save to History, so Live Tournament was kept safe.'
              )
          );
          return;
        }

        const tp = nextState.knockout.thirdPlace;
        const isThirdPlacePending =
          !options?.forceClear &&
          nextState.knockout.enableThirdPlace !== false &&
          !tp?.completed &&
          !tp?.cancelled;

        if (isThirdPlacePending) {
          setAutoSavedNotice(
            t(
              'ফাইনাল সম্পন্ন হয়েছে ও হিস্টরিতে স্ন্যাপশট সেভ হয়েছে! ৩য় স্থান ম্যাচ শেষ বা ক্যান্সেল করলে টুর্নামেন্টটি লাইভ থেকে সরে গিয়ে শুধু হিস্টরিতে থাকবে।',
              'Final complete & snapshot saved! Finish or cancel the 3rd Place Match to move this tournament out of Live into History.'
            )
          );
          return;
        }

        const cleared = await store.resetAndClearLiveNow();
        if (cleared) {
          setAutoSavedNotice(null);
          setLastArchivedBanner(
            t(
              `“${input.name}” সফলভাবে হিস্টরিতে সরানো হয়েছে এবং লাইভ টুর্নামেন্ট খালি করা হয়েছে।`,
              `“${input.name}” has been moved to Tournament History and cleared from Live.`
            )
          );
          setAppMode('history');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          setAutoSavedNotice(
            t(
              'হিস্টরিতে সেভ হয়েছে, তবে লাইভ টুর্নামেন্ট ক্লিয়ার করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।',
              'Saved to History, but failed to clear Live Tournament. Please retry.'
            )
          );
        }
      } finally {
        setArchivingLive(false);
      }
    },
    [isHostMode, isAdmin, legacy.club.currentSeason, legacyStore, store, t]
  );

  const handleKnockoutSaveScore = useCallback(
    async (
      slot: KnockoutSlotKey,
      scoreA: number,
      scoreB: number,
      deuceRule: boolean,
      sets?: GameSetScore[],
      completed = true
    ) => {
      activeStore.saveKnockoutScore(slot, scoreA, scoreB, deuceRule, sets, completed);

      if (!isHostMode && isAdmin && completed) {
        const shouldCheckFinalize =
          slot === 'final' || (slot === 'thirdPlace' && activeState.knockout.final.completed);
        if (!shouldCheckFinalize) return;

        const baseSlot =
          slot === 'thirdPlace'
            ? activeState.knockout.thirdPlace ?? activeState.knockout.final
            : activeState.knockout[slot];
        const nextSlot = {
          ...baseSlot,
          scoreA,
          scoreB,
          deuceRule,
          completed: true,
          cancelled: false,
        };
        if (sets && sets.length > 0) {
          nextSlot.sets = sets;
        } else {
          delete nextSlot.sets;
        }
        const nextState = {
          ...activeState,
          knockout: {
            ...activeState.knockout,
            [slot]: nextSlot,
          },
        };
        await finalizeLiveTournament(nextState);
      }
    },
    [activeStore, activeState, isHostMode, isAdmin, finalizeLiveTournament]
  );

  const handleCancelThirdPlace = useCallback(
    async (cancelled: boolean) => {
      activeStore.setThirdPlaceCancelled(cancelled);
      if (!isHostMode && isAdmin && cancelled && activeState.knockout.final.completed) {
        const currentTp = activeState.knockout.thirdPlace ?? {
          scoreA: null,
          scoreB: null,
          completed: false,
          deuceRule: activeState.settings.defaultDeuceRule,
          customTeamAId: null,
          customTeamBId: null,
        };
        const nextTp = {
          ...currentTp,
          cancelled: true,
          completed: false,
          scoreA: null,
          scoreB: null,
        };
        delete nextTp.sets;
        const nextState = {
          ...activeState,
          knockout: {
            ...activeState.knockout,
            thirdPlace: nextTp,
          },
        };
        await finalizeLiveTournament(nextState);
      }
    },
    [activeStore, activeState, isHostMode, isAdmin, finalizeLiveTournament]
  );

  const handleManualArchiveAndClearLive = useCallback(async () => {
    if (isHostMode || !isAdmin) return;
    await finalizeLiveTournament(state, { forceClear: true });
  }, [isHostMode, isAdmin, state, finalizeLiveTournament]);

  const handleKnockoutClearScore = useCallback(
    (slot: KnockoutSlotKey) => {
      activeStore.clearKnockoutScore(slot);
      if (slot === 'final') setAutoSavedNotice(null);
    },
    [activeStore]
  );

  const handleApplyPlayerIdLinks = useCallback(
    async (updates: TeamAccountLinkUpdate[]) => {
      if (updates.length === 0) return;
      const updateMap = new Map(updates.map((u) => [u.teamId, u]));
      for (const u of updates) {
        activeStore.updateTeamFull(u.teamId, {
          captainAccountId: u.captainAccountId,
          playerAccountId: u.playerAccountId,
          ...(u.captainName ? { captainName: u.captainName } : {}),
          ...(u.playerName ? { playerName: u.playerName } : {}),
        });
      }

      if (!isHostMode && isAdmin && activeState.knockout.final.completed) {
        const updatedTeams = activeState.teams.map((tm) => {
          const u = updateMap.get(tm.id);
          if (!u) return tm;
          return {
            ...tm,
            captainName: u.captainName ?? tm.captainName,
            playerName: u.playerName ?? tm.playerName,
            captainAccountId: u.captainAccountId ?? undefined,
            playerAccountId: u.playerAccountId ?? undefined,
          };
        });
        const nextState = { ...activeState, teams: updatedTeams };
        const archiveId = getAutoArchiveId(nextState, legacy.club.currentSeason);
        const input = buildArchivedTournamentInput(nextState, legacy.club.currentSeason);
        await legacyStore.upsertTournament(archiveId, input);
      }
    },
    [activeStore, activeState, isHostMode, isAdmin, legacy.club.currentSeason, legacyStore]
  );

  const activeCompletedMatches = useMemo(
    () => activeState.matches.filter((m) => m.completed).length,
    [activeState.matches]
  );

  const activeTotalPointsScored = useMemo(
    () =>
      activeState.matches.reduce(
        (sum, m) => sum + (m.completed ? (m.scoreA ?? 0) + (m.scoreB ?? 0) : 0),
        0
      ),
    [activeState.matches]
  );

  const hasCompletedMatches = activeCompletedMatches > 0;
  const hasRunningTournament = state.teams.length > 0 || state.matches.length > 0;
  const isViewerReadOnly = !canEditTournament;
  const userLabel = isAdmin
    ? t('অ্যাডমিন', 'Admin')
    : playerAccount?.displayName || user?.displayName || '';
  const alternateAccounts = useMemo(
    () =>
      auth.savedAccounts
        .filter((acc) => acc.uid !== user?.uid)
        .map((acc) => ({
          ...acc,
          displayName: tx(acc.displayName),
        })),
    [auth.savedAccounts, user?.uid, tx]
  );
  const alternateAccount = alternateAccounts[0];
  const alternateAccountLabel = alternateAccount
    ? alternateAccount.role === 'admin'
      ? t('সুইচ: অ্যাডমিন অ্যাকাউন্ট', 'Switch: Admin Account')
      : t(
          `সুইচ: ${alternateAccount.displayName}`,
          `Switch: ${alternateAccount.displayName}`
        )
    : undefined;

  const needsAuthGate =
    auth.authReady && !isAdmin && !isApprovedPlayer && !viewerMode;

  if (needsAuthGate || showAuthPage) {
    return (
      <>
        <AuthPage
          auth={auth}
          brandName={tx(legacy.club.brandName)}
          foundedYear={legacy.club.foundedYear}
          currentSeason={legacy.club.currentSeason}
          tagline={tx(legacy.club.tagline)}
          clubHeroImageUrl={legacy.club.heroImageUrl}
          theme={theme}
          initialTab={authInitialTab}
          forceSwitch={authForceSwitch}
          onCancelSwitch={() => {
            setAuthForceSwitch(false);
            setShowAuthPage(false);
          }}
          onAccountSwitched={handleAccountSwitched}
          onContinueAsViewer={handleContinueAsViewer}
          onEnterApp={() => {
            setAuthForceSwitch(false);
            setShowAuthPage(false);
            navigateMode('home');
          }}
          onOpenAdminStudio={() => {
            setAuthForceSwitch(false);
            setShowAuthPage(false);
            navigateMode('admin');
          }}
          onOpenThemePicker={() => setShowThemePicker(true)}
        />

        {showThemePicker && (
          <ThemePickerModal
            theme={theme}
            onSelectTheme={setTheme}
            onClose={() => setShowThemePicker(false)}
          />
        )}

        {showIntro && (
          <IntroSplash
            brandName={tx(legacy.club.brandName)}
            theme={theme}
            onComplete={handleIntroComplete}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col text-[#F5F3FF]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 border-b border-purple-500/20 bg-[#07050D]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigateMode('home')}
            className="font-script text-xl sm:text-2xl text-[#E9D5FF] whitespace-nowrap shrink-0 cursor-pointer hover:text-white transition-colors"
          >
            {tx(legacy.club.brandName)}
          </button>

          {/* Zone 2: Concise single-line nav links (desktop) */}
          {isTournamentLike ? (
            <nav
              className="hidden md:flex items-center gap-4 lg:gap-6"
              aria-label={
                isHostMode
                  ? t('হোস্ট টুর্নামেন্ট নেভিগেশন', 'Host tournament navigation')
                  : t('টুর্নামেন্ট নেভিগেশন', 'Tournament navigation')
              }
            >
              {TOURNAMENT_NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                const label =
                  !canEditTournament && item.viewerLabelBn
                    ? t(item.viewerLabelBn, item.viewerLabelEn ?? item.labelEn)
                    : t(item.labelBn, item.labelEn);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-white'
                        : item.id === 'knockout'
                        ? 'text-amber-200/90 hover:text-amber-100'
                        : 'text-purple-200/70 hover:text-purple-100'
                    }`}
                  >
                    {label}
                    {isActive && (
                      <span
                        className={`absolute left-0 right-0 -bottom-[1px] h-0.5 rounded-full ${
                          isHostMode
                            ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                            : 'bg-gradient-to-r from-purple-400 to-fuchsia-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-5 lg:gap-7" aria-label={t('প্রধান নেভিগেশন', 'Main navigation')}>
              {[
                { mode: 'home' as AppMode, label: t('হোম', 'Home') },
                { mode: 'players' as AppMode, label: t('খেলোয়াড়', 'Players') },
                { mode: 'history' as AppMode, label: t('হিস্টরি', 'History') },
                { mode: 'badges' as AppMode, label: t('ব্যাচ', 'Badges') },
                { mode: 'toss' as AppMode, label: t('কয়েন টস', 'Coin Toss') },
                { mode: 'about' as AppMode, label: t('অ্যাপ', 'About') },
                ...(isAdmin ? [{ mode: 'admin' as AppMode, label: t('অ্যাডমিন', 'Admin') }] : []),
              ].map((item) => {
                const isActive = appMode === item.mode;
                return (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => navigateMode(item.mode)}
                    className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive ? 'text-white' : 'text-purple-200/75 hover:text-purple-100'
                    }`}
                  >
                    {item.label}
                    {item.mode === 'admin' && approvals.pendingCount > 0 && (
                      <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                        {approvals.pendingCount}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-gradient-to-r from-purple-400 to-fuchsia-400 rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: primary action + Account + Theme + 3-dot More Menu */}
          <div className="shrink-0 flex items-center gap-2">
            {isTournamentLike ? (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'poster' ? 'standings' : 'poster')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px]"
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span>{activeTab === 'poster' ? t('ড্যাশবোর্ড', 'Table') : t('পোস্টার', 'Poster')}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => enterHostTournament()}
                  className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/22 px-3 py-2 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px]"
                >
                  <HardDrive className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('হোস্ট টুর্নামেন্ট', 'Host')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => enterTournament()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px]"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>{t('টুর্নামেন্ট', 'Tournament')}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleOpenAccount}
              aria-label={t('অ্যাকাউন্ট লগইন', 'Account')}
              title={isAdmin ? t('অ্যাডমিন অ্যাকাউন্ট', 'Admin Account') : user ? t('খেলোয়াড় অ্যাকাউন্ট', 'Player Account') : t('সাইন-ইন', 'Sign In')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 sm:px-3 h-10 cursor-pointer transition-colors ${
                isAdmin
                  ? 'border-cyan-400/55 bg-[#061611] text-emerald-200 hover:bg-emerald-950 shadow-[0_0_16px_-6px_rgba(34,211,238,0.6)]'
                  : isApprovedPlayer
                  ? 'border-purple-400/45 bg-purple-500/20 text-purple-100'
                  : 'border-purple-500/30 bg-[#140D24] hover:bg-purple-900/40 text-purple-100'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 shrink-0 text-cyan-300" />
              ) : user ? (
                <UserCheck className="w-4 h-4 shrink-0" />
              ) : (
                <LogIn className="w-4 h-4 shrink-0" />
              )}
              <span className={`hidden lg:inline text-xs whitespace-nowrap ${isAdmin ? 'font-mono-tabular font-bold tracking-wide text-emerald-200' : 'font-medium'}`}>
                {isAdmin ? t('ADMIN_CONSOLE', 'ADMIN') : user ? userLabel || t('প্রোফাইল', 'Profile') : t('সাইন-ইন', 'Sign In')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowThemePicker(true)}
              aria-label={t('থিম নির্বাচন করুন', 'Change theme')}
              title={t('থিম', 'Theme')}
              className="inline-flex items-center justify-center rounded-xl border border-purple-500/30 bg-[#140D24] hover:bg-purple-900/40 w-10 h-10 text-purple-100 cursor-pointer transition-colors"
            >
              <Palette className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowMoreMenu(true)}
              aria-label={t('মোর মেনু খুলুন', 'Open menu')}
              title={t('মোর মেনু', 'Menu')}
              className="inline-flex items-center justify-center rounded-xl border border-purple-500/30 bg-[#140D24] hover:bg-purple-900/40 w-10 h-10 text-purple-100 cursor-pointer transition-colors"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-12 space-y-8">
        {appMode === 'home' && (
          <LegacyHomeView
            legacy={legacy}
            matches={state.matches}
            teams={state.teams}
            groups={state.groups}
            knockout={state.knockout}
            defaultMatchTime={state.settings.defaultMatchTime}
            predictions={predictions}
            isApprovedPlayer={isApprovedPlayer}
            onRequirePlayerAuth={handleOpenAccount}
            onEnterTournament={() => enterTournament()}
            onOpenHost={() => enterHostTournament()}
            onOpenMatches={() => enterTournament('matches')}
            onOpenKnockout={() => enterTournament('knockout')}
            onOpenPlayers={() => navigateMode('players')}
            onOpenHistory={() => navigateMode('history')}
          />
        )}

        {appMode === 'players' && (
          <PlayersPageView
            players={legacy.players}
            currentSeason={legacy.club.currentSeason}
            currentPlayerAccount={isApprovedPlayer ? playerAccount : null}
            onOpenProfile={handleOpenAccount}
          />
        )}

        {appMode === 'history' && (
          <HistoryPageView
            tournaments={legacy.tournaments}
            currentSeason={legacy.club.currentSeason}
            legacyPlayers={legacy.players}
            isAdmin={isAdmin}
            onSelectPlayer={setSelectedQuickPlayer}
            onUpdateTournament={legacyStore.updateTournament}
          />
        )}

        {appMode === 'badges' && (
          <BadgesPageView
            players={legacy.players}
            tournaments={legacy.tournaments}
            currentSeason={legacy.club.currentSeason}
          />
        )}

        {appMode === 'toss' && (
          <CoinTossView
            liveState={state}
            hostState={localStore.state}
            initialSource="live"
            legacyPlayers={legacy.players}
            onBack={() => navigateMode('home')}
            backLabel={t('হোমে ফিরুন', 'Back to Home')}
          />
        )}

        {appMode === 'about' && (
          <AboutAppPage
            club={legacy.club}
            onOpenBadges={() => navigateMode('badges')}
          />
        )}

        {appMode === 'admin' && (
          <AdminStudioPage
            isAdmin={isAdmin}
            legacy={legacy}
            hasRemoteData={legacyStore.hasRemoteData}
            remoteCounts={legacyStore.remoteCounts}
            syncing={legacyStore.syncing}
            isRemoteLive={store.isRemoteLive}
            playerAccounts={approvals.accounts}
            pendingCount={approvals.pendingCount}
            onOpenAuth={handleOpenAdminLogin}
            onApprovePlayer={approvals.approvePlayer}
            onRejectPlayer={approvals.rejectPlayer}
            onDeleteAccount={approvals.deleteAccount}
            onUpdateClub={legacyStore.updateClub}
            onAddMemory={legacyStore.addMemory}
            onUpdateMemory={legacyStore.updateMemory}
            onDeleteMemory={legacyStore.deleteMemory}
            onAddPlayer={legacyStore.addPlayer}
            onUpdatePlayer={legacyStore.updatePlayer}
            onDeletePlayer={legacyStore.deletePlayer}
            onAddTournament={legacyStore.addTournament}
            onUpdateTournament={legacyStore.updateTournament}
            onDeleteTournament={legacyStore.deleteTournament}
            onArchiveLiveTournament={handleArchiveLiveTournament}
            onPublishSeed={legacyStore.publishSeedToFirebase}
            onPublishLiveTournament={store.publishLiveNow}
          />
        )}

        {lastArchivedBanner && (appMode === 'history' || appMode === 'tournament') && (
          <div className="mb-4 rounded-2xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-emerald-100">
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{lastArchivedBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setLastArchivedBanner(null)}
              aria-label={t('বন্ধ করুন', 'Dismiss')}
              className="p-1 rounded-lg text-emerald-200/80 hover:text-white hover:bg-emerald-500/20 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {appMode === 'tournament' && !isAdmin && !hasRunningTournament && (
          <section className="max-w-xl mx-auto py-12 sm:py-16">
            <div className="court-panel rounded-3xl p-8 sm:p-10 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl border border-purple-500/30 bg-[#120B21] flex items-center justify-center">
                <Trophy className="w-8 h-8 text-purple-300" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  {t('চলমান কোনো টুর্নামেন্ট নেই', 'No tournament is currently running')}
                </h1>
                <p className="text-sm text-purple-200/80 leading-relaxed">
                  {t(
                    'নতুন টুর্নামেন্ট শুরু হলে ম্যাচের সময়সূচি, পয়েন্ট টেবিল ও লাইভ স্কোর এখানে দেখতে পারবেন। ইতিমধ্যে আগের টুর্নামেন্টগুলোর ফলাফল দেখে নিন।',
                    'When the next tournament starts, live scores, schedules, and point tables will appear here. Meanwhile, explore past tournament results.'
                  )}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => enterHostTournament()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 cursor-pointer transition-colors min-h-[46px]"
                >
                  <HardDrive className="w-4 h-4 shrink-0" />
                  {t('নিজে টুর্নামেন্ট হোস্ট করুন (অফলাইন)', 'Host Tournament (Offline)')}
                </button>
                <button
                  type="button"
                  onClick={() => navigateMode('history')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-6 py-3 text-sm font-semibold text-white cursor-pointer transition-colors min-h-[46px]"
                >
                  <History className="w-4 h-4 shrink-0" />
                  {t('আগের টুর্নামেন্টের ফলাফল দেখুন', 'View Past Tournament Results')}
                </button>
                <button
                  type="button"
                  onClick={() => navigateMode('home')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-5 py-3 text-sm font-medium text-purple-100 cursor-pointer transition-colors min-h-[46px]"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  {t('হোমে ফিরুন', 'Back to Home')}
                </button>
              </div>
            </div>
          </section>
        )}

        {((appMode === 'tournament' && (isAdmin || hasRunningTournament)) || appMode === 'host') && (
          <>
            {/* Compact Atmospheric Hero Banner for Live or Offline Host Tournament mode */}
            {activeTab !== 'poster' && (
              <section className="no-print space-y-4">
                <div
                  className={`relative overflow-hidden rounded-2xl border bg-[#0C0716] px-6 py-6 sm:px-8 sm:py-7 ${
                    isHostMode ? 'border-amber-400/40' : 'border-purple-500/25'
                  }`}
                >
                  <div className="hero-ambient-glow pointer-events-none absolute inset-0" />
                  <CourtNetSilhouette className="pointer-events-none absolute bottom-0 left-0 w-64 sm:w-80 opacity-45" />
                  <ShuttlecockArt className="pointer-events-none hidden sm:block absolute right-6 top-1/2 -translate-y-1/2 w-24 h-24 opacity-85" />

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4 max-w-4xl">
                    <div className="w-full">
                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <button
                          type="button"
                          onClick={() => navigateMode('home')}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300/85 hover:text-white cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          {t('হোমপেজে ফিরুন', 'Back to Home')}
                        </button>
                        {isHostMode ? (
                          <button
                            type="button"
                            onClick={() => enterTournament()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 hover:text-white cursor-pointer transition-colors"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            {t('লাইভ টুর্নামেন্ট দেখুন →', 'View Live Tournament →')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => enterHostTournament()}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer transition-colors"
                          >
                            <HardDrive className="w-3.5 h-3.5" />
                            {t('হোস্ট টুর্নামেন্ট (অফলাইন) →', 'Host Tournament (Offline) →')}
                          </button>
                        )}
                      </div>

                      {editingTitle && canEditTournament ? (
                        <form
                          className="flex flex-wrap items-center gap-2 mt-1"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const cleaned =
                              draftTitle.trim() ||
                              (isHostMode ? 'My Local Tournament' : 'Court Legacy Championship');
                            activeStore.updateSettings({ title: cleaned });
                            setEditingTitle(false);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder={t('টুর্নামেন্টের নাম লিখুন...', 'Enter tournament name...')}
                            className="flex-1 min-w-[220px] max-w-md rounded-xl bg-[#07050D]/90 border border-purple-400/60 px-4 py-2 text-lg sm:text-xl font-bold text-white focus:outline-none focus:border-purple-300"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            {t('সেভ', 'Save')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTitle(false)}
                            className="inline-flex items-center gap-1 rounded-xl border border-purple-500/35 bg-[#120B21] hover:bg-purple-900/40 px-3 py-2 text-xs sm:text-sm text-purple-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            {t('বাতিল', 'Cancel')}
                          </button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <h1
                            className={`${
                              /[\u0980-\u09FF]/.test(tx(activeState.settings.title))
                                ? 'font-bold text-2xl sm:text-4xl'
                                : 'font-script text-3xl sm:text-5xl'
                            } ${isHostMode ? 'text-amber-200' : 'text-[#E9D5FF]'} tracking-wide text-balance`}
                          >
                            {tx(activeState.settings.title)}
                          </h1>
                          {canEditTournament && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraftTitle(activeState.settings.title);
                                setEditingTitle(true);
                              }}
                              title={t('টুর্নামেন্টের নাম পরিবর্তন করুন', 'Edit tournament title')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/35 bg-[#160D28]/90 hover:bg-purple-800/50 px-2.5 py-1.5 text-xs font-medium text-purple-200 hover:text-white cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>{t('নাম লিখুন', 'Rename')}</span>
                            </button>
                          )}
                          {isHostMode && (
                            <button
                              type="button"
                              onClick={() => setShowSettings(true)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/12 hover:bg-amber-500/22 px-2.5 py-1.5 text-xs font-medium text-amber-200 cursor-pointer transition-colors"
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <span>{t('সেটিংস ও নমুনা', 'Settings & Sample')}</span>
                            </button>
                          )}
                        </div>
                      )}

                      <p className="text-sm sm:text-base text-purple-200/80 mt-1.5 font-medium flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span>{tx(activeState.settings.subtitle)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          {isHostMode ? (
                            <>
                              <HardDrive className="w-3.5 h-3.5 text-amber-300" />
                              <span className="text-amber-300">
                                {t(
                                  'সম্পূর্ণ অফলাইন · শুধু লোকাল স্টোরেজে সংরক্ষিত',
                                  '100% Offline · Saved in localStorage only'
                                )}
                              </span>
                            </>
                          ) : isAdmin ? (
                            <>
                              <Radio className="w-3.5 h-3.5 text-emerald-300" />
                              <span className="text-emerald-300">
                                {store.cloudSaving
                                  ? t('সিঙ্ক হচ্ছে...', 'Syncing...')
                                  : t('অ্যাডমিন লাইভ এডিট সক্রিয়', 'Admin live edit active')}
                              </span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-purple-300" />
                              <span>{t('লাইভ ভিউ · রিড-অনলি', 'Live View · Read-only')}</span>
                            </>
                          )}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Mobile Tournament Section Switcher */}
                <div className="flex md:hidden items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 overflow-x-auto">
                  {TOURNAMENT_NAV_ITEMS.map((item) => {
                    const isActive = activeTab === item.id;
                    const label =
                      !canEditTournament && item.viewerLabelBn
                        ? t(item.viewerLabelBn, item.viewerLabelEn ?? item.labelEn)
                        : t(item.labelBn, item.labelEn);
                    return (
                      <button
                        key={`m-${item.id}`}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isActive
                            ? isHostMode
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-purple-600 text-white'
                            : 'text-purple-200/75 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* 4-column Summary KPI Row below hero */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('draw')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">{t('মোট দল', 'Teams')}</div>
                    <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                      {activeState.teams.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('groups')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">{t('মোট গ্রুপ', 'Groups')}</div>
                    <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                      {activeState.groups.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('matches')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">{t('সম্পন্ন ম্যাচ', 'Matches Done')}</div>
                    <div className="font-mono-tabular text-2xl font-bold text-emerald-300 mt-0.5">
                      {activeCompletedMatches}
                      <span className="text-sm font-normal text-purple-300/60">
                        /{activeState.matches.length}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('knockout')}
                    className="court-panel-subtle hover:border-amber-300/50 border-amber-300/25 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-amber-200/85 flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-300" />
                      <span>{t('সেমি ও ফাইনাল', 'Semis & Final')}</span>
                    </div>
                    <div className="text-base font-bold text-white mt-1.5">
                      {t('নকআউট →', 'Knockout →')}
                    </div>
                  </button>
                </div>

                {isHostMode ? (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100/90 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>
                        {t(
                          'আপনি অফলাইন হোস্ট মোডে আছেন — ড্র, গ্রুপ, ম্যাচ, পয়েন্ট টেবিল ও নকআউট সম্পূর্ণ আপনার ব্রাউজারে সেভ থাকবে, ডাটাবেসে কোনো পরিবর্তন হবে না।',
                          'Offline Host Mode — Draw, Groups, Matches, Points & Knockout are saved strictly on this device with zero database changes.'
                        )}
                      </span>
                    </div>
                  </div>
                ) : (
                  isViewerReadOnly && (
                    <div className="rounded-xl border border-purple-500/25 bg-[#100B1B] px-4 py-2.5 text-xs text-purple-200/85 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Eye className="w-4 h-4 text-purple-300 shrink-0" />
                        <span>
                          {t(
                            'আপনি লাইভ টুর্নামেন্ট দেখছেন — স্কোর পরিবর্তন হলে সাথে সাথে আপডেট হবে।',
                            'Watching live tournament — scores update automatically in real time.'
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => enterHostTournament()}
                        className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t('নিজের টুর্নামেন্ট হোস্ট করুন →', 'Host your own offline →')}
                      </button>
                    </div>
                  )
                )}
              </section>
            )}

            {/* Active Tournament View (Live or Offline Host) */}
            {activeTab === 'draw' && (
              <DrawView
                isAdmin={canEditTournament}
                captains={activeState.captains}
                players={activeState.players}
                teams={activeState.teams}
                groups={activeState.groups}
                hasCompletedMatches={hasCompletedMatches}
                legacyPlayers={legacy.players}
                onSelectPlayer={setSelectedQuickPlayer}
                onOpenLinkIds={() => setShowLinkIdsModal(true)}
                onAddCaptain={activeStore.addCaptain}
                onAddCaptainsBulk={activeStore.addCaptainsBulk}
                onRemoveCaptain={activeStore.removeCaptain}
                onUpdateCaptainName={activeStore.updateCaptainName}
                onAddPlayer={activeStore.addPlayer}
                onAddPlayersBulk={activeStore.addPlayersBulk}
                onRemovePlayer={activeStore.removePlayer}
                onUpdatePlayerName={activeStore.updatePlayerName}
                onCommitTeams={activeStore.commitDrawnTeams}
                onAddManualTeam={activeStore.addManualTeam}
                onUpdateTeamFull={activeStore.updateTeamFull}
                onDeleteTeam={activeStore.deleteTeam}
                onSwapPartners={activeStore.swapTeamPartners}
                onNavigateToGroups={() => setActiveTab('groups')}
              />
            )}

            {activeTab === 'groups' && (
              <GroupsView
                isAdmin={canEditTournament}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                onAddGroup={activeStore.addGroup}
                onRenameGroup={activeStore.renameGroup}
                onDeleteGroup={activeStore.deleteGroup}
                onAssignTeamToGroup={activeStore.assignTeamToGroup}
                onAutoBalance={activeStore.autoBalanceGroups}
                onNavigateToMatches={() => setActiveTab('matches')}
              />
            )}

            {activeTab === 'matches' && (
              <MatchesView
                isAdmin={canEditTournament}
                settings={activeState.settings}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                defaultDeuceRule={activeState.settings.defaultDeuceRule}
                legacyPlayers={legacy.players}
                predictions={!isHostMode ? predictions : undefined}
                isApprovedPlayer={isApprovedPlayer}
                onRequirePlayerAuth={handleOpenAccount}
                onSelectPlayer={setSelectedQuickPlayer}
                onOpenLinkIds={() => setShowLinkIdsModal(true)}
                onAddMatch={activeStore.addMatch}
                onUpdateMatchMeta={activeStore.updateMatchMeta}
                onDeleteMatch={activeStore.deleteMatch}
                onSaveScore={activeStore.saveMatchScore}
                onClearScore={activeStore.clearMatchScore}
                onAutoSchedule={activeStore.autoScheduleRoundRobin}
                onChangeMatchFormat={(matchFormat) => activeStore.updateSettings({ matchFormat })}
                onOpenCoinToss={() => setActiveTab('toss')}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'toss' && (
              <CoinTossView
                liveState={state}
                hostState={localStore.state}
                initialSource={isHostMode ? 'host' : 'live'}
                legacyPlayers={legacy.players}
                onBack={() => setActiveTab('matches')}
                backLabel={t('ম্যাচ তালিকায় ফিরুন', 'Back to Matches')}
              />
            )}

            {activeTab === 'standings' && (
              <StandingsView
                isAdmin={canEditTournament}
                settings={activeState.settings}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                legacyPlayers={legacy.players}
                onSelectPlayer={setSelectedQuickPlayer}
                onOpenLinkIds={() => setShowLinkIdsModal(true)}
                onNavigateToMatches={() => setActiveTab('matches')}
                onNavigateToKnockout={() => setActiveTab('knockout')}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'knockout' && (
              <KnockoutView
                isAdmin={canEditTournament}
                settings={activeState.settings}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                knockout={activeState.knockout}
                legacyPlayers={legacy.players}
                predictions={!isHostMode ? predictions : undefined}
                isApprovedPlayer={isApprovedPlayer}
                onRequirePlayerAuth={handleOpenAccount}
                onSelectPlayer={setSelectedQuickPlayer}
                onOpenLinkIds={() => setShowLinkIdsModal(true)}
                autoSavedNotice={!isHostMode ? autoSavedNotice : null}
                onSetFormat={activeStore.setKnockoutFormat}
                onSetGroups={activeStore.setKnockoutGroups}
                onSetThirdPlaceEnabled={activeStore.setThirdPlaceEnabled}
                onCancelThirdPlace={handleCancelThirdPlace}
                onArchiveAndClearLive={!isHostMode && isAdmin ? handleManualArchiveAndClearLive : undefined}
                archivingLive={!isHostMode && isAdmin ? archivingLive : false}
                onUpdateSlot={activeStore.updateKnockoutMatch}
                onSaveScore={handleKnockoutSaveScore}
                onClearScore={handleKnockoutClearScore}
                onResetScores={() => {
                  activeStore.resetKnockoutScores();
                  setAutoSavedNotice(null);
                }}
                onChangeMatchFormat={(matchFormat) => activeStore.updateSettings({ matchFormat })}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'leaderboard' && (
              <LeaderboardView
                settings={activeState.settings}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                legacyPlayers={legacy.players}
                onSelectPlayer={setSelectedQuickPlayer}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'poster' && (
              <PosterView
                isAdmin={canEditTournament}
                settings={activeState.settings}
                groups={activeState.groups}
                teams={activeState.teams}
                matches={activeState.matches}
                onUpdateSettings={activeStore.updateSettings}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer (no bottom nav bar) */}
      <footer className="no-print border-t border-purple-500/20 bg-[#07050D]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <div className="font-script text-xl text-[#C084FC]">
              {isTournamentLike ? tx(activeState.settings.tagline) : tx(legacy.club.tagline)}
            </div>
            <div className="text-xs text-purple-300/60 mt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-1.5 gap-y-0.5">
              <span>
                © {num(new Date().getFullYear())} {tx(legacy.club.brandName)}
              </span>
              <span aria-hidden="true">·</span>
              {isTournamentLike ? (
                <span>
                  {t(
                    `মোট ${num(activeState.teams.length)} দল · মোট স্কোর ${num(activeTotalPointsScored)}`,
                    `${activeState.teams.length} teams · ${activeTotalPointsScored} total points`
                  )}
                </span>
              ) : (
                <span>
                  {t(
                    `শুরু ${num(legacy.club.foundedYear)} · সিজন ${num(legacy.club.currentSeason)}`,
                    `Est. ${legacy.club.foundedYear} · Season ${legacy.club.currentSeason}`
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <PWAInstallButton />
            {isTournamentLike && canEditTournament && (
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3 py-1.5 text-xs font-medium text-purple-100 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                {t('সেটিংস ও ব্যাকআপ', 'Settings & Backup')}
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Offline banner */}
      <OfflineIndicator />

      {/* Slide-in More Menu Drawer */}
      <MoreMenuDrawer
        open={showMoreMenu}
        brandName={tx(legacy.club.brandName)}
        theme={theme}
        appMode={appMode}
        activeTab={activeTab}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        pendingCount={approvals.pendingCount}
        userLabel={userLabel}
        alternateAccountLabel={alternateAccountLabel}
        alternateAccounts={alternateAccounts}
        onClose={() => setShowMoreMenu(false)}
        onSelectTheme={setTheme}
        onOpenThemePicker={() => setShowThemePicker(true)}
        onNavigateMode={navigateMode}
        onNavigateTournament={(tab) => enterTournament(tab)}
        onNavigateHost={(tab) => enterHostTournament(tab)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenAuth={handleOpenAccount}
        onOpenSwitchAccount={() => handleOpenSwitchPage(isAdmin ? 'login' : 'admin')}
        onQuickSwitchAccount={(uid) => {
          void auth.switchToAccount(uid).then((res) => {
            if (res.ok && res.role) {
              handleAccountSwitched(res.role);
            } else {
              setShowAuthModal(true);
            }
          });
        }}
      />

      {/* Dedicated Theme Picker Modal */}
      {showThemePicker && (
        <ThemePickerModal
          theme={theme}
          onSelectTheme={setTheme}
          onClose={() => setShowThemePicker(false)}
        />
      )}

      {/* Universal PNG Image Preview & Download Modal */}
      {previewPoster && (
        <ImagePreviewModal poster={previewPoster} onClose={() => setPreviewPoster(null)} />
      )}

      {/* Signed-in Player Quick Profile & ID Modal */}
      {selectedQuickPlayer && (
        <PlayerQuickProfileModal
          player={selectedQuickPlayer}
          onClose={() => setSelectedQuickPlayer(null)}
        />
      )}

      {/* Link Tournament Participants to Signed-in Player IDs */}
      {showLinkIdsModal && canEditTournament && (
        <LinkPlayerIdsModal
          teams={activeState.teams}
          legacyPlayers={legacy.players}
          tournamentEnded={activeState.knockout.final.completed}
          onApplyLinks={handleApplyPlayerIdLinks}
          onClose={() => setShowLinkIdsModal(false)}
        />
      )}

      {/* Settings & Offline Backup Modal (Admin in Live mode, Everyone in Offline Host mode) */}
      {showSettings && (isHostMode || isAdmin) && (
        <SettingsModal
          settings={activeState.settings}
          onUpdateSettings={activeStore.updateSettings}
          onExportJson={activeStore.exportStateJson}
          onImportJson={activeStore.importStateJson}
          onLoadSample={activeStore.loadSampleTournament}
          onResetEmpty={activeStore.resetToEmpty}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Real Firebase Google Auth Modal */}
      {showAuthModal && (
        <AuthModal
          auth={auth}
          onClose={() => setShowAuthModal(false)}
          onOpenAdminStudio={() => navigateMode('admin')}
          onOpenSwitchPage={handleOpenSwitchPage}
          onAccountSwitched={handleAccountSwitched}
        />
      )}

      {/* Fullscreen Portal Ring Intro Splash on App Open */}
      {showIntro && (
        <IntroSplash
          brandName={tx(legacy.club.brandName)}
          theme={theme}
          onComplete={handleIntroComplete}
        />
      )}
    </div>
  );
}
