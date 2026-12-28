import { useCallback, useEffect, useState } from 'react';
import { createInitialLegacyData } from '../data/legacyMock';
import type {
  ArchivedTournament,
  LegacyClubInfo,
  LegacyMemory,
  LegacyPlayer,
  LegacyState,
} from '../types/legacy';
import { uid } from '../utils/tournament';

const LEGACY_STORAGE_KEY = 'court_legacy_archive_v1';

function loadLegacyState(): LegacyState {
  if (typeof window === 'undefined') return createInitialLegacyData();
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createInitialLegacyData();
    const parsed = JSON.parse(raw) as Partial<LegacyState>;
    const seed = createInitialLegacyData();
    if (!parsed || typeof parsed !== 'object' || !parsed.club) return seed;
    return {
      version: 1,
      club: { ...seed.club, ...parsed.club },
      players: Array.isArray(parsed.players) ? parsed.players : seed.players,
      memories: Array.isArray(parsed.memories) ? parsed.memories : seed.memories,
      tournaments: Array.isArray(parsed.tournaments) ? parsed.tournaments : seed.tournaments,
    };
  } catch {
    return createInitialLegacyData();
  }
}

export function useLegacyStore() {
  const [legacy, setLegacy] = useState<LegacyState>(loadLegacyState);

  useEffect(() => {
    try {
      window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    } catch {
      // Storage unavailable or full
    }
  }, [legacy]);

  const updateClub = useCallback((patch: Partial<LegacyClubInfo>) => {
    setLegacy((prev) => ({ ...prev, club: { ...prev.club, ...patch } }));
  }, []);

  // Players CRUD
  const addPlayer = useCallback((input: Omit<LegacyPlayer, 'id'>) => {
    setLegacy((prev) => ({
      ...prev,
      players: [{ ...input, id: uid('lp') }, ...prev.players],
    }));
  }, []);

  const updatePlayer = useCallback((id: string, patch: Partial<LegacyPlayer>) => {
    setLegacy((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deletePlayer = useCallback((id: string) => {
    setLegacy((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== id),
    }));
  }, []);

  // Memories CRUD
  const addMemory = useCallback((input: Omit<LegacyMemory, 'id'>) => {
    setLegacy((prev) => ({
      ...prev,
      memories: [{ ...input, id: uid('mem') }, ...prev.memories],
    }));
  }, []);

  const updateMemory = useCallback((id: string, patch: Partial<LegacyMemory>) => {
    setLegacy((prev) => ({
      ...prev,
      memories: prev.memories.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, []);

  const deleteMemory = useCallback((id: string) => {
    setLegacy((prev) => ({
      ...prev,
      memories: prev.memories.filter((m) => m.id !== id),
    }));
  }, []);

  // Archived Tournaments CRUD
  const addTournament = useCallback((input: Omit<ArchivedTournament, 'id'>) => {
    setLegacy((prev) => ({
      ...prev,
      tournaments: [{ ...input, id: uid('tour') }, ...prev.tournaments],
    }));
  }, []);

  const updateTournament = useCallback((id: string, patch: Partial<ArchivedTournament>) => {
    setLegacy((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTournament = useCallback((id: string) => {
    setLegacy((prev) => ({
      ...prev,
      tournaments: prev.tournaments.filter((t) => t.id !== id),
    }));
  }, []);

  const resetLegacyMock = useCallback(() => {
    setLegacy(createInitialLegacyData());
  }, []);

  return {
    legacy,
    updateClub,
    addPlayer,
    updatePlayer,
    deletePlayer,
    addMemory,
    updateMemory,
    deleteMemory,
    addTournament,
    updateTournament,
    deleteTournament,
    resetLegacyMock,
  };
}
