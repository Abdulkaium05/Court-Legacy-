import React, { useMemo } from 'react';
import { Calendar, Eye, EyeOff, Printer } from 'lucide-react';
import { useAutoTranslate } from '../context/AutoTranslateContext';
import { useLanguage } from '../context/LanguageContext';
import type { Group, Match, Team, TournamentSettings } from '../types';
import { CourtNetSilhouette, ShuttlecockArt, VsShield } from './BadmintonArt';

interface PosterViewProps {
  isAdmin: boolean;
  settings: TournamentSettings;
  groups: Group[];
  teams: Team[];
  matches: Match[];
  onUpdateSettings: (patch: Partial<TournamentSettings>) => void;
}

export const PosterView: React.FC<PosterViewProps> = ({
  isAdmin,
  settings,
  groups,
  teams,
  matches,
  onUpdateSettings,
}) => {
  const { t } = useLanguage();
  const { tx } = useAutoTranslate();
  const sortedGroups = useMemo(() => [...groups].sort((a, b) => a.order - b.order), [groups]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const dayBuckets = useMemo(() => {
    const map = new Map<string, { dayLabel: string; dateLabel: string; items: Match[] }>();
    const ordered = [...matches].sort((a, b) => a.matchNumber - b.matchNumber);
    for (const m of ordered) {
      const key = `${m.dayLabel}|||${m.dateLabel}`;
      const existing = map.get(key);
      if (existing) existing.items.push(m);
      else map.set(key, { dayLabel: m.dayLabel, dateLabel: m.dateLabel, items: [m] });
    }
    return Array.from(map.values());
  }, [matches]);

  const formatTeam = (team: Team) =>
    settings.showPartnerInPoster
      ? `${tx(team.captainName)} ${t('ও', '&')} ${tx(team.playerName)}`
      : tx(team.captainName);

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden in print) */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {t('টুর্নামেন্ট পোস্টার ভিউ', 'Tournament Poster View')}
            </h2>
            <p className="text-xs text-purple-200/70 mt-0.5">
              {t(
                'এখানে দেওয়া নাম সব পোস্টার, PDF ও ডাউনলোড করা ছবির ওপরে দেখাবে।',
                'This title appears across all posters, PDF prints, and downloaded images.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ showPartnerInPoster: !settings.showPartnerInPoster })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2 text-sm text-purple-100 cursor-pointer min-h-[42px]"
              >
                {settings.showPartnerInPoster ? (
                  <>
                    <EyeOff className="w-4 h-4 text-purple-300" />
                    {t('শুধু ক্যাপ্টেন নাম', 'Captain Names Only')}
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-purple-300" />
                    {t('পার্টনারসহ দেখান', 'Show Partners')}
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2 text-sm font-semibold text-white cursor-pointer min-h-[42px]"
            >
              <Printer className="w-4 h-4" />
              {t('প্রিন্ট / PDF সেভ', 'Print / Save PDF')}
            </button>
          </div>
        </div>

        {isAdmin && (
          <label className="block max-w-xl space-y-1.5 text-xs text-purple-200">
            <span>{t('টুর্নামেন্টের নাম (ছবি ও PDF-এর ওপরে দেখাবে)', 'Tournament Title (shown on posters & PDF)')}</span>
            <input
              type="text"
              value={settings.title}
              onChange={(e) => onUpdateSettings({ title: e.target.value })}
              placeholder={t('যেমন: উইন্টার নাইট কাপ ২০২৬', 'e.g. Winter Night Cup 2026')}
              className="w-full rounded-xl bg-[#0B0714] border border-purple-500/35 px-4 py-2.5 text-sm font-medium text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400"
            />
          </label>
        )}
      </div>

      {/* Live Printable Poster Surface */}
      <article className="print-only-poster relative overflow-hidden rounded-3xl border border-purple-500/35 bg-[#06030B] px-5 py-8 sm:px-10 sm:py-10 shadow-2xl">
        {/* Atmospheric glows adapting cleanly to active theme */}
        <div className="poster-ambient-glow pointer-events-none absolute inset-0" />

        {/* Decorative shuttlecock right */}
        <ShuttlecockArt className="pointer-events-none absolute -top-2 right-2 sm:right-6 w-24 h-24 sm:w-32 sm:h-32 opacity-80" />
        <ShuttlecockArt className="pointer-events-none absolute bottom-3 right-3 sm:right-8 w-20 h-20 sm:w-28 sm:h-28 opacity-65 rotate-45" />
        <CourtNetSilhouette className="pointer-events-none absolute bottom-0 left-0 w-72 sm:w-96 opacity-75" />

        <div className="relative z-10 space-y-8">
          {/* Script Headline */}
          <header className="text-center space-y-2 pt-2">
            <h1
              className={`${
                /[\u0980-\u09FF]/.test(tx(settings.title))
                  ? 'font-bold text-3xl sm:text-5xl'
                  : 'font-script text-4xl sm:text-6xl'
              } text-[#E9D5FF] tracking-wide`}
            >
              {tx(settings.title.trim()) || 'Badminton Tournament'}
            </h1>
            <div className="flex items-center justify-center gap-4 text-[#D8B4FE]">
              <span className="h-px w-12 sm:w-24 bg-gradient-to-r from-transparent to-purple-400/70" />
              <span
                className={`${
                  /[\u0980-\u09FF]/.test(tx(settings.subtitle))
                    ? 'font-semibold text-base sm:text-xl'
                    : 'font-script text-lg sm:text-2xl'
                } tracking-wide`}
              >
                {tx(settings.subtitle)}
              </span>
              <span className="h-px w-12 sm:w-24 bg-gradient-to-l from-transparent to-purple-400/70" />
            </div>
          </header>

          {/* Groups Side-by-Side (matching poster layout) */}
          {sortedGroups.length > 0 && (
            <div
              className={`grid grid-cols-1 gap-6 max-w-4xl mx-auto ${
                sortedGroups.length === 1 ? 'md:grid-cols-1 max-w-md' : 'md:grid-cols-2'
              }`}
            >
              {sortedGroups.map((group) => {
                const gTeams = teams.filter((t) => t.groupId === group.id);
                return (
                  <div key={group.id} className="relative flex flex-col items-center">
                    <div className="relative z-10 -mb-4 rounded-xl bg-gradient-to-r from-[#581C87] via-[#7E22CE] to-[#581C87] px-8 py-1.5 text-lg font-bold text-white shadow-lg border border-purple-300/30">
                      {tx(group.name)}
                    </div>
                    <div className="w-full rounded-2xl border border-purple-400/45 bg-[#090512]/90 px-6 pt-7 pb-5">
                      {gTeams.length === 0 ? (
                        <div className="text-center text-sm text-purple-300/50">
                          {t('দল যুক্ত নেই', 'No teams added')}
                        </div>
                      ) : (
                        <ol className="space-y-1.5 text-lg text-[#F5F3FF] font-medium">
                          {gTeams.map((team, idx) => (
                            <li key={team.id} className="flex items-baseline gap-2.5">
                              <span className="font-mono-tabular text-purple-300/90 w-6 shrink-0">
                                {idx + 1}.
                              </span>
                              <span className="truncate">{formatTeam(team)}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Day Schedule Boxes */}
          {dayBuckets.length > 0 && (
            <div
              className={`grid grid-cols-1 gap-6 ${
                dayBuckets.length > 1 ? 'lg:grid-cols-2' : 'max-w-2xl mx-auto'
              }`}
            >
              {dayBuckets.map((bucket) => (
                <div
                  key={`${bucket.dayLabel}-${bucket.dateLabel}`}
                  className="rounded-2xl border border-purple-400/45 bg-[#090512]/85 p-5 space-y-4"
                >
                  <div className="text-center space-y-2">
                    <div className="inline-flex items-center gap-2 text-lg sm:text-2xl font-semibold text-white">
                      <Calendar className="w-5 h-5 text-purple-300 shrink-0" />
                      <span>{tx(bucket.dateLabel)}</span>
                    </div>
                    <div>
                      <span className="ribbon-banner inline-block bg-gradient-to-r from-[#9333EA] via-[#A855F7] to-[#9333EA] px-7 py-1 text-sm font-bold text-white">
                        {tx(bucket.dayLabel)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {bucket.items.map((match) => {
                      const teamA = teamMap.get(match.teamAId);
                      const teamB = teamMap.get(match.teamBId);
                      if (!teamA || !teamB) return null;

                      return (
                        <div
                          key={match.id}
                          className="grid grid-cols-[auto_1fr] items-center rounded-xl border border-purple-400/40 bg-[#0D0718]/90 overflow-hidden"
                        >
                          <div className="px-3 py-2.5 bg-gradient-to-b from-[#6B21A8]/85 to-[#3B0764]/95 text-xs sm:text-sm font-semibold text-white whitespace-nowrap border-r border-purple-400/30">
                            Match {match.matchNumber}
                          </div>
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 min-w-0">
                            <span className="text-sm sm:text-base font-medium text-white text-right truncate">
                              {formatTeam(teamA)}
                            </span>
                            {match.completed && match.scoreA !== null && match.scoreB !== null ? (
                              <span className="font-mono-tabular text-xs sm:text-sm font-bold text-purple-200 bg-purple-900/60 px-2 py-0.5 rounded-md shrink-0">
                                {match.scoreA}–{match.scoreB}
                              </span>
                            ) : (
                              <VsShield size="sm" />
                            )}
                            <span className="text-sm sm:text-base font-medium text-white text-left truncate">
                              {formatTeam(teamB)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Footer Tagline matching poster */}
          <footer className="text-center pt-2 pb-4">
            <p className="font-script text-3xl sm:text-4xl text-[#C084FC]">
              {tx(settings.tagline)}
            </p>
          </footer>
        </div>
      </article>
    </div>
  );
};
