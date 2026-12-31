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
 * Pro geometric heraldic crest SVG for each season's title-bar emblem (2018–2033).
 * Features layered metallic bevels, orbital filigree ring for top rarity tiers, and custom centerpiece motifs.
 */
export const EmblemCrestIcon: React.FC<{
  motif: EmblemMotif;
  accent: string;
  size?: number;
  tier?: 'honor' | 'rare' | 'epic' | 'legendary' | 'mythic';
  isMythic?: boolean;
  isLegendary?: boolean;
}> = ({ motif, accent, size = 24, tier, isMythic = false, isLegendary = false }) => {
  const gradId = React.useId().replace(/:/g, '');
  const resolvedTier = tier ?? (isMythic ? 'mythic' : isLegendary ? 'legendary' : 'honor');
  const floatClass =
    resolvedTier === 'mythic'
      ? 'emblem-crest-float-mythic'
      : resolvedTier === 'legendary' || resolvedTier === 'epic'
      ? 'emblem-crest-float'
      : 'emblem-crest-float-soft';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${floatClass}`}
    >
      <defs>
        <linearGradient id={`rim-${gradId}`} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor={accent} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.45" />
        </linearGradient>
        <radialGradient id={`core-${gradId}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.36" />
        </radialGradient>
      </defs>

      {/* Orbital prestige ring for Mythic, Legendary & Epic crests */}
      {(resolvedTier === 'mythic' || resolvedTier === 'legendary' || resolvedTier === 'epic') && (
        <circle
          cx="18"
          cy="18"
          r="16.2"
          stroke={accent}
          strokeWidth={resolvedTier === 'mythic' ? '0.9' : '0.7'}
          strokeOpacity={resolvedTier === 'mythic' ? '0.78' : resolvedTier === 'legendary' ? '0.5' : '0.32'}
          strokeDasharray={
            resolvedTier === 'mythic' ? '3 2.2' : resolvedTier === 'legendary' ? '2 3.6' : '1.5 5'
          }
          className="emblem-crest-orbit"
        />
      )}

      {/* Outer beveled heraldic shield */}
      <path
        d="M18 3L30 8V18.2C30 25.4 24.8 30.8 18 33C11.2 30.8 6 25.4 6 18.2V8L18 3Z"
        stroke={`url(#rim-${gradId})`}
        strokeWidth="1.75"
        fill={`url(#core-${gradId})`}
      />

      {/* Inner jewel recess */}
      <path
        d="M18 6.4L26.8 10.1V17.8C26.8 23.2 22.9 27.3 18 29C13.1 27.3 9.2 23.2 9.2 17.8V10.1L18 6.4Z"
        stroke={accent}
        strokeWidth="0.75"
        strokeOpacity="0.52"
        fill="rgba(0,0,0,0.2)"
      />

      {/* Top crown pip on Mythic */}
      {isMythic && (
        <circle cx="18" cy="4.2" r="1.35" fill="#FFFFFF" />
      )}

      <g transform="translate(2, 2)">
        {motif === 'spark' && (
          <path
            d="M16 8L18.3 13.7L24 16L18.3 18.3L16 24L13.7 18.3L8 16L13.7 13.7L16 8Z"
            fill={accent}
          />
        )}
        {motif === 'shield' && (
          <path d="M16 9V23M10.8 13.2H21.2M11.8 18H20.2" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        )}
        {motif === 'laurel' && (
          <path
            d="M10 20.5C9.2 15.6 11.4 11.6 16 9C20.6 11.6 22.8 15.6 22 20.5M12 22.2H20M16 12.2L17.4 15L16 17.8L14.6 15L16 12.2Z"
            stroke={accent}
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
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
      </g>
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
  const isMythic = emblem.tier === 'mythic';
  const isLegendary = emblem.tier === 'legendary';
  const isEpic = emblem.tier === 'epic';
  const isRare = emblem.tier === 'rare';

  const tierClass =
    emblem.tier === 'mythic'
      ? 'emblem-tier-mythic'
      : emblem.tier === 'legendary'
      ? 'emblem-tier-legendary'
      : emblem.tier === 'epic'
      ? 'emblem-tier-epic'
      : emblem.tier === 'rare'
      ? 'emblem-tier-rare'
      : 'emblem-tier-honor';

  const sheenClass = isMythic
    ? 'emblem-holo-prism'
    : isLegendary
    ? 'emblem-holo-prism'
    : isEpic
    ? 'emblem-epic-prism'
    : isRare
    ? 'emblem-rare-wave'
    : 'emblem-sheen-soft';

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
      className={`emblem-premium relative overflow-hidden border flex items-center text-left transition-all duration-200 ${tierClass} ${
        isInteractive ? 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]' : ''
      } ${padClass}`}
      style={{
        background: `linear-gradient(125deg, ${emblem.gradientFrom} 0%, ${emblem.gradientMid} 52%, ${emblem.gradientTo} 100%)`,
        borderColor: `${emblem.accent}${isMythic ? 'EE' : isLegendary ? 'CC' : '99'}`,
        color: emblem.textColor,
        boxShadow:
          size === 'md'
            ? `0 12px 30px -10px ${emblem.glow}`
            : `0 4px 14px -6px ${emblem.glow}`,
      }}
      title={`${emblem.shortLabel} · ${title}`}
    >
      {/* Tier-specific shimmer/holographic sweep on EVERY emblem tier */}
      <span aria-hidden="true" className={sheenClass} />
      {(isMythic || isLegendary) && <span aria-hidden="true" className="emblem-holo-secondary" />}

      {/* Outer aura pulse ring for Mythic / soft breathe for Epic & Legendary */}
      {isMythic && size !== 'xs' && <span aria-hidden="true" className="emblem-aura-ring" />}
      {(isLegendary || isEpic) && size === 'md' && (
        <span
          aria-hidden="true"
          className="emblem-aura-ring-soft"
          style={{ color: emblem.accent }}
        />
      )}

      {/* Subtle twinkling sparkle pips on Mythic, Legendary & Epic md cards */}
      {(isMythic || isLegendary || isEpic) && size === 'md' && (
        <>
          <span
            aria-hidden="true"
            className="emblem-sparkle-dot w-1.5 h-1.5 top-2 right-12"
            style={
              {
                backgroundColor: isMythic ? '#FEF08A' : emblem.accent,
                '--sp-dur': isMythic ? '1.9s' : '2.6s',
                '--sp-delay': '0.1s',
              } as React.CSSProperties
            }
          />
          <span
            aria-hidden="true"
            className="emblem-sparkle-dot w-1 h-1 bottom-2.5 right-6"
            style={
              {
                backgroundColor: '#FFFFFF',
                '--sp-dur': isMythic ? '2.3s' : '3.1s',
                '--sp-delay': '0.7s',
              } as React.CSSProperties
            }
          />
          {isMythic && (
            <span
              aria-hidden="true"
              className="emblem-sparkle-dot w-1.5 h-1.5 bottom-2 left-11"
              style={
                {
                  backgroundColor: '#38BDF8',
                  '--sp-dur': '2.1s',
                  '--sp-delay': '1.2s',
                } as React.CSSProperties
              }
            />
          )}
        </>
      )}

      {/* Subtle top metallic highlight hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
        style={{
          background: `linear-gradient(90deg, transparent, ${emblem.accent}, transparent)`,
        }}
      />

      <EmblemCrestIcon
        motif={emblem.motif}
        accent={emblem.accent}
        tier={emblem.tier}
        isMythic={isMythic}
        isLegendary={isLegendary}
        size={size === 'xs' ? 19 : size === 'sm' ? 25 : 38}
      />

      <div className="min-w-0 flex-1 leading-tight relative z-10">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`font-mono-tabular font-extrabold tracking-wide whitespace-nowrap inline-flex items-center gap-1.5 ${
              size === 'xs' ? 'text-[10px]' : size === 'sm' ? 'text-[11px]' : 'text-xs'
            }`}
            style={{ color: emblem.accent }}
          >
            <span>
              S{emblem.season} · {emblem.year}
            </span>
            {emblem.rarityRank <= 3 && size !== 'xs' && (
              <span className="px-1.5 py-0.5 rounded bg-black/35 border border-white/20 text-[9px] text-white font-bold">
                #{num(emblem.rarityRank)} {t('বিরল', 'RAREST')}
              </span>
            )}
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
              className="font-mono-tabular text-[10px] font-bold shrink-0 opacity-95"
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
  const isMythic = badge.tier === 'mythic';
  const isLegendary = badge.tier === 'legendary';
  const isEpic = badge.tier === 'epic';
  const isRare = badge.tier === 'rare';

  const tierClass = isMythic
    ? 'emblem-tier-mythic'
    : isLegendary
    ? 'emblem-tier-legendary'
    : isEpic
    ? 'emblem-tier-epic'
    : isRare
    ? 'emblem-tier-rare'
    : 'emblem-tier-honor';

  const sheenClass = isMythic
    ? 'emblem-holo-prism'
    : isLegendary
    ? 'emblem-sheen-sweep'
    : isEpic
    ? 'emblem-epic-prism'
    : isRare
    ? 'emblem-rare-wave'
    : 'emblem-sheen-soft';

  const iconAnimClass = isMythic
    ? 'emblem-crest-float-mythic'
    : isLegendary || isEpic
    ? 'emblem-crest-float'
    : 'emblem-crest-float-soft';

  return (
    <span
      title={desc}
      className={`emblem-premium relative overflow-hidden inline-flex items-center gap-1.5 border font-semibold whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5 ${tierClass} ${
        compact ? 'px-2.5 py-1 rounded-lg text-[11px]' : 'px-3 py-1.5 rounded-xl text-xs'
      }`}
      style={{
        background: `linear-gradient(125deg, ${badge.colorFrom}, ${badge.colorTo})`,
        borderColor: `${badge.border}${isMythic ? 'EE' : isLegendary ? 'DD' : 'B8'}`,
        color: badge.text,
        boxShadow:
          isMythic || isLegendary
            ? `0 6px 18px -6px ${badge.glow}`
            : `0 4px 12px -6px ${badge.glow}`,
      }}
    >
      {/* Animated shimmer sweep on EVERY badge tier */}
      <span aria-hidden="true" className={sheenClass} />
      {isMythic && <span aria-hidden="true" className="emblem-aura-ring" />}
      {(isMythic || isLegendary) && !compact && (
        <span
          aria-hidden="true"
          className="emblem-sparkle-dot w-1 h-1 top-1 right-1.5"
          style={
            {
              backgroundColor: isMythic ? '#FEF08A' : '#FFFFFF',
              '--sp-dur': isMythic ? '2s' : '2.8s',
              '--sp-delay': '0.3s',
            } as React.CSSProperties
          }
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {renderBadgeIcon(
          badge.id,
          `${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0 ${iconAnimClass}`
        )}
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
