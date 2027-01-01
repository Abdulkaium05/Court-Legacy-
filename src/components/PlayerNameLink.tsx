import React from 'react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { LegacyPlayer } from '../types/legacy';
import {
  formatPlayerIdCode,
  isSignedInAccountPlayer,
  resolveSignedInPlayer,
} from '../utils/playerIdentity';

interface PlayerNameLinkProps {
  name: string;
  accountId?: string;
  legacyPlayers: LegacyPlayer[];
  onSelectPlayer: (player: LegacyPlayer) => void;
  className?: string;
  showIdTag?: boolean;
  stopPropagation?: boolean;
}

export const PlayerNameLink: React.FC<PlayerNameLinkProps> = ({
  name,
  accountId,
  legacyPlayers,
  onSelectPlayer,
  className = '',
  showIdTag = false,
  stopPropagation = true,
}) => {
  const { t } = useLanguage();
  const { tx } = useAutoTranslate();
  const matched = resolveSignedInPlayer(name, accountId, legacyPlayers);

  if (!matched) {
    return <span className={className}>{tx(name)}</span>;
  }

  const code = formatPlayerIdCode(matched.id);
  const isSignedIn = isSignedInAccountPlayer(matched);
  const accentClass = isSignedIn
    ? 'text-emerald-300 hover:text-emerald-200 decoration-emerald-400/70'
    : 'text-sky-300 hover:text-sky-200 decoration-sky-400/70';

  return (
    <button
      type="button"
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
        onSelectPlayer(matched);
      }}
      title={t(
        `${matched.name} (${code}) প্রোফাইল ও আইডি দেখুন`,
        `View ${tx(matched.name)} (${code}) profile & ID`
      )}
      className={`inline-flex items-center gap-1 text-left font-semibold hover:underline underline-offset-2 cursor-pointer transition-colors ${accentClass} ${className}`}
    >
      <span className="truncate">{tx(name)}</span>
      {showIdTag && (
        <span className="sr-only">{code}</span>
      )}
    </button>
  );
};
