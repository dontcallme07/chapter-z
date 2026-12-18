import React, { useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Sparkles } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface BalloonItem {
  id: string;
  colorName: string;
  baseColor: string;
  highlightColor: string;
  midColor: string;
  shadowColor: string;
  xPercent: number;
  yPercent: number;
  scale: number;
  floatDur: number;
  floatDelay: number;
  tiltDeg: number;
  isGolden?: boolean;
  popped: boolean;
}

interface PopBurst {
  id: string;
  xPercent: number;
  yPercent: number;
  color: string;
  isGolden: boolean;
  createdAt: number;
}

const BALLOON_PALETTES = {
  red: {
    name: 'Red',
    base: '#E11D48',
    highlight: '#FDA4AF',
    mid: '#BE123C',
    shadow: '#6D0924',
  },
  royalBlue: {
    name: 'Royal Blue',
    base: '#2563EB',
    highlight: '#93C5FD',
    mid: '#1D4ED8',
    shadow: '#1E3A8A',
  },
  yellow: {
    name: 'Yellow',
    base: '#FACC15',
    highlight: '#FEF08A',
    mid: '#EAB308',
    shadow: '#854D0E',
  },
  pink: {
    name: 'Pink',
    base: '#EC4899',
    highlight: '#FBCFE8',
    mid: '#DB2777',
    shadow: '#831843',
  },
  purple: {
    name: 'Purple',
    base: '#9333EA',
    highlight: '#D8B4FE',
    mid: '#7E22CE',
    shadow: '#4C1D95',
  },
  orange: {
    name: 'Orange',
    base: '#F97316',
    highlight: '#FED7AA',
    mid: '#EA580C',
    shadow: '#7C2D12',
  },
  green: {
    name: 'Green',
    base: '#16A34A',
    highlight: '#86EFAC',
    mid: '#15803D',
    shadow: '#14532D',
  },
  gold: {
    name: 'Golden',
    base: '#D4AF37',
    highlight: '#FFF6D1',
    mid: '#B68E28',
    shadow: '#5C440E',
  },
};

function createInitialBalloons(): BalloonItem[] {
  const specs: Array<{
    palette: keyof typeof BALLOON_PALETTES;
    x: number;
    y: number;
    scale: number;
    dur: number;
    delay: number;
    tilt: number;
    isGolden?: boolean;
  }> = [
    { palette: 'red', x: 10, y: 26, scale: 0.96, dur: 5.4, delay: 0.1, tilt: -5 },
    { palette: 'royalBlue', x: 22, y: 48, scale: 1.04, dur: 6.1, delay: 0.8, tilt: 4 },
    { palette: 'yellow', x: 33, y: 22, scale: 0.9, dur: 5.7, delay: 0.4, tilt: -3 },
    { palette: 'pink', x: 43, y: 54, scale: 1.02, dur: 6.4, delay: 1.2, tilt: 5 },
    { palette: 'gold', x: 52, y: 30, scale: 1.22, dur: 5.9, delay: 0.2, tilt: 0, isGolden: true },
    { palette: 'purple', x: 64, y: 50, scale: 0.94, dur: 5.5, delay: 1.5, tilt: -4 },
    { palette: 'orange', x: 74, y: 24, scale: 1.05, dur: 6.2, delay: 0.6, tilt: 3 },
    { palette: 'green', x: 86, y: 46, scale: 0.96, dur: 5.8, delay: 1.1, tilt: -5 },
    { palette: 'pink', x: 16, y: 66, scale: 0.88, dur: 6.0, delay: 0.9, tilt: 4 },
    { palette: 'royalBlue', x: 59, y: 18, scale: 0.86, dur: 5.3, delay: 1.7, tilt: -3 },
    { palette: 'red', x: 80, y: 68, scale: 0.92, dur: 6.3, delay: 0.3, tilt: 5 },
    { palette: 'green', x: 36, y: 68, scale: 0.9, dur: 5.6, delay: 1.4, tilt: -4 },
  ];

  return specs.map((s, idx) => {
    const p = BALLOON_PALETTES[s.palette];
    return {
      id: `balloon-${idx}`,
      colorName: p.name,
      baseColor: p.base,
      highlightColor: p.highlight,
      midColor: p.mid,
      shadowColor: p.shadow,
      xPercent: s.x,
      yPercent: s.y,
      scale: s.scale,
      floatDur: s.dur,
      floatDelay: s.delay,
      tiltDeg: s.tilt,
      isGolden: s.isGolden,
      popped: false,
    };
  });
}

export const BalloonSection: React.FC = () => {
  const [balloons, setBalloons] = useState<BalloonItem[]>(() => createInitialBalloons());
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const [allPoppedCelebrated, setAllPoppedCelebrated] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const remainingCount = useMemo(
    () => balloons.filter((b) => !b.popped).length,
    [balloons]
  );

  const handlePopBalloon = (
    balloon: BalloonItem,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (balloon.popped) return;

    // 1. Mark balloon popped immediately so it cannot be popped twice
    setBalloons((prev) => {
      const next = prev.map((b) => (b.id === balloon.id ? { ...b, popped: true } : b));
      const left = next.filter((b) => !b.popped).length;
      if (left === 0) {
        triggerGrandBalloonFinale();
      }
      return next;
    });

    // 2. Play realistic pop sound
    audioEngine.playBalloonPop(Boolean(balloon.isGolden));

    // 3. Add visual burst particles at balloon location
    const burstId = `${balloon.id}-${Date.now()}`;
    setBursts((prev) => [
      ...prev,
      {
        id: burstId,
        xPercent: balloon.xPercent,
        yPercent: balloon.yPercent,
        color: balloon.baseColor,
        isGolden: Boolean(balloon.isGolden),
        createdAt: Date.now(),
      },
    ]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== burstId));
    }, 850);

    // 4. Fire localized confetti particles from exact click coordinates
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = (rect.left + rect.width / 2) / window.innerWidth;
    const originY = (rect.top + rect.height / 2) / window.innerHeight;

    void confetti({
      particleCount: balloon.isGolden ? 95 : 32,
      spread: balloon.isGolden ? 100 : 62,
      startVelocity: balloon.isGolden ? 36 : 24,
      origin: { x: originX, y: originY },
      colors: balloon.isGolden
        ? ['#C2B280', '#FFF3B0', '#F59E0B', '#FFFFFF']
        : [balloon.baseColor, balloon.highlightColor, '#FFFFFF', '#C2B280'],
      disableForReducedMotion: true,
    });
  };

  const triggerGrandBalloonFinale = () => {
    setAllPoppedCelebrated(true);
    audioEngine.playWinFanfare();
    const colors = ['#C2B280', '#FFFFFF', '#E11D48', '#2563EB', '#FACC15', '#EC4899'];
    void confetti({
      particleCount: 110,
      angle: 60,
      spread: 75,
      origin: { x: 0.1, y: 0.7 },
      colors,
      disableForReducedMotion: true,
    });
    void confetti({
      particleCount: 110,
      angle: 120,
      spread: 75,
      origin: { x: 0.9, y: 0.7 },
      colors,
      disableForReducedMotion: true,
    });
  };

  const handleResetBalloons = () => {
    setBalloons(createInitialBalloons());
    setBursts([]);
    setAllPoppedCelebrated(false);
  };

  return (
    <section
      id="balloons"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#0F1113] via-[#123138]/45 to-[#0F1113] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10">
        {/* Header Row */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
              03 · Birthday Wishes
            </p>
            <h2 className="mt-3 font-serif text-3xl font-normal text-[#FFFFFF] sm:text-5xl text-balance">
              Pop Every Balloon for a Birthday Surprise
            </h2>
            <p className="mt-3 max-w-xl text-sm text-[#E3E8E8]/80">
              Click or tap every floating balloon — including the golden centerpiece — to
              release all twelve wishes into the sky.
            </p>
          </div>

          {/* Remaining Counter & Reset */}
          <div className="flex items-center gap-6 border-t border-white/10 pt-4 md:border-t-0 md:pt-0">
            <div className="text-left md:text-right">
              <div className="text-[11px] tracking-[0.2em] text-[#E3E8E8]/60 uppercase">
                Balloons Remaining
              </div>
              <div className="mt-1 font-serif text-3xl tabular-nums text-[#C2B280]">
                {remainingCount} <span className="text-base text-[#E3E8E8]/45">/ {balloons.length}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetBalloons}
              className="inline-flex h-11 items-center gap-2 border border-white/20 bg-white/5 px-4 text-xs font-medium tracking-[0.16em] text-[#E3E8E8] uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Interactive Helium Balloon Arena */}
        <div
          ref={stageRef}
          className="relative mt-10 h-[470px] w-full overflow-hidden rounded-3xl border border-white/12 bg-[radial-gradient(ellipse_at_top,_rgba(58,90,96,0.32),_rgba(15,17,19,0.92))] shadow-2xl sm:mt-12 sm:h-[600px]"
        >
          {/* Ambient Subtle Starfield */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'radial-gradient(1px 1px at 18% 22%, rgba(255,255,255,0.55) 100%, transparent), radial-gradient(1.5px 1.5px at 42% 38%, rgba(194,178,128,0.6) 100%, transparent), radial-gradient(1px 1px at 78% 18%, rgba(255,255,255,0.45) 100%, transparent), radial-gradient(1.5px 1.5px at 88% 64%, rgba(194,178,128,0.5) 100%, transparent)',
            }}
          />

          {/* Interactive Balloons */}
          {balloons.map((b) => {
            if (b.popped) return null;
            const gradId = `grad-${b.id}`;
            const sheenId = `sheen-${b.id}`;

            return (
              <button
                key={b.id}
                type="button"
                onClick={(e) => handlePopBalloon(b, e)}
                aria-label={`Pop ${b.colorName} balloon`}
                style={
                  {
                    left: `${b.xPercent}%`,
                    top: `${b.yPercent}%`,
                    transform: `translate(-50%, -50%) scale(${b.scale}) rotate(${b.tiltDeg}deg)`,
                    '--float-dur': `${b.floatDur}s`,
                    '--float-delay': `${b.floatDelay}s`,
                  } as React.CSSProperties
                }
                className="animate-float-slow group absolute z-10 min-h-[72px] min-w-[56px] cursor-pointer select-none touch-manipulation p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2B280]"
              >
                <div className="relative transition-transform duration-150 group-hover:scale-110 group-active:scale-95">
                  {b.isGolden && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-4 rounded-full bg-[#C2B280]/25 blur-xl"
                    />
                  )}
                  <svg
                    viewBox="0 0 96 172"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-auto w-[62px] drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)] sm:w-[96px]"
                  >
                    <defs>
                      <radialGradient id={gradId} cx="34%" cy="28%" r="68%">
                        <stop offset="0%" stopColor={b.highlightColor} />
                        <stop offset="28%" stopColor={b.baseColor} />
                        <stop offset="76%" stopColor={b.midColor} />
                        <stop offset="100%" stopColor={b.shadowColor} />
                      </radialGradient>
                      <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Flowing Ribbon String */}
                    <path
                      d="M48 112 C42 126, 55 138, 46 152 C41 160, 49 166, 47 172"
                      stroke={b.isGolden ? '#E5D399' : 'rgba(227,232,232,0.6)'}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Tied Balloon Neck & Knot */}
                    <path
                      d="M43 105 L53 105 L49.5 111.5 L46.5 111.5 Z"
                      fill={b.midColor}
                    />
                    <ellipse cx="48" cy="112" rx="4.2" ry="2.2" fill={b.shadowColor} />

                    {/* 3D Latex Balloon Envelope */}
                    <path
                      d="M48 8 C22 8, 8 28, 8 53 C8 77, 29 98, 48 106 C67 98, 88 77, 88 53 C88 28, 74 8, 48 8 Z"
                      fill={`url(#${gradId})`}
                    />

                    {/* Subtle Latex Wrinkle Curves near Neck */}
                    <path
                      d="M40 94 C43 99, 45 102, 46 105"
                      stroke="rgba(0,0,0,0.22)"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M56 94 C53 99, 51 102, 50 105"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                    />

                    {/* Glossy Specular Highlight */}
                    <ellipse
                      cx="30"
                      cy="34"
                      rx="9.5"
                      ry="18"
                      transform="rotate(-22 30 34)"
                      fill={`url(#${sheenId})`}
                    />
                    <circle cx="23" cy="54" r="2.8" fill="rgba(255,255,255,0.45)" />

                    {/* Rim Back-Reflection */}
                    <path
                      d="M78 44 C80 58, 74 75, 62 88"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </button>
            );
          })}

          {/* Pop Burst Ring Animations */}
          {bursts.map((burst) => (
            <div
              key={burst.id}
              aria-hidden="true"
              style={{
                left: `${burst.xPercent}%`,
                top: `${burst.yPercent}%`,
              }}
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
            >
              <span
                className="block h-28 w-28 animate-ping rounded-full border-2"
                style={{ borderColor: burst.isGolden ? '#C2B280' : burst.color }}
              />
            </div>
          ))}

          {/* All Balloons Popped Celebration Overlay */}
          {allPoppedCelebrated && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0F1113]/80 p-8 text-center backdrop-blur-sm animate-fade-in-up">
              <Sparkles className="h-9 w-9 text-[#C2B280]" />
              <p className="mt-4 text-xs font-medium tracking-[0.26em] text-[#C2B280] uppercase">
                All 12 Balloons Popped
              </p>
              <h3 className="mt-3 max-w-xl font-serif text-3xl text-white sm:text-5xl text-balance">
                Every birthday wish is yours today, Zunairah!
              </h3>
              <p className="mt-4 max-w-md text-sm text-[#E3E8E8]/80">
                May your year ahead be filled with brightness, laughter, and everything you
                hope for.
              </p>
              <button
                type="button"
                onClick={handleResetBalloons}
                className="mt-8 inline-flex items-center gap-2.5 border border-[#C2B280] bg-[#C2B280]/15 px-7 py-3.5 text-xs font-semibold tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#C2B280] hover:text-[#0F1113]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Release Balloons Again</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
