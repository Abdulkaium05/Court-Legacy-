import type { Group, KnockoutState, Match, Team } from '../types';

export interface UpcomingTodayMatch {
  id: string;
  titleBn: string;
  titleEn: string;
  teamAName: string;
  teamBName: string;
  groupLabel: string;
  targetDate: Date;
  timeDisplayBn: string;
  timeDisplayEn: string;
  isKnockout: boolean;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0, 'জানুয়ারি': 0, 'জানুয়ারি': 0,
  feb: 1, february: 1, 'ফেব্রুয়ারি': 1, 'ফেব্রুয়ারি': 1,
  mar: 2, march: 2, 'মার্চ': 2,
  apr: 3, april: 3, 'এপ্রিল': 3,
  may: 4, 'মে': 4,
  jun: 5, june: 5, 'জুন': 5,
  jul: 6, july: 6, 'জুলাই': 6,
  aug: 7, august: 7, 'আগস্ট': 7,
  sep: 8, sept: 8, september: 8, 'সেপ্টেম্বর': 8,
  oct: 9, october: 9, 'অক্টোবর': 9,
  nov: 10, november: 10, 'নভেম্বর': 10,
  dec: 11, december: 11, 'ডিসেম্বর': 11,
};

function bnDigitsToAscii(text: string): string {
  const map: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return text.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

export function isMatchToday(dateLabel: string | undefined, now: Date): boolean {
  if (!dateLabel) return false;
  const normalized = bnDigitsToAscii(dateLabel).trim().toLowerCase();
  if (!normalized) return false;

  if (normalized.includes('today') || normalized.includes('আজ')) {
    return true;
  }

  const todayY = now.getFullYear();
  const todayM = now.getMonth();
  const todayD = now.getDate();

  // ISO format: YYYY-MM-DD
  const iso = normalized.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]) - 1;
    const d = Number(iso[3]);
    return y === todayY && m === todayM && d === todayD;
  }

  // DD Month YYYY (e.g. "29 December 2026 (Tuesday)" or "29 Dec 2026")
  const dmy = normalized.match(/(\d{1,2})\s+([a-z\u0980-\u09ff]+),?\s+(\d{4})/);
  if (dmy) {
    const d = Number(dmy[1]);
    const mKey = dmy[2];
    const y = Number(dmy[3]);
    if (mKey in MONTH_INDEX) {
      return y === todayY && MONTH_INDEX[mKey] === todayM && d === todayD;
    }
  }

  // Month DD, YYYY
  const mdy = normalized.match(/([a-z\u0980-\u09ff]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (mdy) {
    const mKey = mdy[1];
    const d = Number(mdy[2]);
    const y = Number(mdy[3]);
    if (mKey in MONTH_INDEX) {
      return y === todayY && MONTH_INDEX[mKey] === todayM && d === todayD;
    }
  }

  return false;
}

export function parseMatchStartTime(
  timeLabel: string | undefined,
  defaultMatchTime = '21:00'
): { hours: number; minutes: number } {
  const fallback = parseHHMM(defaultMatchTime) ?? { hours: 21, minutes: 0 };
  if (!timeLabel) return fallback;

  const raw = bnDigitsToAscii(timeLabel).trim().toLowerCase();
  if (!raw) return fallback;

  // Handle Bangla period words
  const isNight = raw.includes('রাত') || raw.includes('সন্ধ্যা') || raw.includes('বিকাল') || raw.includes('pm');
  const isMorning = raw.includes('সকাল') || raw.includes('ভোর') || raw.includes('am');

  // HH:MM [am/pm]
  const hm = raw.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/);
  if (hm) {
    let h = Number(hm[1]);
    const m = Math.min(59, Math.max(0, Number(hm[2])));
    const meridiem = hm[3];
    if (meridiem === 'pm' && h < 12) h += 12;
    else if (meridiem === 'am' && h === 12) h = 0;
    else if (!meridiem && isNight && h >= 1 && h <= 11) h += 12;
    else if (!meridiem && isMorning && h === 12) h = 0;
    if (h >= 0 && h <= 23) return { hours: h, minutes: m };
  }

  // Hour only (e.g. "9 PM" or "রাত 9টা")
  const hOnly = raw.match(/(\d{1,2})\s*(?:am|pm|টা)?/);
  if (hOnly) {
    let h = Number(hOnly[1]);
    if (isNight && h >= 1 && h <= 11) h += 12;
    if (isMorning && h === 12) h = 0;
    if (h >= 0 && h <= 23) return { hours: h, minutes: 0 };
  }

  return fallback;
}

function parseHHMM(val: string | undefined): { hours: number; minutes: number } | null {
  if (!val) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(val.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { hours: h, minutes: m };
}

function toBanglaDigits(n: number | string): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(n).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function formatTimeLabels(hours: number, minutes: number): { bn: string; en: string } {
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const minStr = minutes > 0 ? `:${String(minutes).padStart(2, '0')}` : '';
  const minStrFull = `:${String(minutes).padStart(2, '0')}`;
  const periodEn = hours >= 12 ? 'PM' : 'AM';
  const periodBn =
    hours >= 19 || hours < 5
      ? 'রাত'
      : hours >= 17
      ? 'সন্ধ্যা'
      : hours >= 15
      ? 'বিকাল'
      : hours >= 12
      ? 'দুপুর'
      : 'সকাল';

  return {
    bn: `${periodBn} ${toBanglaDigits(h12)}${minStr ? toBanglaDigits(minStr) : ''}টা`,
    en: `${h12}${minStrFull} ${periodEn}`,
  };
}

export function getTodayUpcomingMatches(
  matches: Match[],
  teams: Team[],
  groups: Group[],
  knockout: KnockoutState,
  defaultMatchTime = '21:00',
  now: Date = new Date()
): UpcomingTodayMatch[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const list: UpcomingTodayMatch[] = [];

  for (const m of matches) {
    if (m.completed) continue;
    if (!isMatchToday(m.dateLabel, now)) continue;
    const teamA = teamMap.get(m.teamAId);
    const teamB = teamMap.get(m.teamBId);
    if (!teamA || !teamB) continue;
    const { hours, minutes } = parseMatchStartTime(m.timeLabel, defaultMatchTime);
    const targetDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      0,
      0
    );
    const labels = formatTimeLabels(hours, minutes);
    list.push({
      id: m.id,
      titleBn: `ম্যাচ ${toBanglaDigits(m.matchNumber)}`,
      titleEn: `Match ${m.matchNumber}`,
      teamAName: teamA.name,
      teamBName: teamB.name,
      groupLabel: groupMap.get(m.groupId)?.name ?? 'Group Stage',
      targetDate,
      timeDisplayBn: labels.bn,
      timeDisplayEn: labels.en,
      isKnockout: false,
    });
  }

  const koSlots: Array<{
    key: 'sf1' | 'sf2' | 'final';
    labelBn: string;
    labelEn: string;
  }> = [
    { key: 'sf1', labelBn: 'সেমি-ফাইনাল ১', labelEn: 'Semifinal 1' },
    { key: 'sf2', labelBn: 'সেমি-ফাইনাল ২', labelEn: 'Semifinal 2' },
    { key: 'final', labelBn: 'গ্র্যান্ড ফাইনাল', labelEn: 'Grand Final' },
  ];

  for (const slot of koSlots) {
    const km = knockout[slot.key];
    if (!km || km.completed) continue;
    if (!isMatchToday(km.dateLabel, now)) continue;
    const { hours, minutes } = parseMatchStartTime(km.timeLabel, defaultMatchTime);
    const targetDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      0,
      0
    );
    const labels = formatTimeLabels(hours, minutes);
    const teamA = km.customTeamAId ? teamMap.get(km.customTeamAId)?.name : undefined;
    const teamB = km.customTeamBId ? teamMap.get(km.customTeamBId)?.name : undefined;
    list.push({
      id: `ko-${slot.key}`,
      titleBn: slot.labelBn,
      titleEn: slot.labelEn,
      teamAName: teamA ?? (slot.key === 'final' ? 'SF1 Winner' : 'TBD'),
      teamBName: teamB ?? (slot.key === 'final' ? 'SF2 Winner' : 'TBD'),
      groupLabel: slot.labelEn,
      targetDate,
      timeDisplayBn: labels.bn,
      timeDisplayEn: labels.en,
      isKnockout: true,
    });
  }

  return list.sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());
}

export function formatCountdownParts(diffMs: number): {
  hours: string;
  minutes: string;
  seconds: string;
  reached: boolean;
} {
  if (diffMs <= 0) {
    return { hours: '00', minutes: '00', seconds: '00', reached: true };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    reached: false,
  };
}
