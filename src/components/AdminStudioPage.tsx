import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  CloudUpload,
  Crown,
  Edit3,
  History,
  Image as ImageIcon,
  Medal,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  ACHIEVEMENT_BADGES,
  getPlayerEarnedBadges,
  getPlayerSeasonEmblems,
  SEASON_EMBLEMS,
  TIER_META,
} from '../data/badges';
import { LEGACY_IMAGE_LABELS, LEGACY_IMAGES } from '../data/legacyMock';
import { isValidImageUrl } from '../firebase';
import { isSyntheticPhoneEmail } from '../hooks/useFirebaseAuth';
import type {
  ArchivedTournament,
  ImageTransform,
  LegacyClubInfo,
  LegacyMemory,
  LegacyPlayer,
  LegacyState,
  MemoryImageKey,
  PlayerAccount,
  PlayerFilterCategory,
  PlayerGeneration,
  PlayerStatusMode,
} from '../types/legacy';
import {
  DEFAULT_IMAGE_TRANSFORM,
  getImageTransformStyle,
  normalizeImageTransform,
} from '../utils/imageTransform';
import {
  countPlayersByCategory,
  matchesPlayerCategory,
  normalizePlayerGeneration,
  normalizePlayerStatusMode,
  resolvePlayerStatus,
} from '../utils/playerCategory';
import { formatPlayerIdCode } from '../utils/playerIdentity';
import { AvatarImage } from './AvatarImage';
import { AchievementBadgeChip, SeasonEmblemBar } from './BadgeEmblem';
import { ImagePositionEditor } from './ImagePositionEditor';

type AdminTab = 'approvals' | 'posts' | 'players' | 'badges' | 'history' | 'club';

interface AdminStudioPageProps {
  isAdmin: boolean;
  legacy: LegacyState;
  hasRemoteData: boolean;
  remoteCounts: { memories: number; players: number; tournaments: number };
  syncing: boolean;
  isRemoteLive: boolean;
  playerAccounts: PlayerAccount[];
  pendingCount: number;
  onOpenAuth: () => void;
  onApprovePlayer: (uid: string) => Promise<{ ok: boolean; error?: string }>;
  onRejectPlayer: (uid: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: (uid: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdateClub: (patch: Partial<LegacyClubInfo>) => Promise<{ ok: boolean; error?: string }>;
  onAddMemory: (input: Omit<LegacyMemory, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMemory: (id: string, patch: Partial<LegacyMemory>) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMemory: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAddPlayer: (input: Omit<LegacyPlayer, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePlayer: (id: string, patch: Partial<LegacyPlayer>) => Promise<{ ok: boolean; error?: string }>;
  onDeletePlayer: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAddTournament: (input: Omit<ArchivedTournament, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateTournament: (id: string, patch: Partial<ArchivedTournament>) => Promise<{ ok: boolean; error?: string }>;
  onDeleteTournament: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onArchiveLiveTournament: () => Promise<string>;
  onPublishSeed: () => Promise<{ ok: boolean; error?: string }>;
  onPublishLiveTournament: () => Promise<void>;
}

const IMAGE_KEY_OPTIONS: MemoryImageKey[] = ['hero', 'smash', 'trophy'];

export const AdminStudioPage: React.FC<AdminStudioPageProps> = ({
  isAdmin,
  legacy,
  hasRemoteData,
  remoteCounts,
  syncing,
  isRemoteLive,
  playerAccounts,
  pendingCount,
  onOpenAuth,
  onApprovePlayer,
  onRejectPlayer,
  onDeleteAccount,
  onUpdateClub,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onAddTournament,
  onUpdateTournament,
  onDeleteTournament,
  onArchiveLiveTournament,
  onPublishSeed,
  onPublishLiveTournament,
}) => {
  const { lang, t, num } = useLanguage();
  const [tab, setTab] = useState<AdminTab>('posts');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [badgeTargetPlayerId, setBadgeTargetPlayerId] = useState<string | null>(null);
  const [badgePlayerSearch, setBadgePlayerSearch] = useState('');
  const [badgeBusyKey, setBadgeBusyKey] = useState<string | null>(null);

  // Post form state (create or edit)
  const [editingMemId, setEditingMemId] = useState<string | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mYear, setMYear] = useState(String(new Date().getFullYear()));
  const [mSeason, setMSeason] = useState(String(legacy.club.currentSeason));
  const [mDateLabel, setMDateLabel] = useState('');
  const [mHighlight, setMHighlight] = useState('');
  const [mSummary, setMSummary] = useState('');
  const [mStory, setMStory] = useState('');
  const [mImageKey, setMImageKey] = useState<MemoryImageKey>('hero');
  const [mImageUrl, setMImageUrl] = useState('');
  const [mImageTransform, setMImageTransform] = useState<ImageTransform>({ ...DEFAULT_IMAGE_TRANSFORM });

  // Player form state (create or edit)
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pRole, setPRole] = useState('');
  const [pJoined, setPJoined] = useState(String(legacy.club.currentSeason));
  const [pSeasons, setPSeasons] = useState(String(legacy.club.currentSeason));
  const [pTitles, setPTitles] = useState('0');
  const [pRunnersUp, setPRunnersUp] = useState('0');
  const [pShot, setPShot] = useState('');
  const [pBio, setPBio] = useState('');
  const [pPhotoUrl, setPPhotoUrl] = useState('');
  const [pPhotoTransform, setPPhotoTransform] = useState<ImageTransform>({ ...DEFAULT_IMAGE_TRANSFORM });
  const [pBadges, setPBadges] = useState<string[]>([]);
  const [pGeneration, setPGeneration] = useState<PlayerGeneration>('none');
  const [pStatusMode, setPStatusMode] = useState<PlayerStatusMode>('auto');
  const [playerListFilter, setPlayerListFilter] = useState<PlayerFilterCategory>('all');
  const [categoryBusyId, setCategoryBusyId] = useState<string | null>(null);

  // Tournament history form state (create or edit)
  const [editingTourId, setEditingTourId] = useState<string | null>(null);
  const [tName, setTName] = useState('');
  const [tYear, setTYear] = useState(String(new Date().getFullYear()));
  const [tSeason, setTSeason] = useState(String(legacy.club.currentSeason));
  const [tDateRange, setTDateRange] = useState('');
  const [tChampion, setTChampion] = useState('');
  const [tRunnerUp, setTRunnerUp] = useState('');
  const [tFinalScore, setTFinalScore] = useState('');
  const [tParticipants, setTParticipants] = useState('');
  const [tNotes, setTNotes] = useState('');
  const [tImageKey, setTImageKey] = useState<MemoryImageKey>('trophy');
  const [tImageUrl, setTImageUrl] = useState('');
  const [tImageTransform, setTImageTransform] = useState<ImageTransform>({ ...DEFAULT_IMAGE_TRANSFORM });
  const [tChampionPhotoUrl, setTChampionPhotoUrl] = useState('');
  const [tChampionPhotoTransform, setTChampionPhotoTransform] = useState<ImageTransform>({ ...DEFAULT_IMAGE_TRANSFORM });
  const [tRunnerUpPhotoUrl, setTRunnerUpPhotoUrl] = useState('');
  const [tRunnerUpPhotoTransform, setTRunnerUpPhotoTransform] = useState<ImageTransform>({ ...DEFAULT_IMAGE_TRANSFORM });
  const [tMvpPlayerId, setTMvpPlayerId] = useState('');
  const [tMvpName, setTMvpName] = useState('');
  const [tTeamCarryPlayerId, setTTeamCarryPlayerId] = useState('');
  const [tTeamCarryName, setTTeamCarryName] = useState('');
  const [tThirdPlaceStatus, setTThirdPlaceStatus] = useState<'none' | 'played' | 'cancelled'>('none');
  const [tThirdPlaceWinner, setTThirdPlaceWinner] = useState('');
  const [tThirdPlaceScore, setTThirdPlaceScore] = useState('');

  // Club settings form state
  const [clubDraft, setClubDraft] = useState<LegacyClubInfo>(legacy.club);

  useEffect(() => {
    setClubDraft(legacy.club);
  }, [legacy.club]);

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="court-panel rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-purple-300" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {t('অ্যাডমিন অ্যাক্সেস প্রয়োজন', 'Admin Access Required')}
          </h1>
          <p className="text-sm text-purple-200/80 leading-relaxed">
            {t(
              'পোস্ট, খেলোয়াড়, টুর্নামেন্ট হিস্টরি ও প্লেয়ার অ্যাপ্রুভাল শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে পরিচালনা করা যাবে।',
              'Posts, players, tournament history, and player approvals can only be managed by the authorized admin account.'
            )}
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-6 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            {t('অ্যাডমিন সাইন-ইন করুন', 'Admin Sign In')}
          </button>
        </div>
      </div>
    );
  }

  const resetPostForm = () => {
    setEditingMemId(null);
    setMTitle('');
    setMYear(String(new Date().getFullYear()));
    setMSeason(String(legacy.club.currentSeason));
    setMDateLabel('');
    setMHighlight('');
    setMSummary('');
    setMStory('');
    setMImageKey('hero');
    setMImageUrl('');
    setMImageTransform({ ...DEFAULT_IMAGE_TRANSFORM });
  };

  const startEditMemory = (mem: LegacyMemory) => {
    setEditingMemId(mem.id);
    setMTitle(mem.title);
    setMYear(String(mem.year));
    setMSeason(String(mem.season));
    setMDateLabel(mem.dateLabel);
    setMHighlight(mem.highlight);
    setMSummary(mem.summary);
    setMStory(mem.story);
    setMImageKey(mem.imageKey);
    setMImageUrl(mem.imageUrl || '');
    setMImageTransform(normalizeImageTransform(mem.imageTransform));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    if (mImageUrl.trim() && !isValidImageUrl(mImageUrl)) {
      notify(
        false,
        t(
          'ছবির লিংকটি https:// বা http:// দিয়ে শুরু হতে হবে।',
          'Image URL must start with https:// or http://.'
        )
      );
      return;
    }
    const payload = {
      title: mTitle.trim(),
      year: Number(mYear) || new Date().getFullYear(),
      season: Number(mSeason) || legacy.club.currentSeason,
      dateLabel: mDateLabel.trim() || `${mYear}`,
      highlight: mHighlight.trim() || t(`সিজন ${mSeason}`, `Season ${mSeason}`),
      summary: mSummary.trim() || mStory.trim().slice(0, 140),
      story: mStory.trim() || mSummary.trim(),
      imageKey: mImageKey,
      imageUrl: mImageUrl.trim(),
      imageTransform: normalizeImageTransform(mImageTransform),
    };

    const res = editingMemId
      ? await onUpdateMemory(editingMemId, payload)
      : await onAddMemory(payload);

    if (res.ok) {
      notify(
        true,
        editingMemId
          ? t('পোস্ট আপডেট হয়েছে।', 'Post updated.')
          : t('নতুন পোস্ট প্রকাশিত হয়েছে!', 'New post published!')
      );
      resetPostForm();
    } else {
      notify(false, res.error || t('পোস্ট সেভ করা যায়নি।', 'Could not save post.'));
    }
  };

  const resetPlayerForm = () => {
    setEditingPlayerId(null);
    setPName('');
    setPRole('');
    setPJoined(String(legacy.club.currentSeason));
    setPSeasons(String(legacy.club.currentSeason));
    setPTitles('0');
    setPRunnersUp('0');
    setPShot('');
    setPBio('');
    setPPhotoUrl('');
    setPPhotoTransform({ ...DEFAULT_IMAGE_TRANSFORM });
    setPBadges([]);
    setPGeneration('none');
    setPStatusMode('auto');
  };

  const startEditPlayer = (pl: LegacyPlayer) => {
    setEditingPlayerId(pl.id);
    setPName(pl.name);
    setPRole(pl.role);
    setPJoined(String(pl.joinedSeason));
    setPSeasons(pl.seasonsPlayed.join(', '));
    setPTitles(String(pl.titles));
    setPRunnersUp(String(pl.runnersUp));
    setPShot(pl.favoriteShot);
    setPBio(pl.bio);
    setPPhotoUrl(pl.photoUrl || '');
    setPPhotoTransform(normalizeImageTransform(pl.photoTransform));
    setPBadges(Array.isArray(pl.badges) ? [...pl.badges] : []);
    setPGeneration(normalizePlayerGeneration(pl.generation));
    setPStatusMode(normalizePlayerStatusMode(pl.playerStatus));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const togglePlayerBadge = (badgeId: string) => {
    setPBadges((prev) =>
      prev.includes(badgeId) ? prev.filter((id) => id !== badgeId) : [...prev, badgeId]
    );
  };

  const selectedBadgePlayer =
    legacy.players.find((p) => p.id === badgeTargetPlayerId) ?? legacy.players[0] ?? null;

  const filteredBadgePlayers = legacy.players.filter((p) => {
    const q = badgePlayerSearch.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
  });

  const handleToggleAssignedBadge = async (player: LegacyPlayer, badgeId: string) => {
    const key = `${player.id}:b:${badgeId}`;
    if (badgeBusyKey) return;
    setBadgeBusyKey(key);
    const current = Array.isArray(player.badges) ? player.badges : [];
    const has = current.includes(badgeId);
    const next = has ? current.filter((id) => id !== badgeId) : [...current, badgeId];
    const badgeDef = ACHIEVEMENT_BADGES.find((b) => b.id === badgeId);
    const badgeName = badgeDef ? (lang === 'en' ? badgeDef.titleEn : badgeDef.titleBn) : badgeId;
    const res = await onUpdatePlayer(player.id, { badges: next });
    setBadgeBusyKey(null);
    if (res.ok) {
      notify(
        true,
        has
          ? t(`${player.name} থেকে "${badgeName}" সরানো হয়েছে।`, `Removed "${badgeName}" from ${player.name}.`)
          : t(`${player.name}-কে "${badgeName}" প্রদান করা হয়েছে!`, `Awarded "${badgeName}" to ${player.name}!`)
      );
    } else {
      notify(false, res.error || t('ব্যাচ আপডেট করা যায়নি।', 'Failed to update badge.'));
    }
  };

  const handleToggleAssignedSeason = async (player: LegacyPlayer, seasonNum: number) => {
    const key = `${player.id}:s:${seasonNum}`;
    if (badgeBusyKey) return;
    const current = Array.from(new Set(player.seasonsPlayed)).sort((a, b) => a - b);
    const has = current.includes(seasonNum);
    if (has && current.length <= 1) {
      notify(false, t('অন্তত ১টি সিজন এমব্লেম রাখতে হবে।', 'A player must keep at least 1 season emblem.'));
      return;
    }
    setBadgeBusyKey(key);
    const next = has
      ? current.filter((s) => s !== seasonNum)
      : [...current, seasonNum].sort((a, b) => a - b);
    const res = await onUpdatePlayer(player.id, { seasonsPlayed: next });
    setBadgeBusyKey(null);
    if (res.ok) {
      notify(
        true,
        has
          ? t(`${player.name} থেকে সিজন S${num(seasonNum)} সরানো হয়েছে।`, `Removed Season S${seasonNum} from ${player.name}.`)
          : t(`${player.name}-কে সিজন S${num(seasonNum)} এমব্লেম দেওয়া হয়েছে!`, `Awarded Season S${seasonNum} emblem to ${player.name}!`)
      );
    } else {
      notify(false, res.error || t('সিজন আপডেট করা যায়নি।', 'Failed to update season.'));
    }
  };

  const handleClearManualBadges = async (player: LegacyPlayer) => {
    if (badgeBusyKey) return;
    setBadgeBusyKey(`${player.id}:clear`);
    const res = await onUpdatePlayer(player.id, { badges: [] });
    setBadgeBusyKey(null);
    notify(
      res.ok,
      res.ok
        ? t(`${player.name}-এর ম্যানুয়াল ব্যাচগুলো পরিষ্কার করা হয়েছে।`, `Cleared manual badges for ${player.name}.`)
        : res.error || t('পরিবর্তন ব্যর্থ হয়েছে।', 'Update failed.')
    );
  };

  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    if (pPhotoUrl.trim() && !isValidImageUrl(pPhotoUrl)) {
      notify(
        false,
        t(
          'খেলোয়াড়ের ছবির লিংকটি https:// বা http:// দিয়ে শুরু হতে হবে।',
          'Player photo URL must start with https:// or http://.'
        )
      );
      return;
    }
    const seasonsArr = pSeasons
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n >= 1);
    const payload = {
      name: pName.trim(),
      role: pRole.trim() || t('খেলোয়াড়', 'Player'),
      joinedSeason: Number(pJoined) || 1,
      seasonsPlayed: seasonsArr.length > 0 ? seasonsArr : [Number(pJoined) || 1],
      titles: Math.max(0, Number(pTitles) || 0),
      runnersUp: Math.max(0, Number(pRunnersUp) || 0),
      favoriteShot: pShot.trim() || t('অলরাউন্ড', 'All-Round'),
      bio: pBio.trim() || t('Court Legacy ক্লাবের নিয়মিত খেলোয়াড়।', 'Regular player at Court Legacy club.'),
      photoUrl: pPhotoUrl.trim(),
      photoTransform: normalizeImageTransform(pPhotoTransform),
      badges: pBadges,
      generation: pGeneration,
      playerStatus: pStatusMode,
    };

    const res = editingPlayerId
      ? await onUpdatePlayer(editingPlayerId, payload)
      : await onAddPlayer(payload);

    if (res.ok) {
      notify(
        true,
        editingPlayerId
          ? t('খেলোয়াড়ের তথ্য আপডেট হয়েছে।', 'Player profile updated.')
          : t('নতুন খেলোয়াড় যুক্ত হয়েছে!', 'New player added!')
      );
      resetPlayerForm();
    } else {
      notify(false, res.error || t('খেলোয়াড় সেভ করা যায়নি।', 'Could not save player.'));
    }
  };

  const resetTourForm = () => {
    setEditingTourId(null);
    setTName('');
    setTYear(String(new Date().getFullYear()));
    setTSeason(String(legacy.club.currentSeason));
    setTDateRange('');
    setTChampion('');
    setTRunnerUp('');
    setTFinalScore('');
    setTParticipants('');
    setTNotes('');
    setTImageKey('trophy');
    setTImageUrl('');
    setTImageTransform({ ...DEFAULT_IMAGE_TRANSFORM });
    setTChampionPhotoUrl('');
    setTChampionPhotoTransform({ ...DEFAULT_IMAGE_TRANSFORM });
    setTRunnerUpPhotoUrl('');
    setTRunnerUpPhotoTransform({ ...DEFAULT_IMAGE_TRANSFORM });
    setTMvpPlayerId('');
    setTMvpName('');
    setTTeamCarryPlayerId('');
    setTTeamCarryName('');
    setTThirdPlaceStatus('none');
    setTThirdPlaceWinner('');
    setTThirdPlaceScore('');
  };

  const startEditTour = (tour: ArchivedTournament) => {
    setEditingTourId(tour.id);
    setTName(tour.name);
    setTYear(String(tour.year));
    setTSeason(String(tour.season));
    setTDateRange(tour.dateRange);
    setTChampion(tour.champion);
    setTRunnerUp(tour.runnerUp);
    setTFinalScore(tour.finalScore);
    setTParticipants(tour.participants.join(', '));
    setTNotes(tour.notes);
    setTImageKey(tour.imageKey);
    setTImageUrl(tour.imageUrl || '');
    setTImageTransform(normalizeImageTransform(tour.imageTransform));
    setTChampionPhotoUrl(tour.championPhotoUrl || '');
    setTChampionPhotoTransform(normalizeImageTransform(tour.championPhotoTransform));
    setTRunnerUpPhotoUrl(tour.runnerUpPhotoUrl || '');
    setTRunnerUpPhotoTransform(normalizeImageTransform(tour.runnerUpPhotoTransform));
    setTMvpPlayerId(tour.mvpPlayerId || '');
    setTMvpName(tour.mvpName || '');
    setTTeamCarryPlayerId(tour.teamCarryPlayerId || '');
    setTTeamCarryName(tour.teamCarryName || '');
    setTThirdPlaceStatus(
      tour.thirdPlaceStatus === 'played' || tour.thirdPlaceStatus === 'cancelled'
        ? tour.thirdPlaceStatus
        : tour.hasThirdPlace
        ? 'played'
        : 'none'
    );
    setTThirdPlaceWinner(tour.thirdPlaceWinner || '');
    setTThirdPlaceScore(tour.thirdPlaceScore || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveTour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) return;
    if (
      (tImageUrl.trim() && !isValidImageUrl(tImageUrl)) ||
      (tChampionPhotoUrl.trim() && !isValidImageUrl(tChampionPhotoUrl)) ||
      (tRunnerUpPhotoUrl.trim() && !isValidImageUrl(tRunnerUpPhotoUrl))
    ) {
      notify(
        false,
        t(
          'সব ছবির লিংক https:// বা http:// দিয়ে শুরু হতে হবে।',
          'All image URLs must start with https:// or http://.'
        )
      );
      return;
    }
    const existingTour = editingTourId
      ? legacy.tournaments.find((tour) => tour.id === editingTourId)
      : undefined;

    const mvpPlayer = tMvpPlayerId ? legacy.players.find((p) => p.id === tMvpPlayerId) : undefined;
    const carryPlayer = tTeamCarryPlayerId
      ? legacy.players.find((p) => p.id === tTeamCarryPlayerId)
      : undefined;

    const payload = {
      name: tName.trim(),
      year: Number(tYear) || new Date().getFullYear(),
      season: Number(tSeason) || legacy.club.currentSeason,
      dateRange: tDateRange.trim() || `${tYear}`,
      champion: tChampion.trim() || t('অনির্ধারিত', 'TBD'),
      runnerUp: tRunnerUp.trim() || t('অনির্ধারিত', 'TBD'),
      finalScore: tFinalScore.trim() || '-',
      participants: tParticipants
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: tNotes.trim(),
      imageKey: tImageKey,
      imageUrl: tImageUrl.trim(),
      imageTransform: normalizeImageTransform(tImageTransform),
      championPhotoUrl: tChampionPhotoUrl.trim(),
      championPhotoTransform: normalizeImageTransform(tChampionPhotoTransform),
      runnerUpPhotoUrl: tRunnerUpPhotoUrl.trim(),
      runnerUpPhotoTransform: normalizeImageTransform(tRunnerUpPhotoTransform),
      mvpPlayerId: mvpPlayer ? mvpPlayer.id : '',
      mvpName: mvpPlayer ? mvpPlayer.name : tMvpName.trim(),
      teamCarryPlayerId: carryPlayer ? carryPlayer.id : '',
      teamCarryName: carryPlayer ? carryPlayer.name : tTeamCarryName.trim(),
      hasThirdPlace: tThirdPlaceStatus !== 'none',
      thirdPlaceStatus: tThirdPlaceStatus,
      thirdPlaceWinner: tThirdPlaceStatus === 'played' ? tThirdPlaceWinner.trim() : '',
      thirdPlaceScore: tThirdPlaceStatus === 'played' ? tThirdPlaceScore.trim() : '',
      table: existingTour?.table ?? [],
    };

    const res = editingTourId
      ? await onUpdateTournament(editingTourId, payload)
      : await onAddTournament(payload);

    if (res.ok) {
      notify(
        true,
        editingTourId
          ? t('টুর্নামেন্ট হিস্টরি আপডেট হয়েছে।', 'Tournament history updated.')
          : t('নতুন হিস্টরি সংরক্ষিত হয়েছে!', 'New history record saved!')
      );
      resetTourForm();
    } else {
      notify(false, res.error || t('টুর্নামেন্ট সেভ করা যায়নি।', 'Could not save tournament.'));
    }
  };

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'posts', label: t('পোস্ট ও স্মৃতি', 'Posts'), icon: BookOpen },
    { id: 'players', label: t('খেলোয়াড়', 'Players'), icon: Users },
    { id: 'badges', label: t('ব্যাচ ও টাইটেল', 'Badges & Titles'), icon: Award },
    { id: 'history', label: t('টুর্নামেন্ট হিস্টরি', 'History'), icon: History },
    { id: 'approvals', label: t('অ্যাপ্রুভাল', 'Approvals'), icon: UserCheck, badge: pendingCount > 0 ? pendingCount : undefined },
    { id: 'club', label: t('ক্লাব ও সিঙ্ক', 'Club & Sync'), icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header — Command Console */}
      <section className="admin-console-surface relative overflow-hidden rounded-3xl border border-emerald-400/40 bg-[#040B08] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_16px_44px_-18px_rgba(16,185,129,0.5)]">
        <span aria-hidden="true" className="admin-scan-bar" />
        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-2 font-mono-tabular text-[11px] font-bold tracking-wider uppercase text-cyan-300">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>COMMAND_CENTER // {t('অ্যাডমিন কনসোল', 'ADMIN_CONSOLE')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-50">
            {t('কন্টেন্ট ও প্লেয়ার ম্যানেজমেন্ট', 'Content & Player Management')}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-200/75">
            {t(
              'আপনার প্রতিটি পরিবর্তন সাথে সাথে সব দর্শক ও অনুমোদিত খেলোয়াড়ের কাছে লাইভ আপডেট হবে।',
              'Every change syncs live to all viewers and approved players.'
            )}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          {!hasRemoteData && (
            <button
              type="button"
              disabled={syncing}
              onClick={async () => {
                const res = await onPublishSeed();
                notify(
                  res.ok,
                  res.ok
                    ? t(
                        'প্রাথমিক সব ডেটা সফলভাবে Firebase-এ প্রকাশিত হয়েছে!',
                        'Initial club data synced to Firebase!'
                      )
                    : res.error || t('সিঙ্ক করা যায়নি।', 'Sync failed.')
                );
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              {syncing
                ? t('প্রকাশ হচ্ছে...', 'Publishing...')
                : t('প্রাথমিক ডেটা Firebase-এ সিঙ্ক করুন', 'Sync Initial Data to Firebase')}
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await onPublishLiveTournament();
              notify(
                true,
                t(
                  'লাইভ টুর্নামেন্ট ডেটা Firebase-এ সিঙ্ক হয়েছে!',
                  'Live tournament data synced to Firebase!'
                )
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#061410] hover:bg-emerald-950 px-4 py-2.5 text-xs sm:text-sm font-semibold text-cyan-200 cursor-pointer transition-colors"
          >
            <CloudUpload className="w-4 h-4 text-emerald-400" />
            {isRemoteLive
              ? t('লাইভ ডেটা আপডেট', 'Update Live Data')
              : t('লাইভ টুর্নামেন্ট সিঙ্ক', 'Sync Live Tournament')}
          </button>
        </div>
      </section>

      {toast && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            toast.ok
              ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#06120E] border border-emerald-500/25 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white border border-emerald-300/35'
                  : 'text-emerald-200/80 hover:text-emerald-50 hover:bg-emerald-500/12'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: POSTS & MEMORIES */}
      {tab === 'posts' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSavePost} className="xl:col-span-6 court-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingMemId
                  ? t('পোস্ট এডিট করুন', 'Edit Post')
                  : t('নতুন পোস্ট লিখুন', 'Create New Post')}
              </h2>
              {editingMemId && (
                <button
                  type="button"
                  onClick={resetPostForm}
                  className="inline-flex items-center gap-1 text-xs text-purple-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  {t('বাতিল', 'Cancel')}
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('পোস্টের শিরোনাম *', 'Post Title *')}
              </label>
              <input
                type="text"
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder={t('যেমন: সিজন ৫: স্মরণীয় ফাইনাল রাত', 'e.g. Season 5: Memorable Final Night')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('বছর', 'Year')}</label>
                <input
                  type="number"
                  value={mYear}
                  onChange={(e) => setMYear(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('সিজন', 'Season')}</label>
                <input
                  type="number"
                  value={mSeason}
                  onChange={(e) => setMSeason(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('তারিখ', 'Date')}</label>
                <input
                  type="text"
                  value={mDateLabel}
                  onChange={(e) => setMDateLabel(e.target.value)}
                  placeholder={t('ডিসেম্বর ২০২৬', 'Dec 2026')}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('কভার ছবির লিংক (Image URL)', 'Cover Image URL')}
                </label>
                <input
                  type="url"
                  value={mImageUrl}
                  onChange={(e) => setMImageUrl(e.target.value)}
                  placeholder="https://example.com/cover.jpg"
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('ডিফল্ট থিম ছবি (লিংক না দিলে)', 'Fallback Theme Image')}
                </label>
                <select
                  value={mImageKey}
                  onChange={(e) => setMImageKey(e.target.value as MemoryImageKey)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                >
                  {IMAGE_KEY_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {lang === 'en'
                        ? k === 'hero'
                          ? 'Night Court (Hero)'
                          : k === 'smash'
                          ? 'Jump Smash Action'
                          : 'Champion Trophy'
                        : LEGACY_IMAGE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(isValidImageUrl(mImageUrl) || mImageKey) && (
              <ImagePositionEditor
                src={isValidImageUrl(mImageUrl) ? mImageUrl.trim() : LEGACY_IMAGES[mImageKey]}
                alt={t('পোস্ট কভার প্রিভিউ', 'Post cover preview')}
                value={mImageTransform}
                onChange={setMImageTransform}
                aspectClass="aspect-[16/7]"
                badgeLabel={isValidImageUrl(mImageUrl) ? t('কাস্টম ছবি', 'Custom Photo') : t('ডিফল্ট ছবি', 'Default Photo')}
              />
            )}

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('বিশেষ হাইলাইট', 'Highlight Badge')}
              </label>
              <input
                type="text"
                value={mHighlight}
                onChange={(e) => setMHighlight(e.target.value)}
                placeholder={t('যেমন: ফাইনাল স্কোর ২৩–২১ (ডিউস)', 'e.g. Final Score 23–21 (Deuce)')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('সংক্ষিপ্ত সারাংশ', 'Short Summary')}
              </label>
              <textarea
                rows={2}
                value={mSummary}
                onChange={(e) => setMSummary(e.target.value)}
                placeholder={t('হোমপেজ কার্ডে যে ছোট বিবরণ দেখাবে...', 'Short preview shown on homepage card...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('সম্পূর্ণ গল্প / ব্লগ পোস্ট', 'Full Story / Blog Post')}
              </label>
              <textarea
                rows={5}
                value={mStory}
                onChange={(e) => setMStory(e.target.value)}
                placeholder={t('পুরো স্মৃতি বা পোস্টের বিস্তারিত লিখুন...', 'Write the full story or memory...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingMemId ? t('পরিবর্তন সেভ করুন', 'Save Changes') : t('পোস্ট প্রকাশ করুন', 'Publish Post')}
            </button>
          </form>

          <div className="xl:col-span-6 space-y-3">
            <h2 className="text-base font-bold text-white px-1">
              {t(`প্রকাশিত পোস্ট (${num(legacy.memories.length)})`, `Published Posts (${legacy.memories.length})`)}
            </h2>
            {legacy.memories.map((mem) => (
              <div
                key={mem.id}
                className="court-panel rounded-2xl p-4 flex items-center gap-4"
              >
                <div className="w-20 h-16 rounded-xl overflow-hidden border border-purple-500/25 shrink-0 bg-[#0B0714]">
                  <img
                    src={isValidImageUrl(mem.imageUrl) ? mem.imageUrl!.trim() : LEGACY_IMAGES[mem.imageKey]}
                    alt={mem.title}
                    referrerPolicy="no-referrer"
                    style={getImageTransformStyle(mem.imageTransform)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-purple-300/80">
                    {mem.year} · {t(`সিজন ${num(mem.season)}`, `Season ${mem.season}`)}
                  </div>
                  <div className="text-sm font-bold text-white truncate">{mem.title}</div>
                  <div className="text-xs text-purple-200/70 truncate">{mem.summary}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditMemory(mem)}
                    className="p-2 rounded-lg border border-purple-500/30 text-purple-200 hover:text-white hover:bg-purple-600/30 cursor-pointer"
                    title={t('এডিট', 'Edit')}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onDeleteMemory(mem.id);
                      notify(
                        res.ok,
                        res.ok
                          ? t('পোস্ট মুছে ফেলা হয়েছে।', 'Post deleted.')
                          : res.error || t('মোছা যায়নি।', 'Delete failed.')
                      );
                    }}
                    className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    title={t('ডিলিট', 'Delete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: PLAYERS MANAGEMENT */}
      {tab === 'players' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSavePlayer} className="xl:col-span-5 court-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingPlayerId
                  ? t('খেলোয়াড় এডিট করুন', 'Edit Player')
                  : t('নতুন খেলোয়াড় যোগ করুন', 'Add New Player')}
              </h2>
              {editingPlayerId && (
                <button
                  type="button"
                  onClick={resetPlayerForm}
                  className="inline-flex items-center gap-1 text-xs text-purple-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  {t('বাতিল', 'Cancel')}
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <AvatarImage
                  src={pPhotoUrl}
                  alt={pName || 'P'}
                  sizeClass="w-16 h-16"
                  textClass="text-2xl"
                  transform={pPhotoTransform}
                />
                <div className="flex-1 min-w-0">
                  <label className="block text-xs text-purple-200 mb-1">
                    {t('খেলোয়াড়ের ছবির লিংক (Image URL)', 'Player Photo URL')}
                  </label>
                  <input
                    type="url"
                    value={pPhotoUrl}
                    onChange={(e) => setPPhotoUrl(e.target.value)}
                    placeholder="https://example.com/player.jpg"
                    className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              {isValidImageUrl(pPhotoUrl) && (
                <div className="max-w-[240px]">
                  <ImagePositionEditor
                    src={pPhotoUrl.trim()}
                    alt={pName || t('খেলোয়াড়ের ছবি', 'Player photo')}
                    value={pPhotoTransform}
                    onChange={setPPhotoTransform}
                    aspectClass="aspect-square"
                    compact
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('নাম *', 'Name *')}</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder={t('যেমন: রাফি', 'e.g. Rafi')}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('ভূমিকা / পরিচয়', 'Role / Position')}
                </label>
                <input
                  type="text"
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  placeholder={t('ক্যাপ্টেন · অলরাউন্ডার', 'Captain · All-rounder')}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('যোগদান সিজন', 'Joined')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={pJoined}
                  onChange={(e) => setPJoined(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('শিরোপা', 'Titles')}</label>
                <input
                  type="number"
                  min={0}
                  value={pTitles}
                  onChange={(e) => setPTitles(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('রানার্স আপ', 'Runner-up')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={pRunnersUp}
                  onChange={(e) => setPRunnersUp(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('সিজনসমূহ', 'Seasons')}
                </label>
                <input
                  type="text"
                  value={pSeasons}
                  onChange={(e) => setPSeasons(e.target.value)}
                  placeholder="1, 2, 3"
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {/* Category: Generation & Running / Alumni Status */}
            <div className="rounded-2xl bg-[#0B0714] border border-purple-500/20 p-3.5 space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-purple-200">
                  {t('জেনারেশন (Generation)', 'Generation')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: 'none' as PlayerGeneration, label: t('নির্ধারিত নয়', 'None'), active: 'bg-purple-600 text-white border-purple-400/60' },
                      { value: 'gen1' as PlayerGeneration, label: '1st Gen', active: 'bg-fuchsia-600 text-white border-fuchsia-400/60' },
                      { value: 'gen2' as PlayerGeneration, label: '2nd Gen', active: 'bg-sky-600 text-white border-sky-400/60' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPGeneration(opt.value)}
                      className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        pGeneration === opt.value
                          ? opt.active
                          : 'border-purple-500/25 bg-[#130C22] text-purple-200/80 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-purple-200">
                  {t('স্ট্যাটাস (Running / এলামনাই)', 'Status (Running / Alumni)')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: 'auto' as PlayerStatusMode, label: t('অটো (সিজন)', 'Auto'), active: 'bg-purple-600 text-white border-purple-400/60' },
                      { value: 'running' as PlayerStatusMode, label: 'Running', active: 'bg-emerald-600 text-white border-emerald-400/60' },
                      { value: 'alumni' as PlayerStatusMode, label: t('এলামনাই', 'Alumni'), active: 'bg-amber-600 text-white border-amber-400/60' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPStatusMode(opt.value)}
                      className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        pStatusMode === opt.value
                          ? opt.active
                          : 'border-purple-500/25 bg-[#130C22] text-purple-200/80 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-purple-300/65 leading-relaxed">
                  {t(
                    `অটো মোডে চলমান সিজনে (S${num(legacy.club.currentSeason)}) না থাকা খেলোয়াড়রা স্বয়ংক্রিয়ভাবে এলামনাই হয়ে যাবে।`,
                    `In Auto mode, players not in the running season (S${legacy.club.currentSeason}) automatically become Alumni.`
                  )}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('পছন্দের শট', 'Signature Shot')}
              </label>
              <input
                type="text"
                value={pShot}
                onChange={(e) => setPShot(e.target.value)}
                placeholder={t('ক্রস-কোর্ট জাম্প স্ম্যাশ', 'Cross-court jump smash')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('খেলোয়াড়ের হিস্টরি / বায়ো', 'Player History / Bio')}
              </label>
              <textarea
                rows={3}
                value={pBio}
                onChange={(e) => setPBio(e.target.value)}
                placeholder={t('খেলার ধরন, অর্জন বা বিশেষ স্মৃতি...', 'Play style, highlights, or memorable moments...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-200">
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t('বিশেষ টাইটেল ও ব্যাচ প্রদান করুন', 'Assign Honor Titles & Badges')}</span>
                </label>
                <span className="text-[11px] text-purple-300/70">
                  {t(`${num(pBadges.length)}টি নির্বাচিত`, `${pBadges.length} selected`)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ACHIEVEMENT_BADGES.map((b) => {
                  const selected = pBadges.includes(b.id);
                  const tierLabel = lang === 'en' ? TIER_META[b.tier].labelEn : TIER_META[b.tier].labelBn;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => togglePlayerBadge(b.id)}
                      title={`${lang === 'en' ? b.descEn : b.descBn} (${tierLabel} · ${b.prestigeScore} VP)`}
                      className={`emblem-premium px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                        selected
                          ? 'ring-2 ring-white/40 scale-[1.02]'
                          : 'border-purple-500/25 bg-[#0B0714] text-purple-200/80 hover:border-purple-400/60'
                      }`}
                      style={
                        selected
                          ? {
                              background: `linear-gradient(135deg, ${b.colorFrom}, ${b.colorTo})`,
                              borderColor: b.border,
                              color: b.text,
                            }
                          : undefined
                      }
                    >
                      {lang === 'en' ? b.titleEn : b.titleBn}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-purple-300/70 leading-relaxed">
                {t(
                  'চ্যাম্পিয়ন, প্রতিষ্ঠাতা, প্রাক্তন কিংবদন্তি, পরিশ্রমী, প্রতিভাবানসহ যেকোনো ব্যাচ ও টাইটেল এখানে সিলেক্ট করে দিতে পারবেন।',
                  'You can manually award any of the 24 badges and titles here, including champion, alumni, hardworking, and talented titles.'
                )}
              </p>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingPlayerId
                ? t('আপডেট সেভ করুন', 'Save Update')
                : t('খেলোয়াড় যুক্ত করুন', 'Add Player')}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-3">
            {(() => {
              const adminCounts = countPlayersByCategory(legacy.players, legacy.club.currentSeason);
              const filteredAdminPlayers = legacy.players.filter((pl) =>
                matchesPlayerCategory(pl, playerListFilter, legacy.club.currentSeason)
              );
              const filterItems: Array<{ key: PlayerFilterCategory; label: string; activeClass: string }> = [
                { key: 'all', label: t('সব', 'All'), activeClass: 'bg-purple-600 text-white' },
                { key: 'running', label: 'Running', activeClass: 'bg-emerald-600 text-white' },
                { key: 'alumni', label: t('এলামনাই', 'Alumni'), activeClass: 'bg-amber-600 text-white' },
                { key: 'gen1', label: '1st Gen', activeClass: 'bg-fuchsia-600 text-white' },
                { key: 'gen2', label: '2nd Gen', activeClass: 'bg-sky-600 text-white' },
              ];
              return (
                <>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
                    {filterItems.map((item) => {
                      const active = playerListFilter === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setPlayerListFilter(item.key)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                            active
                              ? item.activeClass
                              : 'text-purple-200/75 hover:text-white hover:bg-purple-500/10'
                          }`}
                        >
                          <span>{item.label}</span>
                          <span className={`font-mono-tabular text-[11px] ${active ? 'text-white/85' : 'text-purple-300/60'}`}>
                            {num(adminCounts[item.key])}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {filteredAdminPlayers.length === 0 ? (
                    <div className="court-panel-subtle rounded-2xl p-8 text-center text-sm text-purple-200/70">
                      {t('এই ক্যাটাগরিতে কোনো খেলোয়াড় নেই।', 'No players in this category.')}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredAdminPlayers.map((pl) => {
                        const earnedCount = getPlayerEarnedBadges(pl).length;
                        const statusInfo = resolvePlayerStatus(pl, legacy.club.currentSeason);
                        const gen = normalizePlayerGeneration(pl.generation);
                        const statusMode = normalizePlayerStatusMode(pl.playerStatus);
                        const busy = categoryBusyId === pl.id;
                        return (
                          <div
                            key={pl.id}
                            className="court-panel rounded-2xl p-4 space-y-3"
                          >
                            <div className="flex items-center gap-3.5">
                              <AvatarImage
                                src={pl.photoUrl}
                                alt={pl.name}
                                sizeClass="w-12 h-12"
                                transform={pl.photoTransform}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-bold text-white truncate">{pl.name}</div>
                                <div className="text-xs text-purple-300/80 truncate">{pl.role}</div>
                                <div className="text-[11px] text-amber-300 mt-0.5 flex flex-wrap items-center gap-x-2">
                                  <span>
                                    {t(
                                      `শিরোপা: ${pl.titles} · রানার্স আপ: ${pl.runnersUp}`,
                                      `Titles: ${pl.titles} · Runner-up: ${pl.runnersUp}`
                                    )}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 text-purple-200/85">
                                    <Award className="w-3 h-3 text-amber-300" />
                                    {num(earnedCount)} {t('ব্যাচ', 'badges')}
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-col gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBadgeTargetPlayerId(pl.id);
                                    setTab('badges');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="p-1.5 rounded-lg border border-amber-400/40 text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                                  title={t('ব্যাচ ও টাইটেল দিন', 'Award Badges & Titles')}
                                >
                                  <Award className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditPlayer(pl)}
                                  className="p-1.5 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-600/30 cursor-pointer"
                                  title={t('এডিট', 'Edit')}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await onDeletePlayer(pl.id);
                                    notify(
                                      res.ok,
                                      res.ok
                                        ? t('খেলোয়াড় মুছে ফেলা হয়েছে।', 'Player deleted.')
                                        : res.error || t('মোছা যায়নি।', 'Delete failed.')
                                    );
                                  }}
                                  className="p-1.5 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                  title={t('ডিলিট', 'Delete')}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Quick Category Controls */}
                            <div className="pt-2.5 border-t border-purple-500/15 grid grid-cols-2 gap-2">
                              <label className="space-y-1">
                                <span className="block text-[10px] font-medium text-purple-300/75">
                                  {t('জেনারেশন', 'Generation')}
                                </span>
                                <select
                                  disabled={busy}
                                  value={gen}
                                  onChange={async (e) => {
                                    const nextGen = normalizePlayerGeneration(e.target.value);
                                    setCategoryBusyId(pl.id);
                                    const res = await onUpdatePlayer(pl.id, { generation: nextGen });
                                    setCategoryBusyId(null);
                                    notify(
                                      res.ok,
                                      res.ok
                                        ? t(`${pl.name}-এর জেনারেশন আপডেট হয়েছে।`, `Updated generation for ${pl.name}.`)
                                        : res.error || t('আপডেট ব্যর্থ হয়েছে।', 'Update failed.')
                                    );
                                  }}
                                  className="w-full rounded-lg bg-[#0B0714] border border-purple-500/30 px-2 py-1.5 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                                >
                                  <option value="none">{t('নির্ধারিত নয়', 'None')}</option>
                                  <option value="gen1">1st Gen</option>
                                  <option value="gen2">2nd Gen</option>
                                </select>
                              </label>
                              <label className="space-y-1">
                                <span className="block text-[10px] font-medium text-purple-300/75 flex items-center justify-between gap-1">
                                  <span>{t('স্ট্যাটাস', 'Status')}</span>
                                  <span
                                    className={`font-semibold ${
                                      statusInfo.status === 'running' ? 'text-emerald-300' : 'text-amber-300'
                                    }`}
                                  >
                                    {statusInfo.status === 'running'
                                      ? t('Running', 'Running')
                                      : t('এলামনাই', 'Alumni')}
                                    {statusInfo.isAuto ? ` (${t('অটো', 'auto')})` : ''}
                                  </span>
                                </span>
                                <select
                                  disabled={busy}
                                  value={statusMode}
                                  onChange={async (e) => {
                                    const nextMode = normalizePlayerStatusMode(e.target.value);
                                    setCategoryBusyId(pl.id);
                                    const res = await onUpdatePlayer(pl.id, { playerStatus: nextMode });
                                    setCategoryBusyId(null);
                                    notify(
                                      res.ok,
                                      res.ok
                                        ? t(`${pl.name}-এর স্ট্যাটাস আপডেট হয়েছে।`, `Updated status for ${pl.name}.`)
                                        : res.error || t('আপডেট ব্যর্থ হয়েছে।', 'Update failed.')
                                    );
                                  }}
                                  className="w-full rounded-lg bg-[#0B0714] border border-purple-500/30 px-2 py-1.5 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                                >
                                  <option value="auto">{t(`অটো (S${num(legacy.club.currentSeason)})`, `Auto (S${legacy.club.currentSeason})`)}</option>
                                  <option value="running">Running</option>
                                  <option value="alumni">{t('এলামনাই', 'Alumni')}</option>
                                </select>
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 2B: DEDICATED BADGE & TITLE AWARD STUDIO */}
      {tab === 'badges' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Player Selector Column */}
          <div className="xl:col-span-4 court-panel rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-purple-300" />
                <span>{t('খেলোয়াড় নির্বাচন করুন', 'Select Player')}</span>
              </h2>
              <span className="text-xs text-purple-300/75 font-mono-tabular">
                {num(legacy.players.length)}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-purple-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={badgePlayerSearch}
                onChange={(e) => setBadgePlayerSearch(e.target.value)}
                placeholder={t('নাম খুঁজুন...', 'Search player...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 pl-9 pr-3 py-2 text-sm text-white placeholder:text-purple-300/45"
              />
            </div>

            <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
              {filteredBadgePlayers.length === 0 ? (
                <div className="rounded-xl border border-purple-500/20 bg-[#0B0714] p-5 text-center text-xs text-purple-200/70">
                  {t('কোনো খেলোয়াড় পাওয়া যায়নি।', 'No players found.')}
                </div>
              ) : (
                filteredBadgePlayers.map((pl) => {
                  const active = selectedBadgePlayer?.id === pl.id;
                  const earnedCount = getPlayerEarnedBadges(pl).length;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setBadgeTargetPlayerId(pl.id)}
                      className={`w-full rounded-2xl border p-3 flex items-center gap-3 text-left cursor-pointer transition-colors ${
                        active
                          ? 'border-amber-400/60 bg-amber-500/12 ring-1 ring-amber-400/30'
                          : 'border-purple-500/20 bg-[#0B0714] hover:border-purple-400/45'
                      }`}
                    >
                      <AvatarImage
                        src={pl.photoUrl}
                        alt={pl.name}
                        sizeClass="w-10 h-10"
                        textClass="text-sm"
                        transform={pl.photoTransform}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-white truncate">{pl.name}</div>
                        <div className="text-[11px] text-purple-300/75 truncate">
                          {num(earnedCount)} {t('ব্যাচ', 'badges')} · {num(pl.seasonsPlayed.length)}{' '}
                          {t('সিজন', 'seasons')}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Badge & Season Emblem Assignment Column */}
          <div className="xl:col-span-8 space-y-5">
            {!selectedBadgePlayer ? (
              <div className="court-panel rounded-3xl p-10 text-center text-sm text-purple-200/75">
                {t('ব্যাচ দিতে প্রথমে একজন খেলোয়াড় যোগ বা নির্বাচন করুন।', 'Add or select a player to assign badges.')}
              </div>
            ) : (
              (() => {
                const manualBadges = Array.isArray(selectedBadgePlayer.badges)
                  ? selectedBadgePlayer.badges
                  : [];
                const earnedEntries = getPlayerEarnedBadges(selectedBadgePlayer);
                const earnedEmblems = getPlayerSeasonEmblems(selectedBadgePlayer);
                const totalVP =
                  earnedEntries.reduce((sum, e) => sum + e.def.prestigeScore * (e.count ?? 1), 0) +
                  earnedEmblems.reduce((sum, s) => sum + s.prestigeScore, 0);

                return (
                  <div className="court-panel rounded-3xl p-5 sm:p-6 space-y-6">
                    {/* Selected Player Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-purple-500/20">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <AvatarImage
                          src={selectedBadgePlayer.photoUrl}
                          alt={selectedBadgePlayer.name}
                          sizeClass="w-14 h-14"
                          textClass="text-xl"
                          transform={selectedBadgePlayer.photoTransform}
                        />
                        <div className="min-w-0">
                          <h2 className="text-xl font-bold text-white truncate">
                            {selectedBadgePlayer.name}
                          </h2>
                          <div className="text-xs text-purple-300/80 flex flex-wrap items-center gap-x-2">
                            <span>{selectedBadgePlayer.role}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-bold text-amber-300">
                              {num(totalVP)} VP
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {num(earnedEntries.length)} {t('মোট ব্যাচ', 'total badges')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {manualBadges.length > 0 && (
                        <button
                          type="button"
                          disabled={Boolean(badgeBusyKey)}
                          onClick={() => void handleClearManualBadges(selectedBadgePlayer)}
                          className="self-start sm:self-auto text-xs font-medium text-rose-300 hover:text-rose-200 border border-rose-500/35 rounded-xl px-3 py-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {t('ম্যানুয়াল ব্যাচ মুছুন', 'Clear Manual Badges')}
                        </button>
                      )}
                    </div>

                    {/* All 24 Achievement Badges & Titles */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-amber-300" />
                          <span>
                            {t(
                              'সকল ব্যাচ ও টাইটেল (ক্লিক করলেই সেভ হবে)',
                              'All Badges & Titles (Click to Toggle Live)'
                            )}
                          </span>
                        </h3>
                        <span className="text-[11px] text-purple-300/75">
                          {num(manualBadges.length)}/{num(ACHIEVEMENT_BADGES.length)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {ACHIEVEMENT_BADGES.map((badge) => {
                          const isManual = manualBadges.includes(badge.id);
                          const isAuto = !isManual && earnedEntries.some((e) => e.def.id === badge.id);
                          const tierInfo = TIER_META[badge.tier];
                          return (
                            <button
                              key={badge.id}
                              type="button"
                              disabled={Boolean(badgeBusyKey)}
                              onClick={() => void handleToggleAssignedBadge(selectedBadgePlayer, badge.id)}
                              className={`rounded-2xl border p-3 text-left space-y-2 cursor-pointer transition-all disabled:opacity-60 ${
                                isManual
                                  ? 'border-amber-400/70 bg-amber-500/12 ring-1 ring-amber-400/35'
                                  : isAuto
                                  ? 'border-emerald-400/45 bg-emerald-500/10'
                                  : 'border-purple-500/20 bg-[#0B0714] hover:border-purple-400/50'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <AchievementBadgeChip badge={badge} compact />
                                {isManual ? (
                                  <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                                ) : isAuto ? (
                                  <span className="text-[10px] font-semibold text-emerald-300 shrink-0">
                                    {t('অটো', 'Auto')}
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span style={{ color: tierInfo.accent }} className="font-semibold">
                                  {lang === 'en' ? tierInfo.labelEn : tierInfo.labelBn}
                                </span>
                                <span className="font-mono-tabular text-purple-200/80">
                                  {num(badge.prestigeScore)} VP
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* All 16 Season Title-Bar Emblems (2018-2033) */}
                    <div className="space-y-3 pt-4 border-t border-purple-500/20">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          {t(
                            'সিজন এমব্লেম প্রদান (২০১৮–২০৩৩)',
                            'Assign Season Emblems (2018–2033)'
                          )}
                        </h3>
                        <span className="text-[11px] text-purple-300/75">
                          {num(selectedBadgePlayer.seasonsPlayed.length)}/{num(SEASON_EMBLEMS.length)}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {SEASON_EMBLEMS.map((emblem) => {
                          const hasSeason = selectedBadgePlayer.seasonsPlayed.includes(emblem.season);
                          return (
                            <div
                              key={emblem.season}
                              className={`rounded-2xl p-1 border transition-all ${
                                hasSeason
                                  ? 'border-amber-400/75 bg-amber-500/12 ring-1 ring-amber-400/30'
                                  : 'border-purple-500/20 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <SeasonEmblemBar
                                emblem={emblem}
                                size="sm"
                                onClick={() =>
                                  void handleToggleAssignedSeason(selectedBadgePlayer, emblem.season)
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TOURNAMENT HISTORY */}
      {tab === 'history' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveTour} className="xl:col-span-5 court-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">
                {editingTourId
                  ? t('হিস্টরি এডিট করুন', 'Edit History Record')
                  : t('নতুন টুর্নামেন্ট আর্কাইভ', 'Archive Tournament')}
              </h2>
              {editingTourId && (
                <button
                  type="button"
                  onClick={resetTourForm}
                  className="inline-flex items-center gap-1 text-xs text-purple-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  {t('বাতিল', 'Cancel')}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                const msg = await onArchiveLiveTournament();
                notify(true, msg);
              }}
              className="w-full rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/20 px-4 py-2.5 text-xs font-semibold text-amber-200 cursor-pointer"
            >
              {t(
                '⚡ চলমান লাইভ টুর্নামেন্টের ১-ক্লিক স্ন্যাপশট সংরক্ষণ করুন',
                'Save 1-Click Snapshot of Live Tournament'
              )}
            </button>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('টুর্নামেন্টের নাম *', 'Tournament Name *')}
              </label>
              <input
                type="text"
                required
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="Winter Cup — Season 5"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('বছর', 'Year')}</label>
                <input
                  type="number"
                  value={tYear}
                  onChange={(e) => setTYear(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('সিজন', 'Season')}</label>
                <input
                  type="number"
                  value={tSeason}
                  onChange={(e) => setTSeason(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">{t('তারিখ', 'Date')}</label>
                <input
                  type="text"
                  value={tDateRange}
                  onChange={(e) => setTDateRange(e.target.value)}
                  placeholder={t('ডিসেম্বর ২০২৬', 'Dec 2026')}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('বিজয়ী (Champion)', 'Champion')}
                </label>
                <input
                  type="text"
                  value={tChampion}
                  onChange={(e) => setTChampion(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('রানার্স আপ', 'Runner-up')}
                </label>
                <input
                  type="text"
                  value={tRunnerUp}
                  onChange={(e) => setTRunnerUp(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('ফাইনাল স্কোর', 'Final Score')}
                </label>
                <input
                  type="text"
                  value={tFinalScore}
                  onChange={(e) => setTFinalScore(e.target.value)}
                  placeholder="21 – 18"
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('কভার ছবির লিংক (URL)', 'Cover Image URL')}
                </label>
                <input
                  type="url"
                  value={tImageUrl}
                  onChange={(e) => setTImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <ImagePositionEditor
              src={isValidImageUrl(tImageUrl) ? tImageUrl.trim() : LEGACY_IMAGES[tImageKey]}
              alt={t('টুর্নামেন্ট কভার প্রিভিউ', 'Tournament cover preview')}
              value={tImageTransform}
              onChange={setTImageTransform}
              aspectClass="aspect-[16/7]"
              compact
              badgeLabel={isValidImageUrl(tImageUrl) ? t('কাস্টম কভার', 'Custom Cover') : t('ডিফল্ট কভার', 'Default Cover')}
            />

            {/* Champion & Runner-up Animated 16:9 Horizontal Trophy Frame Photos */}
            <div className="rounded-2xl border border-amber-400/25 bg-[#0B0714]/70 p-3.5 space-y-3">
              <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('চ্যাম্পিয়ন (গোল্ডেন) ও রানার্স আপ (সিলভার) ছবি — ১৬:৯ হরাইজন্টাল', 'Champion & Runner-up Photos (16:9 Horizontal)')}</span>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200">
                    <Crown className="w-3 h-3 text-amber-300" />
                    <span>{t('চ্যাম্পিয়ন ছবির URL', 'Champion Photo URL')}</span>
                  </label>
                  <input
                    type="url"
                    value={tChampionPhotoUrl}
                    onChange={(e) => setTChampionPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-[#07050D] border border-amber-400/35 px-3 py-2 text-xs text-white"
                  />
                  {isValidImageUrl(tChampionPhotoUrl) && (
                    <ImagePositionEditor
                      src={tChampionPhotoUrl.trim()}
                      alt={t('চ্যাম্পিয়ন ছবি', 'Champion photo')}
                      value={tChampionPhotoTransform}
                      onChange={setTChampionPhotoTransform}
                      aspectClass="aspect-[16/9]"
                      compact
                      showPresets={false}
                      badgeLabel="CHAMPION · 16:9"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-200">
                    <Medal className="w-3 h-3 text-slate-300" />
                    <span>{t('রানার্স আপ ছবির URL', 'Runner-up Photo URL')}</span>
                  </label>
                  <input
                    type="url"
                    value={tRunnerUpPhotoUrl}
                    onChange={(e) => setTRunnerUpPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-[#07050D] border border-slate-400/35 px-3 py-2 text-xs text-white"
                  />
                  {isValidImageUrl(tRunnerUpPhotoUrl) && (
                    <ImagePositionEditor
                      src={tRunnerUpPhotoUrl.trim()}
                      alt={t('রানার্স আপ ছবি', 'Runner-up photo')}
                      value={tRunnerUpPhotoTransform}
                      onChange={setTRunnerUpPhotoTransform}
                      aspectClass="aspect-[16/9]"
                      compact
                      showPresets={false}
                      badgeLabel="RUNNER-UP · 16:9"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* 3rd Place Match Option for Tournament History */}
            <div className="rounded-2xl border border-orange-400/25 bg-[#0B0714]/70 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-200">
                  <Medal className="w-3.5 h-3.5 text-orange-300" />
                  <span>{t('৩য় স্থান নির্ধারণী ম্যাচ', '3rd Place Match')}</span>
                </span>
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[#07050D] border border-orange-400/25">
                  {([
                    { id: 'none', bn: 'নেই', en: 'None' },
                    { id: 'played', bn: 'হয়েছে', en: 'Played' },
                    { id: 'cancelled', bn: 'ক্যান্সেল', en: 'Cancelled' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTThirdPlaceStatus(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        tThirdPlaceStatus === opt.id
                          ? opt.id === 'cancelled'
                            ? 'bg-rose-600 text-white'
                            : opt.id === 'played'
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-600 text-white'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t(opt.bn, opt.en)}
                    </button>
                  ))}
                </div>
              </div>

              {tThirdPlaceStatus === 'played' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-orange-200/90 mb-1">
                      {t('৩য় স্থান বিজয়ী দল', '3rd Place Winner')}
                    </label>
                    <input
                      type="text"
                      value={tThirdPlaceWinner}
                      onChange={(e) => setTThirdPlaceWinner(e.target.value)}
                      placeholder={t('দলের নাম', 'Team name')}
                      className="w-full rounded-xl bg-[#07050D] border border-orange-400/30 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-orange-200/90 mb-1">
                      {t('৩য় স্থান ম্যাচ স্কোর', '3rd Place Score')}
                    </label>
                    <input
                      type="text"
                      value={tThirdPlaceScore}
                      onChange={(e) => setTThirdPlaceScore(e.target.value)}
                      placeholder="21–17"
                      className="w-full rounded-xl bg-[#07050D] border border-orange-400/30 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* MVP & Team Carry Player Honors Selection */}
            <div className="rounded-2xl border border-emerald-400/25 bg-[#0B0714]/70 p-3.5 space-y-3">
              <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('MVP ও টিম ক্যারি প্লেয়ার নির্বাচন', 'Select MVP & Team Carry')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>{t('MVP প্লেয়ার', 'MVP Player')}</span>
                  </label>
                  <select
                    value={tMvpPlayerId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTMvpPlayerId(id);
                      const found = legacy.players.find((p) => p.id === id);
                      if (found) setTMvpName(found.name);
                    }}
                    className="w-full rounded-xl bg-[#07050D] border border-amber-400/30 px-2.5 py-2 text-xs text-white"
                  >
                    <option value="">{t('প্লেয়ার নির্বাচন করুন...', 'Select player...')}</option>
                    {legacy.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatPlayerIdCode(p.id)}
                      </option>
                    ))}
                  </select>
                  {!tMvpPlayerId && (
                    <input
                      type="text"
                      value={tMvpName}
                      onChange={(e) => setTMvpName(e.target.value)}
                      placeholder={t('অথবা নাম লিখুন (ঐচ্ছিক)', 'Or type name (optional)')}
                      className="w-full rounded-xl bg-[#07050D] border border-purple-500/25 px-2.5 py-1.5 text-xs text-white"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200">
                    <Shield className="w-3 h-3 text-emerald-300" />
                    <span>{t('টিম ক্যারি প্লেয়ার', 'Team Carry')}</span>
                  </label>
                  <select
                    value={tTeamCarryPlayerId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTTeamCarryPlayerId(id);
                      const found = legacy.players.find((p) => p.id === id);
                      if (found) setTTeamCarryName(found.name);
                    }}
                    className="w-full rounded-xl bg-[#07050D] border border-emerald-400/30 px-2.5 py-2 text-xs text-white"
                  >
                    <option value="">{t('প্লেয়ার নির্বাচন করুন...', 'Select player...')}</option>
                    {legacy.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatPlayerIdCode(p.id)}
                      </option>
                    ))}
                  </select>
                  {!tTeamCarryPlayerId && (
                    <input
                      type="text"
                      value={tTeamCarryName}
                      onChange={(e) => setTTeamCarryName(e.target.value)}
                      placeholder={t('অথবা নাম লিখুন (ঐচ্ছিক)', 'Or type name (optional)')}
                      className="w-full rounded-xl bg-[#07050D] border border-purple-500/25 px-2.5 py-1.5 text-xs text-white"
                    />
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('অংশগ্রহণকারী (কমা দিয়ে)', 'Participants (comma separated)')}
              </label>
              <input
                type="text"
                value={tParticipants}
                onChange={(e) => setTParticipants(e.target.value)}
                placeholder={t('নাবিল, রাফি, আব্দুল হাই...', 'Nabil, Rafi, Abdul Hai...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('মন্তব্য / নোট', 'Notes')}
              </label>
              <textarea
                rows={2}
                value={tNotes}
                onChange={(e) => setTNotes(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingTourId ? t('পরিবর্তন সেভ করুন', 'Save Changes') : t('আর্কাইভে যোগ করুন', 'Add to Archive')}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-3">
            {legacy.tournaments.map((tour) => (
              <div
                key={tour.id}
                className="court-panel rounded-2xl p-4 flex items-center gap-4"
              >
                <div className="w-20 h-16 rounded-xl overflow-hidden border border-purple-500/25 shrink-0 bg-[#0B0714]">
                  <img
                    src={isValidImageUrl(tour.imageUrl) ? tour.imageUrl!.trim() : LEGACY_IMAGES[tour.imageKey]}
                    alt={tour.name}
                    referrerPolicy="no-referrer"
                    style={getImageTransformStyle(tour.imageTransform)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-purple-300/80">
                    {t(`সিজন ${num(tour.season)}`, `Season ${tour.season}`)} · {tour.year}
                  </div>
                  <div className="text-sm font-bold text-white truncate">{tour.name}</div>
                  <div className="text-xs text-amber-300 truncate">
                    🏆 {tour.champion} vs {tour.runnerUp} ({tour.finalScore})
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditTour(tour)}
                    title={t('এডিট', 'Edit')}
                    className="p-2 rounded-lg border border-purple-500/30 text-purple-200 hover:bg-purple-600/30 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title={t('ডিলিট', 'Delete')}
                    onClick={async () => {
                      const res = await onDeleteTournament(tour.id);
                      notify(
                        res.ok,
                        res.ok
                          ? t('হিস্টরি মুছে ফেলা হয়েছে।', 'History deleted.')
                          : res.error || t('মোছা যায়নি।', 'Delete failed.')
                      );
                    }}
                    className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PLAYER SIGNUP APPROVAL QUEUE */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          <div className="court-panel-subtle rounded-2xl p-4 text-xs sm:text-sm text-purple-200/85 flex flex-wrap items-center justify-between gap-2">
            <span>
              {t('মোট নিবন্ধিত প্লেয়ার:', 'Total registered:')}{' '}
              <strong className="text-white">{playerAccounts.length}</strong> ·{' '}
              {t('অপেক্ষমান:', 'Pending:')}{' '}
              <strong className="text-amber-300">{pendingCount}</strong>
            </span>
            <span className="text-xs text-purple-300/75">
              {t(
                'অ্যাপ্রুভ করা প্লেয়াররাই কেবল লগইন করে খেলোয়াড় প্রোফাইল ব্যবহার করতে পারবেন।',
                'Only approved players can sign in with full player profile access.'
              )}
            </span>
          </div>

          {playerAccounts.length === 0 ? (
            <div className="court-panel-subtle rounded-2xl p-10 text-center text-sm text-purple-200/65">
              {t('এখনো কোনো প্লেয়ার সাইন-আপ করেননি।', 'No players have signed up yet.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {playerAccounts.map((acc) => (
                <div key={acc.uid} className="court-panel rounded-2xl p-5 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <AvatarImage src={acc.photoUrl} alt={acc.displayName} sizeClass="w-14 h-14" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-white truncate">
                          {acc.displayName}
                        </h3>
                        {acc.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" /> {t('অপেক্ষমান', 'Pending')}
                          </span>
                        )}
                        {acc.status === 'approved' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> {t('অনুমোদিত', 'Approved')}
                          </span>
                        )}
                        {acc.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 bg-rose-500/15 border border-rose-400/35 px-2 py-0.5 rounded-full">
                            <XCircle className="w-3 h-3" /> {t('বাতিল', 'Rejected')}
                          </span>
                        )}
                      </div>
                      {acc.phone && (
                        <div className="inline-flex items-center gap-1 text-xs text-purple-200/90 mt-0.5 font-mono-tabular">
                          <Phone className="w-3 h-3 text-purple-300 shrink-0" />
                          <span>{acc.phone}</span>
                        </div>
                      )}
                      {acc.email && !isSyntheticPhoneEmail(acc.email) && (
                        <div className="text-xs text-purple-300/75 truncate">{acc.email}</div>
                      )}
                      {acc.favoriteShot && (
                        <div className="text-xs text-purple-200/80 mt-1">
                          {t('পছন্দের শট:', 'Signature Shot:')} {acc.favoriteShot}
                        </div>
                      )}
                    </div>
                  </div>

                  {acc.bio && (
                    <p className="text-xs text-purple-100/75 leading-relaxed">{acc.bio}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-purple-500/15">
                    {acc.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onApprovePlayer(acc.uid);
                          notify(
                            res.ok,
                            res.ok
                              ? t(`${acc.displayName}-কে অনুমোদন করা হয়েছে!`, `Approved ${acc.displayName}!`)
                              : res.error || t('ব্যর্থ।', 'Failed.')
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t('অ্যাপ্রুভ করুন', 'Approve')}
                      </button>
                    )}
                    {acc.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setBadgeTargetPlayerId(`acct_${acc.uid}`);
                          setTab('badges');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" /> {t('ব্যাচ দিন', 'Give Badges')}
                      </button>
                    )}
                    {acc.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onRejectPlayer(acc.uid);
                          notify(
                            res.ok,
                            res.ok
                              ? t('আবেদন বাতিল করা হয়েছে।', 'Request rejected.')
                              : res.error || t('ব্যর্থ।', 'Failed.')
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/15 px-3 py-1.5 text-xs font-medium cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {t('বাতিল করুন', 'Reject')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onDeleteAccount(acc.uid);
                        notify(
                          res.ok,
                          res.ok
                            ? t('অ্যাকাউন্ট মুছে ফেলা হয়েছে।', 'Account deleted.')
                            : res.error || t('ব্যর্থ।', 'Failed.')
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-500/15 px-3 py-1.5 text-xs cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t('ডিলিট', 'Delete')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CLUB INFO & FIREBASE SYNC */}
      {tab === 'club' && (() => {
        const heroUrlValue = clubDraft.heroImageUrl ?? '';
        const hasHeroUrl = heroUrlValue.trim().length > 0;
        const heroUrlValid = !hasHeroUrl || isValidImageUrl(heroUrlValue);
        const previewSrc = heroUrlValid && hasHeroUrl ? heroUrlValue.trim() : LEGACY_IMAGES.hero;

        return (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!heroUrlValid) {
                notify(
                  false,
                  t(
                    'ক্লাবের ছবির লিংকটি https:// বা http:// দিয়ে শুরু হতে হবে।',
                    'Club photo URL must start with https:// or http://.'
                  )
                );
                return;
              }
              const res = await onUpdateClub({
                ...clubDraft,
                heroImageUrl: heroUrlValue.trim(),
              });
              notify(
                res.ok,
                res.ok
                  ? t('ক্লাবের তথ্য Firebase-এ সেভ হয়েছে!', 'Club settings saved to Firebase!')
                  : res.error || t('সেভ করা যায়নি।', 'Could not save settings.')
              );
            }}
            className="court-panel rounded-3xl p-6 space-y-5 max-w-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-purple-500/20">
              <h2 className="text-lg font-bold text-white">
                {t('ক্লাব তথ্য ও Firebase অবস্থা', 'Club Settings & Photo')}
              </h2>
              <span className="text-xs text-purple-300/80">
                {t(
                  `পোস্ট: ${remoteCounts.memories} · খেলোয়াড়: ${remoteCounts.players} · হিস্টরি: ${remoteCounts.tournaments}`,
                  `Posts: ${remoteCounts.memories} · Players: ${remoteCounts.players} · History: ${remoteCounts.tournaments}`
                )}
              </span>
            </div>

            {/* Editable Club Hero Photo URL */}
            <div className="space-y-2.5 rounded-2xl border border-purple-500/25 bg-[#0B0714]/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="club-hero-url"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-100"
                >
                  <ImageIcon className="w-4 h-4 text-purple-300" />
                  <span>{t('ক্লাবের মূল ছবির লিংক (Photo URL)', 'Club Hero Photo URL')}</span>
                </label>
                {hasHeroUrl && (
                  <button
                    type="button"
                    onClick={() => setClubDraft({ ...clubDraft, heroImageUrl: '' })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('ডিফল্ট ছবি ফিরান', 'Reset to default')}</span>
                  </button>
                )}
              </div>

              <input
                id="club-hero-url"
                type="url"
                value={heroUrlValue}
                onChange={(e) => setClubDraft({ ...clubDraft, heroImageUrl: e.target.value })}
                placeholder="https://example.com/club-photo.jpg"
                className={`w-full rounded-xl bg-[#07050D] border px-3.5 py-2 text-sm text-white placeholder:text-purple-300/40 focus:outline-none ${
                  heroUrlValid
                    ? 'border-purple-500/30 focus:border-purple-400'
                    : 'border-rose-400/70 focus:border-rose-400'
                }`}
              />

              {!heroUrlValid && (
                <p className="text-xs text-rose-300">
                  {t(
                    'লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।',
                    'URL must begin with https:// or http://.'
                  )}
                </p>
              )}

              <ImagePositionEditor
                src={previewSrc}
                alt={t('ক্লাবের ছবির প্রিভিউ', 'Club hero photo preview')}
                value={normalizeImageTransform(clubDraft.heroImageTransform)}
                onChange={(tf) => setClubDraft({ ...clubDraft, heroImageTransform: tf })}
                aspectClass="aspect-[16/7]"
                badgeLabel={
                  hasHeroUrl && heroUrlValid
                    ? t('কাস্টম ছবি', 'Custom Photo')
                    : t('ডিফল্ট ছবি', 'Default Photo')
                }
              />
              <p className="text-[11px] text-purple-300/70">
                {t(
                  'সেভ করলে হোমপেজ ও সাইন-ইন পেজের মূল ক্লাব ছবি সাথে সাথে আপডেট হবে।',
                  'Saving updates the main club photo on both the Homepage and Sign-In screen.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('ক্লাবের নাম', 'Club Name')}
                </label>
                <input
                  type="text"
                  value={clubDraft.brandName}
                  onChange={(e) => setClubDraft({ ...clubDraft, brandName: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('কোর্টের অবস্থান', 'Court Location')}
                </label>
                <input
                  type="text"
                  value={clubDraft.courtLocation}
                  onChange={(e) => setClubDraft({ ...clubDraft, courtLocation: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('যাত্রা শুরুর বছর', 'Founded Year')}
                </label>
                <input
                  type="number"
                  value={clubDraft.foundedYear}
                  onChange={(e) =>
                    setClubDraft({ ...clubDraft, foundedYear: Number(e.target.value) })
                  }
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">
                  {t('বর্তমান সিজন', 'Current Season')}
                </label>
                <input
                  type="number"
                  value={clubDraft.currentSeason}
                  onChange={(e) =>
                    setClubDraft({ ...clubDraft, currentSeason: Number(e.target.value) })
                  }
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs text-purple-200 mb-1">
                  {t('ট্যাগলাইন', 'Tagline')}
                </label>
                <input
                  type="text"
                  value={clubDraft.tagline}
                  onChange={(e) => setClubDraft({ ...clubDraft, tagline: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('হিরো শিরোনাম', 'Hero Headline')}
              </label>
              <input
                type="text"
                value={clubDraft.heroTitle}
                onChange={(e) => setClubDraft({ ...clubDraft, heroTitle: e.target.value })}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-purple-200 mb-1">
                {t('পরিচিতি লেখা', 'Intro Description')}
              </label>
              <textarea
                rows={3}
                value={clubDraft.introText}
                onChange={(e) => setClubDraft({ ...clubDraft, introText: e.target.value })}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={!heroUrlValid}
              className="rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {t('ক্লাব তথ্য সেভ করুন', 'Save Club Settings')}
            </button>
          </form>
        );
      })()}
    </div>
  );
};
