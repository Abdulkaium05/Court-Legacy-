export interface LegacyClubInfo {
  brandName: string;
  foundedYear: number;
  currentSeason: number;
  heroTitle: string;
  heroSubtitle: string;
  introText: string;
  courtLocation: string;
  tagline: string;
  adminPassword: string; // Client-side mock password stored in localStorage
}

export interface LegacyPlayer {
  id: string;
  name: string;
  role: string; // e.g. "ক্যাপ্টেন · অলরাউন্ডার"
  joinedSeason: number;
  seasonsPlayed: number[];
  titles: number;
  runnersUp: number;
  favoriteShot: string;
  bio: string;
}

export type MemoryImageKey = 'hero' | 'smash' | 'trophy';

export interface LegacyMemory {
  id: string;
  year: number;
  season: number;
  dateLabel: string;
  title: string;
  summary: string;
  story: string;
  highlight: string;
  imageKey: MemoryImageKey;
}

export interface ArchivedTableRow {
  rank: number;
  teamName: string;
  groupName: string;
  played: number;
  won: number;
  lost: number;
  pointDiff: number;
  matchPoints: number;
}

export interface ArchivedTournament {
  id: string;
  name: string;
  year: number;
  season: number;
  dateRange: string;
  champion: string;
  runnerUp: string;
  finalScore: string;
  participants: string[];
  notes: string;
  imageKey: MemoryImageKey;
  table: ArchivedTableRow[];
}

export interface LegacyState {
  version: number;
  club: LegacyClubInfo;
  players: LegacyPlayer[];
  memories: LegacyMemory[];
  tournaments: ArchivedTournament[];
}
