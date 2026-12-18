import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, ArrowLeft, Sparkles } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface LuckySpinSectionProps {
  onReturnToMenu: () => void;
  onGameFinished: () => void;
  onGameStarted: () => void;
}

const SEGMENTS = [
  {
    label: 'Makeup Kit',
    shortLines: ['Makeup', 'Kit'],
    color: '#123138',
    textColor: '#FFFFFF',
  },
  {
    label: 'Biryani',
    shortLines: ['Biryani'],
    color: '#C2B280',
    textColor: '#0F1113',
  },
  {
    label: '4th Semester Complete – College Pick & Drop',
    shortLines: ['4th Sem Complete', 'Pick & Drop'],
    color: '#1F4249',
    textColor: '#E3E8E8',
  },
  {
    label: 'Bangles',
    shortLines: ['Bangles'],
    color: '#2A4E55',
    textColor: '#FFFFFF',
  },
  {
    label: 'A Surprise Gift',
    shortLines: ['A Surprise', 'Gift'],
    color: '#17292E',
    textColor: '#E3E8E8',
  },
];

const SEGMENT_COUNT = SEGMENTS.length;
const SEG_ANGLE = (Math.PI * 2) / SEGMENT_COUNT;

export const LuckySpinSection: React.FC<LuckySpinSectionProps> = ({ onReturnToMenu, onGameFinished, onGameStarted }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonReward, setWonReward] = useState<string | null>(null);
  const spinningLockRef = useRef(false);

  const animRef = useRef({
    angle: -Math.PI / 2 - SEG_ANGLE * 0.5, // Initial rest pointing at Segment 0
    pointerBounce: 0,
    rafId: 0,
  });

  const drawWheel = useCallback((angle: number, pointerBounce: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.42;

    ctx.clearRect(0, 0, size, size);

    // Outer metallic gold halo ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 16, 0, Math.PI * 2);
    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#E7D8A7');
    rimGrad.addColorStop(0.5, '#C2B280');
    rimGrad.addColorStop(1, '#7D6D44');
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.restore();

    // Inner dark bezel
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    ctx.fillStyle = '#0F1113';
    ctx.fill();

    // Draw 5 equal segments
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const start = angle + i * SEG_ANGLE;
      const end = start + SEG_ANGLE;
      const seg = SEGMENTS[i];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();

      // Thin gold divider line
      ctx.strokeStyle = 'rgba(194, 178, 128, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Segment text rotated radially
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + SEG_ANGLE / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = seg.textColor;
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';

      const lines = seg.shortLines;
      if (lines.length === 1) {
        ctx.fillText(lines[0], radius - 26, 5);
      } else {
        ctx.fillText(lines[0], radius - 24, -4);
        ctx.fillText(lines[1], radius - 24, 16);
      }
      ctx.restore();
    }

    // Golden divider pegs around outer rim
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const pegAngle = angle + i * SEG_ANGLE;
      const px = cx + Math.cos(pegAngle) * (radius + 9);
      const py = cy + Math.sin(pegAngle) * (radius + 9);
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#7D6D44';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Center Hub Cap
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#0F1113';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#C2B280';
    ctx.stroke();

    ctx.fillStyle = '#C2B280';
    ctx.font = '600 16px "Playfair Display", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Z', cx, cy + 1);

    // Top Pointer (12 o'clock) with spring deflection
    ctx.save();
    ctx.translate(cx, cy - radius - 14);
    ctx.rotate(pointerBounce);
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-14, -8);
    ctx.lineTo(14, -8);
    ctx.closePath();
    ctx.fillStyle = '#C2B280';
    ctx.fill();
    ctx.strokeStyle = '#0F1113';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }, []);

  useEffect(() => {
    drawWheel(animRef.current.angle, 0);
    return () => {
      if (animRef.current.rafId) {
        cancelAnimationFrame(animRef.current.rafId);
      }
    };
  }, [drawWheel]);

  const handleSpin = () => {
    if (isSpinning || spinningLockRef.current) return;
    spinningLockRef.current = true;
    onGameStarted();
    setIsSpinning(true);
    setWonReward(null);

    // SPECIAL OUTCOME RULE: Always stop ONLY on Reward 1 (Makeup Kit, idx 0) or Reward 2 (Biryani, idx 1)
    const winningIdx = Math.random() < 0.5 ? 0 : 1;
    const winningReward = SEGMENTS[winningIdx].label;

    // Small random angle offset inside the winning wedge so it never lands near a border
    const safeOffset = (Math.random() - 0.5) * SEG_ANGLE * 0.48;

    const startAngle = animRef.current.angle;
    const tau = Math.PI * 2;
    // Target modulo so that top pointer (-PI/2) aligns with winningIdx center + safeOffset
    const desiredMod =
      (((-Math.PI / 2 - (winningIdx + 0.5) * SEG_ANGLE - safeOffset) % tau) + tau) % tau;
    const currentMod = ((startAngle % tau) + tau) % tau;
    const deltaMod = ((desiredMod - currentMod) + tau) % tau;
    const totalRotation = 7 * tau + deltaMod;
    const endAngle = startAngle + totalRotation;

    const durationMs = 5400;
    const startTime = performance.now();
    let lastPegIndex = Math.floor((startAngle + Math.PI / 2) / SEG_ANGLE);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);

      // Quartic ease-out for realistic smooth deceleration
      const eased = 1 - Math.pow(1 - t, 4);
      const currentAngle = startAngle + totalRotation * eased;
      animRef.current.angle = currentAngle;

      // Detect peg passing the top pointer (-PI/2)
      const currentPegIndex = Math.floor((currentAngle + Math.PI / 2) / SEG_ANGLE);
      if (currentPegIndex !== lastPegIndex) {
        lastPegIndex = currentPegIndex;
        audioEngine.playTick();
        animRef.current.pointerBounce = -0.32;
      }

      animRef.current.pointerBounce *= 0.82;
      drawWheel(currentAngle, animRef.current.pointerBounce);

      if (t < 1) {
        animRef.current.rafId = requestAnimationFrame(step);
      } else {
        animRef.current.angle = endAngle;
        animRef.current.pointerBounce = 0;
        drawWheel(endAngle, 0);
        setIsSpinning(false);
        spinningLockRef.current = false;
        animRef.current.rafId = 0;
        setWonReward(winningReward);
        onGameFinished();
        audioEngine.playWinFanfare();
        void confetti({
          particleCount: 95,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#C2B280', '#FFFFFF', '#123138', '#FACC15'],
          disableForReducedMotion: true,
        });
      }
    };

    animRef.current.rafId = requestAnimationFrame(step);
  };

  const resetWheel = () => {
    if (spinningLockRef.current) return;
    if (animRef.current.rafId) {
      cancelAnimationFrame(animRef.current.rafId);
      animRef.current.rafId = 0;
    }
    animRef.current.angle = -Math.PI / 2 - SEG_ANGLE * 0.5;
    animRef.current.pointerBounce = 0;
    setWonReward(null);
    setIsSpinning(false);
    drawWheel(animRef.current.angle, 0);
  };

  return (
    <section
      id="lucky-spin"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#0F1113] via-[#123138]/35 to-[#0F1113] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1160px] px-6 sm:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
              06 · Game 02
            </p>
            <h2 className="mt-2 font-serif text-3xl text-white sm:text-5xl">
              Lucky Spin
            </h2>
          </div>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex h-10 items-center gap-2 self-start border border-white/20 px-4 text-xs font-medium tracking-[0.16em] text-[#E3E8E8] uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>BACK TO MENU</span>
          </button>
        </div>

        <div className="mt-10 grid items-center gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-12">
          {/* Wheel Canvas */}
          <div className="flex justify-center lg:col-span-7">
            <canvas
              ref={canvasRef}
              width={480}
              height={480}
              className="h-auto w-full max-w-[310px] select-none drop-shadow-[0_24px_50px_rgba(0,0,0,0.65)] sm:max-w-[440px]"
            />
          </div>

          {/* Rewards & Controls */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/12 bg-[#0F1113]/85 p-6 sm:p-8">
              <p className="text-xs font-medium tracking-[0.2em] text-[#C2B280] uppercase">
                Five Birthday Rewards
              </p>
              <ol className="mt-4 space-y-2.5 text-sm text-[#E3E8E8]/85">
                {SEGMENTS.map((seg, i) => (
                  <li
                    key={seg.label}
                    className={`flex items-baseline gap-3 border-b border-white/5 pb-2 ${
                      wonReward === seg.label ? 'font-semibold text-[#C2B280]' : ''
                    }`}
                  >
                    <span className="font-mono text-xs tabular-nums text-[#C2B280]/75">
                      0{i + 1}
                    </span>
                    <span>{seg.label}</span>
                  </li>
                ))}
              </ol>

              {wonReward && (
                <div className="mt-6 rounded-xl border border-[#C2B280]/55 bg-[#123138]/65 p-5 animate-fade-in-up">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#C2B280] uppercase">
                    <Sparkles className="h-4 w-4" />
                    <span>Congratulations, Zunairah!</span>
                  </div>
                  <p className="mt-2 font-serif text-2xl text-white">{wonReward}</p>
                </div>
              )}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {!wonReward ? (
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={handleSpin}
                    className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center border border-[#C2B280] bg-[#C2B280] px-7 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase transition-colors hover:bg-[#d8c896] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSpinning ? 'SPINNING...' : 'SPIN'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={handleSpin}
                      className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center border border-[#C2B280] bg-[#C2B280] px-7 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase transition-colors hover:bg-[#d8c896] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      SPIN
                    </button>
                    <button
                      type="button"
                      onClick={resetWheel}
                      className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-2 border border-[#C2B280] px-7 text-xs font-semibold tracking-[0.22em] text-[#C2B280] uppercase transition-colors hover:bg-[#C2B280] hover:text-[#0F1113]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>PLAY AGAIN</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="inline-flex min-h-[48px] touch-manipulation items-center justify-center border border-white/25 px-5 text-xs font-medium tracking-[0.18em] text-white uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280]"
                >
                  BACK TO MENU
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
