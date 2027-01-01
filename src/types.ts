export type AppTab =
  | 'draw'
  | 'groups'
  | 'matches'
  | 'toss'
  | 'standings'
  | 'knockout'
  | 'leaderboard'
  | 'poster';

export type KnockoutFormat = 'champion_vs_champion' | 'cross' | 'custom';
export type KnockoutSlotKey = 'sf1' | 'sf2' | 'thirdPlace' | 'final';
export type MatchFormat = 'single' | 'triple';

export interface GameSetScore {
  a: number;
  b: number;
}

export interface KnockoutMatch {
  scoreA: number | null;
  scoreB: number | null;
  sets?: GameSetScore[];
  completed: boolean;
  deuceRule: boolean;
  customTeamAId: string | null;
  customTeamBId: string | null;
  dateLabel?: string;
  timeLabel?: string;
  cancelled?: boolean;
}

export interface KnockoutState {
  format: KnockoutFormat;
  group1Id: string | null;
  group2Id: string | null;
  enableThirdPlace?: boolean;
  sf1: KnockoutMatch;
  sf2: KnockoutMatch;
  thirdPlace?: KnockoutMatch;
  final: KnockoutMatch;
}

export interface PlayerEntry {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  captainId: string;
  captainName: string;
  captainAccountId?: string;
  playerId: string;
  playerName: string;
  playerAccountId?: string;
  name: string; // e.g. "আব্দুল হাই ও রাফি"
  groupId: string | null;
  seedOrder: number;
}

export interface Group {
  id: string;
  name: string; // e.g. "Group A"
  order: number;
}

export interface Match {
  id: string;
  matchNumber: number;
  groupId: string;
  dayLabel: string; // e.g. "Group Stage – Day 1"
  dateLabel: string; // e.g. "29 December 2026 (Tuesday)"
  timeLabel?: string; // e.g. "7:30 PM"
  teamAId: string;
  teamBId: string;
  scoreA: number | null;
  scoreB: number | null;
  sets?: GameSetScore[];
  completed: boolean;
  deuceRule: boolean;
  updatedAt?: number;
}

export interface TournamentSettings {
  title: string;
  subtitle: string;
  tagline: string;
  defaultDeuceRule: boolean;
  showPartnerInPoster: boolean;
  defaultMatchTime?: string; // HH:MM 24h format, defaults to '21:00' (9:00 PM)
  matchFormat?: MatchFormat; // 'single' (1 game) or 'triple' (best of 3)
}

export interface TournamentState {
  version: number;
  settings: TournamentSettings;
  captains: PlayerEntry[];
  players: PlayerEntry[];
  teams: Team[];
  groups: Group[];
  matches: Match[];
  knockout: KnockoutState;
  lastDrawAt: number | null;
}

export interface TeamStanding {
  team: Team;
  groupId: string;
  groupName: string;
  rank: number;
  played: number;
  won: number;
  lost: number;
  matchPoints: number; // +2 per win, 0 per loss
  pointsFor: number; // total scored
  pointsAgainst: number; // total conceded
  pointDiff: number; // +margin on win, -margin on loss
  winRate: number; // 0-100
  recentForm: Array<'W' | 'L'>;
}

export interface PlayerLeaderboardRow {
  id: string;
  name: string;
  role: 'captain' | 'player';
  teamId: string;
  teamName: string;
  partnerName: string;
  groupName: string;
  played: number;
  won: number;
  lost: number;
  matchPoints: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
  avgMargin: number;
  winRate: number;
  rank: number;
}

export interface ScoreValidationResult {
  valid: boolean;
  winner?: 'A' | 'B';
  margin?: number;
  error?: string;
}
