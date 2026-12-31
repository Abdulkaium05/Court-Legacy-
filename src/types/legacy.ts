export interface LegacyClubInfo {
  brandName: string;
  foundedYear: number;
  currentSeason: number;
  heroTitle: string;
  heroSubtitle: string;
  introText: string;
  courtLocation: string;
  tagline: string;
  heroImageUrl?: string; // Optional custom club hero photo URL
  adminPassword?: string; // Deprecated local mock field, kept optional for legacy migration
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
  photoUrl?: string; // Real photo via external image URL
  badges?: string[]; // Optional admin-assigned special achievement badge IDs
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
  imageUrl?: string; // Optional custom cover image URL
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
  imageUrl?: string; // Optional custom cover image URL
  table: ArchivedTableRow[];
}

export type PlayerAccountStatus = 'pending' | 'approved' | 'rejected';

export interface PlayerAccount {
  uid: string;
  email: string;
  phone?: string;
  displayName: string;
  photoUrl: string;
  favoriteShot: string;
  bio: string;
  role: 'player';
  status: PlayerAccountStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LegacyState {
  version: number;
  club: LegacyClubInfo;
  players: LegacyPlayer[];
  memories: LegacyMemory[];
  tournaments: ArchivedTournament[];
}
