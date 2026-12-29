import { useCallback, useEffect, useState } from 'react';
import { createDefaultKnockout, createEmptyTournament, createSeedTournament } from '../data/seed';
import type {
  Group,
  KnockoutFormat,
  KnockoutMatch,
  KnockoutState,
  Match,
  PlayerEntry,
  Team,
  TournamentSettings,
  TournamentState,
} from '../types';
import { generateRoundRobinSchedule, uid } from '../utils/tournament';

const STORAGE_KEY = 'badminton_tournament_state_v1';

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
    sf1: { ...def.sf1, ...(raw.sf1 ?? {}) },
    sf2: { ...def.sf2, ...(raw.sf2 ?? {}) },
    final: { ...def.final, ...(raw.final ?? {}) },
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
      lastDrawAt: parsed.lastDrawAt ?? null,
    };
  } catch {
    return createSeedTournament();
  }
}

export function useTournamentStore() {
  const [state, setState] = useState<TournamentState>(loadInitialState);
  const [lastSavedAt, setLastSavedAt] = useState<number>(Date.now());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastSavedAt(Date.now());
    } catch {
      // Storage quota exceeded or unavailable; keep running in memory
    }
  }, [state]);

  // Settings
  const updateSettings = useCallback((patch: Partial<TournamentSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  // Captains & Players
  const addCaptain = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      if (prev.captains.length >= 10) return prev;
      return { ...prev, captains: [...prev.captains, { id: uid('cap'), name: trimmed }] };
    });
  }, []);

  const addCaptainsBulk = useCallback((names: string[]) => {
    setState((prev) => {
      const remaining = 10 - prev.captains.length;
      if (remaining <= 0) return prev;
      const toAdd: PlayerEntry[] = names
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, remaining)
        .map((name) => ({ id: uid('cap'), name }));
      return { ...prev, captains: [...prev.captains, ...toAdd] };
    });
  }, []);

  const removeCaptain = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      captains: prev.captains.filter((c) => c.id !== id),
    }));
  }, []);

  const updateCaptainName = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      captains: prev.captains.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
    }));
  }, []);

  const addPlayer = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      if (prev.players.length >= 10) return prev;
      return { ...prev, players: [...prev.players, { id: uid('plr'), name: trimmed }] };
    });
  }, []);

  const addPlayersBulk = useCallback((names: string[]) => {
    setState((prev) => {
      const remaining = 10 - prev.players.length;
      if (remaining <= 0) return prev;
      const toAdd: PlayerEntry[] = names
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, remaining)
        .map((name) => ({ id: uid('plr'), name }));
      return { ...prev, players: [...prev.players, ...toAdd] };
    });
  }, []);

  const removePlayer = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== id),
    }));
  }, []);

  const updatePlayerName = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === id ? { ...p, name: trimmed } : p)),
    }));
  }, []);

  // Commit drawn teams (clears old matches & knockout when teams are re-drawn)
  const commitDrawnTeams = useCallback((teams: Team[], clearMatches = true) => {
    setState((prev) => ({
      ...prev,
      teams,
      matches: clearMatches ? [] : prev.matches,
      knockout: clearMatches
        ? createDefaultKnockout(prev.groups[0]?.id ?? null, prev.groups[1]?.id ?? null)
        : prev.knockout,
      lastDrawAt: Date.now(),
    }));
  }, []);

  // Manual team creation
  const addManualTeam = useCallback(
    (input: { captainName: string; playerName: string; teamName?: string; groupId: string | null }) => {
      const capName = input.captainName.trim();
      const plrName = input.playerName.trim();
      if (!capName || !plrName) return;
      setState((prev) => {
        const nextSeed = prev.teams.length > 0 ? Math.max(...prev.teams.map((t) => t.seedOrder)) + 1 : 1;
        const newTeam: Team = {
          id: uid('team'),
          captainId: uid('cap'),
          captainName: capName,
          playerId: uid('plr'),
          playerName: plrName,
          name: input.teamName?.trim() || `${capName} ও ${plrName}`,
          groupId: input.groupId,
          seedOrder: nextSeed,
        };
        return { ...prev, teams: [...prev.teams, newTeam] };
      });
    },
    []
  );

  // Full manual edit for an existing team
  const updateTeamFull = useCallback(
    (
      teamId: string,
      patch: { captainName?: string; playerName?: string; name?: string; groupId?: string | null }
    ) => {
      setState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => {
          if (t.id !== teamId) return t;
          const captainName = patch.captainName !== undefined ? patch.captainName.trim() || t.captainName : t.captainName;
          const playerName = patch.playerName !== undefined ? patch.playerName.trim() || t.playerName : t.playerName;
          const autoName = `${captainName} ও ${playerName}`;
          const name =
            patch.name !== undefined
              ? patch.name.trim() || autoName
              : t.name === `${t.captainName} ও ${t.playerName}`
              ? autoName
              : t.name;
          return {
            ...t,
            captainName,
            playerName,
            name,
            groupId: patch.groupId !== undefined ? patch.groupId : t.groupId,
          };
        }),
      }));
    },
    []
  );

  const deleteTeam = useCallback((teamId: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId),
      matches: prev.matches
        .filter((m) => m.teamAId !== teamId && m.teamBId !== teamId)
        .map((m, idx) => ({ ...m, matchNumber: idx + 1 })),
    }));
  }, []);

  const swapTeamPartners = useCallback((teamAId: string, teamBId: string) => {
    setState((prev) => {
      const a = prev.teams.find((t) => t.id === teamAId);
      const b = prev.teams.find((t) => t.id === teamBId);
      if (!a || !b || a.id === b.id) return prev;
      return {
        ...prev,
        teams: prev.teams.map((t) => {
          if (t.id === teamAId) {
            return {
              ...t,
              playerId: b.playerId,
              playerName: b.playerName,
              name: `${t.captainName} ও ${b.playerName}`,
            };
          }
          if (t.id === teamBId) {
            return {
              ...t,
              playerId: a.playerId,
              playerName: a.playerName,
              name: `${t.captainName} ও ${a.playerName}`,
            };
          }
          return t;
        }),
      };
    });
  }, []);

  const updateTeamName = useCallback((teamId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? { ...t, name: trimmed } : t)),
    }));
  }, []);

  const assignTeamToGroup = useCallback((teamId: string, groupId: string | null) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? { ...t, groupId } : t)),
    }));
  }, []);

  // Groups
  const addGroup = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      const nextOrder = prev.groups.length > 0 ? Math.max(...prev.groups.map((g) => g.order)) + 1 : 1;
      const group: Group = { id: uid('grp'), name: trimmed, order: nextOrder };
      return { ...prev, groups: [...prev.groups, group] };
    });
  }, []);

  const renameGroup = useCallback((groupId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, name: trimmed } : g)),
    }));
  }, []);

  const deleteGroup = useCallback((groupId: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.filter((g) => g.id !== groupId),
      teams: prev.teams.map((t) => (t.groupId === groupId ? { ...t, groupId: null } : t)),
      matches: prev.matches.filter((m) => m.groupId !== groupId),
    }));
  }, []);

  const autoBalanceGroups = useCallback(() => {
    setState((prev) => {
      if (prev.groups.length === 0 || prev.teams.length === 0) return prev;
      const sortedGroups = [...prev.groups].sort((a, b) => a.order - b.order);
      const updatedTeams = prev.teams.map((team, idx) => ({
        ...team,
        groupId: sortedGroups[idx % sortedGroups.length].id,
      }));
      return { ...prev, teams: updatedTeams };
    });
  }, []);

  // Matches
  const addMatch = useCallback((input: Omit<Match, 'id' | 'matchNumber' | 'scoreA' | 'scoreB' | 'completed'>) => {
    setState((prev) => {
      const nextNum =
        prev.matches.length > 0 ? Math.max(...prev.matches.map((m) => m.matchNumber)) + 1 : 1;
      const match: Match = {
        ...input,
        id: uid('match'),
        matchNumber: nextNum,
        scoreA: null,
        scoreB: null,
        completed: false,
      };
      return { ...prev, matches: [...prev.matches, match] };
    });
  }, []);

  const updateMatchMeta = useCallback(
    (matchId: string, patch: Partial<Pick<Match, 'dayLabel' | 'dateLabel' | 'timeLabel' | 'groupId' | 'teamAId' | 'teamBId'>>) => {
      setState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => (m.id === matchId ? { ...m, ...patch } : m)),
      }));
    },
    []
  );

  const deleteMatch = useCallback((matchId: string) => {
    setState((prev) => {
      const remaining = prev.matches
        .filter((m) => m.id !== matchId)
        .map((m, idx) => ({ ...m, matchNumber: idx + 1 }));
      return { ...prev, matches: remaining };
    });
  }, []);

  const saveMatchScore = useCallback(
    (matchId: string, scoreA: number, scoreB: number, deuceRule: boolean) => {
      setState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                scoreA,
                scoreB,
                deuceRule,
                completed: true,
                updatedAt: Date.now(),
              }
            : m
        ),
      }));
    },
    []
  );

  const clearMatchScore = useCallback((matchId: string) => {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId
          ? { ...m, scoreA: null, scoreB: null, completed: false, updatedAt: Date.now() }
          : m
      ),
    }));
  }, []);

  const autoScheduleRoundRobin = useCallback(
    (matchesPerDay: number, startDateIso: string, replaceExisting: boolean) => {
      setState((prev) => {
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
    []
  );

  // Knockout Stage (Semifinals & Final)
  const setKnockoutFormat = useCallback((format: KnockoutFormat) => {
    setState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        format,
        // Clear old scores when switching formats so winners stay consistent
        sf1:
          format !== prev.knockout.format && format !== 'custom'
            ? { ...prev.knockout.sf1, scoreA: null, scoreB: null, completed: false }
            : prev.knockout.sf1,
        sf2:
          format !== prev.knockout.format && format !== 'custom'
            ? { ...prev.knockout.sf2, scoreA: null, scoreB: null, completed: false }
            : prev.knockout.sf2,
        final:
          format !== prev.knockout.format && format !== 'custom'
            ? { ...prev.knockout.final, scoreA: null, scoreB: null, completed: false }
            : prev.knockout.final,
      },
    }));
  }, []);

  const setKnockoutGroups = useCallback((group1Id: string, group2Id: string) => {
    setState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        group1Id,
        group2Id,
      },
    }));
  }, []);

  const updateKnockoutMatch = useCallback(
    (slot: 'sf1' | 'sf2' | 'final', patch: Partial<KnockoutMatch>) => {
      setState((prev) => ({
        ...prev,
        knockout: {
          ...prev.knockout,
          [slot]: {
            ...prev.knockout[slot],
            ...patch,
          },
        },
      }));
    },
    []
  );

  const saveKnockoutScore = useCallback(
    (slot: 'sf1' | 'sf2' | 'final', scoreA: number, scoreB: number, deuceRule: boolean) => {
      setState((prev) => {
        const updatedSlot: KnockoutMatch = {
          ...prev.knockout[slot],
          scoreA,
          scoreB,
          deuceRule,
          completed: true,
        };
        const nextKnockout: KnockoutState = {
          ...prev.knockout,
          [slot]: updatedSlot,
        };
        // If a Semifinal result changes in an automatic format, clear Final score
        if ((slot === 'sf1' || slot === 'sf2') && prev.knockout.format !== 'custom') {
          nextKnockout.final = {
            ...prev.knockout.final,
            scoreA: null,
            scoreB: null,
            completed: false,
          };
        }
        return {
          ...prev,
          knockout: nextKnockout,
        };
      });
    },
    []
  );

  const clearKnockoutScore = useCallback((slot: 'sf1' | 'sf2' | 'final') => {
    setState((prev) => {
      const nextKnockout: KnockoutState = {
        ...prev.knockout,
        [slot]: {
          ...prev.knockout[slot],
          scoreA: null,
          scoreB: null,
          completed: false,
        },
      };
      if (slot === 'sf1' || slot === 'sf2') {
        nextKnockout.final = {
          ...prev.knockout.final,
          scoreA: null,
          scoreB: null,
          completed: false,
        };
      }
      return {
        ...prev,
        knockout: nextKnockout,
      };
    });
  }, []);

  const resetKnockoutScores = useCallback(() => {
    setState((prev) => ({
      ...prev,
      knockout: {
        ...prev.knockout,
        sf1: { ...prev.knockout.sf1, scoreA: null, scoreB: null, completed: false },
        sf2: { ...prev.knockout.sf2, scoreA: null, scoreB: null, completed: false },
        final: { ...prev.knockout.final, scoreA: null, scoreB: null, completed: false },
      },
    }));
  }, []);

  // Data management
  const loadSampleTournament = useCallback(() => {
    setState(createSeedTournament());
  }, []);

  const resetToEmpty = useCallback(() => {
    setState(createEmptyTournament());
  }, []);

  const importStateJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as TournamentState;
      if (!parsed || !Array.isArray(parsed.groups) || !Array.isArray(parsed.teams) || !Array.isArray(parsed.matches)) {
        return { ok: false, error: 'ফাইলের ফরম্যাট সঠিক নয়।' };
      }
      setState({
        version: 1,
        settings: {
          title: parsed.settings?.title || 'Badminton Tournament',
          subtitle: parsed.settings?.subtitle || 'Play • Compete • Win',
          tagline: parsed.settings?.tagline || 'Small Court... Big Passion!',
          defaultDeuceRule: parsed.settings?.defaultDeuceRule ?? true,
          showPartnerInPoster: parsed.settings?.showPartnerInPoster ?? false,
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
      return { ok: false, error: 'JSON ফাইল পড়া যায়নি।' };
    }
  }, []);

  const exportStateJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  return {
    state,
    lastSavedAt,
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
    updateKnockoutMatch,
    saveKnockoutScore,
    clearKnockoutScore,
    resetKnockoutScores,
    loadSampleTournament,
    resetToEmpty,
    importStateJson,
    exportStateJson,
  };
}
