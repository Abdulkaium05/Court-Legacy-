import React, { useEffect, useRef, useState } from 'react';

interface IntroSplashProps {
  brandName?: string;
  onComplete: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  alpha: number;
}

const TOTAL_MS = 3500;
const FADE_START_MS = 2900;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const IntroSplash: React.FC<IntroSplashProps> = ({
  brandName = 'Court Legacy',
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const [exiting, setExiting] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const finishNow = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    finishTimerRef.current = window.setTimeout(onComplete, 480);
  };

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setElapsed(2500);
      const timer = window.setTimeout(() => {
        finishNow();
      }, 650);
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const smokes: SmokePuff[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let lastStateTick = 0;
    let lastAngle = Math.PI / 2;

    const spawnSparks = (x: number, y: number, count: number, dirX: number, dirY: number) => {
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 1.4;
        const speed = 50 + Math.random() * 190;
        const cos = Math.cos(spread);
        const sin = Math.sin(spread);
        sparks.push({
          x,
          y,
          vx: (dirX * cos - dirY * sin) * speed + (Math.random() - 0.5) * 35,
          vy: (dirX * sin + dirY * cos) * speed + (Math.random() - 0.5) * 35,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.55,
          size: 1.2 + Math.random() * 2.4,
          hue: 268 + Math.random() * 28,
        });
      }
    };

    const spawnSmoke = (x: number, y: number, count: number, baseR: number) => {
      for (let i = 0; i < count; i++) {
        smokes.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28 - 10,
          r: baseR * (0.09 + Math.random() * 0.14),
          life: 0,
          maxLife: 0.55 + Math.random() * 0.65,
          alpha: 0.14 + Math.random() * 0.18,
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const ms = now - startTime;

      if (now - lastStateTick > 24) {
        setElapsed(ms);
        lastStateTick = now;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w * 0.38, h * 0.34, 195);
      const floorY = cy + radius + 4;

      // Deep night obsidian base
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#04010A';
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric violet ambient wash behind ring
      const ambientProgress = clamp01(ms / 1300);
      const bgGlow = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 2.1);
      bgGlow.addColorStop(0, `rgba(126, 34, 206, ${0.18 * ambientProgress})`);
      bgGlow.addColorStop(0.55, `rgba(88, 28, 135, ${0.09 * ambientProgress})`);
      bgGlow.addColorStop(1, 'rgba(4, 1, 10, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, w, h);

      // Additive glow layer for laser flares, energy ring, smoke & sparks
      ctx.globalCompositeOperation = 'lighter';

      // Diagonal energy streaks near the final emblem reveal
      const streakP = clamp01((ms - 1850) / 850);
      if (streakP > 0) {
        const sAlpha = Math.sin(streakP * Math.PI) * 0.32 + 0.12 * clamp01((ms - 2100) / 400);
        ctx.save();
        ctx.strokeStyle = `rgba(168, 85, 247, ${sAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + radius * 0.55, cy - radius * 0.55);
        ctx.lineTo(cx + radius * 1.45, cy - radius * 1.35);
        ctx.moveTo(cx + radius * 0.72, cy - radius * 0.42);
        ctx.lineTo(cx + radius * 1.35, cy - radius * 1.0);
        ctx.moveTo(cx - radius * 0.58, cy + radius * 0.58);
        ctx.lineTo(cx - radius * 1.32, cy + radius * 1.24);
        ctx.stroke();
        ctx.restore();
      }

      // 1) Bottom Horizon Laser Flare (starts immediately!)
      const flareIn = easeOutCubic(clamp01(ms / 380));
      const flareWidth = Math.min(w * 0.92, radius * 3.8) * (0.28 + 0.72 * flareIn);
      const flareStrength = 0.75 + 0.25 * Math.sin(ms * 0.015);

      const hGrad = ctx.createLinearGradient(cx - flareWidth / 2, floorY, cx + flareWidth / 2, floorY);
      hGrad.addColorStop(0, 'rgba(124, 58, 237, 0)');
      hGrad.addColorStop(0.28, `rgba(147, 51, 234, ${0.42 * flareIn})`);
      hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * flareIn * flareStrength})`);
      hGrad.addColorStop(0.72, `rgba(147, 51, 234, ${0.42 * flareIn})`);
      hGrad.addColorStop(1, 'rgba(124, 58, 237, 0)');

      ctx.fillStyle = hGrad;
      ctx.fillRect(cx - flareWidth / 2, floorY - 2, flareWidth, 4);

      // Soft floor reflection glow beneath horizon line
      const floorBloom = ctx.createRadialGradient(cx, floorY + 2, 4, cx, floorY + 2, radius * 1.05);
      floorBloom.addColorStop(0, `rgba(216, 180, 254, ${0.65 * flareIn})`);
      floorBloom.addColorStop(0.22, `rgba(168, 85, 247, ${0.4 * flareIn})`);
      floorBloom.addColorStop(0.55, `rgba(107, 33, 168, ${0.18 * flareIn})`);
      floorBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.translate(cx, floorY + 6);
      ctx.scale(1.6, 0.32);
      ctx.translate(-cx, -(floorY + 6));
      ctx.fillStyle = floorBloom;
      ctx.beginPath();
      ctx.arc(cx, floorY + 6, radius * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2) Counter-clockwise blazing purple portal ring sweep
      const ringProgress = easeOutCubic(clamp01((ms - 220) / 1150));
      const startAngle = Math.PI / 2; // bottom
      const sweep = Math.PI * 2 * ringProgress;
      const headAngle = startAngle - sweep;

      if (ringProgress > 0.01) {
        const hx = cx + Math.cos(headAngle) * radius;
        const hy = cy + Math.sin(headAngle) * radius;

        // Tangent direction counter-clockwise
        const tx = Math.sin(headAngle);
        const ty = -Math.cos(headAngle);

        if (ringProgress < 0.995) {
          spawnSparks(hx, hy, 4, -tx, -ty);
          spawnSmoke(hx, hy, 2, radius);
        } else if (Math.random() < 0.35 && ms < 2900) {
          const randA = Math.random() * Math.PI * 2;
          spawnSparks(
            cx + Math.cos(randA) * radius,
            cy + Math.sin(randA) * radius,
            1,
            Math.sin(randA) * 0.6,
            -Math.cos(randA) * 0.6
          );
          if (Math.random() < 0.5) {
            spawnSmoke(cx + Math.cos(randA) * radius, cy + Math.sin(randA) * radius, 1, radius * 0.85);
          }
        }
        lastAngle = headAngle;

        // Outer hazy smoke halo ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = `rgba(126, 34, 206, ${0.38 + 0.14 * Math.sin(ms * 0.008)})`;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Mid vivid purple energy ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
        ctx.lineWidth = 7;
        ctx.stroke();

        // Sharp white-violet core ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, headAngle, true);
        ctx.strokeStyle = 'rgba(243, 232, 255, 0.95)';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Moving bright spark head while drawing
        if (ringProgress < 0.99) {
          const headGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 34);
          headGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
          headGlow.addColorStop(0.25, 'rgba(216, 180, 254, 0.9)');
          headGlow.addColorStop(0.6, 'rgba(147, 51, 234, 0.4)');
          headGlow.addColorStop(1, 'rgba(147, 51, 234, 0)');
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(hx, hy, 34, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3) Burst shockwave when the ring closes (~1.35s)
      const closePulse = clamp01((ms - 1340) / 520);
      if (closePulse > 0 && closePulse < 1) {
        const pr = radius + closePulse * 54;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(216, 180, 254, ${(1 - closePulse) * 0.65})`;
        ctx.lineWidth = 3 * (1 - closePulse) + 0.5;
        ctx.stroke();
      }

      // Inner dark obsidian portal disk (keeps emblem crisp over smoke)
      if (ringProgress > 0.35) {
        ctx.globalCompositeOperation = 'source-over';
        const innerFade = clamp01((ringProgress - 0.35) / 0.65);
        ctx.fillStyle = `rgba(6, 2, 14, ${0.88 * innerFade})`;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(10, radius - 4), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      }

      // Update & draw swirling purple smoke puffs
      for (let i = smokes.length - 1; i >= 0; i--) {
        const p = smokes[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          smokes.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 18 * dt;
        const lifeT = 1 - p.life / p.maxLife;
        const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(168, 85, 247, ${p.alpha * lifeT})`);
        g.addColorStop(0.6, `rgba(107, 33, 168, ${p.alpha * 0.55 * lifeT})`);
        g.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw flying neon sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy *= 0.96;
        const lifeT = 1 - s.life / s.maxLife;
        ctx.fillStyle = `hsla(${s.hue}, 95%, ${65 + lifeT * 30}%, ${lifeT})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * lifeT, 0, Math.PI * 2);
        ctx.fill();
      }

      // Keep lastAngle referenced subtly as ring highlight flash
      if (ringProgress > 0.98 && ms < 1750) {
        const fx = cx + Math.cos(lastAngle) * radius;
        const fy = cy + Math.sin(lastAngle) * radius;
        const flashT = 1 - clamp01((ms - 1350) / 400);
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 42);
        fg.addColorStop(0, `rgba(255, 255, 255, ${flashT})`);
        fg.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 42, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ms >= FADE_START_MS && !doneRef.current) {
        doneRef.current = true;
        setExiting(true);
      }

      if (ms >= TOTAL_MS) {
        onComplete();
        return;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [onComplete]);

  // Split "Court Legacy" cleanly into 2 stacked lines like the emblem
  const words = brandName.trim().split(/\s+/);
  const topLine = words[0] || 'Court';
  const bottomLine = words.slice(1).join(' ') || 'Legacy';

  // Emblem layer reveal timings
  const shuttleP = easeOutCubic(clamp01((elapsed - 1180) / 560));
  const trailP = clamp01((elapsed - 1150) / 520);
  const trophyP = easeOutBack(clamp01((elapsed - 1560) / 460));
  const titleTopP = easeOutCubic(clamp01((elapsed - 1720) / 420));
  const titleBotP = easeOutCubic(clamp01((elapsed - 1860) / 440));
  const sheenP = clamp01((elapsed - 2200) / 550);

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#04010A] transition-all duration-500 ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      onClick={() => {
        if (elapsed > 600) finishNow();
      }}
      role="presentation"
      aria-label={`${brandName} Intro Animation`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Crisp Vector Emblem centered inside the glowing portal ring */}
      <div
        className="relative z-10 flex flex-col items-center justify-center pointer-events-none select-none"
        style={{
          width: 'min(76vw, 68vh, 390px)',
          height: 'min(76vw, 68vh, 390px)',
        }}
      >
        {/* Curved Speed Arcs + Shuttlecock + Trophy SVG */}
        <svg
          viewBox="0 0 320 205"
          className="w-[82%] -mb-2 overflow-visible"
          style={{ filter: 'drop-shadow(0 0 18px rgba(168,85,247,0.45))' }}
        >
          {/* Neon Purple Speed Trails */}
          <g style={{ opacity: trailP }}>
            <path
              d="M 48 168 C 58 102, 128 52, 206 58"
              fill="none"
              stroke="url(#clTrailGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="240"
              strokeDashoffset={240 * (1 - trailP)}
            />
            <path
              d="M 68 170 C 78 118, 128 80, 184 82"
              fill="none"
              stroke="#9333EA"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.82"
              strokeDasharray="190"
              strokeDashoffset={190 * (1 - trailP)}
            />
            {/* Horizontal speed line */}
            <line
              x1="66"
              y1="176"
              x2="262"
              y2="176"
              stroke="url(#clLineGrad)"
              strokeWidth="2.5"
              opacity={clamp01((elapsed - 1500) / 360)}
            />
          </g>

          {/* Iconic Shuttlecock gliding smoothly in */}
          <g
            style={{
              opacity: shuttleP,
              transform: `translate(${(1 - shuttleP) * 72}px, ${(1 - shuttleP) * -44}px) scale(${
                0.8 + 0.2 * shuttleP
              })`,
              transformOrigin: '165px 100px',
            }}
          >
            {/* Feathers fan (5 sharp crisp blades) */}
            <g transform="translate(158, 102) rotate(-42)">
              <path d="M -22 -14 L -38 -78 L -18 -84 L -10 -14 Z" fill="#F5F3FF" />
              <path d="M -10 -14 L -16 -92 L 0 -95 L 2 -14 Z" fill="#FFFFFF" />
              <path d="M 2 -14 L 4 -95 L 20 -92 L 12 -14 Z" fill="#EDE9FE" />
              <path d="M 12 -14 L 22 -84 L 40 -76 L 22 -14 Z" fill="#DDD6FE" />
              <path d="M 20 -14 L 40 -68 L 54 -56 L 26 -10 Z" fill="#C4B5FD" />

              {/* Cross-weaving feather thread lines */}
              <path
                d="M -28 -36 Q 8 -46 38 -32"
                fill="none"
                stroke="#0B0418"
                strokeWidth="3.5"
              />
              <path
                d="M -32 -56 Q 8 -68 44 -50"
                fill="none"
                stroke="#0B0418"
                strokeWidth="3.2"
              />

              {/* Dark collar + vibrant purple band */}
              <rect x="-24" y="-14" width="50" height="10" rx="3" fill="#0B0418" />
              <rect x="-22" y="-4" width="46" height="9" rx="3" fill="#A855F7" />
              <rect x="-22" y="5" width="46" height="5" rx="2" fill="#0B0418" />

              {/* Cork nose */}
              <path
                d="M -22 10 L 24 10 C 26 28, 14 40, 1 40 C -12 40, -24 28, -22 10 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 4 10 L 24 10 C 26 28, 14 40, 1 40 C 10 34, 12 24, 4 10 Z"
                fill="#DDD6FE"
              />
            </g>
          </g>

          {/* Neon Purple Trophy Cup Emblem */}
          <g transform="translate(222, 120)">
            <g
              style={{
                opacity: clamp01((elapsed - 1560) / 260),
                transform: `scale(${Math.max(0.2, trophyP)})`,
                transformBox: 'fill-box',
                transformOrigin: 'center bottom',
              }}
            >
              {/* Cup Handles */}
              <path
                d="M -18 8 C -30 8, -32 24, -15 26"
                fill="none"
                stroke="#B855F7"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 18 8 C 30 8, 32 24, 15 26"
                fill="none"
                stroke="#B855F7"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Cup Body */}
              <path
                d="M -18 2 L 18 2 L 14 26 C 12 36, 4 40, 0 40 C -4 40, -12 36, -14 26 Z"
                fill="url(#clTrophyGrad)"
              />
              {/* Dark Star inside Trophy */}
              <polygon
                points="0,11 2.8,17.2 9.5,17.8 4.4,22.2 6,28.8 0,25.2 -6,28.8 -4.4,22.2 -9.5,17.8 -2.8,17.2"
                fill="#07020F"
              />
              {/* Stem & Base */}
              <rect x="-4" y="39" width="8" height="10" fill="#A855F7" />
              <rect x="-12" y="48" width="24" height="5" rx="2" fill="#C084FC" />
            </g>
          </g>

          <defs>
            <linearGradient id="clTrailGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#581C87" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#9333EA" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#D8B4FE" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="clLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7E22CE" stopOpacity="0" />
              <stop offset="50%" stopColor="#C084FC" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#7E22CE" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="clTrophyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="35%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#7E22CE" />
            </linearGradient>
          </defs>
        </svg>

        {/* Bold Italic Stacked "Court Legacy" Wordmark */}
        <div className="relative text-center leading-[0.86] -mt-2">
          <div
            className="font-black italic tracking-tight text-white"
            style={{
              fontSize: 'clamp(2.1rem, 8.2vw, 3.35rem)',
              opacity: titleTopP,
              transform: `translateY(${(1 - titleTopP) * 16}px)`,
              textShadow: '0 0 24px rgba(192,132,252,0.5)',
            }}
          >
            {topLine}
          </div>
          <div
            className="font-black italic tracking-tight"
            style={{
              fontSize: 'clamp(2.25rem, 9vw, 3.6rem)',
              opacity: titleBotP,
              transform: `translateY(${(1 - titleBotP) * 18}px)`,
              background: 'linear-gradient(180deg, #E9D5FF 0%, #C04BFF 48%, #7E22CE 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 20px rgba(168,85,247,0.75))',
            }}
          >
            {bottomLine}
          </div>

          {/* Subtle shimmer sweep */}
          {sheenP > 0 && sheenP < 1 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.42) 50%, transparent 65%)',
                transform: `translateX(${(sheenP * 2 - 1) * 110}%)`,
                mixBlendMode: 'overlay',
              }}
            />
          )}
        </div>
      </div>

      {/* Discreet Skip Control */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishNow();
        }}
        className="absolute top-5 right-5 z-20 rounded-full border border-purple-400/35 bg-[#120A21]/75 hover:bg-purple-800/60 px-4 py-1.5 text-xs font-medium text-purple-100 backdrop-blur-sm cursor-pointer transition-colors"
      >
        স্কিপ
      </button>
    </div>
  );
};
