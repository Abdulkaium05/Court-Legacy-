import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { createInitialLegacyData } from '../data/legacyMock';
import { getActiveDb, handleFirestoreError, OperationType, sanitizeImageUrl } from '../firebase';
import type {
  ArchivedTournament,
  LegacyClubInfo,
  LegacyMemory,
  LegacyPlayer,
  LegacyState,
  ThirdPlaceStatus,
} from '../types/legacy';
import { pickLang } from '../utils/lang';
import { normalizeImageTransform } from '../utils/imageTransform';
import {
  normalizePlayerGeneration,
  normalizePlayerStatusMode,
} from '../utils/playerCategory';
import { uid } from '../utils/tournament';

const LEGACY_STORAGE_KEY = 'court_legacy_archive_v2';

function loadLegacyCache(): LegacyState {
  if (typeof window === 'undefined') return createInitialLegacyData();
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createInitialLegacyData();
    const parsed = JSON.parse(raw) as Partial<LegacyState>;
    const seed = createInitialLegacyData();
    if (!parsed || typeof parsed !== 'object' || !parsed.club) return seed;
    return {
      version: 2,
      club: { ...seed.club, ...parsed.club },
      players: Array.isArray(parsed.players) ? parsed.players : seed.players,
      memories: Array.isArray(parsed.memories) ? parsed.memories : seed.memories,
      tournaments: Array.isArray(parsed.tournaments) ? parsed.tournaments : seed.tournaments,
    };
  } catch {
    return createInitialLegacyData();
  }
}

export function useLegacyStore(isAdmin: boolean, sessionKey = 'default') {
  const [legacy, setLegacy] = useState<LegacyState>(loadLegacyCache);
  const [remoteHasClub, setRemoteHasClub] = useState(false);
  const [remoteCounts, setRemoteCounts] = useState({ memories: 0, players: 0, tournaments: 0 });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Cache locally for instant load
  useEffect(() => {
    try {
      window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    } catch {
      // Storage unavailable or full
    }
  }, [legacy]);

  // Real-time Firestore listeners (public read-only content, zero PII)
  useEffect(() => {
    const activeDb = getActiveDb();
    const unsubClub = onSnapshot(
      doc(activeDb, 'club', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setRemoteHasClub(true);
          setLegacy((prev) => ({
            ...prev,
            club: {
              brandName: String(data.brandName ?? prev.club.brandName),
              foundedYear: Number(data.foundedYear ?? prev.club.foundedYear),
              currentSeason: Number(data.currentSeason ?? prev.club.currentSeason),
              heroTitle: String(data.heroTitle ?? prev.club.heroTitle),
              heroSubtitle: String(data.heroSubtitle ?? prev.club.heroSubtitle),
              introText: String(data.introText ?? prev.club.introText),
              courtLocation: String(data.courtLocation ?? prev.club.courtLocation),
              tagline: String(data.tagline ?? prev.club.tagline),
              heroImageUrl: typeof data.heroImageUrl === 'string' ? data.heroImageUrl : '',
              heroImageTransform: data.heroImageTransform
                ? normalizeImageTransform(data.heroImageTransform)
                : undefined,
            },
          }));
        } else {
          setRemoteHasClub(false);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'club/main')
    );

    const unsubMemories = onSnapshot(
      query(collection(activeDb, 'memories'), limit(100)),
      (snap) => {
        setRemoteCounts((c) => ({ ...c, memories: snap.size }));
        if (!snap.empty) {
          const items: LegacyMemory[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            items.push({
              id: docSnap.id,
              year: Number(d.year ?? new Date().getFullYear()),
              season: Number(d.season ?? 1),
              dateLabel: String(d.dateLabel ?? ''),
              title: String(d.title ?? ''),
              summary: String(d.summary ?? ''),
              story: String(d.story ?? ''),
              highlight: String(d.highlight ?? ''),
              imageKey:
                d.imageKey === 'smash' || d.imageKey === 'trophy' ? d.imageKey : 'hero',
              imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
              imageTransform: d.imageTransform
                ? normalizeImageTransform(d.imageTransform)
                : undefined,
            });
          });
          items.sort((a, b) => b.year - a.year || b.season - a.season);
          setLegacy((prev) => ({ ...prev, memories: items }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
    );

    const unsubPlayers = onSnapshot(
      query(collection(activeDb, 'legacyPlayers'), limit(150)),
      (snap) => {
        setRemoteCounts((c) => ({ ...c, players: snap.size }));
        if (!snap.empty) {
          const items: LegacyPlayer[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            items.push({
              id: docSnap.id,
              name: String(d.name ?? ''),
              role: String(d.role ?? ''),
              joinedSeason: Number(d.joinedSeason ?? 1),
              seasonsPlayed: Array.isArray(d.seasonsPlayed)
                ? d.seasonsPlayed.map((n: unknown) => Number(n)).filter((n: number) => !Number.isNaN(n))
                : [1],
              titles: Number(d.titles ?? 0),
              runnersUp: Number(d.runnersUp ?? 0),
              favoriteShot: String(d.favoriteShot ?? ''),
              bio: String(d.bio ?? ''),
              photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
              photoTransform: d.photoTransform
                ? normalizeImageTransform(d.photoTransform)
                : undefined,
              badges: Array.isArray(d.badges) ? d.badges.map(String).slice(0, 30) : [],
              generation: normalizePlayerGeneration(d.generation),
              playerStatus: normalizePlayerStatusMode(d.playerStatus),
            });
          });
          items.sort((a, b) => b.titles - a.titles || a.joinedSeason - b.joinedSeason);
          setLegacy((prev) => ({ ...prev, players: items }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'legacyPlayers')
    );

    const unsubTours = onSnapshot(
      query(collection(activeDb, 'tournamentsHistory'), limit(100)),
      (snap) => {
        setRemoteCounts((c) => ({ ...c, tournaments: snap.size }));
        if (!snap.empty) {
          const items: ArchivedTournament[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            items.push({
              id: docSnap.id,
              name: String(d.name ?? ''),
              year: Number(d.year ?? new Date().getFullYear()),
              season: Number(d.season ?? 1),
              dateRange: String(d.dateRange ?? ''),
              champion: String(d.champion ?? ''),
              runnerUp: String(d.runnerUp ?? ''),
              finalScore: String(d.finalScore ?? ''),
              participants: Array.isArray(d.participants) ? d.participants.map(String) : [],
              notes: String(d.notes ?? ''),
              imageKey:
                d.imageKey === 'smash' || d.imageKey === 'hero' ? d.imageKey : 'trophy',
              imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
              imageTransform: d.imageTransform
                ? normalizeImageTransform(d.imageTransform)
                : undefined,
              championPhotoUrl:
                typeof d.championPhotoUrl === 'string' ? d.championPhotoUrl : '',
              championPhotoTransform: d.championPhotoTransform
                ? normalizeImageTransform(d.championPhotoTransform)
                : undefined,
              runnerUpPhotoUrl:
                typeof d.runnerUpPhotoUrl === 'string' ? d.runnerUpPhotoUrl : '',
              runnerUpPhotoTransform: d.runnerUpPhotoTransform
                ? normalizeImageTransform(d.runnerUpPhotoTransform)
                : undefined,
              mvpPlayerId: typeof d.mvpPlayerId === 'string' ? d.mvpPlayerId : '',
              mvpName: typeof d.mvpName === 'string' ? d.mvpName : '',
              teamCarryPlayerId:
                typeof d.teamCarryPlayerId === 'string' ? d.teamCarryPlayerId : '',
              teamCarryName: typeof d.teamCarryName === 'string' ? d.teamCarryName : '',
              hasThirdPlace: typeof d.hasThirdPlace === 'boolean' ? d.hasThirdPlace : undefined,
              thirdPlaceStatus:
                d.thirdPlaceStatus === 'played' || d.thirdPlaceStatus === 'cancelled' || d.thirdPlaceStatus === 'none'
                  ? d.thirdPlaceStatus
                  : undefined,
              thirdPlaceWinner: typeof d.thirdPlaceWinner === 'string' ? d.thirdPlaceWinner : '',
              thirdPlaceScore: typeof d.thirdPlaceScore === 'string' ? d.thirdPlaceScore : '',
              table: Array.isArray(d.table) ? d.table : [],
            });
          });
          items.sort((a, b) => b.season - a.season || b.year - a.year);
          setLegacy((prev) => ({ ...prev, tournaments: items }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tournamentsHistory')
    );

    return () => {
      unsubClub();
      unsubMemories();
      unsubPlayers();
      unsubTours();
    };
  }, [sessionKey]);

  const updateClub = useCallback(
    async (patch: Partial<LegacyClubInfo>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const next: LegacyClubInfo = { ...legacy.club, ...patch };
      setLegacy((prev) => ({ ...prev, club: next }));
      setSyncError(null);
      try {
        await setDoc(doc(getActiveDb(), 'club', 'main'), {
          brandName: next.brandName.trim().slice(0, 100) || 'Court Legacy',
          foundedYear: Math.max(1900, Math.min(2100, Math.round(Number(next.foundedYear) || 2018))),
          currentSeason: Math.max(1, Math.min(200, Math.round(Number(next.currentSeason) || 1))),
          heroTitle: next.heroTitle.trim().slice(0, 200) || 'Court Legacy',
          heroSubtitle: next.heroSubtitle.trim().slice(0, 400),
          introText: next.introText.trim().slice(0, 1500),
          courtLocation: next.courtLocation.trim().slice(0, 200),
          tagline: next.tagline.trim().slice(0, 160),
          heroImageUrl: sanitizeImageUrl(next.heroImageUrl),
          heroImageTransform: normalizeImageTransform(next.heroImageTransform),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'club/main');
        setSyncError(
          pickLang('ক্লাব তথ্য Firebase-এ সেভ করা যায়নি।', 'Failed to save club info to Firebase.')
        );
        return {
          ok: false,
          error: pickLang('ক্লাব তথ্য সেভ করা যায়নি।', 'Failed to save club info.'),
        };
      }
    },
    [isAdmin, legacy.club]
  );

  // Players CRUD
  const addPlayer = useCallback(
    async (input: Omit<LegacyPlayer, 'id'>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const id = uid('lp');
      const payload = {
        name: input.name.trim().slice(0, 120),
        role: input.role.trim().slice(0, 140),
        joinedSeason: Math.max(1, Math.min(200, Math.round(input.joinedSeason || 1))),
        seasonsPlayed: input.seasonsPlayed.slice(0, 50),
        titles: Math.max(0, Math.min(500, Math.round(input.titles || 0))),
        runnersUp: Math.max(0, Math.min(500, Math.round(input.runnersUp || 0))),
        favoriteShot: input.favoriteShot.trim().slice(0, 140),
        bio: input.bio.trim().slice(0, 2000),
        photoUrl: sanitizeImageUrl(input.photoUrl),
        photoTransform: normalizeImageTransform(input.photoTransform),
        badges: Array.isArray(input.badges)
          ? Array.from(new Set(input.badges.map((b) => String(b).trim()).filter(Boolean))).slice(0, 30)
          : [],
        generation: normalizePlayerGeneration(input.generation),
        playerStatus: normalizePlayerStatusMode(input.playerStatus),
      };
      setLegacy((prev) => ({
        ...prev,
        players: [{ id, ...payload }, ...prev.players],
      }));
      try {
        await setDoc(doc(getActiveDb(), 'legacyPlayers', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `legacyPlayers/${id}`);
        return {
          ok: false,
          error: pickLang('খেলোয়াড় যোগ করা যায়নি।', 'Failed to add player.'),
        };
      }
    },
    [isAdmin]
  );

  const updatePlayer = useCallback(
    async (id: string, patch: Partial<LegacyPlayer>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const existing = legacy.players.find((p) => p.id === id);
      if (!existing) {
        return {
          ok: false,
          error: pickLang('খেলোয়াড় পাওয়া যায়নি।', 'Player not found.'),
        };
      }
      const merged = { ...existing, ...patch };
      const payload = {
        name: merged.name.trim().slice(0, 120),
        role: merged.role.trim().slice(0, 140),
        joinedSeason: Math.max(1, Math.min(200, Math.round(merged.joinedSeason || 1))),
        seasonsPlayed: merged.seasonsPlayed.slice(0, 50),
        titles: Math.max(0, Math.min(500, Math.round(merged.titles || 0))),
        runnersUp: Math.max(0, Math.min(500, Math.round(merged.runnersUp || 0))),
        favoriteShot: merged.favoriteShot.trim().slice(0, 140),
        bio: merged.bio.trim().slice(0, 2000),
        photoUrl: sanitizeImageUrl(merged.photoUrl),
        photoTransform: normalizeImageTransform(merged.photoTransform),
        badges: Array.isArray(merged.badges)
          ? Array.from(new Set(merged.badges.map((b) => String(b).trim()).filter(Boolean))).slice(0, 30)
          : [],
        generation: normalizePlayerGeneration(merged.generation),
        playerStatus: normalizePlayerStatusMode(merged.playerStatus),
      };
      setLegacy((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === id ? { id, ...payload } : p)),
      }));
      try {
        await updateDoc(doc(getActiveDb(), 'legacyPlayers', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'not-found') {
          try {
            await setDoc(doc(getActiveDb(), 'legacyPlayers', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { ok: true };
          } catch (err2) {
            handleFirestoreError(err2, OperationType.CREATE, `legacyPlayers/${id}`);
            return {
              ok: false,
              error: pickLang('খেলোয়াড় আপডেট করা যায়নি।', 'Failed to update player.'),
            };
          }
        }
        handleFirestoreError(err, OperationType.UPDATE, `legacyPlayers/${id}`);
        return {
          ok: false,
          error: pickLang('খেলোয়াড় আপডেট করা যায়নি।', 'Failed to update player.'),
        };
      }
    },
    [isAdmin, legacy.players]
  );

  const deletePlayer = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      setLegacy((prev) => ({
        ...prev,
        players: prev.players.filter((p) => p.id !== id),
      }));
      try {
        await deleteDoc(doc(getActiveDb(), 'legacyPlayers', id));
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `legacyPlayers/${id}`);
        return {
          ok: false,
          error: pickLang('খেলোয়াড় মুছে ফেলা যায়নি।', 'Failed to delete player.'),
        };
      }
    },
    [isAdmin]
  );

  // Memories CRUD
  const addMemory = useCallback(
    async (input: Omit<LegacyMemory, 'id'>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const id = uid('mem');
      const payload = {
        year: Math.max(1900, Math.min(2100, Math.round(input.year || new Date().getFullYear()))),
        season: Math.max(1, Math.min(200, Math.round(input.season || 1))),
        dateLabel: input.dateLabel.trim().slice(0, 120),
        title: input.title.trim().slice(0, 200),
        summary: input.summary.trim().slice(0, 600),
        story: input.story.trim().slice(0, 8000),
        highlight: input.highlight.trim().slice(0, 200),
        imageKey: input.imageKey,
        imageUrl: sanitizeImageUrl(input.imageUrl),
        imageTransform: normalizeImageTransform(input.imageTransform),
      };
      setLegacy((prev) => ({
        ...prev,
        memories: [{ id, ...payload }, ...prev.memories],
      }));
      try {
        await setDoc(doc(getActiveDb(), 'memories', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `memories/${id}`);
        return {
          ok: false,
          error: pickLang('পোস্ট প্রকাশ করা যায়নি।', 'Failed to publish post.'),
        };
      }
    },
    [isAdmin]
  );

  const updateMemory = useCallback(
    async (id: string, patch: Partial<LegacyMemory>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const existing = legacy.memories.find((m) => m.id === id);
      if (!existing) {
        return { ok: false, error: pickLang('পোস্ট পাওয়া যায়নি।', 'Post not found.') };
      }
      const merged = { ...existing, ...patch };
      const payload = {
        year: Math.max(1900, Math.min(2100, Math.round(merged.year || new Date().getFullYear()))),
        season: Math.max(1, Math.min(200, Math.round(merged.season || 1))),
        dateLabel: merged.dateLabel.trim().slice(0, 120),
        title: merged.title.trim().slice(0, 200),
        summary: merged.summary.trim().slice(0, 600),
        story: merged.story.trim().slice(0, 8000),
        highlight: merged.highlight.trim().slice(0, 200),
        imageKey: merged.imageKey,
        imageUrl: sanitizeImageUrl(merged.imageUrl),
        imageTransform: normalizeImageTransform(merged.imageTransform),
      };
      setLegacy((prev) => ({
        ...prev,
        memories: prev.memories.map((m) => (m.id === id ? { id, ...payload } : m)),
      }));
      try {
        await updateDoc(doc(getActiveDb(), 'memories', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch {
        try {
          await setDoc(doc(getActiveDb(), 'memories', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return { ok: true };
        } catch (err2) {
          handleFirestoreError(err2, OperationType.UPDATE, `memories/${id}`);
          return {
            ok: false,
            error: pickLang('পোস্ট আপডেট করা যায়নি।', 'Failed to update post.'),
          };
        }
      }
    },
    [isAdmin, legacy.memories]
  );

  const deleteMemory = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      setLegacy((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
      }));
      try {
        await deleteDoc(doc(getActiveDb(), 'memories', id));
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `memories/${id}`);
        return { ok: false, error: pickLang('পোস্ট মোছা যায়নি।', 'Failed to delete post.') };
      }
    },
    [isAdmin]
  );

  // Archived Tournaments CRUD
  const addTournament = useCallback(
    async (input: Omit<ArchivedTournament, 'id'>): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const id = uid('tour');
      const payload = {
        name: input.name.trim().slice(0, 200),
        year: Math.max(1900, Math.min(2100, Math.round(input.year || new Date().getFullYear()))),
        season: Math.max(1, Math.min(200, Math.round(input.season || 1))),
        dateRange: input.dateRange.trim().slice(0, 160),
        champion: input.champion.trim().slice(0, 200),
        runnerUp: input.runnerUp.trim().slice(0, 200),
        finalScore: input.finalScore.trim().slice(0, 80),
        participants: input.participants.slice(0, 100),
        notes: input.notes.trim().slice(0, 2000),
        imageKey: input.imageKey,
        imageUrl: sanitizeImageUrl(input.imageUrl),
        imageTransform: normalizeImageTransform(input.imageTransform),
        championPhotoUrl: sanitizeImageUrl(input.championPhotoUrl),
        championPhotoTransform: normalizeImageTransform(input.championPhotoTransform),
        runnerUpPhotoUrl: sanitizeImageUrl(input.runnerUpPhotoUrl),
        runnerUpPhotoTransform: normalizeImageTransform(input.runnerUpPhotoTransform),
        mvpPlayerId: String(input.mvpPlayerId ?? '').trim().slice(0, 120),
        mvpName: String(input.mvpName ?? '').trim().slice(0, 120),
        teamCarryPlayerId: String(input.teamCarryPlayerId ?? '').trim().slice(0, 120),
        teamCarryName: String(input.teamCarryName ?? '').trim().slice(0, 120),
        hasThirdPlace:
          typeof input.hasThirdPlace === 'boolean'
            ? input.hasThirdPlace
            : input.thirdPlaceStatus === 'played',
        thirdPlaceStatus: (input.thirdPlaceStatus === 'played' ||
        input.thirdPlaceStatus === 'cancelled'
          ? input.thirdPlaceStatus
          : 'none') as ThirdPlaceStatus,
        thirdPlaceWinner: String(input.thirdPlaceWinner ?? '').trim().slice(0, 200),
        thirdPlaceScore: String(input.thirdPlaceScore ?? '').trim().slice(0, 80),
        table: input.table.slice(0, 100),
      };
      setLegacy((prev) => ({
        ...prev,
        tournaments: [{ id, ...payload }, ...prev.tournaments],
      }));
      try {
        await setDoc(doc(getActiveDb(), 'tournamentsHistory', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `tournamentsHistory/${id}`);
        return {
          ok: false,
          error: pickLang(
            'টুর্নামেন্ট আর্কাইভে যোগ করা যায়নি।',
            'Failed to archive tournament.'
          ),
        };
      }
    },
    [isAdmin]
  );

  const updateTournament = useCallback(
    async (
      id: string,
      patch: Partial<ArchivedTournament>
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const existing = legacy.tournaments.find((t) => t.id === id);
      if (!existing) {
        return {
          ok: false,
          error: pickLang('টুর্নামেন্ট পাওয়া যায়নি।', 'Tournament not found.'),
        };
      }
      const merged = { ...existing, ...patch };
      const payload = {
        name: merged.name.trim().slice(0, 200),
        year: Math.max(1900, Math.min(2100, Math.round(merged.year || new Date().getFullYear()))),
        season: Math.max(1, Math.min(200, Math.round(merged.season || 1))),
        dateRange: merged.dateRange.trim().slice(0, 160),
        champion: merged.champion.trim().slice(0, 200),
        runnerUp: merged.runnerUp.trim().slice(0, 200),
        finalScore: merged.finalScore.trim().slice(0, 80),
        participants: merged.participants.slice(0, 100),
        notes: merged.notes.trim().slice(0, 2000),
        imageKey: merged.imageKey,
        imageUrl: sanitizeImageUrl(merged.imageUrl),
        imageTransform: normalizeImageTransform(merged.imageTransform),
        championPhotoUrl: sanitizeImageUrl(merged.championPhotoUrl),
        championPhotoTransform: normalizeImageTransform(merged.championPhotoTransform),
        runnerUpPhotoUrl: sanitizeImageUrl(merged.runnerUpPhotoUrl),
        runnerUpPhotoTransform: normalizeImageTransform(merged.runnerUpPhotoTransform),
        mvpPlayerId: String(merged.mvpPlayerId ?? '').trim().slice(0, 120),
        mvpName: String(merged.mvpName ?? '').trim().slice(0, 120),
        teamCarryPlayerId: String(merged.teamCarryPlayerId ?? '').trim().slice(0, 120),
        teamCarryName: String(merged.teamCarryName ?? '').trim().slice(0, 120),
        hasThirdPlace:
          typeof merged.hasThirdPlace === 'boolean'
            ? merged.hasThirdPlace
            : merged.thirdPlaceStatus === 'played',
        thirdPlaceStatus: (merged.thirdPlaceStatus === 'played' ||
        merged.thirdPlaceStatus === 'cancelled'
          ? merged.thirdPlaceStatus
          : 'none') as ThirdPlaceStatus,
        thirdPlaceWinner: String(merged.thirdPlaceWinner ?? '').trim().slice(0, 200),
        thirdPlaceScore: String(merged.thirdPlaceScore ?? '').trim().slice(0, 80),
        table: merged.table.slice(0, 100),
      };
      setLegacy((prev) => ({
        ...prev,
        tournaments: prev.tournaments.map((t) => (t.id === id ? { id, ...payload } : t)),
      }));
      try {
        await updateDoc(doc(getActiveDb(), 'tournamentsHistory', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'not-found') {
          try {
            await setDoc(doc(getActiveDb(), 'tournamentsHistory', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { ok: true };
          } catch (err2) {
            handleFirestoreError(err2, OperationType.CREATE, `tournamentsHistory/${id}`);
            return {
              ok: false,
              error: pickLang('টুর্নামেন্ট আপডেট করা যায়নি।', 'Failed to update tournament.'),
            };
          }
        }
        handleFirestoreError(err, OperationType.UPDATE, `tournamentsHistory/${id}`);
        return {
          ok: false,
          error: pickLang('টুর্নামেন্ট আপডেট করা যায়নি।', 'Failed to update tournament.'),
        };
      }
    },
    [isAdmin, legacy.tournaments]
  );

  const upsertTournament = useCallback(
    async (
      id: string,
      input: Omit<ArchivedTournament, 'id'>
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      const docRef = doc(getActiveDb(), 'tournamentsHistory', id);
      const localExisting = legacy.tournaments.find((t) => t.id === id);
      let remoteExisting: Record<string, unknown> | undefined;
      let existsRemotely = false;
      try {
        const snap = await getDoc(docRef);
        existsRemotely = snap.exists();
        remoteExisting = snap.exists() ? (snap.data() as Record<string, unknown>) : undefined;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `tournamentsHistory/${id}`);
        return {
          ok: false,
          error: pickLang(
            'টুর্নামেন্ট অটো-আর্কাইভ করা যায়নি।',
            'Failed to auto-archive tournament.'
          ),
        };
      }
      const prevImageKey =
        localExisting?.imageKey ??
        (remoteExisting?.imageKey === 'smash' || remoteExisting?.imageKey === 'hero'
          ? remoteExisting.imageKey
          : undefined);
      const prevString = (
        key:
          | 'imageUrl'
          | 'championPhotoUrl'
          | 'runnerUpPhotoUrl'
          | 'mvpPlayerId'
          | 'mvpName'
          | 'teamCarryPlayerId'
          | 'teamCarryName'
      ): string => {
        const lv = localExisting?.[key];
        if (typeof lv === 'string' && lv) return lv;
        const rv = remoteExisting?.[key];
        return typeof rv === 'string' ? rv : '';
      };
      const prevTransform = (
        key: 'imageTransform' | 'championPhotoTransform' | 'runnerUpPhotoTransform'
      ) => localExisting?.[key] ?? remoteExisting?.[key];

      const payload = {
        name: input.name.trim().slice(0, 200) || 'Tournament',
        year: Math.max(1900, Math.min(2100, Math.round(input.year || new Date().getFullYear()))),
        season: Math.max(1, Math.min(200, Math.round(input.season || 1))),
        dateRange: input.dateRange.trim().slice(0, 160),
        champion: input.champion.trim().slice(0, 200),
        runnerUp: input.runnerUp.trim().slice(0, 200),
        finalScore: input.finalScore.trim().slice(0, 80),
        participants: input.participants.slice(0, 100),
        notes: input.notes.trim().slice(0, 2000),
        imageKey: prevImageKey ?? input.imageKey,
        imageUrl: sanitizeImageUrl(input.imageUrl || prevString('imageUrl')),
        imageTransform: normalizeImageTransform(
          input.imageTransform ?? prevTransform('imageTransform')
        ),
        championPhotoUrl: sanitizeImageUrl(
          input.championPhotoUrl || prevString('championPhotoUrl')
        ),
        championPhotoTransform: normalizeImageTransform(
          input.championPhotoTransform ?? prevTransform('championPhotoTransform')
        ),
        runnerUpPhotoUrl: sanitizeImageUrl(
          input.runnerUpPhotoUrl || prevString('runnerUpPhotoUrl')
        ),
        runnerUpPhotoTransform: normalizeImageTransform(
          input.runnerUpPhotoTransform ?? prevTransform('runnerUpPhotoTransform')
        ),
        mvpPlayerId: String(input.mvpPlayerId || prevString('mvpPlayerId')).trim().slice(0, 120),
        mvpName: String(input.mvpName || prevString('mvpName')).trim().slice(0, 120),
        teamCarryPlayerId: String(input.teamCarryPlayerId || prevString('teamCarryPlayerId'))
          .trim()
          .slice(0, 120),
        teamCarryName: String(input.teamCarryName || prevString('teamCarryName'))
          .trim()
          .slice(0, 120),
        hasThirdPlace:
          typeof input.hasThirdPlace === 'boolean'
            ? input.hasThirdPlace
            : input.thirdPlaceStatus === 'played',
        thirdPlaceStatus: (input.thirdPlaceStatus === 'played' ||
        input.thirdPlaceStatus === 'cancelled'
          ? input.thirdPlaceStatus
          : 'none') as ThirdPlaceStatus,
        thirdPlaceWinner: String(input.thirdPlaceWinner ?? '').trim().slice(0, 200),
        thirdPlaceScore: String(input.thirdPlaceScore ?? '').trim().slice(0, 80),
        table: input.table.slice(0, 100),
      };
      try {
        if (existsRemotely) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setLegacy((prev) => {
          const exists = prev.tournaments.some((t) => t.id === id);
          return {
            ...prev,
            tournaments: exists
              ? prev.tournaments.map((t) => (t.id === id ? { id, ...payload } : t))
              : [{ id, ...payload }, ...prev.tournaments],
          };
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(
          err,
          existsRemotely ? OperationType.UPDATE : OperationType.CREATE,
          `tournamentsHistory/${id}`
        );
        return {
          ok: false,
          error: pickLang(
            'টুর্নামেন্ট অটো-আর্কাইভ করা যায়নি।',
            'Failed to auto-archive tournament.'
          ),
        };
      }
    },
    [isAdmin, legacy.tournaments]
  );

  const deleteTournament = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) {
        return {
          ok: false,
          error: pickLang('শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।', 'Only admin can make changes.'),
        };
      }
      setLegacy((prev) => ({
        ...prev,
        tournaments: prev.tournaments.filter((t) => t.id !== id),
      }));
      try {
        await deleteDoc(doc(getActiveDb(), 'tournamentsHistory', id));
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tournamentsHistory/${id}`);
        return {
          ok: false,
          error: pickLang('টুর্নামেন্ট মোছা যায়নি।', 'Failed to delete tournament.'),
        };
      }
    },
    [isAdmin]
  );

  const publishSeedToFirebase = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) {
      return {
        ok: false,
        error: pickLang('শুধু অ্যাডমিন ডেটা সিঙ্ক করতে পারবেন।', 'Only admin can sync data.'),
      };
    }
    setSyncing(true);
    setSyncError(null);
    try {
      const seed = legacy;
      const batch = writeBatch(getActiveDb());

      batch.set(doc(getActiveDb(), 'club', 'main'), {
        brandName: seed.club.brandName.trim().slice(0, 100) || 'Court Legacy',
        foundedYear: Math.round(Number(seed.club.foundedYear) || 2018),
        currentSeason: Math.round(Number(seed.club.currentSeason) || 1),
        heroTitle: seed.club.heroTitle.trim().slice(0, 200),
        heroSubtitle: seed.club.heroSubtitle.trim().slice(0, 400),
        introText: seed.club.introText.trim().slice(0, 1500),
        courtLocation: seed.club.courtLocation.trim().slice(0, 200),
        tagline: seed.club.tagline.trim().slice(0, 160),
        heroImageUrl: sanitizeImageUrl(seed.club.heroImageUrl),
        updatedAt: serverTimestamp(),
      });

      for (const mem of seed.memories) {
        batch.set(doc(getActiveDb(), 'memories', mem.id), {
          year: Math.round(mem.year),
          season: Math.round(mem.season),
          dateLabel: mem.dateLabel.slice(0, 120),
          title: mem.title.slice(0, 200),
          summary: mem.summary.slice(0, 600),
          story: mem.story.slice(0, 8000),
          highlight: mem.highlight.slice(0, 200),
          imageKey: mem.imageKey,
          imageUrl: sanitizeImageUrl(mem.imageUrl),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const p of seed.players) {
        batch.set(doc(getActiveDb(), 'legacyPlayers', p.id), {
          name: p.name.slice(0, 120),
          role: p.role.slice(0, 140),
          joinedSeason: Math.round(p.joinedSeason),
          seasonsPlayed: p.seasonsPlayed.slice(0, 50),
          titles: Math.round(p.titles),
          runnersUp: Math.round(p.runnersUp),
          favoriteShot: p.favoriteShot.slice(0, 140),
          bio: p.bio.slice(0, 2000),
          photoUrl: sanitizeImageUrl(p.photoUrl),
          badges: Array.isArray(p.badges) ? p.badges.slice(0, 30) : [],
          generation: normalizePlayerGeneration(p.generation),
          playerStatus: normalizePlayerStatusMode(p.playerStatus),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const t of seed.tournaments) {
        batch.set(doc(getActiveDb(), 'tournamentsHistory', t.id), {
          name: t.name.slice(0, 200),
          year: Math.round(t.year),
          season: Math.round(t.season),
          dateRange: t.dateRange.slice(0, 160),
          champion: t.champion.slice(0, 200),
          runnerUp: t.runnerUp.slice(0, 200),
          finalScore: t.finalScore.slice(0, 80),
          participants: t.participants.slice(0, 100),
          notes: t.notes.slice(0, 2000),
          imageKey: t.imageKey,
          imageUrl: sanitizeImageUrl(t.imageUrl),
          table: t.table.slice(0, 100),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setSyncing(false);
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_publish_legacy');
      setSyncing(false);
      setSyncError(pickLang('Firebase-এ প্রকাশ করা যায়নি।', 'Failed to publish to Firebase.'));
      return {
        ok: false,
        error: pickLang(
          'Firebase-এ প্রাথমিক ডেটা প্রকাশ করা যায়নি।',
          'Failed to publish initial data to Firebase.'
        ),
      };
    }
  }, [isAdmin, legacy]);

  const resetLegacyMock = useCallback(() => {
    setLegacy(createInitialLegacyData());
  }, []);

  const hasRemoteData =
    remoteHasClub ||
    remoteCounts.memories > 0 ||
    remoteCounts.players > 0 ||
    remoteCounts.tournaments > 0;

  return {
    legacy,
    hasRemoteData,
    remoteCounts,
    syncing,
    syncError,
    updateClub,
    addPlayer,
    updatePlayer,
    deletePlayer,
    addMemory,
    updateMemory,
    deleteMemory,
    addTournament,
    updateTournament,
    upsertTournament,
    deleteTournament,
    publishSeedToFirebase,
    resetLegacyMock,
  };
}
