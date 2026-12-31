import type { LegacyPlayer } from '../types/legacy';

export type EmblemMotif =
  | 'spark'
  | 'shield'
  | 'flame'
  | 'wing'
  | 'crown'
  | 'star'
  | 'bolt'
  | 'comet'
  | 'diamond'
  | 'laurel'
  | 'phoenix'
  | 'prism'
  | 'infinity';

export type BadgeTier = 'mythic' | 'legendary' | 'epic' | 'rare' | 'honor';

export interface SeasonEmblem {
  season: number;
  year: number;
  shortLabel: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  rarityNoteBn: string;
  rarityNoteEn: string;
  rarityRank: number; // 1 = absolute rarest (S1 2018), 2-3 = S3 2020 & S4 2021
  tier: BadgeTier;
  prestigeScore: number; // Collector prestige value shown in detail view
  gradientFrom: string;
  gradientMid: string;
  gradientTo: string;
  accent: string;
  glow: string;
  textColor: string;
  motif: EmblemMotif;
  era: 'classic' | 'current' | 'future';
}

export const TIER_META: Record<
  BadgeTier,
  { labelBn: string; labelEn: string; accent: string; rank: number }
> = {
  mythic: { labelBn: 'মিথিক · মহাবিরল', labelEn: 'Mythic Vault', accent: '#FDE047', rank: 5 },
  legendary: { labelBn: 'কিংবদন্তি · অতিবিরল', labelEn: 'Legendary Relic', accent: '#FB923C', rank: 4 },
  epic: { labelBn: 'এপিক', labelEn: 'Epic', accent: '#C084FC', rank: 3 },
  rare: { labelBn: 'রেয়ার', labelEn: 'Rare', accent: '#38BDF8', rank: 2 },
  honor: { labelBn: 'সম্মাননা', labelEn: 'Honor', accent: '#6EE7B7', rank: 1 },
};

/**
 * 16 Pro Animated Season Title-Bar Emblems covering 15 years: 2018 to 2033 (S1–S16).
 * Strict Rarity Order:
 *  #1: S1 (2018) — Unobtainable Genesis Origin (Mythic · 2500 VP)
 *  #2–#3: S3 (2020) & S4 (2021) — Drought / Struggle Era Survivors (Legendary · 1850 & 1800 VP)
 *  #4–#16: 2019 and 2022–2033 — Epic, Rare & Honor tiers strictly below 2020–2021.
 */
export const SEASON_EMBLEMS: SeasonEmblem[] = [
  {
    season: 1,
    year: 2018,
    shortLabel: 'S1 · 2018',
    titleBn: 'প্রথম সূচনা',
    titleEn: 'Genesis Origin',
    subtitleBn: 'প্রতিষ্ঠাকালীন ব্যাচ · প্রথম কোর্টের গল্প',
    subtitleEn: 'Founding crest · Where the legacy began',
    rarityNoteBn: 'সর্বোচ্চ বিরল · ২০১৮ সালে না খেললে এই এমব্লেম আর কখনো অর্জন সম্ভব নয়',
    rarityNoteEn: 'Ultimate Rarity · Unobtainable unless you stepped on court in 2018',
    rarityRank: 1,
    tier: 'mythic',
    prestigeScore: 2500,
    gradientFrom: '#3B1104',
    gradientMid: '#92400E',
    gradientTo: '#D97706',
    accent: '#FEF08A',
    glow: 'rgba(250, 204, 21, 0.58)',
    textColor: '#FEF9C3',
    motif: 'spark',
    era: 'classic',
  },
  {
    season: 2,
    year: 2019,
    shortLabel: 'S2 · 2019',
    titleBn: 'রাতের লড়াই',
    titleEn: 'Floodlight Era',
    subtitleBn: 'ফ্লাডলাইট যুগের প্রথম আসর',
    subtitleEn: 'First season under the night floodlights',
    rarityNoteBn: 'প্রথম প্রজন্মের ক্লাসিক ফ্লাডলাইট সিজন',
    rarityNoteEn: 'Early floodlight generation heritage emblem',
    rarityRank: 4,
    tier: 'epic',
    prestigeScore: 1350,
    gradientFrom: '#1E1B4B',
    gradientMid: '#3730A3',
    gradientTo: '#4F46E5',
    accent: '#A5B4FC',
    glow: 'rgba(99, 102, 241, 0.42)',
    textColor: '#E0E7FF',
    motif: 'shield',
    era: 'classic',
  },
  {
    season: 3,
    year: 2020,
    shortLabel: 'S3 · 2020',
    titleBn: 'অটুট বন্ধুত্ব',
    titleEn: 'Unbroken Bond',
    subtitleBn: 'খেলোয়াড় সংকটের কঠিন সময়ে কোর্ট টিকিয়ে রাখার গৌরব',
    subtitleEn: 'Kept the court alive when almost nobody showed up',
    rarityNoteBn: '২য় সর্বোচ্চ বিরল · ২০২০ সালের সংকটকালেও যাঁরা কোর্ট ছেড়ে যাননি',
    rarityNoteEn: '2nd Rarest · Drought-era survivors who refused to let the club fade',
    rarityRank: 2,
    tier: 'legendary',
    prestigeScore: 1850,
    gradientFrom: '#022C22',
    gradientMid: '#0F766E',
    gradientTo: '#14B8A6',
    accent: '#99F6E4',
    glow: 'rgba(20, 184, 166, 0.54)',
    textColor: '#CCFBF1',
    motif: 'laurel',
    era: 'classic',
  },
  {
    season: 4,
    year: 2021,
    shortLabel: 'S4 · 2021',
    titleBn: 'নতুন ছন্দ',
    titleEn: 'Rising Rhythm',
    subtitleBn: 'স্বল্প সংখ্যক যোদ্ধার অদম্য সংগ্রাম ও পুনর্জাগরণ',
    subtitleEn: 'Forged in scarcity · Rekindled the club with sheer grit',
    rarityNoteBn: '৩য় সর্বোচ্চ বিরল · ২০২১ সালের কঠিন মৌসুমে হাতেগোনা সদস্যদের প্রতীক',
    rarityNoteEn: '3rd Rarest · Struggle-era rarity held only by the faithful few',
    rarityRank: 3,
    tier: 'legendary',
    prestigeScore: 1800,
    gradientFrom: '#082F49',
    gradientMid: '#0369A1',
    gradientTo: '#0EA5E9',
    accent: '#BAE6FD',
    glow: 'rgba(14, 165, 233, 0.52)',
    textColor: '#E0F2FE',
    motif: 'wing',
    era: 'classic',
  },
  {
    season: 5,
    year: 2022,
    shortLabel: 'S5 · 2022',
    titleBn: 'স্ম্যাশ যুগ',
    titleEn: 'Age of Smash',
    subtitleBn: 'আক্রমণাত্মক ব্যাডমিন্টনের স্বর্ণময় সিজন',
    subtitleEn: 'Golden era of fearless attacking play',
    rarityNoteBn: 'আক্রমণাত্মক স্ম্যাশ যুগের বিশেষ সিজন ব্যাজ',
    rarityNoteEn: 'Classic attacking-era seasonal emblem',
    rarityRank: 8,
    tier: 'rare',
    prestigeScore: 920,
    gradientFrom: '#450A0A',
    gradientMid: '#991B1B',
    gradientTo: '#DC2626',
    accent: '#FCA5A5',
    glow: 'rgba(220, 38, 38, 0.42)',
    textColor: '#FEE2E2',
    motif: 'flame',
    era: 'classic',
  },
  {
    season: 6,
    year: 2023,
    shortLabel: 'S6 · 2023',
    titleBn: 'র‍্যালি উৎসব',
    titleEn: 'Rally Festival',
    subtitleBn: 'দীর্ঘ র‍্যালি ও হাড্ডাহাড্ডি ফাইনাল',
    subtitleEn: 'Marathon rallies and unforgettable finals',
    rarityNoteBn: 'দীর্ঘ র‍্যালি ও জমজমাট মৌসুমের ব্যাজ',
    rarityNoteEn: 'Celebrated rally festival season crest',
    rarityRank: 9,
    tier: 'rare',
    prestigeScore: 880,
    gradientFrom: '#022C22',
    gradientMid: '#047857',
    gradientTo: '#10B981',
    accent: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.42)',
    textColor: '#D1FAE5',
    motif: 'bolt',
    era: 'classic',
  },
  {
    season: 7,
    year: 2024,
    shortLabel: 'S7 · 2024',
    titleBn: 'চ্যাম্পিয়ন্স গর্ব',
    titleEn: "Champions' Pride",
    subtitleBn: 'ক্লাবের সেরা প্রতিযোগিতার অধ্যায়',
    subtitleEn: 'Peak competitive rivalry across every group',
    rarityNoteBn: 'তীব্র প্রতিদ্বন্দ্বিতাপূর্ণ ২০২৪ মৌসুমের ব্যাজ',
    rarityNoteEn: 'High-competition 2024 season crest',
    rarityRank: 10,
    tier: 'rare',
    prestigeScore: 840,
    gradientFrom: '#3B0764',
    gradientMid: '#6B21A8',
    gradientTo: '#9333EA',
    accent: '#D8B4FE',
    glow: 'rgba(147, 51, 234, 0.46)',
    textColor: '#F3E8FF',
    motif: 'crown',
    era: 'classic',
  },
  {
    season: 8,
    year: 2025,
    shortLabel: 'S8 · 2025',
    titleBn: 'আলোকিত কোর্ট',
    titleEn: 'Luminous Court',
    subtitleBn: 'নতুন প্রজন্ম ও অভিজ্ঞদের মেলবন্ধন',
    subtitleEn: 'New generation rising beside club veterans',
    rarityNoteBn: 'সাম্প্রতিক জনপ্রিয় কোর্ট সিজনের ব্যাজ',
    rarityNoteEn: 'Modern club expansion chapter emblem',
    rarityRank: 12,
    tier: 'honor',
    prestigeScore: 760,
    gradientFrom: '#500724',
    gradientMid: '#9D174D',
    gradientTo: '#DB2777',
    accent: '#F9A8D4',
    glow: 'rgba(219, 39, 119, 0.44)',
    textColor: '#FCE7F3',
    motif: 'star',
    era: 'classic',
  },
  {
    season: 9,
    year: 2026,
    shortLabel: 'S9 · 2026',
    titleBn: 'লিজেন্ড অধ্যায়',
    titleEn: 'Legend Chapter',
    subtitleBn: 'চলমান সিজন · ঐতিহ্যের নতুন শিখর',
    subtitleEn: 'Active season · Defining the current legacy',
    rarityNoteBn: 'চলমান ২০২৬ সিজনের ডিজিটাল উত্তরাধিকার ব্যাজ',
    rarityNoteEn: 'Current 2026 active club season crest',
    rarityRank: 11,
    tier: 'rare',
    prestigeScore: 820,
    gradientFrom: '#2E1065',
    gradientMid: '#7E22CE',
    gradientTo: '#C026D3',
    accent: '#F5D0FE',
    glow: 'rgba(192, 38, 211, 0.46)',
    textColor: '#FAE8FF',
    motif: 'diamond',
    era: 'current',
  },
  {
    season: 10,
    year: 2027,
    shortLabel: 'S10 · 2027',
    titleBn: 'স্বর্ণদশক',
    titleEn: 'Golden Decade',
    subtitleBn: '১০ম সিজনের বিশেষ মাইলফলক এমব্লেম',
    subtitleEn: 'Milestone crest celebrating Season 10',
    rarityNoteBn: '১০ম সিজনের আগামী মাইলফলক এমব্লেম',
    rarityNoteEn: 'Upcoming Season 10 milestone emblem',
    rarityRank: 7,
    tier: 'epic',
    prestigeScore: 1080,
    gradientFrom: '#451A03',
    gradientMid: '#B45309',
    gradientTo: '#F59E0B',
    accent: '#FEF08A',
    glow: 'rgba(245, 158, 11, 0.44)',
    textColor: '#FEF3C7',
    motif: 'phoenix',
    era: 'future',
  },
  {
    season: 11,
    year: 2028,
    shortLabel: 'S11 · 2028',
    titleBn: 'এক দশকের গৌরব',
    titleEn: 'Decade of Glory',
    subtitleBn: '২০১৮–২০২৮: ১০ বছর ও ১১তম সিজন',
    subtitleEn: '2018–2028: Ten full years, eleven seasons',
    rarityNoteBn: 'ক্লাবের দশম বর্ষপূর্তি মাইলফলক ব্যাজ',
    rarityNoteEn: 'Club 10-year anniversary future milestone',
    rarityRank: 6,
    tier: 'epic',
    prestigeScore: 1150,
    gradientFrom: '#082F49',
    gradientMid: '#0284C7',
    gradientTo: '#38BDF8',
    accent: '#E0F2FE',
    glow: 'rgba(56, 189, 248, 0.46)',
    textColor: '#F0F9FF',
    motif: 'comet',
    era: 'future',
  },
  {
    season: 12,
    year: 2029,
    shortLabel: 'S12 · 2029',
    titleBn: 'নতুন দিগন্ত',
    titleEn: 'New Horizon',
    subtitleBn: 'পরবর্তী দশকের স্বপ্ন ও লক্ষ্য',
    subtitleEn: 'Stepping into the next decade together',
    rarityNoteBn: 'দ্বিতীয় দশকের প্রথম সিজনের ব্যাজ',
    rarityNoteEn: 'Opening season of the second decade',
    rarityRank: 16,
    tier: 'honor',
    prestigeScore: 550,
    gradientFrom: '#0F172A',
    gradientMid: '#3730A3',
    gradientTo: '#6366F1',
    accent: '#C7D2FE',
    glow: 'rgba(99, 102, 241, 0.42)',
    textColor: '#E0E7FF',
    motif: 'prism',
    era: 'future',
  },
  {
    season: 13,
    year: 2030,
    shortLabel: 'S13 · 2030',
    titleBn: 'আলোর উত্তরাধিকার',
    titleEn: 'Radiant Legacy',
    subtitleBn: '২০৩০ অধ্যায় · ঐতিহ্যের উজ্জ্বল ধারা',
    subtitleEn: 'Chapter 2030 · Carrying the flame forward',
    rarityNoteBn: 'ভবিষ্যৎ ২০৩০ মৌসুমের ব্যাজ',
    rarityNoteEn: 'Future 2030 club season emblem',
    rarityRank: 15,
    tier: 'honor',
    prestigeScore: 600,
    gradientFrom: '#1E1B4B',
    gradientMid: '#581C87',
    gradientTo: '#9333EA',
    accent: '#E9D5FF',
    glow: 'rgba(147, 51, 234, 0.44)',
    textColor: '#F3E8FF',
    motif: 'prism',
    era: 'future',
  },
  {
    season: 14,
    year: 2031,
    shortLabel: 'S14 · 2031',
    titleBn: 'রৌপ্য প্রত্যয়',
    titleEn: 'Platinum Resolve',
    subtitleBn: '১৩ বছর অতিক্রম · দৃঢ়তার প্রতীক',
    subtitleEn: 'Past 13 years · Unshaken club spirit',
    rarityNoteBn: 'ভবিষ্যৎ ২০৩১ মৌসুমের ব্যাজ',
    rarityNoteEn: 'Future 2031 club season emblem',
    rarityRank: 14,
    tier: 'honor',
    prestigeScore: 650,
    gradientFrom: '#0F172A',
    gradientMid: '#334155',
    gradientTo: '#64748B',
    accent: '#E2E8F0',
    glow: 'rgba(148, 163, 184, 0.44)',
    textColor: '#F8FAFC',
    motif: 'shield',
    era: 'future',
  },
  {
    season: 15,
    year: 2032,
    shortLabel: 'S15 · 2032',
    titleBn: 'অগ্নিশিখা যুগ',
    titleEn: 'Solar Crest',
    subtitleBn: '১৫তম সিজন · নতুন প্রজন্মের জোয়ার',
    subtitleEn: 'Season 15 · A new wave rises bright',
    rarityNoteBn: '১৫তম সিজনের আগামী সিজন ব্যাজ',
    rarityNoteEn: 'Upcoming Season 15 solar emblem',
    rarityRank: 13,
    tier: 'rare',
    prestigeScore: 720,
    gradientFrom: '#450A0A',
    gradientMid: '#9A3412',
    gradientTo: '#EA580C',
    accent: '#FED7AA',
    glow: 'rgba(234, 88, 12, 0.44)',
    textColor: '#FFF7ED',
    motif: 'phoenix',
    era: 'future',
  },
  {
    season: 16,
    year: 2033,
    shortLabel: 'S16 · 2033',
    titleBn: 'পনেরো বছরের অমরত্ব',
    titleEn: '15-Year Immortal',
    subtitleBn: '২০১৮–২০৩৩: ১৫ বছরের চিরন্তন লিগেসি',
    subtitleEn: '2018–2033 · Fifteen years of brotherhood',
    rarityNoteBn: '১৫ বছর পূর্তি মাইলফলক — তবুও ২০১৮ ও ২০২০-২১ সিজনের নিচে',
    rarityNoteEn: '15-year milestone — still strictly rarer-ranked below 2018 & 2020–21',
    rarityRank: 5,
    tier: 'epic',
    prestigeScore: 1250,
    gradientFrom: '#09090B',
    gradientMid: '#78350F',
    gradientTo: '#CA8A04',
    accent: '#FEF08A',
    glow: 'rgba(250, 204, 21, 0.45)',
    textColor: '#FEF9C3',
    motif: 'infinity',
    era: 'future',
  },
];

export function getEmblemBySeason(season: number): SeasonEmblem | undefined {
  return SEASON_EMBLEMS.find((e) => e.season === season);
}

export function getEmblemByYear(year: number): SeasonEmblem | undefined {
  return SEASON_EMBLEMS.find((e) => e.year === year);
}

export type BadgeId =
  | 'champion'
  | 'dynasty'
  | 'hattrick'
  | 'finalist'
  | 'founder'
  | 'veteran'
  | 'iron_player'
  | 'alumni_legend'
  | 'golden_memory'
  | 'hardworking'
  | 'talented'
  | 'consistent'
  | 'comeback_king'
  | 'team_captain'
  | 'most_improved'
  | 'all_rounder'
  | 'night_owl'
  | 'smash_master'
  | 'net_magician'
  | 'clutch_hero'
  | 'wall_defense'
  | 'fan_favorite'
  | 'rising_star'
  | 'fair_play';

export type BadgeCategory = 'tournament' | 'loyalty' | 'alumni' | 'skill';

export interface AchievementBadgeDef {
  id: BadgeId;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  category: BadgeCategory;
  tier: BadgeTier;
  prestigeScore: number;
  colorFrom: string;
  colorTo: string;
  border: string;
  glow: string;
  text: string;
  assignable: boolean;
}

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  // Heritage Ultimate Vault
  {
    id: 'founder',
    titleBn: 'প্রতিষ্ঠাতা · ২০১৮',
    titleEn: 'Founder · 2018',
    descBn: 'সিজন ১ (২০১৮) থেকে ক্লাবের সূচনা লগ্নের সদস্য — সর্বকালের সর্বোচ্চ বিরল অর্জন।',
    descEn: 'Original founding member from Season 1 (2018) — the rarest crest in club history.',
    category: 'loyalty',
    tier: 'mythic',
    prestigeScore: 2500,
    colorFrom: '#3B1104',
    colorTo: '#B45309',
    border: '#FEF08A',
    glow: 'rgba(250, 204, 21, 0.56)',
    text: '#FEF9C3',
    assignable: true,
  },
  // Tournament Prestige
  {
    id: 'hattrick',
    titleBn: 'কিংবদন্তি শাসক',
    titleEn: 'Court Monarch',
    descBn: '৩ বা ততোধিক শিরোপা জিতে কোর্টের ইতিহাসে নাম লেখানো খেলোয়াড়।',
    descEn: 'Three or more championship titles etched in club history.',
    category: 'tournament',
    tier: 'mythic',
    prestigeScore: 2100,
    colorFrom: '#4C1D95',
    colorTo: '#C026D3',
    border: '#FDE047',
    glow: 'rgba(253, 224, 71, 0.48)',
    text: '#FEF9C3',
    assignable: false,
  },
  {
    id: 'dynasty',
    titleBn: 'ডাবল চ্যাম্পিয়ন',
    titleEn: 'Double Champion',
    descBn: '২ বা তার বেশি টুর্নামেন্ট জয়ের গৌরবময় অর্জন।',
    descEn: 'Captured two or more official tournament crowns.',
    category: 'tournament',
    tier: 'legendary',
    prestigeScore: 1450,
    colorFrom: '#7C2D12',
    colorTo: '#EA580C',
    border: '#FDBA74',
    glow: 'rgba(249, 115, 22, 0.44)',
    text: '#FFEDD5',
    assignable: false,
  },
  {
    id: 'champion',
    titleBn: 'টুর্নামেন্ট চ্যাম্পিয়ন',
    titleEn: 'Tournament Champion',
    descBn: 'প্রতিটি টুর্নামেন্ট শিরোপা জয়ের জন্য অর্জিত স্বর্ণালী ব্যাচ।',
    descEn: 'Awarded for every tournament championship victory.',
    category: 'tournament',
    tier: 'legendary',
    prestigeScore: 1350,
    colorFrom: '#78350F',
    colorTo: '#D97706',
    border: '#FCD34D',
    glow: 'rgba(245, 158, 11, 0.46)',
    text: '#FEF3C7',
    assignable: false,
  },
  {
    id: 'finalist',
    titleBn: 'ফাইনালিস্ট',
    titleEn: 'Grand Finalist',
    descBn: 'ফাইনাল ম্যাচে লড়াই করে রানার্স আপ হওয়ার সম্মাননা।',
    descEn: 'Battled all the way to the Grand Final as runner-up.',
    category: 'tournament',
    tier: 'epic',
    prestigeScore: 850,
    colorFrom: '#1E293B',
    colorTo: '#475569',
    border: '#CBD5E1',
    glow: 'rgba(148, 163, 184, 0.38)',
    text: '#F8FAFC',
    assignable: false,
  },
  {
    id: 'veteran',
    titleBn: 'ভেটেরান (৫+ সিজন)',
    titleEn: 'Club Veteran (5+)',
    descBn: '৫টি বা তার বেশি সিজনে নিয়মিত অংশগ্রহণের ব্যাচ।',
    descEn: 'Represented the club across five or more seasons.',
    category: 'loyalty',
    tier: 'legendary',
    prestigeScore: 1300,
    colorFrom: '#1E3A8A',
    colorTo: '#2563EB',
    border: '#93C5FD',
    glow: 'rgba(59, 130, 246, 0.42)',
    text: '#DBEAFE',
    assignable: false,
  },
  {
    id: 'iron_player',
    titleBn: 'নিয়মিত তারকা',
    titleEn: 'Regular Star',
    descBn: '৩টি বা তার বেশি সিজনে মাঠে থাকার ধারাবাহিকতা।',
    descEn: 'Consistent presence across three or more seasons.',
    category: 'loyalty',
    tier: 'rare',
    prestigeScore: 380,
    colorFrom: '#064E3B',
    colorTo: '#0D9488',
    border: '#5EEAD4',
    glow: 'rgba(20, 184, 166, 0.35)',
    text: '#CCFBF1',
    assignable: false,
  },
  {
    id: 'team_captain',
    titleBn: 'অনুপ্রেরণাদায়ক নেতা',
    titleEn: 'Inspiring Leader',
    descBn: 'সতীর্থদের সাহস জুগিয়ে দলকে সামনে থেকে নেতৃত্ব দেওয়া।',
    descEn: 'Lifts teammates up and leads from the front.',
    category: 'loyalty',
    tier: 'epic',
    prestigeScore: 600,
    colorFrom: '#3B0764',
    colorTo: '#7E22CE',
    border: '#D8B4FE',
    glow: 'rgba(168, 85, 247, 0.38)',
    text: '#F3E8FF',
    assignable: true,
  },
  {
    id: 'fan_favorite',
    titleBn: 'কোর্টের প্রাণ',
    titleEn: 'Heart of the Court',
    descBn: 'মাঠের বাইরে ও ভেতরে সবার প্রিয় ও উদ্দীপনাময় সদস্য।',
    descEn: 'Brings unmatched warmth and energy on and off court.',
    category: 'loyalty',
    tier: 'honor',
    prestigeScore: 260,
    colorFrom: '#14532D',
    colorTo: '#16A34A',
    border: '#86EFAC',
    glow: 'rgba(34, 197, 94, 0.35)',
    text: '#DCFCE7',
    assignable: true,
  },
  {
    id: 'night_owl',
    titleBn: 'রাতের যোদ্ধা',
    titleEn: 'Night Warrior',
    descBn: 'রাত ৯টার ফ্লাডলাইটে ক্লান্তিহীন লড়াই ও উপস্থিতি।',
    descEn: 'Tireless energy under the 9 PM floodlights every night.',
    category: 'loyalty',
    tier: 'rare',
    prestigeScore: 360,
    colorFrom: '#172554',
    colorTo: '#4338CA',
    border: '#818CF8',
    glow: 'rgba(99, 102, 241, 0.38)',
    text: '#E0E7FF',
    assignable: true,
  },
  {
    id: 'fair_play',
    titleBn: 'ফেয়ার প্লে',
    titleEn: 'Fair Play Honor',
    descBn: 'খেলোয়াড়সুলভ আচরণ ও ক্রীড়াঙ্গনে সম্মানের প্রতীক।',
    descEn: 'Symbol of pure sportsmanship and respect.',
    category: 'loyalty',
    tier: 'honor',
    prestigeScore: 250,
    colorFrom: '#064E3B',
    colorTo: '#059669',
    border: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.35)',
    text: '#D1FAE5',
    assignable: true,
  },

  // Alumni & Former Players
  {
    id: 'alumni_legend',
    titleBn: 'প্রাক্তন কিংবদন্তি',
    titleEn: 'Alumni Legend',
    descBn: 'আগে আমাদের মাঠে নিয়মিত খেলতেন; এখন না এলেও স্মৃতিতে চিরঅম্লান।',
    descEn: 'Once ruled our court — forever remembered in our legacy.',
    category: 'alumni',
    tier: 'legendary',
    prestigeScore: 840,
    colorFrom: '#3F2712',
    colorTo: '#92400E',
    border: '#FCD34D',
    glow: 'rgba(217, 119, 6, 0.42)',
    text: '#FEF3C7',
    assignable: true,
  },
  {
    id: 'golden_memory',
    titleBn: 'সোনালি স্মৃতি',
    titleEn: 'Golden Memory',
    descBn: 'পুরোনো দিনের প্রিয় সহযোদ্ধা যাঁর অবদান ক্লাব কখনো ভুলবে না।',
    descEn: 'Cherished former teammate whose chapter shaped our club.',
    category: 'alumni',
    tier: 'epic',
    prestigeScore: 620,
    colorFrom: '#4A1D2F',
    colorTo: '#9F1239',
    border: '#FDA4AF',
    glow: 'rgba(244, 63, 94, 0.38)',
    text: '#FFE4E6',
    assignable: true,
  },

  // Work Ethic & Skill Titles
  {
    id: 'hardworking',
    titleBn: 'পরিশ্রমী খেলোয়াড়',
    titleEn: 'Hardworking',
    descBn: 'নিরলস চেষ্টা, নিয়মিত অনুশীলন ও হার না মানা মানসিকতা।',
    descEn: 'Relentless grit, hustle, and never-give-up work ethic.',
    category: 'skill',
    tier: 'epic',
    prestigeScore: 600,
    colorFrom: '#1C1917',
    colorTo: '#EA580C',
    border: '#FB923C',
    glow: 'rgba(249, 115, 22, 0.4)',
    text: '#FFEDD5',
    assignable: true,
  },
  {
    id: 'talented',
    titleBn: 'প্রতিভাবান',
    titleEn: 'Naturally Talented',
    descBn: 'স্বাভাবিক দক্ষতা, দ্রুত রিফ্লেক্স ও বুদ্ধিদীপ্ত শট নির্বাচন।',
    descEn: 'Gifted touch, sharp instincts, and effortless court IQ.',
    category: 'skill',
    tier: 'legendary',
    prestigeScore: 780,
    colorFrom: '#0C4A6E',
    colorTo: '#7C3AED',
    border: '#7DD3FC',
    glow: 'rgba(56, 189, 248, 0.45)',
    text: '#F0F9FF',
    assignable: true,
  },
  {
    id: 'consistent',
    titleBn: 'ধারাবাহিক তারকা',
    titleEn: 'Mr. Consistent',
    descBn: 'ম্যাচের পর ম্যাচ নির্ভরযোগ্য পারফরম্যান্স ও মানসিক স্থিরতা।',
    descEn: 'Calm, steady, and dependable match after match.',
    category: 'skill',
    tier: 'rare',
    prestigeScore: 400,
    colorFrom: '#134E4A',
    colorTo: '#0284C7',
    border: '#5EEAD4',
    glow: 'rgba(14, 165, 233, 0.36)',
    text: '#E0F2FE',
    assignable: true,
  },
  {
    id: 'comeback_king',
    titleBn: 'কামব্যাক কিং',
    titleEn: 'Comeback King',
    descBn: 'পিছিয়ে থেকেও দুর্দান্ত প্রত্যাবর্তনে ম্যাচ জিতিয়ে আনা খেলোয়াড়।',
    descEn: 'Turns impossible deficits into unforgettable wins.',
    category: 'skill',
    tier: 'epic',
    prestigeScore: 580,
    colorFrom: '#500724',
    colorTo: '#BE123C',
    border: '#F9A8D4',
    glow: 'rgba(244, 114, 182, 0.42)',
    text: '#FCE7F3',
    assignable: true,
  },
  {
    id: 'most_improved',
    titleBn: 'সবচেয়ে উন্নতিশীল',
    titleEn: 'Most Improved',
    descBn: 'প্রতি সিজনে নিজেকে ছাপিয়ে নতুন উচ্চতায় পৌঁছানো খেলোয়াড়।',
    descEn: 'Biggest leap forward in skill and confidence.',
    category: 'skill',
    tier: 'rare',
    prestigeScore: 390,
    colorFrom: '#052E16',
    colorTo: '#0D9488',
    border: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.36)',
    text: '#D1FAE5',
    assignable: true,
  },
  {
    id: 'all_rounder',
    titleBn: 'অলরাউন্ডার',
    titleEn: 'All-Rounder',
    descBn: 'স্ম্যাশ, ড্রপ, নেট ও রক্ষণ—সব বিভাগেই সমান দক্ষ।',
    descEn: 'Balanced mastery across attack, net, and defense.',
    category: 'skill',
    tier: 'epic',
    prestigeScore: 600,
    colorFrom: '#1E1B4B',
    colorTo: '#0891B2',
    border: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.4)',
    text: '#CFFAFE',
    assignable: true,
  },
  {
    id: 'smash_master',
    titleBn: 'স্ম্যাশ মাস্টার',
    titleEn: 'Smash Master',
    descBn: 'শক্তিশালী জাম্প ও ক্রস-কোর্ট স্ম্যাশের জন্য বিশেষ ব্যাচ।',
    descEn: 'Feared for thunderous jump and cross-court smashes.',
    category: 'skill',
    tier: 'epic',
    prestigeScore: 580,
    colorFrom: '#7F1D1D',
    colorTo: '#DC2626',
    border: '#FCA5A5',
    glow: 'rgba(239, 68, 68, 0.42)',
    text: '#FEE2E2',
    assignable: true,
  },
  {
    id: 'net_magician',
    titleBn: 'নেট জাদুকর',
    titleEn: 'Net Magician',
    descBn: 'নিখুঁত ড্রপ ও নেট প্লেতে প্রতিপক্ষকে পরাস্ত করার দক্ষতা।',
    descEn: 'Razor-sharp drops and deceptive net mastery.',
    category: 'skill',
    tier: 'rare',
    prestigeScore: 380,
    colorFrom: '#0C4A6E',
    colorTo: '#0284C7',
    border: '#7DD3FC',
    glow: 'rgba(14, 165, 233, 0.38)',
    text: '#E0F2FE',
    assignable: true,
  },
  {
    id: 'wall_defense',
    titleBn: 'রক্ষণ প্রাচীর',
    titleEn: 'Iron Defense',
    descBn: 'অবিশ্বাস্য রিটার্ন ও ধৈর্যশীল ডিফেন্সের প্রতীক।',
    descEn: 'Nothing gets past this fearless defensive wall.',
    category: 'skill',
    tier: 'rare',
    prestigeScore: 380,
    colorFrom: '#312E81',
    colorTo: '#4F46E5',
    border: '#A5B4FC',
    glow: 'rgba(99, 102, 241, 0.38)',
    text: '#E0E7FF',
    assignable: true,
  },
  {
    id: 'clutch_hero',
    titleBn: 'ডিউস হিরো',
    titleEn: 'Clutch Hero',
    descBn: 'চাপের মুহূর্ত ও ডিউস পয়েন্টে ম্যাচ জিতিয়ে আনা খেলোয়াড়।',
    descEn: 'Ice-cold nerves during high-pressure deuce points.',
    category: 'skill',
    tier: 'epic',
    prestigeScore: 600,
    colorFrom: '#701A75',
    colorTo: '#DB2777',
    border: '#F9A8D4',
    glow: 'rgba(219, 39, 119, 0.42)',
    text: '#FCE7F3',
    assignable: true,
  },
  {
    id: 'rising_star',
    titleBn: 'উদীয়মান তারকা',
    titleEn: 'Rising Star',
    descBn: 'নতুন প্রজন্মের প্রতিভাবান ও দ্রুত উন্নতিশীল খেলোয়াড়।',
    descEn: 'Promising new generation talent glowing bright.',
    category: 'skill',
    tier: 'honor',
    prestigeScore: 280,
    colorFrom: '#0F172A',
    colorTo: '#0891B2',
    border: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.36)',
    text: '#CFFAFE',
    assignable: true,
  },
];

export const ASSIGNABLE_BADGES = ACHIEVEMENT_BADGES.filter((b) => b.assignable);

export interface EarnedBadgeEntry {
  def: AchievementBadgeDef;
  count?: number;
}

/**
 * Computes all earned achievement badges for a player automatically from stats
 * plus any manual badges assigned by the Admin, sorted by prestige tier.
 */
export function getPlayerEarnedBadges(player: LegacyPlayer): EarnedBadgeEntry[] {
  const map = new Map<BadgeId, EarnedBadgeEntry>();
  const add = (id: BadgeId, count?: number) => {
    const def = ACHIEVEMENT_BADGES.find((b) => b.id === id);
    if (!def) return;
    if (!map.has(id)) map.set(id, { def, count });
  };

  if (player.titles > 0) add('champion', player.titles);
  if (player.titles >= 2) add('dynasty');
  if (player.titles >= 3) add('hattrick');
  if (player.runnersUp > 0) add('finalist', player.runnersUp);

  if (player.joinedSeason === 1) add('founder');
  if (player.seasonsPlayed.length >= 5) add('veteran');
  else if (player.seasonsPlayed.length >= 3) add('iron_player');

  const shot = (player.favoriteShot || '').toLowerCase();
  const role = (player.role || '').toLowerCase();
  if (shot.includes('স্ম্যাশ') || shot.includes('smash')) add('smash_master');
  if (shot.includes('নেট') || shot.includes('ড্রপ') || shot.includes('net') || shot.includes('drop')) {
    add('net_magician');
  }
  if (role.includes('রক্ষণ') || role.includes('ডিফেন্স') || role.includes('def')) {
    add('wall_defense');
  }
  if (role.includes('অলরাউন্ড') || role.includes('all-round') || role.includes('allround')) {
    add('all_rounder');
  }
  if (player.joinedSeason >= 7 && !map.has('founder')) {
    add('rising_star');
  }

  // Admin-assigned manual badges
  if (Array.isArray(player.badges)) {
    for (const rawId of player.badges) {
      add(rawId as BadgeId);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      TIER_META[b.def.tier].rank - TIER_META[a.def.tier].rank ||
      b.def.prestigeScore - a.def.prestigeScore
  );
}

/**
 * Returns the season title-bar emblems earned by a player, sorted oldest -> newest.
 */
export function getPlayerSeasonEmblems(player: LegacyPlayer): SeasonEmblem[] {
  const unique = Array.from(new Set(player.seasonsPlayed)).sort((a, b) => a - b);
  return unique
    .map((s) => getEmblemBySeason(s))
    .filter((e): e is SeasonEmblem => Boolean(e));
}
