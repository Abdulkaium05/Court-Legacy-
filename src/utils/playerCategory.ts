import type {
  LegacyPlayer,
  PlayerFilterCategory,
  PlayerGeneration,
  PlayerStatusMode,
} from '../types/legacy';

export function normalizePlayerGeneration(raw: unknown): PlayerGeneration {
  if (raw === 'gen1' || raw === 'gen2') return raw;
  return 'none';
}

export function normalizePlayerStatusMode(raw: unknown): PlayerStatusMode {
  if (raw === 'running' || raw === 'alumni') return raw;
  return 'auto';
}

/**
 * Resolves a player's effective Running / Alumni status.
 * If playerStatus is 'auto' (or unset), anyone not playing in the
 * current running season automatically becomes Alumni.
 */
export function resolvePlayerStatus(
  player: Pick<LegacyPlayer, 'playerStatus' | 'seasonsPlayed'>,
  currentSeason: number
): { status: 'running' | 'alumni'; isAuto: boolean } {
  const mode = normalizePlayerStatusMode(player.playerStatus);
  if (mode === 'running') return { status: 'running', isAuto: false };
  if (mode === 'alumni') return { status: 'alumni', isAuto: false };
  const inCurrentSeason =
    Array.isArray(player.seasonsPlayed) && player.seasonsPlayed.includes(currentSeason);
  return { status: inCurrentSeason ? 'running' : 'alumni', isAuto: true };
}

export function matchesPlayerCategory(
  player: LegacyPlayer,
  category: PlayerFilterCategory,
  currentSeason: number
): boolean {
  if (category === 'all') return true;
  if (category === 'gen1') return normalizePlayerGeneration(player.generation) === 'gen1';
  if (category === 'gen2') return normalizePlayerGeneration(player.generation) === 'gen2';
  return resolvePlayerStatus(player, currentSeason).status === category;
}

export function countPlayersByCategory(
  players: LegacyPlayer[],
  currentSeason: number
): Record<PlayerFilterCategory, number> {
  const counts: Record<PlayerFilterCategory, number> = {
    all: players.length,
    running: 0,
    alumni: 0,
    gen1: 0,
    gen2: 0,
  };
  for (const p of players) {
    const { status } = resolvePlayerStatus(p, currentSeason);
    counts[status] += 1;
    const gen = normalizePlayerGeneration(p.generation);
    if (gen === 'gen1') counts.gen1 += 1;
    if (gen === 'gen2') counts.gen2 += 1;
  }
  return counts;
}
