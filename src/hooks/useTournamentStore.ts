import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { createDefaultKnockout, createEmptyTournament, createSeedTournament } from '../data/seed';
import { getActiveDb, handleFirestoreError, OperationType } from '../firebase';
import type {
  GameSetScore,
  Group,
  KnockoutFormat,
  KnockoutMatch,
  KnockoutSlotKey,
  KnockoutState,
  Match,
  PlayerEntry,
  Team,
  TournamentSettings,
  TournamentState,
} from '../types';
import { pickLang } from '../utils/lang';
import { generateRoundRobinSchedule, uid } from '../utils/tournament';

const STORAGE_KEY = 'badminton_tournament_state_v1';

/** Recursively removes object properties with `undefined` values so Firestore writes never fail. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val);
      }
    }
    return out as T;
  }
  return value;
}

function normalizeKnockout(raw: Partial<KnockoutState> | undefined, groups: Group[]): KnockoutState {
  const def = createDefaultKnockout(groups[0]?.id ?? null, groups[1]?.id ?? null);
  if (!raw || typeof raw !== 'object') return def;
  return {
    format:
      raw.format === 'cross' || raw.format === 'custom' || raw.format === 'champion_vs_champion'
        ? raw.format
        : 'champion_vs_champion',
    group1Id: raw.group1Id ?? def.group1Id,
    group2Id: raw.group2Id ?? def.group2Id,
    enableThirdPlace: raw.enableThirdPlace !== false,
    sf1: { ...def.sf1, ...(raw.sf1 ?? {}) },
    sf2: { ...def.sf2, ...(raw.sf2 ?? {}) },
    thirdPlace: { ...def.thirdPlace!, ...(raw.thirdPlace ?? {}) },
    final: { ...def.final, ...(raw.final ?? {}) },
  };
}

function normalizeRemoteTournament(parsed: Partial<TournamentState>): TournamentState {
  const seed = createSeedTournament();
  const groups = Array.isArray(parsed.groups) ? parsed.groups : [];
  return {
    version: 1,
    settings: { ...seed.settings, ...(parsed.settings ?? {}) },
    captains: Array.isArray(parsed.captains) ? parsed.captains : [],
    players: Array.isArray(parsed.players) ? parsed.players : [],
    teams: Array.isArray(parsed.teams) ? parsed.teams : [],
    groups,
    matches: Array.isArray(parsed.matches) ? parsed.matches : [],
    knockout: normalizeKnockout(parsed.knockout, groups),
    lastDrawAt: typeof parsed.lastDrawAt === 'number' ? parsed.lastDrawAt : null,
  };
}

function loadInitialState(): TournamentState {
  if (typeof window === 'undefined') return createSeedTournament();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedTournament();
    const parsed = JSON.parse(raw) as Partial<TournamentState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.groups) || !Array.isArray(parsed.teams)) {
      return createSeedTournament();
    }
    return normalizeRemoteTournament(parsed);
  } catch {
    return createSeedTournament();
  }
}

export function useTournamentStore(isAdmin: boolean, sessionKey = 'default') {
  const [state, setState] = useState<TournamentState>(loadInitialState);
  const [lastSavedAt, setLastSavedAt] = useState<number>(Date.now());
  const [isRemoteLive, setIsRemoteLive] = useState<boolean>(false);
  const [cloudSaving, setCloudSaving] = useState<boolean>(false);
  const dirtyRef = useRef<boolean>(false);
  const writeTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<TournamentState>(state);
  latestStateRef.current = state;

  // Real-time listener: every viewer & approved player sees live admin updates instantly
  useEffect(() => {
    const ref = doc(getActiveDb(), 'liveTournament', 'current');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setIsRemoteLive(true);
          if (dirtyRef.current && isAdmin) {
            return;
          }
          const remote = normalizeRemoteTournament(snap.data() as Partial<TournamentState>);
          setState(remote);
          setLastSavedAt(Date.now());
        } else {
          setIsRemoteLive(false);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'liveTournament/current');
      }
    );
    return () => unsub();
  }, [isAdmin, sessionKey]);

  // Persist local cache immediately
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastSavedAt(Date.now());
    } catch {
      // Storage quota exceeded or unavailable; keep running in memory
    }
  }, [state]);

  const pushLiveToFirestore = useCallback(
    async (snapshot: TournamentState): Promise<boolean> => {
      if (!isAdmin) return false;
      setCloudSaving(true);
      try {
        await setDoc(doc(getActiveDb(), 'liveTournament', 'current'), {
          version: 1,
          settings: {
            title: String(snapshot.settings.title || 'Badminton Tournament').slice(0, 200),
            subtitle: String(snapshot.settings.subtitle || '').slice(0, 300),
            tagline: String(snapshot.settings.tagline || '').slice(0, 200),
            defaultDeuceRule: Boolean(snapshot.settings.defaultDeuceRule),
            showPartnerInPoster: Boolean(snapshot.settings.showPartnerInPoster),
            defaultMatchTime: String(snapshot.settings.defaultMatchTime || '21:00').slice(0, 10),
            matchFormat: snapshot.settings.matchFormat === 'triple' ? 'triple' : 'single',
          },
          captains: stripUndefined(snapshot.captains.slice(0, 100)),
          players: stripUndefined(snapshot.players.slice(0, 100)),
          teams: stripUndefined(snapshot.teams.slice(0, 100)),
          groups: stripUndefined(snapshot.groups.slice(0, 40)),
          matches: stripUndefined(snapshot.matches.slice(0, 300)),
          knockout: stripUndefined(snapshot.knockout),
          lastDrawAt: typeof snapshot.lastDrawAt === 'number' ? Math.round(snapshot.lastDrawAt) : null,
          updatedAt: serverTimestamp(),
        });
        dirtyRef.current = false;
        setIsRemoteLive(true);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'liveTournament/current');
        return false;
      } finally {
        setCloudSaving(false);
      }
    },
    [isAdmin]
  );

  // Wrapper around setState so only Admin actions trigger debounced cloud writes
  const updateState = useCallback(
    (updater: TournamentState | ((prev: TournamentState) => TournamentState)) => {
      if (!isAdmin) return;
      dirtyRef.current = true;
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (writeTimerRef.current !== null) {
          window.clearTimeout(writeTimerRef.current);
        }
        writeTimerRef.current = window.setTimeout(() => {
          void pushLiveToFirestore(next);
        }, 350);
        return next;
      });
    },
    [isAdmin, pushLiveToFirestore]
  );

  useEffect(() => {
    return () => {
      if (writeTimerRef.current !== null) {
        window.clearTimeout(writeTimerRef.current);
      }
    };
  }, []);

  const publishLiveNow = useCallback(async () => {
    if (!isAdmin) return;
    dirtyRef.current = true;
    await pushLiveToFirestore(latestStateRef.current);
  }, [isAdmin, pushLiveToFirestore]);

  // Settings
  const updateSettings = useCallback((patch: Partial<TournamentSettings>) => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, [updateState]);

  // Captains & Players
  const addCaptain = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => {
      if (prev.captains.length >= 10) return prev;
      return { ...prev, captains: [...prev.captains, { id: uid('cap'), name: trimmed }] };
    });
  }, [updateState]);

  const addCaptainsBulk = useCallback((names: string[]) => {
    updateState((prev) => {
      const remaining = 10 - prev.captains.length;
      if (remaining <= 0) return prev;
      const toAdd: PlayerEntry[] = names
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, remaining)
        .map((name) => ({ id: uid('cap'), name }));
      return { ...prev, captains: [...prev.captains, ...toAdd] };
    });
  }, [updateState]);

  const removeCaptain = useCallback((id: string) => {
    updateState((prev) => ({
      ...prev,
      captains: prev.captains.filter((c) => c.id !== id),
    }));
  }, [updateState]);

  const updateCaptainName = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      captains: prev.captains.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
    }));
  }, [updateState]);

  const addPlayer = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => {
      if (prev.players.length >= 10) return prev;
      return { ...prev, players: [...prev.players, { id: uid('plr'), name: trimmed }] };
    });
  }, [updateState]);

  const addPlayersBulk = useCallback((names: string[]) => {
    updateState((prev) => {
      const remaining = 10 - prev.players.length;
      if (remaining <= 0) return prev;
      const toAdd: PlayerEntry[] = names
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, remaining)
        .map((name) => ({ id: uid('plr'), name }));
      return { ...prev, players: [...prev.players, ...toAdd] };
    });
  }, [updateState]);

  const removePlayer = useCallback((id: string) => {
    updateState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== id),
    }));
  }, [updateState]);

  const updatePlayerName = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === id ? { ...p, name: trimmed } : p)),
    }));
  }, [updateState]);

  // Commit drawn teams (clears old matches & knockout when teams are re-drawn)
  const commitDrawnTeams = useCallback((teams: Team[], clearMatches = true) => {
    updateState((prev) => ({
      ...prev,
      teams,
      matches: clearMatches ? [] : prev.matches,
      knockout: clearMatches
        ? createDefaultKnockout(prev.groups[0]?.id ?? null, prev.groups[1]?.id ?? null)
        : prev.knockout,
      lastDrawAt: Date.now(),
    }));
  }, [updateState]);

  // Manual team creation
  const addManualTeam = useCallback(
    (input: { captainName: string; playerName: string; teamName?: string; groupId: string | null }) => {
      const capName = input.captainName.trim();
      const plrName = input.playerName.trim();
      if (!capName || !plrName) return;
      updateState((prev) => {
        const nextSeed = prev.teams.length > 0 ? Math.max(...prev.teams.map((t) => t.seedOrder)) + 1 : 1;
        const newTeam: Team = {
          id: uid('team'),
          captainId: uid('cap'),
          captainName: capName,
          playerId: uid('plr'),
          playerName: plrName,
          name: input.teamName?.trim() || `${capName} ${pickLang('ও', '&')} ${plrName}`,
          groupId: input.groupId,
          seedOrder: nextSeed,
        };
        return { ...prev, teams: [...prev.teams, newTeam] };
      });
    },
    [updateState]
  );

  // Full manual edit + account linking for an existing team
  const updateTeamFull = useCallback(
    (
      teamId: string,
      patch: {
        captainName?: string;
        playerName?: string;
        captainAccountId?: string | null;
        playerAccountId?: string | null;
        name?: string;
        groupId?: string | null;
      }
    ) => {
      updateState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => {
          if (t.id !== teamId) return t;
          const captainName = patch.captainName !== undefined ? patch.captainName.trim() || t.captainName : t.captainName;
          const playerName = patch.playerName !== undefined ? patch.playerName.trim() || t.playerName : t.playerName;
          const sep = pickLang('ও', '&');
          const autoName = `${captainName} ${sep} ${playerName}`;
          const name =
            patch.name !== undefined
              ? patch.name.trim() || autoName
              : t.name === `${t.captainName} ও ${t.playerName}` ||
                t.name === `${t.captainName} & ${t.playerName}`
              ? autoName
              : t.name;
          const next: Team = {
            ...t,
            captainName,
            playerName,
            name,
            groupId: patch.groupId !== undefined ? patch.groupId : t.groupId,
          };
          if (patch.captainAccountId === null) delete next.captainAccountId;
          else if (patch.captainAccountId !== undefined) next.captainAccountId = patch.captainAccountId;
          if (patch.playerAccountId === null) delete next.playerAccountId;
          else if (patch.playerAccountId !== undefined) next.playerAccountId = patch.playerAccountId;
          return stripUndefined(next);
        }),
      }));
    },
    [updateState]
  );

  const deleteTeam = useCallback((teamId: string) => {
    updateState((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId),
      matches: prev.matches
        .filter((m) => m.teamAId !== teamId && m.teamBId !== teamId)
        .map((m, idx) => ({ ...m, matchNumber: idx + 1 })),
    }));
  }, [updateState]);

  const swapTeamPartners = useCallback((teamAId: string, teamBId: string) => {
    updateState((prev) => {
      const a = prev.teams.find((t) => t.id === teamAId);
      const b = prev.teams.find((t) => t.id === teamBId);
      if (!a || !b || a.id === b.id) return prev;
      return {
        ...prev,
        teams: prev.teams.map((t) => {
          if (t.id === teamAId) {
            const next: Team = {
              ...t,
              playerId: b.playerId,
              playerName: b.playerName,
              name: `${t.captainName} ${pickLang('ও', '&')} ${b.playerName}`,
            };
            if (b.playerAccountId) next.playerAccountId = b.playerAccountId;
            else delete next.playerAccountId;
            return next;
          }
          if (t.id === teamBId) {
            const next: Team = {
              ...t,
              playerId: a.playerId,
              playerName: a.playerName,
              name: `${t.captainName} ${pickLang('ও', '&')} ${a.playerName}`,
            };
            if (a.playerAccountId) next.playerAccountId = a.playerAccountId;
            else delete next.playerAccountId;
            return next;
          }
          return t;
        }),
      };
    });
  }, [updateState]);

  const updateTeamName = useCallback((teamId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? { ...t, name: trimmed } : t)),
    }));
  }, [updateState]);

  const assignTeamToGroup = useCallback((teamId: string, groupId: string | null) => {
    updateState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? { ...t, groupId } : t)),
    }));
  }, [updateState]);

  // Groups
  const addGroup = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => {
      const nextOrder = prev.groups.length > 0 ? Math.max(...prev.groups.map((g) => g.order)) + 1 : 1;
      const group: Group = { id: uid('grp'), name: trimmed, order: nextOrder };
      return { ...prev, groups: [...prev.groups, group] };
    });
  }, [updateState]);

  const renameGroup = useCallback((groupId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, name: trimmed } : g)),
    }));
  }, [updateState]);

  const deleteGroup = useCallback((groupId: string) => {
    updateState((prev) => ({
      ...prev,
      groups: prev.groups.filter((g) => g.id !== groupId),
      teams: prev.teams.map((t) => (t.groupId === groupId ? { ...t, groupId: null } : t)),
      matches: prev.matches.filter((m) => m.groupId !== groupId),
    }));
  }, [updateState]);

  const autoBalanceGroups = useCallback(() => {
    updateState((prev) => {
      if (prev.groups.length === 0 || prev.teams.length === 0) return prev;
      const sortedGroups = [...prev.groups].sort((a, b) => a.order - b.order);
      const updatedTeams = prev.teams.map((team, idx) => ({
        ...team,
        groupId: sortedGroups[idx % sortedGroups.length].id,
      }));
      return { ...prev, teams: updatedTeams };
    });
  }, [updateState]);

  // Matches
  const addMatch = useCallback((input: Omit<Match, 'id' | 'matchNumber' | 'scoreA' | 'scoreB' | 'completed'>) => {
    updateState((prev) => {
      const nextNum =
        prev.matches.length > 0 ? Math.max(...prev.matches.map((m) => m.matchNumber)) + 1 : 1;
      const match: Match = stripUndefined({
        ...input,
        id: uid('match'),
        matchNumber: nextNum,
        scoreA: null,
        scoreB: null,
        completed: false,
      });
      return { ...prev, matches: [...prev.matches, match] };
    });
  }, [updateState]);

  const updateMatchMeta = useCallback(
    (matchId: string, patch: Partial<Pick<Match, 'dayLabel' | 'dateLabel' | 'timeLabel' | 'groupId' | 'teamAId' | 'teamBId'>>) => {
      updateState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => (m.id === matchId ? stripUndefined({ ...m, ...patch }) : m)),
      }));
    },
    [updateState]
  );

  const deleteMatch = useCallback((matchId: string) => {
    updateState((prev) => {
      const remaining = prev.matches
        .filter((m) => m.id !== matchId)
        .map((m, idx) => ({ ...m, matchNumber: idx + 1 }));
      return { ...prev, matches: remaining };
    });
  }, [updateState]);

  const saveMatchScore = useCallback(
    (
      matchId: string,
      scoreA: number,
      scoreB: number,
      deuceRule: boolean,
      sets?: GameSetScore[],
      completed = true
    ) => {
      updateState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const next: Match = {
            ...m,
            scoreA,
            scoreB,
            deuceRule,
            completed,
            updatedAt: Date.now(),
          };
          if (Array.isArray(sets) && sets.length >= 1) {
            next.sets = sets.map((s) => ({ a: s.a, b: s.b }));
          } else {
            delete next.sets;
          }
          return next;
        }),
      }));
    },
    [updateState]
  );

  const clearMatchScore = useCallback((matchId: string) => {
    updateState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const next: Match = { ...m, scoreA: null, scoreB: null, completed: false, updatedAt: Date.now() };
        delete next.sets;
        return next;
      }),
    }));
  }, [updateState]);

  const autoScheduleRoundRobin = useCallback(
    (matchesPerDay: number, startDateIso: string, replaceExisting: boolean) => {
      updateState((prev) => {
        const generated = generateRoundRobinSchedule(
          prev.groups,
          prev.teams,
          matchesPerDay,
          startDateIso,
          prev.settings.defaultDeuceRule
        );
        if (replaceExisting) {
          return { ...prev, matches: generated };
        }
        const existingKeys = new Set(
          prev.matches.map((m) => [m.groupId, m.teamAId, m.teamBId].sort().join('::'))
        );
        const startNum =
          prev.matches.length > 0 ? Math.max(...prev.matches.map((m) => m.matchNumber)) + 1 : 1;
        const fresh = generated
          .filter((g) => !existingKeys.has([g.groupId, g.teamAId, g.teamBId].sort().join('::')))
          .map((m, idx) => ({ ...m, matchNumber: startNum + idx }));
        return { ...prev, matches: [...prev.matches, ...fresh] };
      });
    },
    [updateState]
  );

  // Knockout Stage (Semifinals & Final)
  const resetKoSlot = (slot: KnockoutMatch): KnockoutMatch => {
    const next: KnockoutMatch = {
      ...slot,
      scoreA: null,
      scoreB: null,
      completed: false,
      cancelled: false,
    };
    delete next.sets;
    return next;
  };

  const setKnockoutFormat = useCallback((format: KnockoutFormat) => {
    updateState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        format,
        // Clear old scores when switching formats so winners stay consistent
        sf1:
          format !== prev.knockout.format && format !== 'custom'
            ? resetKoSlot(prev.knockout.sf1)
            : prev.knockout.sf1,
        sf2:
          format !== prev.knockout.format && format !== 'custom'
            ? resetKoSlot(prev.knockout.sf2)
            : prev.knockout.sf2,
        thirdPlace:
          format !== prev.knockout.format && format !== 'custom'
            ? resetKoSlot(prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!)
            : prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!,
        final:
          format !== prev.knockout.format && format !== 'custom'
            ? resetKoSlot(prev.knockout.final)
            : prev.knockout.final,
      },
    }));
  }, [updateState]);

  const setKnockoutGroups = useCallback((group1Id: string, group2Id: string) => {
    updateState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        group1Id,
        group2Id,
      },
    }));
  }, [updateState]);

  const setThirdPlaceEnabled = useCallback((enableThirdPlace: boolean) => {
    updateState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        enableThirdPlace,
        thirdPlace: prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!,
      },
    }));
  }, [updateState]);

  const setThirdPlaceCancelled = useCallback((cancelled: boolean) => {
    updateState((prev) => {
      const current = prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!;
      const nextSlot: KnockoutMatch = {
        ...current,
        cancelled,
        completed: cancelled ? false : current.completed,
        scoreA: cancelled ? null : current.scoreA,
        scoreB: cancelled ? null : current.scoreB,
      };
      if (cancelled) {
        delete nextSlot.sets;
      }
      return {
        ...prev,
        knockout: {
          ...prev.knockout,
          thirdPlace: nextSlot,
        },
      };
    });
  }, [updateState]);

  const updateKnockoutMatch = useCallback(
    (slot: KnockoutSlotKey, patch: Partial<KnockoutMatch>) => {
      updateState((prev) => {
        const currentSlot =
          slot === 'thirdPlace'
            ? prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!
            : prev.knockout[slot];
        return {
          ...prev,
          knockout: {
            ...prev.knockout,
            [slot]: stripUndefined({
              ...currentSlot,
              ...patch,
            }),
          },
        };
      });
    },
    [updateState]
  );

  const saveKnockoutScore = useCallback(
    (
      slot: KnockoutSlotKey,
      scoreA: number,
      scoreB: number,
      deuceRule: boolean,
      sets?: GameSetScore[],
      completed = true
    ) => {
      updateState((prev) => {
        const currentSlot =
          slot === 'thirdPlace'
            ? prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!
            : prev.knockout[slot];
        const updatedSlot: KnockoutMatch = {
          ...currentSlot,
          scoreA,
          scoreB,
          deuceRule,
          completed,
          cancelled: false,
        };
        if (Array.isArray(sets) && sets.length >= 1) {
          updatedSlot.sets = sets.map((s) => ({ a: s.a, b: s.b }));
        } else {
          delete updatedSlot.sets;
        }
        const nextKnockout: KnockoutState = {
          ...prev.knockout,
          [slot]: updatedSlot,
        };
        // Only clear Final & 3rd Place if Semifinal result is completed and changes in automatic format
        if (completed && (slot === 'sf1' || slot === 'sf2') && prev.knockout.format !== 'custom') {
          nextKnockout.final = resetKoSlot(prev.knockout.final);
          nextKnockout.thirdPlace = resetKoSlot(
            prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!
          );
        }
        return {
          ...prev,
          knockout: nextKnockout,
        };
      });
    },
    [updateState]
  );

  const clearKnockoutScore = useCallback((slot: KnockoutSlotKey) => {
    updateState((prev) => {
      const currentSlot =
        slot === 'thirdPlace'
          ? prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!
          : prev.knockout[slot];
      const nextKnockout: KnockoutState = {
        ...prev.knockout,
        [slot]: resetKoSlot(currentSlot),
      };
      if (slot === 'sf1' || slot === 'sf2') {
        nextKnockout.final = resetKoSlot(prev.knockout.final);
        nextKnockout.thirdPlace = resetKoSlot(
          prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!
        );
      }
      return {
        ...prev,
        knockout: nextKnockout,
      };
    });
  }, [updateState]);

  const resetKnockoutScores = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        sf1: resetKoSlot(prev.knockout.sf1),
        sf2: resetKoSlot(prev.knockout.sf2),
        thirdPlace: resetKoSlot(prev.knockout.thirdPlace ?? createDefaultKnockout().thirdPlace!),
        final: resetKoSlot(prev.knockout.final),
      },
    }));
  }, [updateState]);

  // Data management
  const loadSampleTournament = useCallback(() => {
    updateState(createSeedTournament());
  }, [updateState]);

  const resetToEmpty = useCallback(() => {
    updateState(createEmptyTournament());
  }, [updateState]);

  const resetAndClearLiveNow = useCallback(async (): Promise<boolean> => {
    if (!isAdmin) return false;
    if (writeTimerRef.current !== null) {
      window.clearTimeout(writeTimerRef.current);
      writeTimerRef.current = null;
    }
    const empty = createEmptyTournament();
    dirtyRef.current = true;
    latestStateRef.current = empty;
    setState(empty);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // ignore storage quota errors
    }
    return pushLiveToFirestore(empty);
  }, [isAdmin, pushLiveToFirestore]);

  const importStateJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as TournamentState;
      if (!parsed || !Array.isArray(parsed.groups) || !Array.isArray(parsed.teams) || !Array.isArray(parsed.matches)) {
        return {
          ok: false,
          error: pickLang('ফাইলের ফরম্যাট সঠিক নয়।', 'Invalid backup file format.'),
        };
      }
      updateState({
        version: 1,
        settings: {
          title: parsed.settings?.title || 'Court Legacy Championship',
          subtitle:
            parsed.settings?.subtitle ||
            pickLang('লড়াই · বন্ধুত্ব · গৌরব', 'Competition · Friendship · Legacy'),
          tagline:
            parsed.settings?.tagline ||
            pickLang(
              '২০১৮ থেকে একসাথে — প্রতিটি পয়েন্টেই স্মৃতি',
              'Together Since 2018 — Every Point a Memory'
            ),
          defaultDeuceRule: parsed.settings?.defaultDeuceRule ?? true,
          showPartnerInPoster: parsed.settings?.showPartnerInPoster ?? false,
          defaultMatchTime: parsed.settings?.defaultMatchTime || '21:00',
          matchFormat: parsed.settings?.matchFormat === 'triple' ? 'triple' : 'single',
        },
        captains: Array.isArray(parsed.captains) ? parsed.captains : [],
        players: Array.isArray(parsed.players) ? parsed.players : [],
        teams: parsed.teams,
        groups: parsed.groups,
        matches: parsed.matches,
        knockout: normalizeKnockout(parsed.knockout, parsed.groups),
        lastDrawAt: parsed.lastDrawAt ?? null,
      });
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: pickLang('JSON ফাইল পড়া যায়নি।', 'Failed to read JSON file.'),
      };
    }
  }, [updateState]);

  const exportStateJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  return {
    state,
    lastSavedAt,
    isRemoteLive,
    cloudSaving,
    publishLiveNow,
    updateSettings,
    addCaptain,
    addCaptainsBulk,
    removeCaptain,
    updateCaptainName,
    addPlayer,
    addPlayersBulk,
    removePlayer,
    updatePlayerName,
    commitDrawnTeams,
    addManualTeam,
    updateTeamFull,
    deleteTeam,
    swapTeamPartners,
    updateTeamName,
    assignTeamToGroup,
    addGroup,
    renameGroup,
    deleteGroup,
    autoBalanceGroups,
    addMatch,
    updateMatchMeta,
    deleteMatch,
    saveMatchScore,
    clearMatchScore,
    autoScheduleRoundRobin,
    setKnockoutFormat,
    setKnockoutGroups,
    setThirdPlaceEnabled,
    setThirdPlaceCancelled,
    updateKnockoutMatch,
    saveKnockoutScore,
    clearKnockoutScore,
    resetKnockoutScores,
    loadSampleTournament,
    resetToEmpty,
    resetAndClearLiveNow,
    importStateJson,
    exportStateJson,
  };
}
