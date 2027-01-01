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
 * Resolve the linked LegacyPlayer (signed-in account OR admin-added player profile)
 * for a participant in a tournament.
 * Priority:
 *  1) Explicit `linkedAccountId` saved by Admin/Host on the team
 *  2) Exact (case-insensitive) name match with a signed-in account (`acct_...`)
 *  3) Exact (case-insensitive) name match with an admin-added player profile (`lp_...`)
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
  const adminMatches = legacyPlayers.filter(
    (p) => !isSignedInAccountPlayer(p) && p.name.trim().toLowerCase() === normalized
  );
  if (adminMatches.length > 0) return adminMatches[0];
  return null;
}

/** Return only signed-in player accounts sorted alphabetically */
export function getSignedInPlayersList(legacyPlayers: LegacyPlayer[]): LegacyPlayer[] {
  return [...legacyPlayers]
    .filter(isSignedInAccountPlayer)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Return both signed-in accounts and admin-added players sorted (signed-in first) */
export function getLinkablePlayersList(legacyPlayers: LegacyPlayer[]): LegacyPlayer[] {
  return [...legacyPlayers].sort((a, b) => {
    const aSigned = isSignedInAccountPlayer(a) ? 0 : 1;
    const bSigned = isSignedInAccountPlayer(b) ? 0 : 1;
    if (aSigned !== bSigned) return aSigned - bSigned;
    return a.name.localeCompare(b.name);
  });
}
