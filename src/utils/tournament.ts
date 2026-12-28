import type {
  Group,
  Match,
  PlayerEntry,
  PlayerLeaderboardRow,
  ScoreValidationResult,
  Team,
  TeamStanding,
} from '../types';

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

/** Fisher-Yates shuffle returning a new array */
export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Convert Western digits to Bengali digits cleanly when desired */
export function toBanglaNum(value: number | string): string {
  const map: Record<string, string> = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return String(value).replace(/[0-9]/g, (d) => map[d] ?? d);
}

/** Validate a badminton single-game score against the 21-point rule */
export function validateMatchScore(
  rawA: number | null,
  rawB: number | null,
  deuceRule: boolean
): ScoreValidationResult {
  if (rawA === null || rawB === null || Number.isNaN(rawA) || Number.isNaN(rawB)) {
    return { valid: false, error: 'দুই দলেরই স্কোর লিখুন।' };
  }
  if (!Number.isInteger(rawA) || !Number.isInteger(rawB) || rawA < 0 || rawB < 0) {
    return { valid: false, error: 'স্কোর অবশ্যই ০ বা তার বড় পূর্ণসংখ্যা হতে হবে।' };
  }
  if (rawA === rawB) {
    return {
      valid: false,
      error: deuceRule
        ? 'ম্যাচ ড্র হতে পারে না — জয়ের জন্য ২ পয়েন্ট এগিয়ে থাকতে হবে।'
        : 'ম্যাচ ড্র হতে পারে না — এক দলকে ২১ পয়েন্টে জিততে হবে।',
    };
  }

  const high = Math.max(rawA, rawB);
  const low = Math.min(rawA, rawB);
  const winner: 'A' | 'B' = rawA > rawB ? 'A' : 'B';
  const margin = high - low;

  if (!deuceRule) {
    if (high !== 21) {
      return {
        valid: false,
        error: 'সহজ নিয়মে বিজয়ী দলের স্কোর ঠিক ২১ হতে হবে (ডিউস খেললে উপরের সুইচ চালু করুন)।',
      };
    }
    return { valid: true, winner, margin };
  }

  // Official BWF 21-point game with deuce (max 30)
  if (high < 21) {
    return {
      valid: false,
      error: 'ম্যাচ শেষ হতে যেকোনো এক দলকে অন্তত ২১ পয়েন্ট করতে হবে।',
    };
  }
  if (high === 21) {
    if (low === 20) {
      return {
        valid: false,
        error: '২০–২০ সমতায় জয়ের জন্য ২ পয়েন্ট ব্যবধান দরকার (যেমন ২২–২০)।',
      };
    }
    return { valid: true, winner, margin };
  }
  if (high > 30) {
    return {
      valid: false,
      error: 'ব্যাডমিন্টনে সর্বোচ্চ স্কোর ৩০ পয়েন্ট হতে পারে।',
    };
  }
  if (high === 30) {
    if (low !== 28 && low !== 29) {
      return {
        valid: false,
        error: '৩০ পয়েন্টে জিততে প্রতিপক্ষের স্কোর ২৮ বা ২৯ হতে হবে।',
      };
    }
    return { valid: true, winner, margin };
  }
  // 22..29 must be exactly 2-point lead
  if (high - low !== 2) {
    return {
      valid: false,
      error: 'ডিউস স্কোরে (২২–২৯) জয়ের ব্যবধান ঠিক ২ পয়েন্ট হতে হবে।',
    };
  }
  return { valid: true, winner, margin };
}

/** Generate balanced random teams from captains & normal players */
export function generateRandomTeams(
  captains: PlayerEntry[],
  players: PlayerEntry[],
  existingGroups: Group[]
): Team[] {
  const count = Math.min(captains.length, players.length);
  const shuffledCaptains = shuffleArray(captains).slice(0, count);
  const shuffledPlayers = shuffleArray(players).slice(0, count);

  const sortedGroups = [...existingGroups].sort((a, b) => a.order - b.order);

  return shuffledCaptains.map((cap, idx) => {
    const plr = shuffledPlayers[idx];
    const assignedGroup = sortedGroups.length > 0 ? sortedGroups[idx % sortedGroups.length].id : null;
    return {
      id: uid('team'),
      captainId: cap.id,
      captainName: cap.name,
      playerId: plr.id,
      playerName: plr.name,
      name: `${cap.name} ও ${plr.name}`,
      groupId: assignedGroup,
      seedOrder: idx + 1,
    };
  });
}

/** Compute per-group standings with both +2/0 Match Points and +/- Point Differential */
export function computeGroupStandings(
  group: Group,
  teams: Team[],
  matches: Match[]
): TeamStanding[] {
  const groupTeams = teams.filter((t) => t.groupId === group.id);
  const map = new Map<string, TeamStanding>();

  for (const team of groupTeams) {
    map.set(team.id, {
      team,
      groupId: group.id,
      groupName: group.name,
      rank: 0,
      played: 0,
      won: 0,
      lost: 0,
      matchPoints: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      pointDiff: 0,
      winRate: 0,
      recentForm: [],
    });
  }

  const groupMatches = matches
    .filter(
      (m) =>
        m.groupId === group.id &&
        m.completed &&
        m.scoreA !== null &&
        m.scoreB !== null &&
        m.scoreA !== m.scoreB
    )
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const m of groupMatches) {
    const rowA = map.get(m.teamAId);
    const rowB = map.get(m.teamBId);
    if (!rowA || !rowB) continue;

    const sA = m.scoreA as number;
    const sB = m.scoreB as number;
    const margin = Math.abs(sA - sB);

    rowA.played += 1;
    rowB.played += 1;
    rowA.pointsFor += sA;
    rowA.pointsAgainst += sB;
    rowB.pointsFor += sB;
    rowB.pointsAgainst += sA;

    if (sA > sB) {
      rowA.won += 1;
      rowA.matchPoints += 2;
      rowA.pointDiff += margin;
      rowA.recentForm.push('W');

      rowB.lost += 1;
      rowB.pointDiff -= margin;
      rowB.recentForm.push('L');
    } else {
      rowB.won += 1;
      rowB.matchPoints += 2;
      rowB.pointDiff += margin;
      rowB.recentForm.push('W');

      rowA.lost += 1;
      rowA.pointDiff -= margin;
      rowA.recentForm.push('L');
    }
  }

  const rows = Array.from(map.values()).map((r) => ({
    ...r,
    winRate: r.played > 0 ? Math.round((r.won / r.played) * 100) : 0,
  }));

  rows.sort((a, b) => {
    if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
    if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    if (b.won !== a.won) return b.won - a.won;
    return a.team.captainName.localeCompare(b.team.captainName, 'bn');
  });

  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

/** Compute overall team standings across all groups */
export function computeAllTeamStandings(
  groups: Group[],
  teams: Team[],
  matches: Match[]
): TeamStanding[] {
  const combined: TeamStanding[] = [];
  for (const g of groups) {
    combined.push(...computeGroupStandings(g, teams, matches));
  }
  combined.sort((a, b) => {
    if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
    if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return a.team.captainName.localeCompare(b.team.captainName, 'bn');
  });
  return combined.map((r, i) => ({ ...r, rank: i + 1 }));
}

/** Compute individual player leaderboard (captains & players) */
export function computePlayerLeaderboard(
  groups: Group[],
  teams: Team[],
  matches: Match[]
): PlayerLeaderboardRow[] {
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const standingsMap = new Map<string, TeamStanding>();

  for (const g of groups) {
    for (const s of computeGroupStandings(g, teams, matches)) {
      standingsMap.set(s.team.id, s);
    }
  }

  const rows: PlayerLeaderboardRow[] = [];

  for (const team of teams) {
    const standing = standingsMap.get(team.id);
    const groupName = team.groupId ? groupNameById.get(team.groupId) ?? 'গ্রুপহীন' : 'গ্রুপহীন';
    const played = standing?.played ?? 0;
    const won = standing?.won ?? 0;
    const lost = standing?.lost ?? 0;
    const matchPoints = standing?.matchPoints ?? 0;
    const pointsFor = standing?.pointsFor ?? 0;
    const pointsAgainst = standing?.pointsAgainst ?? 0;
    const pointDiff = standing?.pointDiff ?? 0;
    const winRate = standing?.winRate ?? 0;
    const avgMargin = played > 0 ? Number((pointDiff / played).toFixed(1)) : 0;

    rows.push({
      id: team.captainId,
      name: team.captainName,
      role: 'captain',
      teamId: team.id,
      teamName: team.name,
      partnerName: team.playerName,
      groupName,
      played,
      won,
      lost,
      matchPoints,
      pointsFor,
      pointsAgainst,
      pointDiff,
      avgMargin,
      winRate,
      rank: 0,
    });

    rows.push({
      id: team.playerId,
      name: team.playerName,
      role: 'player',
      teamId: team.id,
      teamName: team.name,
      partnerName: team.captainName,
      groupName,
      played,
      won,
      lost,
      matchPoints,
      pointsFor,
      pointsAgainst,
      pointDiff,
      avgMargin,
      winRate,
      rank: 0,
    });
  }

  rows.sort((a, b) => {
    if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
    if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return a.name.localeCompare(b.name, 'bn');
  });

  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

/** Generate interleaved round-robin matches across groups split across Day 1, Day 2, ... */
export function generateRoundRobinSchedule(
  groups: Group[],
  teams: Team[],
  matchesPerDay: number,
  startDateIso: string,
  defaultDeuceRule: boolean
): Match[] {
  const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
  const perGroupPairs: Array<Array<{ groupId: string; teamAId: string; teamBId: string }>> = [];

  for (const g of sortedGroups) {
    const gTeams = teams.filter((t) => t.groupId === g.id);
    const pairs: Array<{ groupId: string; teamAId: string; teamBId: string }> = [];
    for (let i = 0; i < gTeams.length; i++) {
      for (let j = i + 1; j < gTeams.length; j++) {
        pairs.push({
          groupId: g.id,
          teamAId: gTeams[i].id,
          teamBId: gTeams[j].id,
        });
      }
    }
    if (pairs.length > 0) perGroupPairs.push(pairs);
  }

  // Interleave group fixtures so Day 1 has balanced matches from Group A, Group B, etc.
  const interleaved: Array<{ groupId: string; teamAId: string; teamBId: string }> = [];
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const gp of perGroupPairs) {
      if (round < gp.length) {
        interleaved.push(gp[round]);
        added = true;
      }
    }
    round += 1;
  }

  const baseDate = startDateIso ? new Date(`${startDateIso}T12:00:00`) : new Date();
  const safePerDay = Math.max(1, matchesPerDay);

  return interleaved.map((pair, idx) => {
    const dayIndex = Math.floor(idx / safePerDay);
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + dayIndex);
    const dateLabel = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    });
    // Format as "29 December 2026 (Tuesday)"
    const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
    const dayNum = d.getDate();
    const monthName = d.toLocaleDateString('en-US', { month: 'long' });
    const yearNum = d.getFullYear();
    const formattedDate = Number.isNaN(d.getTime())
      ? dateLabel
      : `${dayNum} ${monthName} ${yearNum} (${weekday})`;

    return {
      id: uid('match'),
      matchNumber: idx + 1,
      groupId: pair.groupId,
      dayLabel: `Group Stage – Day ${dayIndex + 1}`,
      dateLabel: formattedDate,
      teamAId: pair.teamAId,
      teamBId: pair.teamBId,
      scoreA: null,
      scoreB: null,
      completed: false,
      deuceRule: defaultDeuceRule,
    };
  });
}
