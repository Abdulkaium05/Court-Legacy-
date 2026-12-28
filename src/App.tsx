import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  Crown,
  History,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Pencil,
  Settings,
  Shuffle,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { CourtNetSilhouette, ShuttlecockArt } from './components/BadmintonArt';
import { DrawView } from './components/DrawView';
import { GroupsView } from './components/GroupsView';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { IntroSplash } from './components/IntroSplash';
import { KnockoutView } from './components/KnockoutView';
import { LeaderboardView } from './components/LeaderboardView';
import { LegacyHomeView } from './components/LegacyHomeView';
import { MatchesView } from './components/MatchesView';
import { PosterView } from './components/PosterView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SettingsModal } from './components/SettingsModal';
import { StandingsView } from './components/StandingsView';
import { useLegacyStore } from './hooks/useLegacyStore';
import { useTournamentStore } from './hooks/useTournamentStore';
import type { AppTab, KnockoutMatch, Team } from './types';
import type { GeneratedPoster } from './utils/exportImage';
import {
  computeAllTeamStandings,
  computeGroupStandings,
  toBanglaNum,
} from './utils/tournament';

const ADMIN_SESSION_KEY = 'court_legacy_admin_auth';

type AppMode = 'home' | 'tournament';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'draw', label: 'ড্র ও দল', shortLabel: 'ড্র', icon: Shuffle },
  { id: 'groups', label: 'গ্রুপ', shortLabel: 'গ্রুপ', icon: LayoutGrid },
  { id: 'matches', label: 'ম্যাচ', shortLabel: 'ম্যাচ', icon: CalendarDays },
  { id: 'standings', label: 'পয়েন্ট', shortLabel: 'টেবিল', icon: Trophy },
  { id: 'knockout', label: 'নকআউট', shortLabel: 'নকআউট', icon: Crown },
  { id: 'leaderboard', label: 'সেরা', shortLabel: 'সেরা', icon: Award },
];

const MOBILE_TOURNAMENT_ITEMS: Array<{
  id: AppTab;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'draw', shortLabel: 'ড্র', icon: Shuffle },
  { id: 'matches', shortLabel: 'ম্যাচ', icon: CalendarDays },
  { id: 'standings', shortLabel: 'টেবিল', icon: Trophy },
  { id: 'knockout', shortLabel: 'নকআউট', icon: Crown },
  { id: 'leaderboard', shortLabel: 'সেরা', icon: Award },
];

export default function App() {
  const store = useTournamentStore();
  const legacyStore = useLegacyStore();
  const { state } = store;
  const { legacy } = legacyStore;

  const [showIntro, setShowIntro] = useState(true);
  const [appMode, setAppMode] = useState<AppMode>('home');
  const [activeTab, setActiveTab] = useState<AppTab>('matches');
  const [showSettings, setShowSettings] = useState(false);
  const [previewPoster, setPreviewPoster] = useState<GeneratedPoster | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const handleIntroComplete = useCallback(() => setShowIntro(false), []);

  // Hidden Admin Panel state (mock auth stored only in sessionStorage)
  const [showAdmin, setShowAdmin] = useState(false);
  const [isAdminAuth, setIsAdminAuth] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<number | null>(null);

  const handleSetAdminAuth = useCallback((ok: boolean) => {
    setIsAdminAuth(ok);
    try {
      if (ok) {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      } else {
        window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
    } catch {
      // sessionStorage unavailable
    }
  }, []);

  // Hidden shortcut: Ctrl+Shift+A (or Cmd+Shift+A) opens the Admin Panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setShowAdmin((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (secretTapTimerRef.current !== null) {
        window.clearTimeout(secretTapTimerRef.current);
      }
    };
  }, []);

  const handleSecretFooterClick = () => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current !== null) {
      window.clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 3) {
      secretTapCountRef.current = 0;
      setShowAdmin(true);
      return;
    }
    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 1200);
  };

  const scrollToLegacySection = (id?: string) => {
    if (appMode !== 'home') setAppMode('home');
    window.setTimeout(() => {
      if (!id) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const enterTournament = (tab?: AppTab) => {
    if (tab) setActiveTab(tab);
    setAppMode('tournament');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleArchiveLiveTournament = useCallback((): string => {
    const allStandings = computeAllTeamStandings(state.groups, state.teams, state.matches);
    const sortedGroups = [...state.groups].sort((a, b) => a.order - b.order);
    const teamMap = new Map(state.teams.map((t) => [t.id, t]));

    const g1 =
      sortedGroups.find((g) => g.id === state.knockout.group1Id) ?? sortedGroups[0] ?? null;
    const g2 =
      sortedGroups.find((g) => g.id === state.knockout.group2Id && g.id !== g1?.id) ??
      sortedGroups.find((g) => g.id !== g1?.id) ??
      null;

    const g1Standings = g1 ? computeGroupStandings(g1, state.teams, state.matches) : [];
    const g2Standings = g2 ? computeGroupStandings(g2, state.teams, state.matches) : [];

    const g1Champ = g1Standings[0]?.team ?? null;
    const g1Runner = g1Standings[1]?.team ?? null;
    const g2Champ = g2Standings[0]?.team ?? null;
    const g2Runner = g2Standings[1]?.team ?? null;

    const resolveSf = (slot: 'sf1' | 'sf2'): { a: Team | null; b: Team | null } => {
      const data = state.knockout[slot];
      if (state.knockout.format === 'custom') {
        return {
          a: data.customTeamAId ? teamMap.get(data.customTeamAId) ?? null : null,
          b: data.customTeamBId ? teamMap.get(data.customTeamBId) ?? null : null,
        };
      }
      if (state.knockout.format === 'cross') {
        return slot === 'sf1'
          ? { a: g1Champ, b: g2Runner }
          : { a: g2Champ, b: g1Runner };
      }
      return slot === 'sf1'
        ? { a: g1Champ, b: g2Champ }
        : { a: g1Runner, b: g2Runner };
    };

    const getWinner = (
      slotData: KnockoutMatch,
      a: Team | null,
      b: Team | null
    ): Team | null => {
      if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) {
        return null;
      }
      if (slotData.scoreA > slotData.scoreB) return a;
      if (slotData.scoreB > slotData.scoreA) return b;
      return null;
    };

    const sf1Res = resolveSf('sf1');
    const sf2Res = resolveSf('sf2');
    const sf1Winner = getWinner(state.knockout.sf1, sf1Res.a, sf1Res.b);
    const sf2Winner = getWinner(state.knockout.sf2, sf2Res.a, sf2Res.b);

    const finalA =
      state.knockout.format === 'custom' && state.knockout.final.customTeamAId
        ? teamMap.get(state.knockout.final.customTeamAId) ?? sf1Winner
        : sf1Winner;
    const finalB =
      state.knockout.format === 'custom' && state.knockout.final.customTeamBId
        ? teamMap.get(state.knockout.final.customTeamBId) ?? sf2Winner
        : sf2Winner;

    let champion = allStandings[0]?.team.name ?? 'অনির্ধারিত';
    let runnerUp = allStandings[1]?.team.name ?? 'অনির্ধারিত';
    let finalScore = 'গ্রুপ টেবিল অনুযায়ী';

    if (
      state.knockout.final.completed &&
      state.knockout.final.scoreA !== null &&
      state.knockout.final.scoreB !== null
    ) {
      const winner = getWinner(state.knockout.final, finalA, finalB);
      const loser = winner && finalA && winner.id === finalA.id ? finalB : finalA;
      if (winner) champion = winner.name;
      if (loser) runnerUp = loser.name;
      finalScore = `${state.knockout.final.scoreA} – ${state.knockout.final.scoreB}`;
    }

    const participantSet = new Set<string>();
    state.teams.forEach((t) => {
      if (t.captainName.trim()) participantSet.add(t.captainName.trim());
      if (t.playerName.trim()) participantSet.add(t.playerName.trim());
    });

    const year = new Date().getFullYear();
    legacyStore.addTournament({
      name: `${state.settings.title} (সিজন ${legacy.club.currentSeason})`,
      year,
      season: legacy.club.currentSeason,
      dateRange: new Date().toLocaleDateString('bn-BD', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      champion,
      runnerUp,
      finalScore,
      participants: Array.from(participantSet),
      notes: state.settings.subtitle,
      imageKey: 'trophy',
      table: allStandings.map((row) => ({
        rank: row.rank,
        teamName: row.team.name,
        groupName: row.groupName,
        played: row.played,
        won: row.won,
        lost: row.lost,
        pointDiff: row.pointDiff,
        matchPoints: row.matchPoints,
      })),
    });

    return 'চলমান টুর্নামেন্টের স্ন্যাপশট সফলভাবে হোমপেজ আর্কাইভে সংরক্ষিত হয়েছে!';
  }, [state, legacy.club.currentSeason, legacyStore]);

  const completedMatches = useMemo(
    () => state.matches.filter((m) => m.completed).length,
    [state.matches]
  );

  const totalPointsScored = useMemo(
    () =>
      state.matches.reduce(
        (sum, m) => sum + (m.completed ? (m.scoreA ?? 0) + (m.scoreB ?? 0) : 0),
        0
      ),
    [state.matches]
  );

  const hasCompletedMatches = completedMatches > 0;

  return (
    <div className="min-h-dvh flex flex-col text-[#F5F3FF]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 border-b border-purple-500/20 bg-[#07050D]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => scrollToLegacySection()}
            className="font-script text-xl sm:text-2xl text-[#E9D5FF] whitespace-nowrap shrink-0 cursor-pointer hover:text-white transition-colors"
          >
            {legacy.club.brandName}
          </button>

          {/* Zone 2: Concise single-line nav links (desktop) */}
          {appMode === 'home' ? (
            <nav className="hidden md:flex items-center gap-5 lg:gap-7" aria-label="হোম নেভিগেশন">
              <button
                type="button"
                onClick={() => scrollToLegacySection()}
                className="relative py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                হোম
                <span className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-gradient-to-r from-purple-400 to-fuchsia-400 rounded-full" />
              </button>
              <button
                type="button"
                onClick={() => scrollToLegacySection('legacy-memories')}
                className="py-2 text-sm font-medium text-purple-200/75 hover:text-purple-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                স্মৃতি
              </button>
              <button
                type="button"
                onClick={() => scrollToLegacySection('legacy-players')}
                className="py-2 text-sm font-medium text-purple-200/75 hover:text-purple-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                খেলোয়াড়
              </button>
              <button
                type="button"
                onClick={() => scrollToLegacySection('legacy-archive')}
                className="py-2 text-sm font-medium text-purple-200/75 hover:text-purple-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                আর্কাইভ
              </button>
            </nav>
          ) : (
            <nav
              className="hidden md:flex items-center gap-4 lg:gap-6"
              aria-label="টুর্নামেন্ট নেভিগেশন"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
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
                    {item.label}
                    {isActive && (
                      <span className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-gradient-to-r from-purple-400 to-fuchsia-400 rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {appMode === 'home' ? (
              <button
                type="button"
                onClick={() => enterTournament()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px]"
              >
                <Trophy className="w-4 h-4 shrink-0" />
                <span>টুর্নামেন্ট</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'poster' ? 'standings' : 'poster')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px]"
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span>{activeTab === 'poster' ? 'ড্যাশবোর্ড' : 'পোস্টার ভিউ'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
        {appMode === 'home' ? (
          <LegacyHomeView legacy={legacy} onEnterTournament={() => enterTournament()} />
        ) : (
          <>
            {/* Compact Atmospheric Hero Banner for Tournament mode */}
            {activeTab !== 'poster' && (
              <section className="no-print space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0C0716] px-6 py-6 sm:px-8 sm:py-7">
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 88% 20%, rgba(168,85,247,0.28), transparent 45%), radial-gradient(circle at 8% 85%, rgba(124,58,237,0.22), transparent 50%)',
                    }}
                  />
                  <CourtNetSilhouette className="pointer-events-none absolute bottom-0 left-0 w-64 sm:w-80 opacity-45" />
                  <ShuttlecockArt className="pointer-events-none hidden sm:block absolute right-6 top-1/2 -translate-y-1/2 w-24 h-24 opacity-85" />

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4 max-w-4xl">
                    <div className="w-full">
                      <button
                        type="button"
                        onClick={() => scrollToLegacySection()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300/85 hover:text-white mb-2 cursor-pointer transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        হোমপেজে ফিরুন
                      </button>

                      {editingTitle ? (
                        <form
                          className="flex flex-wrap items-center gap-2 mt-1"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const cleaned = draftTitle.trim() || 'Badminton Tournament';
                            store.updateSettings({ title: cleaned });
                            setEditingTitle(false);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder="টুর্নামেন্টের নাম লিখুন..."
                            className="flex-1 min-w-[220px] max-w-md rounded-xl bg-[#07050D]/90 border border-purple-400/60 px-4 py-2 text-lg sm:text-xl font-bold text-white focus:outline-none focus:border-purple-300"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            সেভ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTitle(false)}
                            className="inline-flex items-center gap-1 rounded-xl border border-purple-500/35 bg-[#120B21] hover:bg-purple-900/40 px-3 py-2 text-xs sm:text-sm text-purple-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            বাতিল
                          </button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <h1
                            className={`${
                              /[\u0980-\u09FF]/.test(state.settings.title)
                                ? 'font-bold text-2xl sm:text-4xl'
                                : 'font-script text-3xl sm:text-5xl'
                            } text-[#E9D5FF] tracking-wide text-balance`}
                          >
                            {state.settings.title}
                          </h1>
                          <button
                            type="button"
                            onClick={() => {
                              setDraftTitle(state.settings.title);
                              setEditingTitle(true);
                            }}
                            title="টুর্নামেন্টের নাম পরিবর্তন করুন"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/35 bg-[#160D28]/90 hover:bg-purple-800/50 px-2.5 py-1.5 text-xs font-medium text-purple-200 hover:text-white cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>নাম লিখুন</span>
                          </button>
                        </div>
                      )}

                      <p className="text-sm sm:text-base text-purple-200/80 mt-1.5 font-medium">
                        {state.settings.subtitle} · অফলাইন লোকাল স্টোরেজ সক্রিয়
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4-column Summary KPI Row below hero (clickable quick links) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('draw')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">মোট দল</div>
                    <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                      {state.teams.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('groups')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">মোট গ্রুপ</div>
                    <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                      {state.groups.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('matches')}
                    className="court-panel-subtle hover:border-purple-400/45 transition-colors rounded-2xl px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div className="text-xs text-purple-300/75">সম্পন্ন ম্যাচ</div>
                    <div className="font-mono-tabular text-2xl font-bold text-emerald-300 mt-0.5">
                      {completedMatches}
                      <span className="text-sm font-normal text-purple-300/60">
                        /{state.matches.length}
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
                      <span>সেমিফাইনাল ও ফাইনাল</span>
                    </div>
                    <div className="text-base font-bold text-white mt-1.5">
                      নকআউট দেখুন →
                    </div>
                  </button>
                </div>
              </section>
            )}

            {/* Active Tournament View */}
            {activeTab === 'draw' && (
              <DrawView
                captains={state.captains}
                players={state.players}
                teams={state.teams}
                groups={state.groups}
                hasCompletedMatches={hasCompletedMatches}
                onAddCaptain={store.addCaptain}
                onAddCaptainsBulk={store.addCaptainsBulk}
                onRemoveCaptain={store.removeCaptain}
                onUpdateCaptainName={store.updateCaptainName}
                onAddPlayer={store.addPlayer}
                onAddPlayersBulk={store.addPlayersBulk}
                onRemovePlayer={store.removePlayer}
                onUpdatePlayerName={store.updatePlayerName}
                onCommitTeams={store.commitDrawnTeams}
                onAddManualTeam={store.addManualTeam}
                onUpdateTeamFull={store.updateTeamFull}
                onDeleteTeam={store.deleteTeam}
                onSwapPartners={store.swapTeamPartners}
                onNavigateToGroups={() => setActiveTab('groups')}
              />
            )}

            {activeTab === 'groups' && (
              <GroupsView
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                onAddGroup={store.addGroup}
                onRenameGroup={store.renameGroup}
                onDeleteGroup={store.deleteGroup}
                onAssignTeamToGroup={store.assignTeamToGroup}
                onAutoBalance={store.autoBalanceGroups}
                onNavigateToMatches={() => setActiveTab('matches')}
              />
            )}

            {activeTab === 'matches' && (
              <MatchesView
                settings={state.settings}
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                defaultDeuceRule={state.settings.defaultDeuceRule}
                onAddMatch={store.addMatch}
                onDeleteMatch={store.deleteMatch}
                onSaveScore={store.saveMatchScore}
                onClearScore={store.clearMatchScore}
                onAutoSchedule={store.autoScheduleRoundRobin}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'standings' && (
              <StandingsView
                settings={state.settings}
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                onNavigateToMatches={() => setActiveTab('matches')}
                onNavigateToKnockout={() => setActiveTab('knockout')}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'knockout' && (
              <KnockoutView
                settings={state.settings}
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                knockout={state.knockout}
                onSetFormat={store.setKnockoutFormat}
                onSetGroups={store.setKnockoutGroups}
                onUpdateSlot={store.updateKnockoutMatch}
                onSaveScore={store.saveKnockoutScore}
                onClearScore={store.clearKnockoutScore}
                onResetScores={store.resetKnockoutScores}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'leaderboard' && (
              <LeaderboardView
                settings={state.settings}
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                onPreviewPoster={setPreviewPoster}
              />
            )}

            {activeTab === 'poster' && (
              <PosterView
                settings={state.settings}
                groups={state.groups}
                teams={state.teams}
                matches={state.matches}
                onUpdateSettings={store.updateSettings}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer with discreet hidden admin triggers */}
      <footer className="no-print border-t border-purple-500/20 bg-[#07050D]/80 pb-16 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <div className="font-script text-xl text-[#C084FC]">
              {appMode === 'home' ? legacy.club.tagline : state.settings.tagline}
            </div>
            <div className="text-xs text-purple-300/60 mt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-1.5 gap-y-0.5">
              <span
                onClick={handleSecretFooterClick}
                className="select-none cursor-default hover:text-purple-200/80 transition-colors"
              >
                © {toBanglaNum(new Date().getFullYear())} {legacy.club.brandName}
              </span>
              <span aria-hidden="true">·</span>
              {appMode === 'home' ? (
                <span>
                  শুরু {toBanglaNum(legacy.club.foundedYear)} · সিজন{' '}
                  {toBanglaNum(legacy.club.currentSeason)}
                </span>
              ) : (
                <span>
                  মোট {toBanglaNum(state.teams.length)} দল · মোট স্কোর{' '}
                  {toBanglaNum(totalPointsScored)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <PWAInstallButton />
            {appMode === 'tournament' && (
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-3 py-1.5 text-xs font-medium text-purple-100 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                সেটিংস ও ব্যাকআপ
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAdmin(true)}
              aria-label="Admin panel"
              title="Admin"
              className="p-2 rounded-lg text-purple-300/25 hover:text-purple-200/80 hover:bg-purple-900/30 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px height) */}
      {appMode === 'home' ? (
        <nav
          aria-label="মোবাইল হোম নেভিগেশন"
          className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#0B0714]/95 backdrop-blur-md border-t border-purple-500/25 grid grid-cols-5 items-center"
        >
          <button
            type="button"
            onClick={() => scrollToLegacySection()}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-purple-300 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>হোম</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToLegacySection('legacy-memories')}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-purple-200/65 hover:text-purple-100 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>স্মৃতি</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToLegacySection('legacy-players')}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-purple-200/65 hover:text-purple-100 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>খেলোয়াড়</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToLegacySection('legacy-archive')}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-purple-200/65 hover:text-purple-100 cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span>আর্কাইভ</span>
          </button>
          <button
            type="button"
            onClick={() => enterTournament()}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-semibold text-amber-200 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>টুর্নামেন্ট</span>
          </button>
        </nav>
      ) : (
        <nav
          aria-label="মোবাইল টুর্নামেন্ট নেভিগেশন"
          className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#0B0714]/95 backdrop-blur-md border-t border-purple-500/25 grid grid-cols-6 items-center"
        >
          <button
            type="button"
            onClick={() => scrollToLegacySection()}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-purple-200/65 hover:text-purple-100 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>হোম</span>
          </button>
          {MOBILE_TOURNAMENT_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'text-purple-300'
                    : item.id === 'knockout'
                    ? 'text-amber-200/85'
                    : 'text-purple-200/55'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Offline banner */}
      <OfflineIndicator />

      {/* Universal PNG Image Preview & Reliable Download Modal */}
      {previewPoster && (
        <ImagePreviewModal poster={previewPoster} onClose={() => setPreviewPoster(null)} />
      )}

      {/* Settings & Offline Backup Modal */}
      {showSettings && (
        <SettingsModal
          settings={state.settings}
          onUpdateSettings={store.updateSettings}
          onExportJson={store.exportStateJson}
          onImportJson={store.importStateJson}
          onLoadSample={store.loadSampleTournament}
          onResetEmpty={store.resetToEmpty}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Hidden Mock Admin Panel Modal */}
      {showAdmin && (
        <AdminPanelModal
          legacy={legacy}
          isAuthenticated={isAdminAuth}
          onAuthenticate={handleSetAdminAuth}
          onUpdateClub={legacyStore.updateClub}
          onAddPlayer={legacyStore.addPlayer}
          onDeletePlayer={legacyStore.deletePlayer}
          onAddMemory={legacyStore.addMemory}
          onDeleteMemory={legacyStore.deleteMemory}
          onAddTournament={legacyStore.addTournament}
          onDeleteTournament={legacyStore.deleteTournament}
          onArchiveLiveTournament={handleArchiveLiveTournament}
          onResetMock={legacyStore.resetLegacyMock}
          onClose={() => setShowAdmin(false)}
        />
      )}

      {/* Fullscreen Portal Ring Intro Splash on App Open */}
      {showIntro && (
        <IntroSplash brandName={legacy.club.brandName} onComplete={handleIntroComplete} />
      )}
    </div>
  );
}
