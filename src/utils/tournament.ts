import type {
  GameSetScore,
  Group,
  KnockoutMatch,
  Match,
  PlayerEntry,
  PlayerLeaderboardRow,
  ScoreValidationResult,
  Team,
  TeamStanding,
  TournamentState,
} from '../types';
import type { ArchivedTournament } from '../types/legacy';
import { getActiveLang, pickLang } from './lang';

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
    return {
      valid: false,
      error: pickLang('দুই দলেরই স্কোর লিখুন।', 'Enter scores for both teams.'),
    };
  }
  if (!Number.isInteger(rawA) || !Number.isInteger(rawB) || rawA < 0 || rawB < 0) {
    return {
      valid: false,
      error: pickLang(
        'স্কোর অবশ্যই ০ বা তার বড় পূর্ণসংখ্যা হতে হবে।',
        'Scores must be whole numbers of 0 or greater.'
      ),
    };
  }
  if (rawA === rawB) {
    return {
      valid: false,
      error: deuceRule
        ? pickLang(
            'ম্যাচ ড্র হতে পারে না — জয়ের জন্য ২ পয়েন্ট এগিয়ে থাকতে হবে।',
            'Match cannot end in a draw — a 2-point lead is required to win.'
          )
        : pickLang(
            'ম্যাচ ড্র হতে পারে না — এক দলকে ২১ পয়েন্টে জিততে হবে।',
            'Match cannot end in a draw — one team must reach 21 points.'
          ),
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
        error: pickLang(
          'সহজ নিয়মে বিজয়ী দলের স্কোর ঠিক ২১ হতে হবে (ডিউস খেললে উপরের সুইচ চালু করুন)।',
          'In simple mode the winning score must be exactly 21 (turn on deuce rule above if playing deuce).'
        ),
      };
    }
    return { valid: true, winner, margin };
  }

  // Official BWF 21-point game with deuce (max 30)
  if (high < 21) {
    return {
      valid: false,
      error: pickLang(
        'ম্যাচ শেষ হতে যেকোনো এক দলকে অন্তত ২১ পয়েন্ট করতে হবে।',
        'One team must reach at least 21 points to finish the game.'
      ),
    };
  }
  if (high === 21) {
    if (low === 20) {
      return {
        valid: false,
        error: pickLang(
          '২০–২০ সমতায় জয়ের জন্য ২ পয়েন্ট ব্যবধান দরকার (যেমন ২২–২০)।',
          'At 20–20 deuce, a 2-point lead is required (e.g. 22–20).'
        ),
      };
    }
    return { valid: true, winner, margin };
  }
  if (high > 30) {
    return {
      valid: false,
      error: pickLang(
        'ব্যাডমিন্টনে সর্বোচ্চ স্কোর ৩০ পয়েন্ট হতে পারে।',
        'Maximum possible score in badminton is 30 points.'
      ),
    };
  }
  if (high === 30) {
    if (low !== 28 && low !== 29) {
      return {
        valid: false,
        error: pickLang(
          '৩০ পয়েন্টে জিততে প্রতিপক্ষের স্কোর ২৮ বা ২৯ হতে হবে।',
          'To win at 30 points, the opponent must have 28 or 29.'
        ),
      };
    }
    return { valid: true, winner, margin };
  }
  // 22..29 must be exactly 2-point lead
  if (high - low !== 2) {
    return {
      valid: false,
      error: pickLang(
        'ডিউস স্কোরে (২২–২৯) জয়ের ব্যবধান ঠিক ২ পয়েন্ট হতে হবে।',
        'For deuce scores (22–29), the winning margin must be exactly 2 points.'
      ),
    };
  }
  return { valid: true, winner, margin };
}

export interface TripleMatchValidationResult {
  valid: boolean;
  canSaveProgress: boolean;
  isMatchComplete: boolean;
  winner?: 'A' | 'B';
  setsWonA: number;
  setsWonB: number;
  totalA: number;
  totalB: number;
  margin?: number;
  sets?: GameSetScore[];
  needsThird: boolean;
  earlyWin: boolean;
  error?: string;
  setErrors: Array<string | null>;
}

/**
 * Validate a Best-of-3 (Triple Match) score:
 * - Game 1 alone OR Game 1+2 tied 1-1 can be saved as partial progress (completed = false).
 * - If one team wins both Game 1 and Game 2 (2-0), the match finishes immediately and Game 3 is NOT played or saved.
 * - If tied 1-1 after Game 2, Game 3 finishes the match (2-1).
 */
export function validateTripleMatchScore(
  rawSets: Array<{ a: number | null; b: number | null }>,
  deuceRule: boolean
): TripleMatchValidationResult {
  const g1Raw = rawSets[0] ?? { a: null, b: null };
  const g2Raw = rawSets[1] ?? { a: null, b: null };
  const g3Raw = rawSets[2] ?? { a: null, b: null };

  const filled = [
    g1Raw.a !== null || g1Raw.b !== null,
    g2Raw.a !== null || g2Raw.b !== null,
    g3Raw.a !== null || g3Raw.b !== null,
  ];

  const v1 = validateMatchScore(g1Raw.a, g1Raw.b, deuceRule);
  if (!filled[0]) {
    return {
      valid: false,
      canSaveProgress: false,
      isMatchComplete: false,
      setsWonA: 0,
      setsWonB: 0,
      totalA: 0,
      totalB: 0,
      needsThird: false,
      earlyWin: false,
      error:
        filled[1] || filled[2]
          ? pickLang('প্রথমে গেম ১-এর স্কোর দিন।', 'Enter Game 1 score first.')
          : pickLang('কমপক্ষে গেম ১-এর স্কোর দিন।', 'Enter at least Game 1 score.'),
      setErrors: [pickLang('গেম ১-এর স্কোর দিন।', 'Enter Game 1 score.'), null, null],
    };
  }

  if (!v1.valid || !v1.winner) {
    return {
      valid: false,
      canSaveProgress: false,
      isMatchComplete: false,
      setsWonA: 0,
      setsWonB: 0,
      totalA: 0,
      totalB: 0,
      needsThird: false,
      earlyWin: false,
      error: `${pickLang('গেম ১', 'Game 1')}: ${v1.error ?? pickLang('সঠিক স্কোর দিন।', 'Enter a valid score.')}`,
      setErrors: [
        v1.error ?? pickLang('গেম ১-এর স্কোর সঠিক নয়।', 'Game 1 score is invalid.'),
        null,
        null,
      ],
    };
  }

  const g1Sets: GameSetScore[] = [{ a: g1Raw.a as number, b: g1Raw.b as number }];
  const g1WonA = v1.winner === 'A' ? 1 : 0;
  const g1WonB = v1.winner === 'B' ? 1 : 0;

  // Game 1 only -> valid incremental progress save!
  if (!filled[1]) {
    if (filled[2]) {
      return {
        valid: false,
        canSaveProgress: false,
        isMatchComplete: false,
        setsWonA: g1WonA,
        setsWonB: g1WonB,
        totalA: g1Sets[0].a,
        totalB: g1Sets[0].b,
        needsThird: false,
        earlyWin: false,
        error: pickLang('গেম ৩-এর আগে গেম ২-এর স্কোর দিন।', 'Enter Game 2 score before Game 3.'),
        setErrors: [null, pickLang('গেম ২-এর স্কোর দিন।', 'Enter Game 2 score.'), null],
      };
    }
    return {
      valid: false,
      canSaveProgress: true,
      isMatchComplete: false,
      setsWonA: g1WonA,
      setsWonB: g1WonB,
      totalA: g1Sets[0].a,
      totalB: g1Sets[0].b,
      sets: g1Sets,
      needsThird: false,
      earlyWin: false,
      setErrors: [null, null, null],
    };
  }

  const v2 = validateMatchScore(g2Raw.a, g2Raw.b, deuceRule);
  if (!v2.valid || !v2.winner) {
    return {
      valid: false,
      canSaveProgress: false,
      isMatchComplete: false,
      setsWonA: g1WonA,
      setsWonB: g1WonB,
      totalA: g1Sets[0].a,
      totalB: g1Sets[0].b,
      needsThird: false,
      earlyWin: false,
      error: `${pickLang('গেম ২', 'Game 2')}: ${v2.error ?? pickLang('সঠিক স্কোর দিন।', 'Enter a valid score.')}`,
      setErrors: [
        null,
        v2.error ?? pickLang('গেম ২-এর স্কোর সঠিক নয়।', 'Game 2 score is invalid.'),
        null,
      ],
    };
  }

  const setsWonA = g1WonA + (v2.winner === 'A' ? 1 : 0);
  const setsWonB = g1WonB + (v2.winner === 'B' ? 1 : 0);
  const twoSets: GameSetScore[] = [
    ...g1Sets,
    { a: g2Raw.a as number, b: g2Raw.b as number },
  ];
  const totalTwoA = twoSets[0].a + twoSets[1].a;
  const totalTwoB = twoSets[0].b + twoSets[1].b;

  // First 2 games won by same team -> match finishes immediately (2-0)
  if (setsWonA === 2 || setsWonB === 2) {
    const winner: 'A' | 'B' = setsWonA === 2 ? 'A' : 'B';
    return {
      valid: true,
      canSaveProgress: true,
      isMatchComplete: true,
      winner,
      setsWonA,
      setsWonB,
      totalA: totalTwoA,
      totalB: totalTwoB,
      margin: Math.abs(totalTwoA - totalTwoB),
      sets: twoSets,
      needsThird: false,
      earlyWin: true,
      setErrors: [null, null, null],
    };
  }

  // Tied 1-1 -> Game 3 not entered yet: allow saving 1-1 partial progress!
  if (!filled[2]) {
    return {
      valid: false,
      canSaveProgress: true,
      isMatchComplete: false,
      setsWonA: 1,
      setsWonB: 1,
      totalA: totalTwoA,
      totalB: totalTwoB,
      sets: twoSets,
      needsThird: true,
      earlyWin: false,
      setErrors: [null, null, null],
    };
  }

  // Game 3 entered
  const v3 = validateMatchScore(g3Raw.a, g3Raw.b, deuceRule);
  if (!v3.valid || !v3.winner) {
    return {
      valid: false,
      canSaveProgress: false,
      isMatchComplete: false,
      setsWonA: 1,
      setsWonB: 1,
      totalA: totalTwoA,
      totalB: totalTwoB,
      needsThird: true,
      earlyWin: false,
      error: `${pickLang('গেম ৩', 'Game 3')}: ${v3.error ?? pickLang('সঠিক স্কোর দিন।', 'Enter a valid score.')}`,
      setErrors: [
        null,
        null,
        v3.error ?? pickLang('গেম ৩-এর স্কোর সঠিক নয়।', 'Game 3 score is invalid.'),
      ],
    };
  }

  const finalSetsWonA = setsWonA + (v3.winner === 'A' ? 1 : 0);
  const finalSetsWonB = setsWonB + (v3.winner === 'B' ? 1 : 0);
  const threeSets: GameSetScore[] = [
    ...twoSets,
    { a: g3Raw.a as number, b: g3Raw.b as number },
  ];
  const totalA = threeSets[0].a + threeSets[1].a + threeSets[2].a;
  const totalB = threeSets[0].b + threeSets[1].b + threeSets[2].b;
  const winner: 'A' | 'B' = finalSetsWonA > finalSetsWonB ? 'A' : 'B';

  return {
    valid: true,
    canSaveProgress: true,
    isMatchComplete: true,
    winner,
    setsWonA: finalSetsWonA,
    setsWonB: finalSetsWonB,
    totalA,
    totalB,
    margin: Math.abs(totalA - totalB),
    sets: threeSets,
    needsThird: true,
    earlyWin: false,
    setErrors: [null, null, null],
  };
}

/** Format individual game scores like "21–15, 18–21, 21–17" */
export function formatSetsSummary(sets?: GameSetScore[]): string {
  if (!Array.isArray(sets) || sets.length === 0) return '';
  return sets.map((s) => `${s.a}–${s.b}`).join(', ');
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
      name: `${cap.name} ${pickLang('ও', '&')} ${plr.name}`,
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
    const hasSets = Array.isArray(m.sets) && m.sets.length >= 2;
    const rallyA = hasSets ? m.sets!.reduce((sum, s) => sum + s.a, 0) : sA;
    const rallyB = hasSets ? m.sets!.reduce((sum, s) => sum + s.b, 0) : sB;
    const rallyDiff = rallyA - rallyB;

    rowA.played += 1;
    rowB.played += 1;
    rowA.pointsFor += rallyA;
    rowA.pointsAgainst += rallyB;
    rowB.pointsFor += rallyB;
    rowB.pointsAgainst += rallyA;
    rowA.pointDiff += rallyDiff;
    rowB.pointDiff -= rallyDiff;

    if (sA > sB) {
      rowA.won += 1;
      rowA.matchPoints += 2;
      rowA.recentForm.push('W');

      rowB.lost += 1;
      rowB.recentForm.push('L');
    } else {
      rowB.won += 1;
      rowB.matchPoints += 2;
      rowB.recentForm.push('W');

      rowA.lost += 1;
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
    const groupName = team.groupId
      ? groupNameById.get(team.groupId) ?? pickLang('গ্রুপহীন', 'Unassigned')
      : pickLang('গ্রুপহীন', 'Unassigned');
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

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function getLocalDateIso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return getLocalDateIso(new Date());
}

export function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalDateIso(d);
}

/** Convert YYYY-MM-DD into "29 December 2026 (Tuesday)" */
export function formatIsoToDateLabel(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(`${trimmed}T12:00:00`);
  if (Number.isNaN(d.getTime())) return trimmed;
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const dayNum = d.getDate();
  const monthName = d.toLocaleDateString('en-US', { month: 'long' });
  const yearNum = d.getFullYear();
  return `${dayNum} ${monthName} ${yearNum} (${weekday})`;
}

/** Parse "29 December 2026 (Tuesday)" or ISO date string back into YYYY-MM-DD */
export function parseDateLabelToIso(dateLabel?: string): string {
  if (!dateLabel) return '';
  const trimmed = dateLabel.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Match "29 December 2026" optionally followed by "(Tuesday)"
  const dmy = trimmed.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const monthStr = dmy[2].toLowerCase();
    const year = Number(dmy[3]);
    const monthIdx = ENGLISH_MONTHS.findIndex(
      (m) => m.toLowerCase() === monthStr || m.toLowerCase().slice(0, 3) === monthStr.slice(0, 3)
    );
    if (monthIdx >= 0 && day >= 1 && day <= 31 && year >= 1990) {
      return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // Fallback native Date.parse without weekday parentheses
  const cleaned = trimmed.replace(/\([^)]*\)/g, '').trim();
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    return getLocalDateIso(parsed);
  }
  return '';
}

/**
 * Generate randomized round-robin matches across all groups.
 * Each matchup stays strictly inside its own group, while the day and order
 * of all matches and groups are fully randomized on every call.
 */
export function generateRoundRobinSchedule(
  groups: Group[],
  teams: Team[],
  matchesPerDay: number,
  startDateIso: string,
  defaultDeuceRule: boolean
): Match[] {
  const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
  const allPairs: Array<{ groupId: string; teamAId: string; teamBId: string }> = [];

  for (const g of sortedGroups) {
    const gTeams = teams.filter((t) => t.groupId === g.id);
    for (let i = 0; i < gTeams.length; i++) {
      for (let j = i + 1; j < gTeams.length; j++) {
        // Randomly swap side A/B too for extra variety
        const flip = Math.random() < 0.5;
        allPairs.push({
          groupId: g.id,
          teamAId: flip ? gTeams[j].id : gTeams[i].id,
          teamBId: flip ? gTeams[i].id : gTeams[j].id,
        });
      }
    }
  }

  // Fully randomize which group and which pair plays on which day
  const shuffledPairs = shuffleArray(allPairs);

  const baseDate = startDateIso ? new Date(`${startDateIso}T12:00:00`) : new Date();
  const safePerDay = Math.max(1, matchesPerDay);

  return shuffledPairs.map((pair, idx) => {
    const dayIndex = Math.floor(idx / safePerDay);
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + dayIndex);
    const iso = getLocalDateIso(d);
    const formattedDate = formatIsoToDateLabel(iso);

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

export function getAutoArchiveId(state: TournamentState, currentSeason: number): string {
  const slug =
    state.settings.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 20) || 'tour';
  return state.lastDrawAt ? `auto_${state.lastDrawAt}` : `auto_s${currentSeason}_${slug}`;
}

export function buildArchivedTournamentInput(
  state: TournamentState,
  currentSeason: number
): Omit<ArchivedTournament, 'id'> {
  const allStandings = computeAllTeamStandings(state.groups, state.teams, state.matches);
  const sortedGroups = [...state.groups].sort((a, b) => a.order - b.order);
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  const g1 = sortedGroups.find((g) => g.id === state.knockout.group1Id) ?? sortedGroups[0] ?? null;
  const g2 =
    sortedGroups.find((g) => g.id === state.knockout.group2Id && g.id !== g1?.id) ??
    sortedGroups.find((g) => g.id !== g1?.id) ??
    null;

  const g1Standings = g1 ? computeGroupStandings(g1, state.teams, state.matches) : [];
  const g2Standings = g2 ? computeGroupStandings(g2, state.teams, state.matches) : [];

  const g1Champ = g1Standings[0]?.team ?? null;
  const g1Runner = g1Standings[1]?.team ?? null;
  const g2Champ = g2Standings[0]?.team ?? null;
  const g2Runner = g2Standings[1]?.team ?? null;

  const resolveSf = (slot: 'sf1' | 'sf2'): { a: Team | null; b: Team | null } => {
    const data = state.knockout[slot];
    if (state.knockout.format === 'custom') {
      return {
        a: data.customTeamAId ? teamMap.get(data.customTeamAId) ?? null : null,
        b: data.customTeamBId ? teamMap.get(data.customTeamBId) ?? null : null,
      };
    }
    if (state.knockout.format === 'cross') {
      return slot === 'sf1' ? { a: g1Champ, b: g2Runner } : { a: g2Champ, b: g1Runner };
    }
    return slot === 'sf1' ? { a: g1Champ, b: g2Champ } : { a: g1Runner, b: g2Runner };
  };

  const getWinner = (slotData: KnockoutMatch, a: Team | null, b: Team | null): Team | null => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    if (slotData.scoreA > slotData.scoreB) return a;
    if (slotData.scoreB > slotData.scoreA) return b;
    return null;
  };

  const getLoser = (slotData: KnockoutMatch, a: Team | null, b: Team | null): Team | null => {
    if (!slotData.completed || slotData.scoreA === null || slotData.scoreB === null) return null;
    if (slotData.scoreA > slotData.scoreB) return b;
    if (slotData.scoreB > slotData.scoreA) return a;
    return null;
  };

  const sf1Res = resolveSf('sf1');
  const sf2Res = resolveSf('sf2');
  const sf1Winner = getWinner(state.knockout.sf1, sf1Res.a, sf1Res.b);
  const sf2Winner = getWinner(state.knockout.sf2, sf2Res.a, sf2Res.b);
  const sf1Loser = getLoser(state.knockout.sf1, sf1Res.a, sf1Res.b);
  const sf2Loser = getLoser(state.knockout.sf2, sf2Res.a, sf2Res.b);

  let thirdPlaceNote = '';
  let hasThirdPlace = false;
  let thirdPlaceStatus: 'none' | 'played' | 'cancelled' = 'none';
  let thirdPlaceWinnerName = '';
  let thirdPlaceScoreText = '';
  if (state.knockout.enableThirdPlace !== false && state.knockout.thirdPlace) {
    const tp = state.knockout.thirdPlace;
    if (tp.cancelled) {
      hasThirdPlace = true;
      thirdPlaceStatus = 'cancelled';
      thirdPlaceNote = pickLang('৩য় স্থান ম্যাচ: ক্যান্সেল করা হয়েছে', '3rd Place Match: Cancelled');
    } else if (tp.completed) {
      hasThirdPlace = true;
      thirdPlaceStatus = 'played';
      const thirdA =
        state.knockout.format === 'custom' && tp.customTeamAId
          ? teamMap.get(tp.customTeamAId) ?? sf1Loser
          : sf1Loser;
      const thirdB =
        state.knockout.format === 'custom' && tp.customTeamBId
          ? teamMap.get(tp.customTeamBId) ?? sf2Loser
          : sf2Loser;
      const thirdWinner = getWinner(tp, thirdA, thirdB);
      if (thirdWinner && tp.scoreA !== null && tp.scoreB !== null) {
        const setsText = formatSetsSummary(tp.sets);
        thirdPlaceWinnerName = thirdWinner.name;
        thirdPlaceScoreText = setsText
          ? `${tp.scoreA}–${tp.scoreB} (${setsText})`
          : `${tp.scoreA}–${tp.scoreB}`;
        thirdPlaceNote = pickLang(
          `৩য় স্থান: ${thirdWinner.name} (${thirdPlaceScoreText})`,
          `3rd Place: ${thirdWinner.name} (${thirdPlaceScoreText})`
        );
      }
    }
  }

  const finalA =
    state.knockout.format === 'custom' && state.knockout.final.customTeamAId
      ? teamMap.get(state.knockout.final.customTeamAId) ?? sf1Winner
      : sf1Winner;
  const finalB =
    state.knockout.format === 'custom' && state.knockout.final.customTeamBId
      ? teamMap.get(state.knockout.final.customTeamBId) ?? sf2Winner
      : sf2Winner;

  let champion = allStandings[0]?.team.name ?? pickLang('অনির্ধারিত', 'TBD');
  let runnerUp = allStandings[1]?.team.name ?? pickLang('অনির্ধারিত', 'TBD');
  let finalScore = pickLang('গ্রুপ টেবিল অনুযায়ী', 'Based on group table');

  if (
    state.knockout.final.completed &&
    state.knockout.final.scoreA !== null &&
    state.knockout.final.scoreB !== null
  ) {
    const winner = getWinner(state.knockout.final, finalA, finalB);
    const loser = winner && finalA && winner.id === finalA.id ? finalB : finalA;
    if (winner) champion = winner.name;
    if (loser) runnerUp = loser.name;
    const setsText = formatSetsSummary(state.knockout.final.sets);
    finalScore = setsText
      ? `${state.knockout.final.scoreA} – ${state.knockout.final.scoreB} (${setsText})`
      : `${state.knockout.final.scoreA} – ${state.knockout.final.scoreB}`;
  }

  const participantSet = new Set<string>();
  state.teams.forEach((t) => {
    if (t.captainName.trim()) participantSet.add(t.captainName.trim());
    if (t.playerName.trim()) participantSet.add(t.playerName.trim());
  });

  const baseNotes = (state.settings.subtitle || '').trim();
  const combinedNotes = thirdPlaceNote
    ? baseNotes
      ? `${baseNotes} · ${thirdPlaceNote}`
      : thirdPlaceNote
    : baseNotes;

  const year = new Date().getFullYear();
  const locale = getActiveLang() === 'en' ? 'en-US' : 'bn-BD';
  return {
    name: `${state.settings.title} (${pickLang(`সিজন ${currentSeason}`, `Season ${currentSeason}`)})`,
    year,
    season: currentSeason,
    dateRange: new Date().toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    champion,
    runnerUp,
    finalScore,
    participants: Array.from(participantSet),
    notes: combinedNotes.slice(0, 2000),
    imageKey: 'trophy',
    imageUrl: '',
    hasThirdPlace,
    thirdPlaceStatus,
    thirdPlaceWinner: thirdPlaceWinnerName,
    thirdPlaceScore: thirdPlaceScoreText,
    table: allStandings.map((row) => ({
      rank: row.rank,
      teamName: row.team.name,
      groupName: row.groupName,
      played: row.played,
      won: row.won,
      lost: row.lost,
      pointDiff: row.pointDiff,
      matchPoints: row.matchPoints,
    })),
  };
}
