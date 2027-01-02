import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Search, Trophy, UserPen, Users, X } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import { getPlayerEarnedBadges, getPlayerSeasonEmblems, TIER_META } from '../data/badges';
import type { LegacyPlayer, PlayerAccount, PlayerFilterCategory } from '../types/legacy';
import {
  countPlayersByCategory,
  matchesPlayerCategory,
  normalizePlayerGeneration,
  resolvePlayerStatus,
} from '../utils/playerCategory';
import { AvatarImage } from './AvatarImage';
import { AchievementBadgeChip, SeasonEmblemBar } from './BadgeEmblem';

interface PlayersPageViewProps {
  players: LegacyPlayer[];
  currentSeason: number;
  currentPlayerAccount?: PlayerAccount | null;
  onOpenProfile?: () => void;
}

export const PlayersPageView: React.FC<PlayersPageViewProps> = ({
  players,
  currentSeason,
  currentPlayerAccount,
  onOpenProfile,
}) => {
  const { lang, t, num } = useLanguage();
  const { tx } = useAutoTranslate();
  const [selectedCategory, setSelectedCategory] = useState<PlayerFilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePlayer, setActivePlayer] = useState<LegacyPlayer | null>(null);

  const mergedPlayers = useMemo(() => {
    if (!currentPlayerAccount || currentPlayerAccount.status !== 'approved') return players;
    const acctId = `acct_${currentPlayerAccount.uid}`;
    if (players.some((p) => p.id === acctId)) return players;
    // Immediately display signed-in approved player even before Firestore listener catches up
    const selfPlayer: LegacyPlayer = {
      id: acctId,
      name: currentPlayerAccount.displayName || t('ক্লাব সদস্য', 'Club Member'),
      role: t('ক্লাব খেলোয়াড়', 'Club Player'),
      joinedSeason: currentSeason,
      seasonsPlayed: [currentSeason],
      titles: 0,
      runnersUp: 0,
      favoriteShot: currentPlayerAccount.favoriteShot || t('অলরাউন্ড', 'All-round'),
      bio:
        currentPlayerAccount.bio ||
        t('Court Legacy-এর নিবন্ধিত সদস্য।', 'Registered member of Court Legacy.'),
      photoUrl: currentPlayerAccount.photoUrl || '',
      badges: [],
    };
    return [selfPlayer, ...players];
  }, [players, currentPlayerAccount, currentSeason, t]);

  const categoryCounts = useMemo(
    () => countPlayersByCategory(mergedPlayers, currentSeason),
    [mergedPlayers, currentSeason]
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedPlayers
      .filter((p) => matchesPlayerCategory(p, selectedCategory, currentSeason))
      .filter((p) =>
        !q
          ? true
          : p.name.toLowerCase().includes(q) ||
            tx(p.name).toLowerCase().includes(q) ||
            p.role.toLowerCase().includes(q) ||
            tx(p.role).toLowerCase().includes(q) ||
            p.favoriteShot.toLowerCase().includes(q) ||
            tx(p.favoriteShot).toLowerCase().includes(q)
      )
      .sort((a, b) => b.titles - a.titles || a.joinedSeason - b.joinedSeason);
  }, [mergedPlayers, selectedCategory, currentSeason, searchQuery, tx]);

  const totalTitles = useMemo(
    () => mergedPlayers.reduce((sum, p) => sum + (p.titles || 0), 0),
    [mergedPlayers]
  );

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-purple-500/20 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300">
            <Users className="w-3.5 h-3.5" />
            <span>{t('ক্লাব ডিরেক্টরি', 'Club Directory')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('আমাদের খেলোয়াড়েরা', 'Players')}
          </h1>
          <div className="text-xs text-purple-300/80 font-medium">
            {t(
              `${num(mergedPlayers.length)} জন খেলোয়াড় · ${num(totalTitles)}টি শিরোপা`,
              `${mergedPlayers.length} players · ${totalTitles} titles`
            )}
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-purple-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('নাম বা ভূমিকা খুঁজুন...', 'Search name or role...')}
            className="w-full rounded-xl bg-[#100B1B] border border-purple-500/25 pl-9 pr-3 py-2 text-sm text-white placeholder:text-purple-300/45 focus:outline-none focus:border-purple-400"
          />
        </div>
      </section>

      {/* Signed-in Approved Player Quick Profile Strip */}
      {currentPlayerAccount && currentPlayerAccount.status === 'approved' && onOpenProfile && (
        <div className="court-panel-subtle rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarImage
              src={currentPlayerAccount.photoUrl}
              alt={currentPlayerAccount.displayName}
              sizeClass="w-11 h-11"
              textClass="text-base"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                <span className="truncate">{tx(currentPlayerAccount.displayName)}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              </div>
              <div className="text-[11px] text-purple-300/75 truncate">
                {t(
                  'আপনার প্রোফাইল ও ছবি খেলোয়াড় তালিকায় স্বয়ংক্রিয়ভাবে যুক্ত হয়েছে।',
                  'Your profile & photo are automatically listed here.'
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
          >
            <UserPen className="w-3.5 h-3.5" />
            <span>{t('ছবি / তথ্য', 'Edit Profile')}</span>
          </button>
        </div>
      )}

      {/* Category Filter: Running, Alumni, 1st Gen, 2nd Gen */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div
          role="tablist"
          aria-label={t('খেলোয়াড়ের ক্যাটাগরি ফিল্টার', 'Player category filter')}
          className="flex items-center gap-1 p-1 rounded-xl bg-[#100B1B] border border-purple-500/20 w-fit max-w-full overflow-x-auto"
        >
          {(
            [
              {
                key: 'all' as PlayerFilterCategory,
                label: t('সব', 'All'),
                activeClass: 'bg-purple-600 text-white',
              },
              {
                key: 'running' as PlayerFilterCategory,
                label: t('Running', 'Running'),
                activeClass: 'bg-emerald-600 text-white',
              },
              {
                key: 'alumni' as PlayerFilterCategory,
                label: t('এলামনাই', 'Alumni'),
                activeClass: 'bg-amber-600 text-white',
              },
              {
                key: 'gen1' as PlayerFilterCategory,
                label: '1st Gen',
                activeClass: 'bg-fuchsia-600 text-white',
              },
              {
                key: 'gen2' as PlayerFilterCategory,
                label: '2nd Gen',
                activeClass: 'bg-sky-600 text-white',
              },
            ]
          ).map((item) => {
            const active = selectedCategory === item.key;
            const count = categoryCounts[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? item.activeClass
                    : 'text-purple-200/75 hover:text-white hover:bg-purple-500/10'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    active ? 'text-white/85' : 'text-purple-300/60'
                  }`}
                >
                  {num(count)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-purple-300/65">
          {t(
            `চলমান সিজন S${num(currentSeason)} · না থাকা খেলোয়াড় অটো এলামনাই`,
            `Running Season S${currentSeason} · inactive players auto-Alumni`
          )}
        </div>
      </div>

      {/* Clean Players Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="court-panel-subtle rounded-2xl p-10 text-center space-y-1.5 text-sm text-purple-200/70">
          <div>{t('এই ক্যাটাগরিতে কোনো খেলোয়াড় পাওয়া যায়নি।', 'No players found in this category.')}</div>
          {(selectedCategory === 'gen1' || selectedCategory === 'gen2') && (
            <div className="text-xs text-purple-300/60">
              {t(
                'অ্যাডমিন প্যানেল থেকে খেলোয়াড়দের 1st Gen বা 2nd Gen সেট করতে পারবেন।',
                'Admin can assign 1st Gen or 2nd Gen to players from Admin Studio.'
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredPlayers.map((player) => {
            const earned = getPlayerEarnedBadges(player);
            const latestEmblem = getPlayerSeasonEmblems(player).slice(-1)[0];
            const isRegistered = player.id.startsWith('acct_');
            const statusInfo = resolvePlayerStatus(player, currentSeason);
            const gen = normalizePlayerGeneration(player.generation);
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setActivePlayer(player)}
                className="court-panel rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between gap-3.5 hover:border-purple-400/55 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <AvatarImage
                    src={player.photoUrl}
                    alt={player.name}
                    sizeClass="w-14 h-14"
                    textClass="text-xl"
                    transform={player.photoTransform}
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base sm:text-lg font-bold text-white truncate group-hover:text-purple-200 transition-colors flex items-center gap-1.5">
                      <span className="truncate">{tx(player.name)}</span>
                      {isRegistered && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-300 shrink-0"
                          aria-label={t('নিবন্ধিত সদস্য', 'Verified member')}
                        />
                      )}
                    </h2>
                    <div className="text-xs text-purple-300/85 truncate">{tx(player.role)}</div>
                    <div className="text-[11px] text-purple-300/65 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          statusInfo.status === 'running' ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            statusInfo.status === 'running' ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        {statusInfo.status === 'running'
                          ? t('Running', 'Running')
                          : t('এলামনাই', 'Alumni')}
                      </span>
                      {gen !== 'none' && (
                        <>
                          <span className="text-purple-400/50">·</span>
                          <span
                            className={`font-semibold ${
                              gen === 'gen1' ? 'text-fuchsia-300' : 'text-sky-300'
                            }`}
                          >
                            {gen === 'gen1' ? '1st Gen' : '2nd Gen'}
                          </span>
                        </>
                      )}
                      <span className="text-purple-400/50">·</span>
                      <span>
                        {t(
                          `সিজন ${num(player.joinedSeason)}+`,
                          `S${player.joinedSeason}+`
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {(latestEmblem || earned.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {latestEmblem && <SeasonEmblemBar emblem={latestEmblem} size="xs" />}
                    {earned.slice(0, 2).map((e) => (
                      <AchievementBadgeChip key={e.def.id} badge={e.def} count={e.count} compact />
                    ))}
                    {earned.length > 2 && (
                      <span className="text-[11px] font-semibold text-purple-300/80">
                        +{num(earned.length - 2)}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-purple-500/15 text-xs">
                  <span className="text-purple-200/75 truncate max-w-[65%]">
                    {tx(player.favoriteShot)}
                  </span>
                  <div className="flex items-center gap-3 shrink-0 font-mono-tabular font-semibold">
                    <span className="inline-flex items-center gap-1 text-amber-300" title={t('শিরোপা', 'Titles')}>
                      <Trophy className="w-3.5 h-3.5" />
                      {player.titles}
                    </span>
                    <span className="inline-flex items-center gap-1 text-purple-200" title={t('রানার্স আপ', 'Runner-up')}>
                      <Award className="w-3.5 h-3.5" />
                      {player.runnersUp}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Player Profile Modal */}
      {activePlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setActivePlayer(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="court-panel w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl p-6 border-purple-400/45 space-y-5 animate-modal-spring"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <AvatarImage
                  src={activePlayer.photoUrl}
                  alt={activePlayer.name}
                  sizeClass="w-18 h-18"
                  textClass="text-2xl"
                  transform={activePlayer.photoTransform}
                />
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-white">{tx(activePlayer.name)}</h3>
                  <div className="text-xs sm:text-sm text-purple-300 mt-0.5">{tx(activePlayer.role)}</div>
                  <div className="text-xs text-purple-300/70 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    {(() => {
                      const info = resolvePlayerStatus(activePlayer, currentSeason);
                      const gen = normalizePlayerGeneration(activePlayer.generation);
                      return (
                        <>
                          <span
                            className={`font-semibold ${
                              info.status === 'running' ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {info.status === 'running'
                              ? t('Running', 'Running')
                              : t('এলামনাই', 'Alumni')}
                          </span>
                          {gen !== 'none' && (
                            <>
                              <span>·</span>
                              <span
                                className={`font-semibold ${
                                  gen === 'gen1' ? 'text-fuchsia-300' : 'text-sky-300'
                                }`}
                              >
                                {gen === 'gen1' ? '1st Gen' : '2nd Gen'}
                              </span>
                            </>
                          )}
                          <span>·</span>
                        </>
                      );
                    })()}
                    <span>
                      {t(`যোগদান: সিজন ${num(activePlayer.joinedSeason)}`, `Joined: Season ${activePlayer.joinedSeason}`)} · {tx(activePlayer.favoriteShot)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePlayer(null)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-purple-100/85 leading-relaxed">{tx(activePlayer.bio)}</p>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
                <div className="text-[11px] text-purple-300/70">{t('শিরোপা', 'Titles')}</div>
                <div className="font-mono-tabular text-2xl font-bold text-amber-300 mt-0.5">
                  {activePlayer.titles}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
                <div className="text-[11px] text-purple-300/70">{t('রানার্স আপ', 'Runner-up')}</div>
                <div className="font-mono-tabular text-2xl font-bold text-purple-100 mt-0.5">
                  {activePlayer.runnersUp}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0714] border border-purple-500/20 p-3">
                <div className="text-[11px] text-purple-300/70">{t('সিজন', 'Seasons')}</div>
                <div className="font-mono-tabular text-2xl font-bold text-white mt-0.5">
                  {activePlayer.seasonsPlayed.length}
                </div>
              </div>
            </div>

            {(() => {
              const earned = getPlayerEarnedBadges(activePlayer);
              const seasonEmblems = getPlayerSeasonEmblems(activePlayer);
              const totalVP =
                earned.reduce((sum, e) => sum + e.def.prestigeScore * (e.count ?? 1), 0) +
                seasonEmblems.reduce((sum, s) => sum + s.prestigeScore, 0);
              return (
                <div className="space-y-4 pt-3 border-t border-purple-500/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-purple-300">
                      {t('সম্মাননা ও প্রোফাইল ভ্যালু', 'Honors & Prestige Value')}
                    </span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {num(totalVP)} VP
                    </span>
                  </div>
                  {earned.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {earned.map((e) => (
                        <div key={e.def.id} title={lang === 'en' ? `${e.def.descEn} (${TIER_META[e.def.tier].labelEn})` : `${e.def.descBn} (${TIER_META[e.def.tier].labelBn})`}>
                          <AchievementBadgeChip badge={e.def} count={e.count} />
                        </div>
                      ))}
                    </div>
                  )}

                  {seasonEmblems.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-purple-300">
                        {t(
                          `সিজন এমব্লেম (${num(seasonEmblems.length)})`,
                          `Season Emblems (${seasonEmblems.length})`
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {seasonEmblems.map((emb) => (
                          <SeasonEmblemBar key={emb.season} emblem={emb} size="xs" />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
