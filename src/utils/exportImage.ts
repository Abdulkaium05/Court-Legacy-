import type {
  Group,
  KnockoutState,
  Match,
  PlayerLeaderboardRow,
  Team,
  TeamStanding,
  TournamentSettings,
} from '../types';

export interface GeneratedPoster {
  dataUrl: string;
  filename: string;
  title: string;
}

const FONT_SANS = '"Hind Siliguri", system-ui, -apple-system, sans-serif';
const FONT_SCRIPT = '"Kaushan Script", Georgia, cursive';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

function containsBengali(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

/** Pick crisp Hind Siliguri for Bengali titles, Kaushan Script for English, shrinking to fit maxWidth */
function fitDisplayText(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseSize: number,
  minSize: number,
  maxWidth: number,
  weightForBengali = '700'
) {
  const isBn = containsBengali(text);
  let size = isBn ? Math.round(baseSize * 0.92) : baseSize;
  const fontFamily = isBn ? FONT_SANS : FONT_SCRIPT;
  const weight = isBn ? weightForBengali : '400';

  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPosterBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: TournamentSettings,
  stageBadge: string,
  subLabel?: string
) {
  // Deep night obsidian base
  ctx.fillStyle = '#07050D';
  ctx.fillRect(0, 0, w, h);

  // Atmospheric royal purple radial glows
  const g1 = ctx.createRadialGradient(w * 0.12, h * 0.08, 20, w * 0.12, h * 0.08, w * 0.55);
  g1.addColorStop(0, 'rgba(147, 51, 234, 0.34)');
  g1.addColorStop(1, 'rgba(147, 51, 234, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.92, h * 0.12, 10, w * 0.92, h * 0.12, w * 0.48);
  g2.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
  g2.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  const g3 = ctx.createRadialGradient(w * 0.5, h * 0.98, 20, w * 0.5, h * 0.98, w * 0.6);
  g3.addColorStop(0, 'rgba(107, 33, 168, 0.32)');
  g3.addColorStop(1, 'rgba(107, 33, 168, 0)');
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, w, h);

  // Outer frame border
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.36)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 26);
  ctx.stroke();

  // Header custom tournament title (auto-fitted + Bengali-aware)
  const displayTitle = (settings.title || '').trim() || 'Badminton Tournament';
  const maxHeaderWidth = w - 120;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E9D5FF';
  fitDisplayText(ctx, displayTitle, 54, 28, maxHeaderWidth, '700');
  ctx.fillText(displayTitle, w / 2, 82, maxHeaderWidth);

  // Subtitle with dynamic side lines that never collide with text
  const displaySubtitle = (settings.subtitle || '').trim() || 'Play • Compete • Win';
  fitDisplayText(ctx, displaySubtitle, 24, 15, Math.min(w - 220, 560), '600');
  ctx.fillStyle = '#C084FC';
  const subMeasuredW = ctx.measureText(displaySubtitle).width;
  ctx.fillText(displaySubtitle, w / 2, 128, Math.min(w - 220, 560));

  const lineGap = Math.max(24, subMeasuredW / 2 + 22);
  const lineLen = Math.min(130, Math.max(40, (w - 140) / 2 - lineGap));
  if (lineLen > 24) {
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - lineGap - lineLen, 128);
    ctx.lineTo(w / 2 - lineGap, 128);
    ctx.moveTo(w / 2 + lineGap, 128);
    ctx.lineTo(w / 2 + lineGap + lineLen, 128);
    ctx.stroke();
  }

  // Prominent Stage Badge Ribbon ("গ্রুপ ম্যাচ" / "সেমিফাইনাল" / "ফাইনাল" etc.)
  ctx.font = `700 21px ${FONT_SANS}`;
  const ribbonW = Math.max(260, ctx.measureText(stageBadge).width + 90);
  const ribbonH = 42;
  const rx = w / 2 - ribbonW / 2;
  const ry = 158;
  const isFinal = stageBadge.includes('ফাইনাল') && !stageBadge.includes('সেমি');
  const rg = ctx.createLinearGradient(rx, ry, rx + ribbonW, ry);
  if (isFinal) {
    rg.addColorStop(0, '#B45309');
    rg.addColorStop(0.5, '#F59E0B');
    rg.addColorStop(1, '#B45309');
  } else {
    rg.addColorStop(0, '#6B21A8');
    rg.addColorStop(0.5, '#9333EA');
    rg.addColorStop(1, '#6B21A8');
  }
  ctx.fillStyle = rg;
  roundRectPath(ctx, rx, ry, ribbonW, ribbonH, 21);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(stageBadge, w / 2, ry + ribbonH / 2 + 1);

  if (subLabel) {
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillStyle = '#D8B4FE';
    ctx.fillText(subLabel, w / 2, 222);
  }
}

function drawPosterFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: TournamentSettings
) {
  const displayTagline = (settings.tagline || '').trim() || 'Small Court... Big Passion!';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#C084FC';
  fitDisplayText(ctx, displayTagline, 32, 18, w - 120, '600');
  ctx.fillText(displayTagline, w / 2, h - 66, w - 120);

  const nowStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillStyle = 'rgba(216, 180, 254, 0.55)';
  ctx.font = `400 13px ${FONT_SANS}`;
  ctx.fillText(`Updated: ${nowStr}`, w / 2, h - 36);
}

/** Wait briefly for webfonts so Bengali text renders sharply without ever hanging offline */
async function waitForFontsSafe() {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]);
  }
}

/** Draw a single group table card onto canvas and return its height */
function drawGroupTableCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cardW: number,
  group: Group,
  rows: TeamStanding[]
): number {
  const rowH = 56;
  const cardHeaderH = 92;
  const rowCount = Math.max(1, rows.length);
  const cardH = cardHeaderH + rowCount * rowH + 18;

  ctx.fillStyle = 'rgba(16, 10, 28, 0.94)';
  roundRectPath(ctx, x, y, cardW, cardH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.44)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Group title pill
  ctx.fillStyle = '#7E22CE';
  roundRectPath(ctx, x + 24, y + 18, 175, 34, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(group.name, x + 42, y + 36);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(216, 180, 254, 0.78)';
  ctx.font = `400 14px ${FONT_SANS}`;
  ctx.fillText('জয় +2 · হার 0 · ব্যবধান (PD) +/-', x + cardW - 24, y + 36);

  // Table headers
  const hy = y + 74;
  ctx.fillStyle = 'rgba(196, 181, 253, 0.9)';
  ctx.font = `600 14px ${FONT_SANS}`;
  const cols = {
    rank: x + 32,
    name: x + 80,
    p: x + cardW - 430,
    w: x + cardW - 365,
    l: x + cardW - 300,
    pf: x + cardW - 225,
    pa: x + cardW - 165,
    pd: x + cardW - 98,
    pts: x + cardW - 28,
  };

  ctx.textAlign = 'left';
  ctx.fillText('#', cols.rank, hy);
  ctx.fillText('দল / ক্যাপ্টেন', cols.name, hy);
  ctx.textAlign = 'right';
  ctx.fillText('ম্যাচ', cols.p, hy);
  ctx.fillText('জয়', cols.w, hy);
  ctx.fillText('হার', cols.l, hy);
  ctx.fillText('PF', cols.pf, hy);
  ctx.fillText('PA', cols.pa, hy);
  ctx.fillText('PD', cols.pd, hy);
  ctx.fillText('PTS', cols.pts, hy);

  ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + cardHeaderH);
  ctx.lineTo(x + cardW - 20, y + cardHeaderH);
  ctx.stroke();

  if (rows.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(216, 180, 254, 0.6)';
    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillText('এই গ্রুপে এখনো কোনো দল নেই।', x + cardW / 2, y + cardHeaderH + rowH / 2);
  } else {
    rows.forEach((row, idx) => {
      const ry = y + cardHeaderH + idx * rowH;
      const midY = ry + rowH / 2;

      if (idx === 0 && row.played > 0) {
        ctx.fillStyle = 'rgba(147, 51, 234, 0.16)';
        ctx.fillRect(x + 4, ry + 1, cardW - 8, rowH - 2);
      }

      if (idx > 0) {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.15)';
        ctx.beginPath();
        ctx.moveTo(x + 24, ry);
        ctx.lineTo(x + cardW - 24, ry);
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.font = `700 17px ${FONT_MONO}`;
      ctx.fillStyle = idx < 2 && row.played > 0 ? '#FCD34D' : '#C4B5FD';
      ctx.fillText(String(row.rank), cols.rank, midY);

      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(row.team.captainName, cols.name, midY - 8);
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(216, 180, 254, 0.68)';
      ctx.fillText(`পার্টনার: ${row.team.playerName}`, cols.name, midY + 12);

      ctx.textAlign = 'right';
      ctx.font = `600 17px ${FONT_MONO}`;
      ctx.fillStyle = '#E9D5FF';
      ctx.fillText(String(row.played), cols.p, midY);
      ctx.fillStyle = '#4ADE80';
      ctx.fillText(String(row.won), cols.w, midY);
      ctx.fillStyle = '#FB7185';
      ctx.fillText(String(row.lost), cols.l, midY);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(String(row.pointsFor), cols.pf, midY);
      ctx.fillText(String(row.pointsAgainst), cols.pa, midY);

      ctx.fillStyle = row.pointDiff > 0 ? '#4ADE80' : row.pointDiff < 0 ? '#FB7185' : '#C4B5FD';
      ctx.fillText(row.pointDiff > 0 ? `+${row.pointDiff}` : String(row.pointDiff), cols.pd, midY);

      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(row.matchPoints), cols.pts, midY);
    });
  }

  return cardH;
}

/** 1. Generate PNG for ALL Group Points Tables */
export async function generatePointsTablePoster(
  settings: TournamentSettings,
  groupTables: Array<{ group: Group; rows: TeamStanding[] }>
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1200;
  const padX = 56;
  const cardGap = 30;
  const tablesHeight = groupTables.reduce((sum, gt) => {
    const rowCount = Math.max(1, gt.rows.length);
    return sum + 92 + rowCount * 56 + 18 + cardGap;
  }, 0);

  const h = Math.max(660, 240 + tablesHeight + 115);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(ctx, w, h, settings, 'গ্রুপ পয়েন্ট টেবিল', 'সকল গ্রুপের সর্বশেষ পয়েন্ট ও ব্যবধান');

  let y = 250;
  for (const { group, rows } of groupTables) {
    const ch = drawGroupTableCard(ctx, padX, y, w - padX * 2, group, rows);
    y += ch + cardGap;
  }

  drawPosterFooter(ctx, w, h, settings);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `points-table-all-${Date.now()}.png`,
    title: 'সব গ্রুপের পয়েন্ট টেবিল',
  };
}

/** 2. Generate PNG for a SINGLE Group Points Table */
export async function generateSingleGroupPoster(
  settings: TournamentSettings,
  group: Group,
  rows: TeamStanding[]
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1200;
  const padX = 56;
  const rowCount = Math.max(1, rows.length);
  const cardH = 92 + rowCount * 56 + 18;
  const h = Math.max(620, 256 + cardH + 140);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    `${group.name} — পয়েন্ট টেবিল`,
    'গ্রুপ ম্যাচের সর্বশেষ অবস্থান ও পয়েন্ট ব্যবধান'
  );

  drawGroupTableCard(ctx, padX, 256, w - padX * 2, group, rows);
  drawPosterFooter(ctx, w, h, settings);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `${group.name.toLowerCase().replace(/\s+/g, '-')}-points-table.png`,
    title: `${group.name} পয়েন্ট টেবিল`,
  };
}

/** 3. Generate PNG for a SINGLE MATCH Result Card (Group Match, Semifinal, or Final) */
export async function generateSingleMatchPoster(
  settings: TournamentSettings,
  input: {
    stageType: 'গ্রুপ ম্যাচ' | 'সেমিফাইনাল' | 'ফাইনাল';
    matchTitle: string; // e.g. "Match 1 · Group A" or "সেমিফাইনাল - ১"
    dateLabel?: string;
    timeLabel?: string;
    teamA: Team;
    teamB: Team;
    scoreA: number;
    scoreB: number;
  }
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1080;
  const h = 760;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sub = [input.matchTitle, input.dateLabel, input.timeLabel].filter(Boolean).join(' · ');
  drawPosterBackground(ctx, w, h, settings, input.stageType, sub);

  const aWon = input.scoreA > input.scoreB;
  const bWon = input.scoreB > input.scoreA;
  const margin = Math.abs(input.scoreA - input.scoreB);
  const winner = aWon ? input.teamA : input.teamB;

  // Main matchup card
  const cx = 64;
  const cy = 264;
  const cw = w - cx * 2;
  const ch = 340;
  ctx.fillStyle = 'rgba(16, 10, 28, 0.94)';
  roundRectPath(ctx, cx, cy, cw, ch, 26);
  ctx.fill();
  ctx.strokeStyle = input.stageType === 'ফাইনাল' ? 'rgba(252,211,77,0.65)' : 'rgba(168,85,247,0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Team A panel
  const panelW = 350;
  const panelH = 190;
  const py = cy + 44;

  const drawTeamPanel = (px: number, team: Team, score: number, won: boolean) => {
    ctx.fillStyle = won ? 'rgba(34, 197, 94, 0.14)' : 'rgba(10, 6, 20, 0.9)';
    roundRectPath(ctx, px, py, panelW, panelH, 20);
    ctx.fill();
    ctx.strokeStyle = won ? 'rgba(74, 222, 128, 0.55)' : 'rgba(168, 85, 247, 0.3)';
    ctx.lineWidth = won ? 2 : 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = won ? '#4ADE80' : '#D8B4FE';
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(won ? 'বিজয়ী (WINNER)' : 'প্রতিপক্ষ', px + panelW / 2, py + 28);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 28px ${FONT_SANS}`;
    ctx.fillText(team.captainName, px + panelW / 2, py + 72);

    ctx.fillStyle = 'rgba(216, 180, 254, 0.78)';
    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillText(`পার্টনার: ${team.playerName}`, px + panelW / 2, py + 104);

    ctx.fillStyle = won ? '#4ADE80' : '#E9D5FF';
    ctx.font = `700 58px ${FONT_MONO}`;
    ctx.fillText(String(score), px + panelW / 2, py + 154);
  };

  drawTeamPanel(cx + 38, input.teamA, input.scoreA, aWon);
  drawTeamPanel(cx + cw - 38 - panelW, input.teamB, input.scoreB, bWon);

  // Center VS divider
  ctx.fillStyle = '#7E22CE';
  roundRectPath(ctx, w / 2 - 44, py + panelH / 2 - 28, 88, 56, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('VS', w / 2, py + panelH / 2 + 1);

  // Bottom result summary strip
  const resText =
    input.stageType === 'গ্রুপ ম্যাচ'
      ? `বিজয়ী: ${winner.captainName} ও ${winner.playerName}  ·  ব্যবধান: +${margin}  ·  ম্যাচ পয়েন্ট: +2 / 0`
      : `বিজয়ী: ${winner.captainName} ও ${winner.playerName}  ·  পয়েন্ট ব্যবধান: +${margin}`;
  ctx.fillStyle = 'rgba(147, 51, 234, 0.22)';
  roundRectPath(ctx, cx + 38, cy + 258, cw - 76, 52, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5F3FF';
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText(resText, w / 2, cy + 285);

  drawPosterFooter(ctx, w, h, settings);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `match-${input.teamA.captainName}-vs-${input.teamB.captainName}.png`,
    title: `${input.stageType} — ${input.matchTitle}`,
  };
}

/** 4. Generate PNG for DAILY MATCHES with explicit stage label ("গ্রুপ ম্যাচ" / "সেমিফাইনাল" / "ফাইনাল") */
export async function generateDayMatchesPoster(
  settings: TournamentSettings,
  input: {
    stageType: 'গ্রুপ ম্যাচ' | 'সেমিফাইনাল' | 'ফাইনাল';
    dayLabel: string;
    dateLabel: string;
    rows: Array<{
      label: string;
      subLabel?: string;
      teamA: Team | null;
      teamB: Team | null;
      fallbackA?: string;
      fallbackB?: string;
      scoreA: number | null;
      scoreB: number | null;
      completed: boolean;
      timeLabel?: string;
    }>;
  }
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1200;
  const padX = 56;
  const rowH = 72;
  const rowGap = 16;
  const count = Math.max(1, input.rows.length);
  const h = Math.max(660, 260 + count * (rowH + rowGap) + 145);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    input.stageType,
    `${input.dayLabel}  ·  ${input.dateLabel}`
  );

  let y = 262;
  const cardW = w - padX * 2;

  for (const r of input.rows) {
    ctx.fillStyle = 'rgba(15, 9, 26, 0.94)';
    roundRectPath(ctx, padX, y, cardW, rowH, 16);
    ctx.fill();
    ctx.strokeStyle =
      input.stageType === 'ফাইনাল' ? 'rgba(252,211,77,0.58)' : 'rgba(168,85,247,0.44)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left badge
    ctx.fillStyle = input.stageType === 'ফাইনাল' ? '#92400E' : '#581C87';
    roundRectPath(ctx, padX, y, 160, rowH, 16);
    ctx.fill();
    ctx.fillRect(padX + 138, y, 22, rowH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(r.label, padX + 80, y + rowH / 2 - (r.subLabel ? 9 : 0));
    if (r.subLabel) {
      ctx.fillStyle = 'rgba(233, 213, 255, 0.85)';
      ctx.font = `400 12px ${FONT_SANS}`;
      ctx.fillText(r.subLabel, padX + 80, y + rowH / 2 + 12);
    }

    const aWon = r.completed && r.scoreA !== null && r.scoreB !== null && r.scoreA > r.scoreB;
    const bWon = r.completed && r.scoreA !== null && r.scoreB !== null && r.scoreB > r.scoreA;
    const centerX = padX + 160 + (cardW - 160) / 2;

    // Team A
    ctx.textAlign = 'right';
    ctx.fillStyle = aWon ? '#4ADE80' : '#FFFFFF';
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(r.teamA ? r.teamA.captainName : r.fallbackA ?? 'অপেক্ষমাণ', centerX - 92, y + rowH / 2 - (r.teamA ? 8 : 0));
    if (r.teamA) {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.68)';
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillText(r.teamA.playerName, centerX - 92, y + rowH / 2 + 13);
    }

    // Center score or VS
    if (r.completed && r.scoreA !== null && r.scoreB !== null) {
      ctx.fillStyle = '#3B0764';
      roundRectPath(ctx, centerX - 68, y + 14, 136, rowH - 28, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `700 23px ${FONT_MONO}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${r.scoreA} – ${r.scoreB}`, centerX, y + rowH / 2 + 1);
    } else {
      ctx.fillStyle = '#7E22CE';
      roundRectPath(ctx, centerX - 40, y + 17, 80, rowH - 34, 10);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('VS', centerX, y + rowH / 2 + 1);
    }

    // Team B
    ctx.textAlign = 'left';
    ctx.fillStyle = bWon ? '#4ADE80' : '#FFFFFF';
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(r.teamB ? r.teamB.captainName : r.fallbackB ?? 'অপেক্ষমাণ', centerX + 92, y + rowH / 2 - (r.teamB ? 8 : 0));
    if (r.teamB) {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.68)';
      ctx.font = `400 13px ${FONT_SANS}`;
      ctx.fillText(r.teamB.playerName, centerX + 92, y + rowH / 2 + 13);
    }

    y += rowH + rowGap;
  }

  drawPosterFooter(ctx, w, h, settings);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `${input.stageType}-${input.dayLabel.replace(/\s+/g, '-')}.png`,
    title: `${input.stageType} — ${input.dayLabel}`,
  };
}

/** 5. Generate PNG of the full Match Scoreboard */
export async function generateScoreboardPoster(
  settings: TournamentSettings,
  groups: Group[],
  teams: Team[],
  matches: Match[]
): Promise<GeneratedPoster> {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const ordered = [...matches].sort((a, b) => a.matchNumber - b.matchNumber);

  return generateDayMatchesPoster(settings, {
    stageType: 'গ্রুপ ম্যাচ',
    dayLabel: 'সকল ম্যাচের স্কোরবোর্ড',
    dateLabel: `সম্পন্ন ${ordered.filter((m) => m.completed).length}/${ordered.length} ম্যাচ`,
    rows: ordered.map((m) => ({
      label: `Match ${m.matchNumber}`,
      subLabel: groupMap.get(m.groupId)?.name ?? '',
      teamA: teamMap.get(m.teamAId) ?? null,
      teamB: teamMap.get(m.teamBId) ?? null,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      completed: m.completed,
      timeLabel: m.timeLabel,
    })),
  });
}

/** 6. Generate PNG of the Player / Team Leaderboard */
export async function generateLeaderboardPoster(
  settings: TournamentSettings,
  title: string,
  rows: Array<PlayerLeaderboardRow | TeamStanding>
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1200;
  const padX = 56;
  const headerH = 54;
  const rowH = 56;
  const displayRows = rows.slice(0, 16);
  const h = Math.max(660, 250 + headerH + Math.max(1, displayRows.length) * rowH + 145);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(ctx, w, h, settings, title, 'সেরা পারফরমারদের লাইভ তালিকা');

  const cardW = w - padX * 2;
  const y = 250;
  const cardH = headerH + Math.max(1, displayRows.length) * rowH + 16;

  ctx.fillStyle = 'rgba(16, 10, 28, 0.94)';
  roundRectPath(ctx, padX, y, cardW, cardH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cols = {
    rank: padX + 34,
    name: padX + 86,
    group: padX + cardW - 440,
    wl: padX + cardW - 315,
    pf: padX + cardW - 220,
    pd: padX + cardW - 125,
    pts: padX + cardW - 30,
  };

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(196, 181, 253, 0.85)';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText('ক্রম', cols.rank, y + 28);
  ctx.fillText('খেলোয়াড় / দল', cols.name, y + 28);
  ctx.textAlign = 'right';
  ctx.fillText('গ্রুপ', cols.group, y + 28);
  ctx.fillText('জয়/ম্যাচ', cols.wl, y + 28);
  ctx.fillText('স্কোর (PF)', cols.pf, y + 28);
  ctx.fillText('ব্যবধান (PD)', cols.pd, y + 28);
  ctx.fillText('PTS', cols.pts, y + 28);

  ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
  ctx.beginPath();
  ctx.moveTo(padX + 20, y + headerH);
  ctx.lineTo(padX + cardW - 20, y + headerH);
  ctx.stroke();

  displayRows.forEach((row, idx) => {
    const ry = y + headerH + idx * rowH;
    const midY = ry + rowH / 2;
    const isTeam = 'team' in row;

    if (idx < 3 && row.played > 0) {
      ctx.fillStyle =
        idx === 0
          ? 'rgba(251, 191, 36, 0.08)'
          : idx === 1
          ? 'rgba(168, 85, 247, 0.12)'
          : 'rgba(126, 34, 206, 0.08)';
      ctx.fillRect(padX + 4, ry + 1, cardW - 8, rowH - 2);
    }

    if (idx > 0) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.14)';
      ctx.beginPath();
      ctx.moveTo(padX + 24, ry);
      ctx.lineTo(padX + cardW - 24, ry);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillStyle = idx === 0 && row.played > 0 ? '#FCD34D' : '#C4B5FD';
    ctx.fillText(`#${row.rank}`, cols.rank, midY);

    const primary = isTeam ? `${row.team.captainName} ও ${row.team.playerName}` : row.name;
    const secondary = isTeam
      ? 'টিম'
      : `${row.role === 'captain' ? 'ক্যাপ্টেন' : 'প্লেয়ার'} · পার্টনার: ${row.partnerName}`;

    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(primary, cols.name, midY - 8);
    ctx.font = `400 12px ${FONT_SANS}`;
    ctx.fillStyle = 'rgba(216, 180, 254, 0.65)';
    ctx.fillText(secondary, cols.name, midY + 11);

    ctx.textAlign = 'right';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillStyle = '#C4B5FD';
    ctx.fillText(row.groupName, cols.group, midY);

    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillStyle = '#E9D5FF';
    ctx.fillText(`${row.won}/${row.played}`, cols.wl, midY);
    ctx.fillText(String(row.pointsFor), cols.pf, midY);

    ctx.fillStyle = row.pointDiff > 0 ? '#4ADE80' : row.pointDiff < 0 ? '#FB7185' : '#C4B5FD';
    ctx.fillText(row.pointDiff > 0 ? `+${row.pointDiff}` : String(row.pointDiff), cols.pd, midY);

    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(row.matchPoints), cols.pts, midY);
  });

  drawPosterFooter(ctx, w, h, settings);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `badminton-leaderboard-${Date.now()}.png`,
    title,
  };
}

/** 7. Generate PNG of the Semifinals & Final Knockout Bracket */
export async function generateKnockoutPoster(
  settings: TournamentSettings,
  knockout: KnockoutState,
  sf1Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  sf2Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  finalTeams: { a?: Team | null; b?: Team | null },
  champion: Team | null
): Promise<GeneratedPoster> {
  await waitForFontsSafe();

  const w = 1200;
  const h = champion ? 820 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawPosterBackground(
    ctx,
    w,
    h,
    settings,
    'সেমিফাইনাল ও ফাইনাল',
    'নকআউট পর্বের ফলাফল ও ব্র্যাকেট'
  );

  const drawMatchBox = (
    x: number,
    y: number,
    bw: number,
    title: string,
    teamA: Team | null | undefined,
    teamB: Team | null | undefined,
    fallbackA: string,
    fallbackB: string,
    scoreA: number | null,
    scoreB: number | null,
    completed: boolean,
    isFinal = false
  ) => {
    const bh = 162;
    ctx.fillStyle = isFinal ? 'rgba(46, 16, 101, 0.78)' : 'rgba(16, 10, 28, 0.95)';
    roundRectPath(ctx, x, y, bw, bh, 18);
    ctx.fill();
    ctx.strokeStyle = isFinal ? '#FCD34D' : 'rgba(168, 85, 247, 0.48)';
    ctx.lineWidth = isFinal ? 2.2 : 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isFinal ? '#FDE68A' : '#C084FC';
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(title, x + bw / 2, y + 26);

    const drawSide = (
      sy: number,
      team: Team | null | undefined,
      fallback: string,
      score: number | null,
      won: boolean
    ) => {
      ctx.fillStyle = won ? 'rgba(34, 197, 94, 0.16)' : 'rgba(9, 5, 18, 0.85)';
      roundRectPath(ctx, x + 16, sy, bw - 32, 46, 10);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = won ? '#4ADE80' : '#FFFFFF';
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillText(team ? team.captainName : fallback, x + 28, sy + 24);
      if (completed && score !== null) {
        ctx.textAlign = 'right';
        ctx.font = `700 20px ${FONT_MONO}`;
        ctx.fillStyle = won ? '#4ADE80' : '#CBD5E1';
        ctx.fillText(String(score), x + bw - 28, sy + 24);
      }
    };

    const aWon = completed && scoreA !== null && scoreB !== null && scoreA > scoreB;
    const bWon = completed && scoreA !== null && scoreB !== null && scoreB > scoreA;
    drawSide(y + 48, teamA, fallbackA, scoreA, aWon);
    drawSide(y + 102, teamB, fallbackB, scoreB, bWon);
  };

  drawMatchBox(
    70,
    255,
    470,
    'সেমিফাইনাল - ১',
    sf1Teams.a,
    sf1Teams.b,
    sf1Teams.labelA,
    sf1Teams.labelB,
    knockout.sf1.scoreA,
    knockout.sf1.scoreB,
    knockout.sf1.completed
  );
  drawMatchBox(
    70,
    450,
    470,
    'সেমিফাইনাল - ২',
    sf2Teams.a,
    sf2Teams.b,
    sf2Teams.labelA,
    sf2Teams.labelB,
    knockout.sf2.scoreA,
    knockout.sf2.scoreB,
    knockout.sf2.completed
  );

  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(540, 336);
  ctx.lineTo(600, 336);
  ctx.lineTo(600, 531);
  ctx.lineTo(540, 531);
  ctx.moveTo(600, 434);
  ctx.lineTo(660, 434);
  ctx.stroke();

  drawMatchBox(
    660,
    353,
    470,
    'ফাইনাল (GRAND FINAL)',
    finalTeams.a,
    finalTeams.b,
    'সেমিফাইনাল ১ বিজয়ী',
    'সেমিফাইনাল ২ বিজয়ী',
    knockout.final.scoreA,
    knockout.final.scoreB,
    knockout.final.completed,
    true
  );

  if (champion) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    roundRectPath(ctx, 260, 646, 680, 74, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCD34D';
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillText(`চ্যাম্পিয়ন: ${champion.captainName} ও ${champion.playerName}`, w / 2, 683);
  }

  drawPosterFooter(ctx, w, h, settings);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `badminton-knockout-${Date.now()}.png`,
    title: 'সেমিফাইনাল ও ফাইনাল ব্র্যাকেট',
  };
}

function triggerDownloadUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadPointsTablePNG(
  settings: TournamentSettings,
  groupTables: Array<{ group: Group; rows: TeamStanding[] }>
) {
  const poster = await generatePointsTablePoster(settings, groupTables);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadScoreboardPNG(
  settings: TournamentSettings,
  groups: Group[],
  teams: Team[],
  matches: Match[]
) {
  const poster = await generateScoreboardPoster(settings, groups, teams, matches);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadLeaderboardPNG(
  settings: TournamentSettings,
  title: string,
  rows: Array<PlayerLeaderboardRow | TeamStanding>
) {
  const poster = await generateLeaderboardPoster(settings, title, rows);
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}

export async function downloadKnockoutPNG(
  settings: TournamentSettings,
  knockout: KnockoutState,
  sf1Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  sf2Teams: { a?: Team | null; b?: Team | null; labelA: string; labelB: string },
  finalTeams: { a?: Team | null; b?: Team | null },
  champion: Team | null
) {
  const poster = await generateKnockoutPoster(
    settings,
    knockout,
    sf1Teams,
    sf2Teams,
    finalTeams,
    champion
  );
  triggerDownloadUrl(poster.dataUrl, poster.filename);
}
