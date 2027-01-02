export interface ImageTransform {
  /** Horizontal focal point percentage (0-100, default 50) */
  x: number;
  /** Vertical focal point percentage (0-100, default 50) */
  y: number;
  /** Zoom multiplier (1.0-2.5, default 1) */
  zoom: number;
}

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
  heroImageTransform?: ImageTransform;
  adminPassword?: string; // Deprecated local mock field, kept optional for legacy migration
}

export type PlayerGeneration = 'none' | 'gen1' | 'gen2';
export type PlayerStatusMode = 'auto' | 'running' | 'alumni';
export type PlayerFilterCategory = 'all' | 'running' | 'alumni' | 'gen1' | 'gen2';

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
  photoTransform?: ImageTransform;
  badges?: string[]; // Optional admin-assigned special achievement badge IDs
  generation?: PlayerGeneration; // Admin-assigned generation: 1st Gen / 2nd Gen / None
  playerStatus?: PlayerStatusMode; // Auto (running if in currentSeason, else alumni) or admin override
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
  imageTransform?: ImageTransform;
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
  imageTransform?: ImageTransform;
  championPhotoUrl?: string;
  championPhotoTransform?: ImageTransform;
  runnerUpPhotoUrl?: string;
  runnerUpPhotoTransform?: ImageTransform;
  mvpPlayerId?: string;
  mvpName?: string;
  teamCarryPlayerId?: string;
  teamCarryName?: string;
  hasThirdPlace?: boolean;
  thirdPlaceStatus?: ThirdPlaceStatus;
  thirdPlaceWinner?: string;
  thirdPlaceScore?: string;
  table: ArchivedTableRow[];
}

export type ThirdPlaceStatus = 'none' | 'played' | 'cancelled';

export type PredictionChoice = 'A' | 'B';

export interface MatchPredictionVote {
  id: string; // `${matchKey}__${uid}`
  matchKey: string;
  uid: string;
  choice: PredictionChoice;
  voterName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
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
