import type { LegacyPlayer } from '../types/legacy';

/** True if this LegacyPlayer corresponds to an approved signed-in account */
export function isSignedInAccountPlayer(player: LegacyPlayer): boolean {
  return player.id.startsWith('acct_');
}

/** Deterministic readable Player ID badge, e.g. CL-K8XP92 */
export function formatPlayerIdCode(playerId: string): string {
  const clean = playerId
    .replace(/^acct_/, '')
    .replace(/^lp_/, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  if (!clean) return 'CL-000000';
  return `CL-${clean.slice(0, 6).padEnd(6, '0')}`;
}

/** Raw normalized UID suffix when needed */
export function getRawPlayerAccountUid(playerId: string): string {
  return playerId.replace(/^acct_/, '');
}

/**
 * Resolve the linked signed-in LegacyPlayer for a participant in a tournament.
 * Priority:
 *  1) Explicit `linkedAccountId` saved by Admin/Host on the team
 *  2) Exact (case-insensitive) name match with a signed-in account (`acct_...`)
 */
export function resolveSignedInPlayer(
  name: string,
  linkedAccountId: string | undefined,
  legacyPlayers: LegacyPlayer[]
): LegacyPlayer | null {
  if (linkedAccountId) {
    const exact = legacyPlayers.find((p) => p.id === linkedAccountId);
    if (exact) return exact;
  }
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  const signedInMatches = legacyPlayers.filter(
    (p) => isSignedInAccountPlayer(p) && p.name.trim().toLowerCase() === normalized
  );
  if (signedInMatches.length > 0) return signedInMatches[0];
  return null;
}

/** Return only signed-in player accounts sorted alphabetically */
export function getSignedInPlayersList(legacyPlayers: LegacyPlayer[]): LegacyPlayer[] {
  return [...legacyPlayers]
    .filter(isSignedInAccountPlayer)
    .sort((a, b) => a.name.localeCompare(b.name));
}
