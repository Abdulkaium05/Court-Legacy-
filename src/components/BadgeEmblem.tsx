import React from 'react';
import {
  Award,
  Clock,
  Crown,
  Flame,
  Heart,
  Layers,
  Medal,
  Moon,
  Shield,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  TIER_META,
  type AchievementBadgeDef,
  type BadgeId,
  type EmblemMotif,
  type SeasonEmblem,
} from '../data/badges';

/**
 * Premium geometric crest SVG for each season's title-bar emblem (2018–2033).
 */
export const EmblemCrestIcon: React.FC<{
  motif: EmblemMotif;
  accent: string;
  size?: number;
}> = ({ motif, accent, size = 24 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0 emblem-crest-float"
    >
      {/* Double-layered luxury shield frame */}
      <path
        d="M16 2L27.5 6.8V16.2C27.5 23 22.5 28 16 30C9.5 28 4.5 23 4.5 16.2V6.8L16 2Z"
        stroke={accent}
        strokeWidth="1.6"
        fill="rgba(255,255,255,0.10)"
      />
      <path
        d="M16 5.2L24.5 8.8V15.8C24.5 20.8 20.8 24.6 16 26.2C11.2 24.6 7.5 20.8 7.5 15.8V8.8L16 5.2Z"
        stroke={accent}
        strokeWidth="0.7"
        strokeOpacity="0.45"
        fill="rgba(0,0,0,0.18)"
      />
      {motif === 'spark' && (
        <path
          d="M16 8.5L18.1 13.9L23.5 16L18.1 18.1L16 23.5L13.9 18.1L8.5 16L13.9 13.9L16 8.5Z"
          fill={accent}
        />
      )}
      {motif === 'shield' && (
        <path d="M16 9V23M10.8 13.2H21.2M11.8 18H20.2" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      )}
      {motif === 'laurel' && (
        <path
          d="M10.5 20.5C9.8 16 11.6 12 16 9.5C20.4 12 22.2 16 21.5 20.5M12.5 22H19.5"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}
      {motif === 'wing' && (
        <path
          d="M8.5 16L16 10L23.5 16L16 13.8L8.5 16ZM10.8 20L16 16.5L21.2 20"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {motif === 'flame' && (
        <path
          d="M16 8.5C19 12 21.2 14.3 21.2 17.5C21.2 20.6 19 22.8 16 22.8C13 22.8 10.8 20.6 10.8 17.5C10.8 15.2 12.2 13.4 13.6 12.2C13.6 14 14.8 14.7 15.4 14.7C14.8 12.4 16 8.5 16 8.5Z"
          fill={accent}
        />
      )}
      {motif === 'bolt' && (
        <path d="M17.8 8.5L10.8 17H16L14.2 23.5L21.2 15H16L17.8 8.5Z" fill={accent} />
      )}
      {motif === 'crown' && (
        <path
          d="M9.5 20.5L10.7 12L14.2 15.5L16 10.5L17.8 15.5L21.3 12L22.5 20.5H9.5Z"
          fill={accent}
        />
      )}
      {motif === 'star' && (
        <path
          d="M16 8.8L18.1 13.4L23.2 14L19.4 17.5L20.4 22.5L16 20L11.6 22.5L12.6 17.5L8.8 14L13.9 13.4L16 8.8Z"
          fill={accent}
        />
      )}
      {motif === 'diamond' && (
        <path
          d="M16 8.5L22.2 16L16 23.5L9.8 16L16 8.5Z"
          stroke={accent}
          strokeWidth="1.9"
          fill="rgba(255,255,255,0.22)"
        />
      )}
      {motif === 'phoenix' && (
        <path
          d="M8.5 15L13.2 17.2L16 9.2L18.8 17.2L23.5 15L18.5 22.2H13.5L8.5 15Z"
          fill={accent}
        />
      )}
      {motif === 'comet' && (
        <>
          <circle cx="19" cy="13" r="3.2" fill={accent} />
          <path d="M9.5 21.8L16 15.5M12.2 22.8L17.5 17.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {motif === 'prism' && (
        <path
          d="M16 9L22.8 21.5H9.2L16 9Z"
          stroke={accent}
          strokeWidth="1.9"
          fill="rgba(255,255,255,0.18)"
        />
      )}
      {motif === 'infinity' && (
        <path
          d="M10.8 16C10.8 13.9 12.2 12.5 13.7 12.5C15.2 12.5 16 14.3 16 16C16 17.7 16.8 19.5 18.3 19.5C19.8 19.5 21.2 18.1 21.2 16C21.2 13.9 19.8 12.5 18.3 12.5C16.8 12.5 16 14.3 16 16C16 17.7 15.2 19.5 13.7 19.5C12.2 19.5 10.8 18.1 10.8 16Z"
          stroke={accent}
          strokeWidth="1.9"
        />
      )}
    </svg>
  );
};

/**
 * Luxury Animated Title-Bar Season Emblem Ribbon (2018–2033).
 */
export const SeasonEmblemBar: React.FC<{
  emblem: SeasonEmblem;
  size?: 'xs' | 'sm' | 'md';
  showSubtitle?: boolean;
  onClick?: () => void;
}> = ({ emblem, size = 'sm', showSubtitle = false, onClick }) => {
  const { lang, t, num } = useLanguage();
  const isInteractive = Boolean(onClick);
  const Wrapper = isInteractive ? 'button' : 'div';
  const tier = TIER_META[emblem.tier];
  const title = lang === 'en' ? emblem.titleEn : emblem.titleBn;
  const subtitle = lang === 'en' ? emblem.subtitleEn : emblem.subtitleBn;
  const tierLabel = lang === 'en' ? tier.labelEn : tier.labelBn;

  const padClass =
    size === 'xs'
      ? 'px-2.5 py-1 gap-1.5 rounded-lg'
      : size === 'sm'
      ? 'px-3.5 py-2 gap-2.5 rounded-xl'
      : 'px-4 py-3.5 gap-3.5 rounded-2xl w-full';

  return (
    <Wrapper
      type={isInteractive ? 'button' : undefined}
      onClick={onClick}
      className={`emblem-premium relative overflow-hidden border flex items-center text-left transition-transform duration-200 ${
        isInteractive ? 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]' : ''
      } ${padClass}`}
      style={{
        background: `linear-gradient(125deg, ${emblem.gradientFrom} 0%, ${emblem.gradientMid} 52%, ${emblem.gradientTo} 100%)`,
        borderColor: `${emblem.accent}AA`,
        color: emblem.textColor,
        boxShadow: size === 'md' ? `0 10px 28px -10px ${emblem.glow}` : `0 4px 14px -6px ${emblem.glow}`,
      }}
      title={`${emblem.shortLabel} · ${title}`}
    >
      {/* Animated light sheen sweep (compositor-only transform) */}
      <span aria-hidden="true" className="emblem-sheen-sweep" />
      {/* Subtle top metallic highlight hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-65"
        style={{
          background: `linear-gradient(90deg, transparent, ${emblem.accent}, transparent)`,
        }}
      />

      <EmblemCrestIcon
        motif={emblem.motif}
        accent={emblem.accent}
        size={size === 'xs' ? 18 : size === 'sm' ? 24 : 34}
      />

      <div className="min-w-0 flex-1 leading-tight relative z-10">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`font-mono-tabular font-extrabold tracking-wide whitespace-nowrap ${
              size === 'xs' ? 'text-[10px]' : size === 'sm' ? 'text-[11px]' : 'text-xs'
            }`}
            style={{ color: emblem.accent }}
          >
            S{emblem.season} · {emblem.year}
          </span>
          {size === 'md' && (
            <span
              className="text-[10px] font-bold tracking-wide whitespace-nowrap opacity-95"
              style={{ color: tier.accent }}
            >
              {emblem.era === 'current'
                ? t('চলমান', 'Active')
                : emblem.era === 'future'
                ? t('আগামী', 'Upcoming')
                : tierLabel}
            </span>
          )}
        </div>
        <div
          className={`font-bold truncate ${
            size === 'xs' ? 'text-[11px]' : size === 'sm' ? 'text-xs' : 'text-base mt-0.5'
          }`}
        >
          {title}
        </div>
        {showSubtitle && size === 'md' && (
          <div className="text-[11px] opacity-85 mt-0.5 flex items-center justify-between gap-2">
            <span className="truncate">{subtitle}</span>
            <span
              className="font-mono-tabular text-[10px] font-bold shrink-0 opacity-90"
              style={{ color: emblem.accent }}
            >
              {num(emblem.prestigeScore)} VP
            </span>
          </div>
        )}
      </div>
    </Wrapper>
  );
};

function renderBadgeIcon(id: BadgeId, className: string) {
  switch (id) {
    case 'champion':
      return <Trophy className={className} />;
    case 'dynasty':
    case 'hattrick':
      return <Crown className={className} />;
    case 'finalist':
      return <Medal className={className} />;
    case 'founder':
    case 'team_captain':
      return <Award className={className} />;
    case 'veteran':
    case 'wall_defense':
    case 'fair_play':
      return <Shield className={className} />;
    case 'iron_player':
    case 'consistent':
      return <Target className={className} />;
    case 'smash_master':
    case 'hardworking':
      return <Flame className={className} />;
    case 'net_magician':
    case 'talented':
      return <Sparkles className={className} />;
    case 'clutch_hero':
    case 'comeback_king':
      return <Zap className={className} />;
    case 'fan_favorite':
    case 'golden_memory':
      return <Heart className={className} />;
    case 'rising_star':
      return <Star className={className} />;
    case 'most_improved':
      return <TrendingUp className={className} />;
    case 'all_rounder':
      return <Layers className={className} />;
    case 'night_owl':
      return <Moon className={className} />;
    case 'alumni_legend':
      return <Clock className={className} />;
  }
}

export const AchievementBadgeChip: React.FC<{
  badge: AchievementBadgeDef;
  count?: number;
  compact?: boolean;
}> = ({ badge, count, compact = false }) => {
  const { lang, num } = useLanguage();
  const title = lang === 'en' ? badge.titleEn : badge.titleBn;
  const desc = lang === 'en' ? badge.descEn : badge.descBn;
  const isPrestige = badge.tier === 'mythic' || badge.tier === 'legendary';

  return (
    <span
      title={desc}
      className={`emblem-premium relative overflow-hidden inline-flex items-center gap-1.5 border font-semibold whitespace-nowrap ${
        compact ? 'px-2.5 py-1 rounded-lg text-[11px]' : 'px-3 py-1.5 rounded-xl text-xs'
      }`}
      style={{
        background: `linear-gradient(125deg, ${badge.colorFrom}, ${badge.colorTo})`,
        borderColor: `${badge.border}CC`,
        color: badge.text,
        boxShadow: isPrestige ? `0 4px 16px -6px ${badge.glow}` : undefined,
      }}
    >
      {isPrestige && <span aria-hidden="true" className="emblem-sheen-sweep" />}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {renderBadgeIcon(badge.id, compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0')}
        <span>{title}</span>
        {count !== undefined && count > 1 && (
          <span
            className="font-mono-tabular text-[10px] font-bold opacity-95"
            style={{ color: badge.border }}
          >
            ×{num(count)}
          </span>
        )}
      </span>
    </span>
  );
};
