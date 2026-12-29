import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  Code2,
  Crown,
  Download,
  Eye,
  Flame,
  Globe,
  Heart,
  History,
  Home,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  LogIn,
  Mail,
  Medal,
  Moon,
  MoreVertical,
  Palette,
  Pencil,
  Radio,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPen,
  Users,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  ACHIEVEMENT_BADGES,
  SEASON_EMBLEMS,
  TIER_META,
} from '../data/badges';
import { ADMIN_EMAIL } from '../firebase';
import type { LegacyClubInfo } from '../types/legacy';
import { AchievementBadgeChip, SeasonEmblemBar } from './BadgeEmblem';

interface AboutAppPageProps {
  club: LegacyClubInfo;
  onOpenBadges: () => void;
}

interface IconCatalogItem {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'nav' | 'tournament' | 'honors' | 'account' | 'tools';
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
}

const APP_ICON_CATALOG: IconCatalogItem[] = [
  // Navigation
  { id: 'home', icon: Home, category: 'nav', labelBn: 'হোম', labelEn: 'Home', descBn: 'পোস্ট ও আজকের ম্যাচ টাইমার', descEn: 'Posts & today match timer' },
  { id: 'players', icon: Users, category: 'nav', labelBn: 'খেলোয়াড়', labelEn: 'Players', descBn: 'সকল খেলোয়াড় ও সদস্য প্রোফাইল', descEn: 'Club directory & member profiles' },
  { id: 'history', icon: History, category: 'nav', labelBn: 'হিস্টরি', labelEn: 'History', descBn: 'বিগত টুর্নামেন্টের ফলাফল', descEn: 'Archived tournament results' },
  { id: 'badges', icon: Sparkles, category: 'nav', labelBn: 'ব্যাচ ও এমব্লেম', labelEn: 'Badges', descBn: 'সিজন এমব্লেম ও সম্মাননা', descEn: 'Season crests & titles' },
  { id: 'about', icon: Info, category: 'nav', labelBn: 'অ্যাপ সম্পর্কে', labelEn: 'About App', descBn: 'ডেভেলপার, আইকন ও ব্যাচ তালিকা', descEn: 'Developer, icons & badge guide' },
  { id: 'menu', icon: MoreVertical, category: 'nav', labelBn: 'মোর মেনু', labelEn: 'More Menu', descBn: 'স্লাইড-ইন নেভিগেশন ড্রয়ার', descEn: 'Slide-in navigation drawer' },

  // Tournament
  { id: 'draw', icon: Shuffle, category: 'tournament', labelBn: 'ড্র ও দল', labelEn: 'Draw & Teams', descBn: 'টিম ড্র ও জুটি তালিকা', descEn: 'Team draw & pairs list' },
  { id: 'groups', icon: LayoutGrid, category: 'tournament', labelBn: 'গ্রুপ', labelEn: 'Groups', descBn: 'গ্রুপ বিভাজন ও বিন্যাস', descEn: 'Group assignments & layout' },
  { id: 'matches', icon: CalendarDays, category: 'tournament', labelBn: 'ম্যাচ ও স্কোর', labelEn: 'Matches', descBn: 'সময়সূচি ও লাইভ স্কোরকার্ড', descEn: 'Schedule & live scorecards' },
  { id: 'standings', icon: Trophy, category: 'tournament', labelBn: 'পয়েন্ট টেবিল', labelEn: 'Standings', descBn: 'চ্যাম্পিয়ন ও র‍্যাঙ্কিং টেবিল', descEn: 'Rankings & point table' },
  { id: 'knockout', icon: Crown, category: 'tournament', labelBn: 'নকআউট ও ফাইনাল', labelEn: 'Knockout', descBn: 'সেমিফাইনাল ও শিরোপা লড়াই', descEn: 'Semifinals & grand final' },
  { id: 'live', icon: Radio, category: 'tournament', labelBn: 'লাইভ আপডেট', labelEn: 'Live Sync', descBn: 'রিয়েল-টাইম ক্লাউড সিঙ্ক', descEn: 'Real-time cloud updates' },
  { id: 'viewer', icon: Eye, category: 'tournament', labelBn: 'ভিউয়ার মোড', labelEn: 'View Only', descBn: 'লগইন ছাড়াই সরাসরি দেখুন', descEn: 'Watch live without login' },

  // Honors & Badge Motifs
  { id: 'shield', icon: Shield, category: 'honors', labelBn: 'ভেটেরান ও রক্ষণ', labelEn: 'Veteran & Shield', descBn: 'অভিজ্ঞতা ও ফেয়ার প্লে', descEn: 'Experience & iron defense' },
  { id: 'award', icon: Award, category: 'honors', labelBn: 'সম্মাননা ও নেতা', labelEn: 'Award & Leader', descBn: 'বিশেষ টাইটেল ও নেতৃত্ব', descEn: 'Titles & inspiring leadership' },
  { id: 'medal', icon: Medal, category: 'honors', labelBn: 'ফাইনালিস্ট', labelEn: 'Finalist', descBn: 'রানার্স আপ সম্মাননা', descEn: 'Grand final runner-up medal' },
  { id: 'flame', icon: Flame, category: 'honors', labelBn: 'পরিশ্রম ও স্ম্যাশ', labelEn: 'Grit & Smash', descBn: 'পরিশ্রমী ও স্ম্যাশ মাস্টার', descEn: 'Hardworking & smash power' },
  { id: 'target', icon: Target, category: 'honors', labelBn: 'ধারাবাহিকতা', labelEn: 'Consistent', descBn: 'নিয়মিত পারফরম্যান্স', descEn: 'Steady match-to-match play' },
  { id: 'zap', icon: Zap, category: 'honors', labelBn: 'ডিউস ও কামব্যাক', labelEn: 'Clutch & Comeback', descBn: 'চাপের মুহূর্তের নায়ক', descEn: 'High-pressure comeback hero' },
  { id: 'heart', icon: Heart, category: 'honors', labelBn: 'সোনালি স্মৃতি', labelEn: 'Heart & Memory', descBn: 'কোর্টের প্রাণ ও প্রিয় সদস্য', descEn: 'Club warmth & cherished alumni' },
  { id: 'star', icon: Star, category: 'honors', labelBn: 'উদীয়মান তারকা', labelEn: 'Rising Star', descBn: 'নতুন প্রজন্মের প্রতিভা', descEn: 'Rising next-gen player' },
  { id: 'trending', icon: TrendingUp, category: 'honors', labelBn: 'সবচেয়ে উন্নতিশীল', labelEn: 'Most Improved', descBn: 'দ্রুত অগ্রগতির প্রতীক', descEn: 'Biggest leap in court skill' },
  { id: 'layers', icon: Layers, category: 'honors', labelBn: 'অলরাউন্ডার', labelEn: 'All-Rounder', descBn: 'সব বিভাগে সমান দক্ষতা', descEn: 'Attack, net & defense balance' },
  { id: 'moon', icon: Moon, category: 'honors', labelBn: 'রাতের যোদ্ধা', labelEn: 'Night Warrior', descBn: 'রাত ৯টার ফ্লাডলাইট লড়াই', descEn: '9 PM floodlight warrior' },
  { id: 'clock', icon: Clock, category: 'honors', labelBn: 'টাইমার ও প্রাক্তন', labelEn: 'Timer & Alumni', descBn: 'ম্যাচ টাইমার ও প্রাক্তন কিংবদন্তি', descEn: 'Countdown & alumni legends' },

  // Account & Roles
  { id: 'admin', icon: ShieldCheck, category: 'account', labelBn: 'অ্যাডমিন', labelEn: 'Admin', descBn: 'পূর্ণ নিয়ন্ত্রণ ও অনুমোদন', descEn: 'Full management & approvals' },
  { id: 'approved', icon: UserCheck, category: 'account', labelBn: 'অনুমোদিত সদস্য', labelEn: 'Approved Player', descBn: 'যাচাইকৃত ক্লাব অ্যাকাউন্ট', descEn: 'Verified player account' },
  { id: 'verified', icon: CheckCircle2, category: 'account', labelBn: 'ভেরিফায়েড চিহ্ন', labelEn: 'Verified Mark', descBn: 'নিবন্ধিত প্রোফাইল ব্যাজ', descEn: 'Auto-synced member badge' },
  { id: 'profile_edit', icon: UserPen, category: 'account', labelBn: 'প্রোফাইল এডিট', labelEn: 'Edit Profile', descBn: 'নিজের ছবি ও তথ্য পরিবর্তন', descEn: 'Update photo & player bio' },
  { id: 'login', icon: LogIn, category: 'account', labelBn: 'সাইন-ইন', labelEn: 'Sign In', descBn: 'মোবাইল ও Google লগইন', descEn: 'Phone & Google sign-in' },

  // Tools & System
  { id: 'theme', icon: Palette, category: 'tools', labelBn: 'থিম', labelEn: 'Themes', descBn: '৬টি রঙিন অ্যাপ ও পোস্টার থিম', descEn: '6 app & poster color themes' },
  { id: 'lang', icon: Globe, category: 'tools', labelBn: 'ভাষা', labelEn: 'Language', descBn: 'বাংলা ও English পরিবর্তন', descEn: 'Switch Bangla & English' },
  { id: 'poster', icon: ImageIcon, category: 'tools', labelBn: 'পোস্টার ও ছবি', labelEn: 'Posters', descBn: 'PNG পোস্টার ও PDF ডাউনলোড', descEn: 'PNG poster & PDF export' },
  { id: 'download', icon: Download, category: 'tools', labelBn: 'অ্যাপ ইনস্টল', labelEn: 'Install App', descBn: 'মোবাইলে অফলাইন PWA ইনস্টল', descEn: 'Install offline-ready PWA' },
  { id: 'edit', icon: Pencil, category: 'tools', labelBn: 'সম্পাদনা', labelEn: 'Edit', descBn: 'তথ্য ও নাম পরিবর্তন', descEn: 'Rename & quick editing' },
  { id: 'settings', icon: Settings, category: 'tools', labelBn: 'সেটিংস ও ব্যাকআপ', labelEn: 'Settings', descBn: 'JSON ব্যাকআপ ও নিয়মাবলি', descEn: 'JSON backup & match rules' },
  { id: 'search', icon: Search, category: 'tools', labelBn: 'অনুসন্ধান', labelEn: 'Search', descBn: 'নাম, ভূমিকা বা আইকন খুঁজুন', descEn: 'Search players or icons' },
];

export const AboutAppPage: React.FC<AboutAppPageProps> = ({ club, onOpenBadges }) => {
  const { lang, t, num } = useLanguage();
  const [iconCategory, setIconCategory] = useState<'all' | IconCatalogItem['category']>('all');

  const filteredIcons = useMemo(() => {
    if (iconCategory === 'all') return APP_ICON_CATALOG;
    return APP_ICON_CATALOG.filter((item) => item.category === iconCategory);
  }, [iconCategory]);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="court-panel rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300">
            <Info className="w-4 h-4" />
            <span>{t('অ্যাপ সম্পর্কে', 'About App')} · v2.5</span>
          </div>
          <h1 className="font-script text-4xl sm:text-5xl text-[#E9D5FF] leading-tight">
            {club.brandName}
          </h1>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            {t(
              `২০১৮ সাল থেকে আমাদের ব্যাডমিন্টন মাঠের স্মৃতি, লাইভ টুর্নামেন্ট, পয়েন্ট টেবিল, খেলোয়াড়দের প্রোফাইল এবং ২০৩৩ সাল পর্যন্ত ১৫ বছরের সিজন এমব্লেম এক জায়গায় সংরক্ষণ করার জন্য তৈরি এই অ্যাপ।`,
              `Built to preserve our badminton club's memories since 2018 alongside live tournaments, point tables, member profiles, and 15 years of season emblems through 2033.`
            )}
          </p>
          <div className="text-xs text-purple-300/75 flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
            <span>{t(`শুরু: ${num(club.foundedYear)}`, `Founded: ${club.foundedYear}`)}</span>
            <span aria-hidden="true">·</span>
            <span>{t(`চলমান সিজন: S${num(club.currentSeason)}`, `Active Season: S${club.currentSeason}`)}</span>
            <span aria-hidden="true">·</span>
            <span>{t('২০১৮–২০৩৩ ভিশন', '2018–2033 Vision')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('বাংলা / English', 'Bangla / English')}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-2xl border border-purple-500/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-purple-300/75">{t('আইকন', 'Icons')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">
              {num(APP_ICON_CATALOG.length)}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-amber-200/80">{t('এমব্লেম', 'Emblems')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-amber-300">
              {num(SEASON_EMBLEMS.length)}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-400/25 bg-[#0B0714] px-4 py-3 text-center">
            <div className="text-[11px] text-emerald-200/80">{t('ব্যাচ', 'Badges')}</div>
            <div className="font-mono-tabular text-2xl font-bold text-emerald-300">
              {num(ACHIEVEMENT_BADGES.length)}
            </div>
          </div>
        </div>
      </section>

      {/* Developer & Admin */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="court-panel rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-600/90 text-white flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-purple-300">
                {t('ডেভেলপার ও নির্মাতা', 'Developer & Creator')}
              </div>
              <h2 className="text-lg font-bold text-white">Abdulkaium Iqbel</h2>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-purple-200/80 leading-relaxed">
            {t(
              'Court Legacy অ্যাপের সম্পূর্ণ ডিজাইন, লাইভ টুর্নামেন্ট সিস্টেম, থিম, পোস্টার জেনারেটর এবং এমব্লেম সংগ্রহ পরিকল্পনা ও তৈরি করেছেন ক্লাবের সদস্য ও নির্মাতা।',
              'Designed and built to bring live scoring, custom themes, downloadable posters, and club heritage together in one clean experience.'
            )}
          </p>
        </div>

        <div className="court-panel rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600/90 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-300">
                {t('ক্লাব ও অ্যাপ অ্যাডমিন', 'Club & App Admin')}
              </div>
              <h2 className="text-lg font-bold text-white">Abdulkaium Iqbel</h2>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-purple-200/80 leading-relaxed">
            {t(
              'নতুন খেলোয়াড়দের অ্যাকাউন্ট অ্যাপ্রুভাল, পোস্ট প্রকাশ, টুর্নামেন্ট পরিচালনা, স্কোর আপডেট ও বিশেষ টাইটেল প্রদানের পূর্ণ দায়িত্ব অ্যাডমিনের।',
              'Responsible for player approvals, club posts, live tournament management, official scores, and special honor badge awards.'
            )}
          </p>
          <div className="inline-flex items-center gap-2 text-xs text-purple-200/90 pt-1">
            <Mail className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span className="font-mono-tabular break-all">{ADMIN_EMAIL}</span>
          </div>
        </div>
      </section>

      {/* Complete Icon Showcase */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <LayoutGrid className="w-6 h-6 text-purple-300" />
              <span>{t('অ্যাপের সকল আইকন পরিচিতি', 'All App Icons')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
              {t(
                'অ্যাপের প্রতিটি সেকশন, মেনু, অ্যাকাউন্ট ও ব্যাচে ব্যবহৃত আইকনগুলোর সহজ বিবরণ।',
                'Complete visual guide to every icon used across navigation, tournaments, accounts, and badges.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto">
            {([
              ['all', t('সব', 'All')],
              ['nav', t('মেনু', 'Nav')],
              ['tournament', t('টুর্নামেন্ট', 'Tournament')],
              ['honors', t('ব্যাচ', 'Badges')],
              ['account', t('অ্যাকাউন্ট', 'Account')],
              ['tools', t('টুলস', 'Tools')],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setIconCategory(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  iconCategory === key
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-200/75 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredIcons.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="court-panel-subtle rounded-2xl p-3.5 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl border border-purple-500/30 bg-[#120B21] flex items-center justify-center shrink-0 text-purple-200">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white truncate">
                    {lang === 'en' ? item.labelEn : item.labelBn}
                  </div>
                  <div className="text-[11px] text-purple-300/75 leading-snug mt-0.5">
                    {lang === 'en' ? item.descEn : item.descBn}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Season Emblems Showcase (2018-2033) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-amber-300" />
              <span>
                {t(
                  'সিজন এমব্লেম সংগ্রহ (২০১৮–২০৩৩ · ১৫ বছর)',
                  'Season Emblems (2018–2033 · 15 Years)'
                )}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
              {t(
                'প্রতিটি সিজনের আলাদা প্রিমিয়াম অ্যানিমেটেড এমব্লেম ও ভ্যালু স্কোর।',
                'Unique animated title-bar crest for every season across 15 years.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBadges}
            className="text-xs font-semibold text-purple-300 hover:text-white cursor-pointer shrink-0 self-start sm:self-auto"
          >
            {t('ব্যাচ পেজে বিস্তারিত →', 'Open Full Badges Page →')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SEASON_EMBLEMS.map((emblem) => (
            <SeasonEmblemBar key={emblem.season} emblem={emblem} size="sm" />
          ))}
        </div>
      </section>

      {/* Achievement & Honor Badges Showcase */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-300" />
            <span>{t('সকল অ্যাচিভমেন্ট ও সম্মাননা ব্যাচ', 'All Achievement & Honor Badges')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/75 mt-1">
            {t(
              'চ্যাম্পিয়ন, প্রতিষ্ঠাতা, প্রাক্তন কিংবদন্তি, পরিশ্রমী, প্রতিভাবান ও অন্যান্য সকল ব্যাচ।',
              'Every tournament crown, loyalty crest, alumni honor, and character title available in the app.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENT_BADGES.map((badge) => {
            const tierInfo = TIER_META[badge.tier];
            return (
              <div
                key={badge.id}
                className="court-panel-subtle rounded-2xl p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <AchievementBadgeChip badge={badge} compact />
                  <span
                    className="font-mono-tabular text-[11px] font-bold shrink-0"
                    style={{ color: tierInfo.accent }}
                  >
                    {num(badge.prestigeScore)} VP
                  </span>
                </div>
                <p className="text-[11px] text-purple-200/75 leading-relaxed">
                  {lang === 'en' ? badge.descEn : badge.descBn}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
