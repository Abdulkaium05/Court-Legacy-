import React from 'react';
import { IdCard } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { LegacyPlayer } from '../types/legacy';
import { formatPlayerIdCode, resolveSignedInPlayer } from '../utils/playerIdentity';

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
  showIdTag = true,
  stopPropagation = true,
}) => {
  const { t } = useLanguage();
  const { tx } = useAutoTranslate();
  const matched = resolveSignedInPlayer(name, accountId, legacyPlayers);

  if (!matched) {
    return <span className={className}>{tx(name)}</span>;
  }

  const code = formatPlayerIdCode(matched.id);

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
      className={`inline-flex items-center gap-1 text-left hover:underline decoration-emerald-400/70 underline-offset-2 cursor-pointer transition-colors group ${className}`}
    >
      <span className="truncate">{tx(name)}</span>
      {showIdTag && (
        <span className="inline-flex items-center gap-0.5 font-mono-tabular text-[10px] font-semibold text-emerald-300/90 group-hover:text-emerald-200 shrink-0">
          <IdCard className="w-2.5 h-2.5 shrink-0" />
          <span>{code}</span>
        </span>
      )}
    </button>
  );
};
