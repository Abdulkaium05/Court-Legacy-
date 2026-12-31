import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LEGACY_IMAGE_LABELS } from '../data/legacyMock';
import type {
  ArchivedTournament,
  LegacyClubInfo,
  LegacyMemory,
  LegacyPlayer,
  LegacyState,
  MemoryImageKey,
} from '../types/legacy';

interface AdminPanelModalProps {
  legacy: LegacyState;
  isAuthenticated: boolean;
  onAuthenticate: (ok: boolean) => void;
  onUpdateClub: (patch: Partial<LegacyClubInfo>) => void;
  onAddPlayer: (input: Omit<LegacyPlayer, 'id'>) => void;
  onDeletePlayer: (id: string) => void;
  onAddMemory: (input: Omit<LegacyMemory, 'id'>) => void;
  onDeleteMemory: (id: string) => void;
  onAddTournament: (input: Omit<ArchivedTournament, 'id'>) => void;
  onDeleteTournament: (id: string) => void;
  onArchiveLiveTournament: () => string;
  onResetMock: () => void;
  onClose: () => void;
}

type AdminTab = 'club' | 'memories' | 'players' | 'tournaments';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  legacy,
  isAuthenticated,
  onAuthenticate,
  onUpdateClub,
  onAddPlayer,
  onDeletePlayer,
  onAddMemory,
  onDeleteMemory,
  onAddTournament,
  onDeleteTournament,
  onArchiveLiveTournament,
  onResetMock,
  onClose,
}) => {
  const { t, lang } = useLanguage();
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('club');
  const [toast, setToast] = useState<string | null>(null);

  // Club form
  const [brandName, setBrandName] = useState(legacy.club.brandName);
  const [foundedYear, setFoundedYear] = useState(String(legacy.club.foundedYear));
  const [currentSeason, setCurrentSeason] = useState(String(legacy.club.currentSeason));
  const [heroTitle, setHeroTitle] = useState(legacy.club.heroTitle);
  const [introText, setIntroText] = useState(legacy.club.introText);
  const [courtLocation, setCourtLocation] = useState(legacy.club.courtLocation);
  const [tagline, setTagline] = useState(legacy.club.tagline);
  const [newPassword, setNewPassword] = useState('');

  // New Memory form
  const [memYear, setMemYear] = useState('2026');
  const [memSeason, setMemSeason] = useState(String(legacy.club.currentSeason));
  const [memDate, setMemDate] = useState(() => (lang === 'en' ? 'December 2026' : 'ডিসেম্বর ২০২৬'));
  const [memTitle, setMemTitle] = useState('');
  const [memSummary, setMemSummary] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memHighlight, setMemHighlight] = useState('');
  const [memImage, setMemImage] = useState<MemoryImageKey>('hero');

  // New Player form
  const [plrName, setPlrName] = useState('');
  const [plrRole, setPlrRole] = useState(() => (lang === 'en' ? 'All-rounder' : 'অলরাউন্ডার'));
  const [plrJoined, setPlrJoined] = useState(String(legacy.club.currentSeason));
  const [plrTitles, setPlrTitles] = useState('0');
  const [plrRunners, setPlrRunners] = useState('0');
  const [plrShot, setPlrShot] = useState(() => (lang === 'en' ? 'Smash' : 'স্ম্যাশ'));
  const [plrBio, setPlrBio] = useState('');

  // New Tournament Archive form
  const [tName, setTName] = useState('');
  const [tYear, setTYear] = useState('2026');
  const [tSeason, setTSeason] = useState(String(legacy.club.currentSeason));
  const [tDateRange, setTDateRange] = useState('');
  const [tChamp, setTChamp] = useState('');
  const [tRunner, setTRunner] = useState('');
  const [tFinalScore, setTFinalScore] = useState('21 – 15');
  const [tParticipants, setTParticipants] = useState('');
  const [tNotes, setTNotes] = useState('');
  const [tImage, setTImage] = useState<MemoryImageKey>('trophy');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === legacy.club.adminPassword) {
      setAuthError(null);
      onAuthenticate(true);
      setPasswordInput('');
    } else {
      setAuthError(t('পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।', 'Incorrect password. Please try again.'));
    }
  };

  if (!isAuthenticated) {
    return (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={t('অ্যাডমিন লগইন', 'Admin Login')}
      >
        <div
          className="court-panel w-full max-w-sm rounded-3xl p-6 sm:p-7 border-purple-400/45 space-y-5 animate-modal-spring"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-900/70 border border-purple-400/40 flex items-center justify-center">
                <Lock className="w-5 h-5 text-purple-200" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Hidden Admin Panel</h3>
                <p className="text-xs text-purple-300/75">
                  {t('Court Legacy মক অ্যাডমিন লগইন', 'Court Legacy Demo Admin Login')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('বন্ধ করুন', 'Close')}
              className="p-1.5 rounded-lg text-purple-300/70 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1.5 text-xs text-purple-200">
              <span>{t('অ্যাডমিন পাসওয়ার্ড', 'Admin Password')}</span>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoFocus
                placeholder={t('পাসওয়ার্ড লিখুন...', 'Enter password...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/35 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </label>

            {authError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3 py-2 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-purple-600 hover:bg-purple-500 py-2.5 text-sm font-semibold text-white cursor-pointer min-h-[44px]"
            >
              {t('প্রবেশ করুন', 'Sign In')}
            </button>

            <p className="text-[11px] text-purple-300/60 text-center">
              {t('ডেমো মক পাসওয়ার্ড:', 'Demo password:')}{' '}
              <span className="font-mono-tabular text-purple-200">legacy2026</span>
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Court Legacy Admin Panel"
    >
      <div
        className="court-panel w-full max-w-4xl max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden border-purple-400/45 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-purple-500/20 bg-[#0C0716] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldCheck className="w-6 h-6 text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-white truncate">Court Legacy — Admin Panel</h3>
              <p className="text-xs text-purple-300/75 truncate">
                {t(
                  'মক অ্যাডমিন মোড · পরিবর্তনগুলো সরাসরি লোকাল স্টোরেজে সংরক্ষিত হয়',
                  'Demo admin mode · Changes are saved locally in browser storage'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAuthenticate(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 px-3 py-1.5 text-xs text-purple-200 hover:bg-purple-500/15 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t('লগআউট', 'Log Out')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('বন্ধ করুন', 'Close')}
              className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 border-b border-purple-500/15 bg-[#0A0614] overflow-x-auto shrink-0">
          {([
            ['club', t('ক্লাব তথ্য', 'Club Info'), Settings],
            ['memories', t('স্মৃতি / ব্লগ', 'Memories'), BookOpen],
            ['players', t('খেলোয়াড়', 'Players'), Users],
            ['tournaments', t('টুর্নামেন্ট আর্কাইভ', 'Archive'), Trophy],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === id ? 'bg-purple-600 text-white' : 'text-purple-200/75 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {toast && (
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-2.5 text-xs font-medium text-emerald-200">
              {toast}
            </div>
          )}

          {/* TAB 1: CLUB INFO & PASSWORD */}
          {tab === 'club' && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                onUpdateClub({
                  brandName: brandName.trim() || 'Court Legacy',
                  foundedYear: Number(foundedYear) || 2022,
                  currentSeason: Number(currentSeason) || 5,
                  heroTitle: heroTitle.trim(),
                  introText: introText.trim(),
                  courtLocation: courtLocation.trim(),
                  tagline: tagline.trim(),
                  ...(newPassword.trim().length >= 4 ? { adminPassword: newPassword.trim() } : {}),
                });
                setNewPassword('');
                showNotice(t('ক্লাবের তথ্য সংরক্ষিত হয়েছে।', 'Club information saved.'));
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs text-purple-200">
                  <span>{t('ব্র্যান্ড নাম', 'Brand Name')}</span>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-purple-200">
                  <span>{t('শুরুর বছর', 'Founded Year')}</span>
                  <input
                    type="number"
                    value={foundedYear}
                    onChange={(e) => setFoundedYear(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                </label>
                <label className="space-y-1 text-xs text-purple-200">
                  <span>{t('বর্তমান সিজন', 'Current Season')}</span>
                  <input
                    type="number"
                    value={currentSeason}
                    onChange={(e) => setCurrentSeason(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs text-purple-200">
                <span>{t('হোমপেজ শিরোনাম', 'Homepage Title')}</span>
                <input
                  type="text"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block space-y-1 text-xs text-purple-200">
                <span>{t('পরিচিতি / গল্প', 'About / Story')}</span>
                <textarea
                  rows={3}
                  value={introText}
                  onChange={(e) => setIntroText(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white resize-none"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs text-purple-200">
                  <span>{t('কোর্টের স্থান', 'Court Location')}</span>
                  <input
                    type="text"
                    value={courtLocation}
                    onChange={(e) => setCourtLocation(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-purple-200">
                  <span>{t('ট্যাগলাইন', 'Tagline')}</span>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs text-purple-200 pt-2 border-t border-purple-500/15">
                <span>
                  {t(
                    'নতুন মক অ্যাডমিন পাসওয়ার্ড (বদলাতে চাইলে কমপক্ষে ৪ অক্ষর)',
                    'New Demo Admin Password (min 4 characters to change)'
                  )}
                </span>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('ফাঁকা রাখলে আগেরটাই থাকবে', 'Leave blank to keep current')}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetMock();
                    showNotice(t('মক ডেটা রিসেট হয়েছে।', 'Demo data reset.'));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/30 text-xs text-rose-200 hover:bg-rose-500/15 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('মক ডেটা রিসেট', 'Reset Demo Data')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
                >
                  {t('তথ্য সেভ করুন', 'Save Changes')}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: MEMORIES / BLOG POSTS */}
          {tab === 'memories' && (
            <div className="space-y-6">
              <form
                className="rounded-2xl bg-[#0B0714] border border-purple-500/25 p-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!memTitle.trim() || !memSummary.trim()) return;
                  onAddMemory({
                    year: Number(memYear) || 2026,
                    season: Number(memSeason) || legacy.club.currentSeason,
                    dateLabel: memDate.trim() || '2026',
                    title: memTitle.trim(),
                    summary: memSummary.trim(),
                    story: memStory.trim() || memSummary.trim(),
                    highlight: memHighlight.trim() || t('Court Legacy স্মৃতি', 'Court Legacy Memory'),
                    imageKey: memImage,
                  });
                  setMemTitle('');
                  setMemSummary('');
                  setMemStory('');
                  setMemHighlight('');
                  showNotice(t('নতুন স্মৃতি/ব্লগ পোস্ট যুক্ত হয়েছে!', 'New story published!'));
                }}
              >
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-purple-300" />
                  {t('নতুন স্মৃতি / ব্লগ পোস্ট লিখুন', 'Write a New Story / Post')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="number"
                    value={memYear}
                    onChange={(e) => setMemYear(e.target.value)}
                    placeholder={t('বছর', 'Year')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={memSeason}
                    onChange={(e) => setMemSeason(e.target.value)}
                    placeholder={t('সিজন', 'Season')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={memDate}
                    onChange={(e) => setMemDate(e.target.value)}
                    placeholder={t('তারিখ লেবেল', 'Date label')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={memImage}
                    onChange={(e) => setMemImage(e.target.value as MemoryImageKey)}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  >
                    {(Object.keys(LEGACY_IMAGE_LABELS) as MemoryImageKey[]).map((k) => (
                      <option key={k} value={k}>
                        {LEGACY_IMAGE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={memTitle}
                  onChange={(e) => setMemTitle(e.target.value)}
                  required
                  placeholder={t('পোস্টের শিরোনাম *', 'Post title *')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={memSummary}
                  onChange={(e) => setMemSummary(e.target.value)}
                  required
                  placeholder={t('সংক্ষিপ্ত বিবরণ (কার্ডে দেখাবে) *', 'Short summary (shown on card) *')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
                <textarea
                  rows={3}
                  value={memStory}
                  onChange={(e) => setMemStory(e.target.value)}
                  placeholder={t('পুরো গল্প লিখুন...', 'Write the full story...')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white resize-none"
                />
                <div className="flex flex-wrap gap-3 justify-between items-center">
                  <input
                    type="text"
                    value={memHighlight}
                    onChange={(e) => setMemHighlight(e.target.value)}
                    placeholder={t('হাইলাইট (যেমন: ফাইনাল ২৩–২১)', 'Highlight (e.g. Final 23–21)')}
                    className="flex-1 min-w-[200px] rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
                  >
                    {t('পোস্ট প্রকাশ করুন', 'Publish Post')}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-purple-500/15">
                {legacy.memories.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{m.title}</div>
                      <div className="text-xs text-purple-300/70">
                        {m.year} · {t('সিজন', 'Season')} {m.season} · {m.dateLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(m.id)}
                      className="p-2 rounded-lg text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PLAYERS */}
          {tab === 'players' && (
            <div className="space-y-6">
              <form
                className="rounded-2xl bg-[#0B0714] border border-purple-500/25 p-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!plrName.trim()) return;
                  const joined = Math.max(1, Number(plrJoined) || 1);
                  const current = Math.max(joined, legacy.club.currentSeason);
                  const played: number[] = [];
                  for (let s = joined; s <= current; s++) played.push(s);
                  onAddPlayer({
                    name: plrName.trim(),
                    role: plrRole.trim() || t('প্লেয়ার', 'Player'),
                    joinedSeason: joined,
                    seasonsPlayed: played,
                    titles: Number(plrTitles) || 0,
                    runnersUp: Number(plrRunners) || 0,
                    favoriteShot: plrShot.trim() || t('স্ম্যাশ', 'Smash'),
                    bio: plrBio.trim() || t('Court Legacy-এর নিয়মিত খেলোয়াড়।', 'Regular Court Legacy player.'),
                  });
                  setPlrName('');
                  setPlrBio('');
                  showNotice(t('নতুন খেলোয়াড় যুক্ত হয়েছে!', 'New player added!'));
                }}
              >
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-purple-300" />
                  {t('নতুন খেলোয়াড় যোগ করুন', 'Add New Player')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={plrName}
                    onChange={(e) => setPlrName(e.target.value)}
                    required
                    placeholder={t('খেলোয়াড়ের নাম *', 'Player name *')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={plrRole}
                    onChange={(e) => setPlrRole(e.target.value)}
                    placeholder={t('ভূমিকা (যেমন: ক্যাপ্টেন)', 'Role (e.g. Captain)')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={plrShot}
                    onChange={(e) => setPlrShot(e.target.value)}
                    placeholder={t('পছন্দের শট', 'Favorite shot')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="number"
                    value={plrJoined}
                    onChange={(e) => setPlrJoined(e.target.value)}
                    placeholder={t('যোগদানের সিজন', 'Joined season')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={plrTitles}
                    onChange={(e) => setPlrTitles(e.target.value)}
                    placeholder={t('শিরোপা', 'Titles')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={plrRunners}
                    onChange={(e) => setPlrRunners(e.target.value)}
                    placeholder={t('রানার্স আপ', 'Runner-up')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                </div>
                <textarea
                  rows={2}
                  value={plrBio}
                  onChange={(e) => setPlrBio(e.target.value)}
                  placeholder={t('সংক্ষিপ্ত পরিচিতি...', 'Short bio...')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
                  >
                    {t('খেলোয়াড় যুক্ত করুন', 'Add Player')}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-purple-500/15">
                {legacy.players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{p.name}</div>
                      <div className="text-xs text-purple-300/70">
                        {p.role} · {t('শিরোপা', 'Titles')} {p.titles} · {t('সিজন', 'Season')} {p.joinedSeason}+
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePlayer(p.id)}
                      className="p-2 rounded-lg text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PAST TOURNAMENTS ARCHIVE */}
          {tab === 'tournaments' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-purple-900/25 border border-purple-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">
                    {t('চলমান টুর্নামেন্ট আর্কাইভ করুন', 'Archive Live Tournament')}
                  </div>
                  <div className="text-xs text-purple-200/75 mt-0.5">
                    {t(
                      'টুর্নামেন্ট ট্যাবের বর্তমান দল, পয়েন্ট টেবিল ও চ্যাম্পিয়ন তথ্য সরাসরি হোমপেজের আর্কাইভে যোগ করুন।',
                      'Save current teams, standings, and champion info directly to the club archive.'
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const msg = onArchiveLiveTournament();
                    showNotice(msg);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-300/45 px-4 py-2 text-xs sm:text-sm font-semibold text-amber-200 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Archive className="w-4 h-4" />
                  {t('এখনই স্ন্যাপশট সেভ', 'Save Snapshot Now')}
                </button>
              </div>

              <form
                className="rounded-2xl bg-[#0B0714] border border-purple-500/25 p-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tName.trim() || !tChamp.trim()) return;
                  onAddTournament({
                    name: tName.trim(),
                    year: Number(tYear) || 2026,
                    season: Number(tSeason) || legacy.club.currentSeason,
                    dateRange: tDateRange.trim() || '2026',
                    champion: tChamp.trim(),
                    runnerUp: tRunner.trim() || t('অনির্ধারিত', 'TBD'),
                    finalScore: tFinalScore.trim() || '21 – 15',
                    participants: tParticipants
                      .split(/[,،\n]+/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                    notes: tNotes.trim(),
                    imageKey: tImage,
                    table: [],
                  });
                  setTName('');
                  setTChamp('');
                  setTRunner('');
                  setTParticipants('');
                  setTNotes('');
                  showNotice(t('নতুন টুর্নামেন্ট আর্কাইভে যুক্ত হয়েছে!', 'Tournament added to archive!'));
                }}
              >
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-purple-300" />
                  {t('ম্যানুয়ালি বিগত টুর্নামেন্ট যোগ করুন', 'Manually Add Past Tournament')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    required
                    placeholder={t('টুর্নামেন্টের নাম *', 'Tournament name *')}
                    className="sm:col-span-2 rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={tImage}
                    onChange={(e) => setTImage(e.target.value as MemoryImageKey)}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  >
                    {(Object.keys(LEGACY_IMAGE_LABELS) as MemoryImageKey[]).map((k) => (
                      <option key={k} value={k}>
                        {LEGACY_IMAGE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={tYear}
                    onChange={(e) => setTYear(e.target.value)}
                    placeholder={t('বছর', 'Year')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={tSeason}
                    onChange={(e) => setTSeason(e.target.value)}
                    placeholder={t('সিজন', 'Season')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={tDateRange}
                    onChange={(e) => setTDateRange(e.target.value)}
                    placeholder={t('তারিখ (যেমন: ২৭–৩০ ডিসেম্বর)', 'Date range (e.g. Dec 27–30)')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={tChamp}
                    onChange={(e) => setTChamp(e.target.value)}
                    required
                    placeholder={t('বিজয়ী (Champion) *', 'Champion *')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={tRunner}
                    onChange={(e) => setTRunner(e.target.value)}
                    placeholder={t('রানার্স আপ', 'Runner-up')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={tFinalScore}
                    onChange={(e) => setTFinalScore(e.target.value)}
                    placeholder={t('ফাইনাল স্কোর (21 – 16)', 'Final score (21 – 16)')}
                    className="rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white font-mono-tabular"
                  />
                </div>
                <input
                  type="text"
                  value={tParticipants}
                  onChange={(e) => setTParticipants(e.target.value)}
                  placeholder={t('অংশগ্রহণকারী (কমা দিয়ে লিখুন: আব্দুল হাই, নাবিল, রাফি...)', 'Participants (comma-separated)')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={tNotes}
                  onChange={(e) => setTNotes(e.target.value)}
                  placeholder={t('সংক্ষিপ্ত মন্তব্য...', 'Short notes...')}
                  className="w-full rounded-xl bg-[#130C22] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
                  >
                    {t('আর্কাইভে যোগ করুন', 'Add to Archive')}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-purple-500/15">
                {legacy.tournaments.map((tr) => (
                  <div key={tr.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{tr.name}</div>
                      <div className="text-xs text-purple-300/70">
                        {t('সিজন', 'Season')} {tr.season} ({tr.year}) · {t('বিজয়ী:', 'Champion:')} {tr.champion}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTournament(tr.id)}
                      className="p-2 rounded-lg text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
