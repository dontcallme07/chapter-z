import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Pause, Play, RotateCcw, ArrowLeft } from 'lucide-react';
import { MEDIA_CONFIG } from '../config/mediaConfig';
import { loadTransparentAvocadoCanvas } from '../utils/avocadoImageProcessor';
import { audioEngine } from '../utils/audioEngine';

type RunnerPhase = 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

interface Obstacle {
  x: number;
  width: number;
  height: number;
  type: 'rock' | 'hurdle' | 'double';
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
}

interface AvocadoRunnerSectionProps {
  activationToken: number;
  onReturnToMenu: () => void;
  onGameFinished: () => void;
  onGameStarted: () => void;
}

const GAME_DURATION_SEC = 120;
const LOGICAL_H = 420;
const GROUND_Y = 342;

export const AvocadoRunnerSection: React.FC<AvocadoRunnerSectionProps> = ({
  activationToken,
  onReturnToMenu,
  onGameFinished,
  onGameStarted,
}) => {
  const [phase, setPhase] = useState<RunnerPhase>('READY');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [avocadoReady, setAvocadoReady] = useState(false);
  const [avocadoPreviewUrl, setAvocadoPreviewUrl] = useState<string | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const avocadoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<RunnerPhase>('READY');
  const logicalWidthRef = useRef<number>(960);

  const gameRef = useRef({
    elapsed: 0,
    distance: 0,
    playerY: 0,
    playerVy: 0,
    isJumping: false,
    runCycle: 0,
    obstacles: [] as Obstacle[],
    nextSpawnTimer: 1.6,
    particles: [] as DustParticle[],
    lastFrameMs: 0,
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Adapt canvas logical width cleanly to mobile (360px+) through desktop (1920px)
  useEffect(() => {
    const wrap = stageWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const syncDimensions = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const aspect = rect.width / rect.height;
      const adaptedWidth = Math.max(460, Math.min(980, Math.round(LOGICAL_H * aspect)));
      logicalWidthRef.current = adaptedWidth;
      canvas.width = adaptedWidth;
      canvas.height = LOGICAL_H;
    };

    syncDimensions();
    const ro = new ResizeObserver(syncDimensions);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Load exact uploaded avocado character with outer-black background removed
  useEffect(() => {
    let active = true;
    loadTransparentAvocadoCanvas(MEDIA_CONFIG.avocadoCharacter)
      .then((processed) => {
        if (!active) return;
        avocadoCanvasRef.current = processed;
        setAvocadoPreviewUrl(processed.toDataURL('image/png'));
        setAvocadoReady(true);
      })
      .catch(() => {
        if (!active) return;
        setAvocadoPreviewUrl(MEDIA_CONFIG.avocadoCharacter);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset to READY disclaimer screen when navigated from Games Menu
  useEffect(() => {
    if (activationToken > 0) {
      resetGameState('READY');
    }
  }, [activationToken]);

  useEffect(() => {
    if (phase === 'GAME_OVER' || phase === 'VICTORY') {
      onGameFinished();
    }
  }, [phase, onGameFinished]);

  const spawnDust = (x: number, y: number, count: number) => {
    for (let i = 0; i < count; i++) {
      gameRef.current.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - Math.random() * 6,
        vx: -70 - Math.random() * 90,
        vy: -25 - Math.random() * 55,
        alpha: 0.75,
        size: 3 + Math.random() * 3.5,
      });
    }
  };

  const resetGameState = (targetPhase: RunnerPhase) => {
    if (targetPhase === 'PLAYING') {
      onGameStarted();
    }
    gameRef.current = {
      elapsed: 0,
      distance: 0,
      playerY: 0,
      playerVy: 0,
      isJumping: false,
      runCycle: 0,
      obstacles: [],
      nextSpawnTimer: 1.75,
      particles: [],
      lastFrameMs: performance.now(),
    };
    setElapsedSec(0);
    phaseRef.current = targetPhase;
    setPhase(targetPhase);
  };

  const getPlayerX = () => Math.min(160, Math.round(logicalWidthRef.current * 0.18));

  const triggerJump = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    const g = gameRef.current;
    // Prevent double jumping while airborne
    if (g.isJumping || g.playerY > 1) return;
    g.isJumping = true;
    g.playerVy = 760;
    audioEngine.playJump();
    spawnDust(getPlayerX(), GROUND_Y, 7);
  }, []);

  const triggerVictory = useCallback(() => {
    setPhase('VICTORY');
    audioEngine.playWinFanfare();
    audioEngine.speakVictory('HURRAYYYYY! YOU DID IT!');
    void confetti({
      particleCount: 140,
      spread: 95,
      origin: { y: 0.58 },
      colors: ['#C2B280', '#FFFFFF', '#4ADE80', '#FACC15'],
      disableForReducedMotion: true,
    });
  }, []);

  // Keyboard controls (Spacebar, ArrowUp, W) — prevents accidental scroll ONLY while actively playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING') return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (e.code !== 'ArrowDown') {
          triggerJump();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerJump]);

  // Prevent accidental touch-move page scrolling inside the game canvas ONLY during active gameplay
  useEffect(() => {
    const wrap = stageWrapRef.current;
    if (!wrap) return;
    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current === 'PLAYING') {
        e.preventDefault();
      }
    };
    wrap.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => wrap.removeEventListener('touchmove', onTouchMove);
  }, []);

  // Main requestAnimationFrame gameplay & render loop
  useEffect(() => {
    let rafId = 0;

    const getSpeedAndSpacing = (elapsed: number) => {
      if (elapsed < 30) {
        return { speed: 320, minGap: 1.65, maxGap: 2.35, allowDouble: false };
      }
      if (elapsed < 60) {
        return { speed: 380, minGap: 1.35, maxGap: 2.0, allowDouble: false };
      }
      if (elapsed < 90) {
        return { speed: 430, minGap: 1.2, maxGap: 1.78, allowDouble: true };
      }
      return { speed: 405, minGap: 1.25, maxGap: 1.85, allowDouble: true };
    };

    const drawScene = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const g = gameRef.current;
      const playerCenterX = getPlayerX();

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#0F1113');
      skyGrad.addColorStop(0.55, '#123138');
      skyGrad.addColorStop(1, '#5D4D3A');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Warm sunset glow orb on horizon
      const sunX = cw * 0.8;
      const sunGrad = ctx.createRadialGradient(sunX, 235, 10, sunX, 235, 185);
      sunGrad.addColorStop(0, 'rgba(255, 226, 155, 0.72)');
      sunGrad.addColorStop(0.4, 'rgba(194, 178, 128, 0.25)');
      sunGrad.addColorStop(1, 'rgba(194, 178, 128, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, cw, GROUND_Y);

      // Parallax Distant Mountain Ridge
      ctx.fillStyle = '#182F35';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= cw + 60; x += 60) {
        const worldX = x + g.distance * 0.14;
        const h = Math.sin(worldX * 0.008) * 34 + Math.cos(worldX * 0.019) * 20 + 78;
        ctx.lineTo(x, GROUND_Y - h);
      }
      ctx.lineTo(cw, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Parallax Foreground Hills
      ctx.fillStyle = '#102429';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= cw + 40; x += 40) {
        const worldX = x + g.distance * 0.35;
        const h = Math.sin(worldX * 0.012 + 1.2) * 22 + 42;
        ctx.lineTo(x, GROUND_Y - h);
      }
      ctx.lineTo(cw, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Ground Surface
      ctx.fillStyle = '#0B1416';
      ctx.fillRect(0, GROUND_Y, cw, ch - GROUND_Y);

      // Gold horizon ground line
      ctx.strokeStyle = 'rgba(194, 178, 128, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(cw, GROUND_Y);
      ctx.stroke();

      // Scrolling track dashes
      ctx.fillStyle = 'rgba(227, 232, 232, 0.22)';
      const dashOffset = g.distance % 90;
      for (let x = -dashOffset; x < cw; x += 90) {
        ctx.fillRect(x, GROUND_Y + 22, 34, 3);
      }

      // Finish line banner approaching at end of 120s
      if (g.elapsed >= GAME_DURATION_SEC - 4) {
        const remaining = Math.max(0, GAME_DURATION_SEC - g.elapsed);
        const finishX = playerCenterX + 20 + remaining * 210;
        if (finishX < cw + 80) {
          ctx.fillStyle = '#C2B280';
          ctx.fillRect(finishX, GROUND_Y - 160, 8, 160);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(finishX + 8, GROUND_Y - 156, 78, 34);
          ctx.fillStyle = '#0F1113';
          ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('FINISH', finishX + 24, GROUND_Y - 135);
        }
      }

      // Dust particles
      g.particles.forEach((p) => {
        ctx.fillStyle = `rgba(194, 178, 128, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Obstacles
      g.obstacles.forEach((obs) => {
        const ox = obs.x;
        const oy = GROUND_Y - obs.height;
        const grad = ctx.createLinearGradient(ox, oy, ox, GROUND_Y);
        grad.addColorStop(0, '#C2B280');
        grad.addColorStop(1, '#6C5D39');
        ctx.fillStyle = grad;

        if (obs.type === 'rock') {
          ctx.beginPath();
          ctx.moveTo(ox, GROUND_Y);
          ctx.quadraticCurveTo(ox + obs.width * 0.25, oy, ox + obs.width * 0.55, oy + 4);
          ctx.quadraticCurveTo(ox + obs.width, oy + 12, ox + obs.width, GROUND_Y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(ox, oy, obs.width, obs.height, [8, 8, 0, 0]);
          ctx.fill();
          ctx.fillStyle = 'rgba(15,17,19,0.35)';
          ctx.fillRect(ox + 4, oy + 10, obs.width - 8, 6);
        }
      });

      // Player Character (Exact Original Uploaded Avocado Image, preserving aspect ratio)
      const avCanvas = avocadoCanvasRef.current;
      const targetHeight = 96;
      const aspect = avCanvas ? avCanvas.width / avCanvas.height : 0.75;
      const targetWidth = targetHeight * aspect;

      const shadowScale = Math.max(0.45, 1 - g.playerY / 240);
      ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(
        playerCenterX,
        GROUND_Y + 4,
        (targetWidth * 0.36) * shadowScale,
        7 * shadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const runBob =
        !g.isJumping && phaseRef.current === 'PLAYING'
          ? Math.abs(Math.sin(g.runCycle)) * 7
          : 0;
      const runTilt =
        phaseRef.current === 'PLAYING'
          ? g.isJumping
            ? Math.max(-0.12, Math.min(0.12, -g.playerVy * 0.00014))
            : Math.sin(g.runCycle) * 0.045
          : 0;

      const drawY = GROUND_Y - targetHeight - g.playerY - runBob + 4;

      ctx.save();
      ctx.translate(playerCenterX, drawY + targetHeight / 2);
      ctx.rotate(runTilt);
      if (avCanvas) {
        ctx.drawImage(
          avCanvas,
          -targetWidth / 2,
          -targetHeight / 2,
          targetWidth,
          targetHeight
        );
      }
      ctx.restore();
    };

    const tick = (nowMs: number) => {
      const g = gameRef.current;
      if (!g.lastFrameMs) g.lastFrameMs = nowMs;
      const dt = Math.min(0.05, Math.max(0, (nowMs - g.lastFrameMs) / 1000));
      g.lastFrameMs = nowMs;

      if (phaseRef.current === 'PLAYING') {
        g.elapsed += dt;
        const clampedElapsed = Math.min(GAME_DURATION_SEC, g.elapsed);
        setElapsedSec(Math.floor(clampedElapsed));

        const { speed, minGap, maxGap, allowDouble } = getSpeedAndSpacing(g.elapsed);
        g.distance += speed * dt;
        g.runCycle += dt * 15;

        if (g.isJumping || g.playerY > 0) {
          g.playerY += g.playerVy * dt;
          g.playerVy -= 2150 * dt;
          if (g.playerY <= 0) {
            g.playerY = 0;
            g.playerVy = 0;
            g.isJumping = false;
            spawnDust(getPlayerX(), GROUND_Y, 5);
          }
        }

        g.particles.forEach((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha -= dt * 1.45;
        });
        g.particles = g.particles.filter((p) => p.alpha > 0.02);

        const spawnX = logicalWidthRef.current + 30;
        if (g.elapsed < GAME_DURATION_SEC - 3.2) {
          g.nextSpawnTimer -= dt;
          if (g.nextSpawnTimer <= 0) {
            const roll = Math.random();
            if (allowDouble && roll > 0.68) {
              g.obstacles.push({ x: spawnX, width: 40, height: 46, type: 'hurdle' });
              g.obstacles.push({ x: spawnX + 52, width: 34, height: 38, type: 'rock' });
            } else if (roll > 0.45) {
              g.obstacles.push({ x: spawnX, width: 34, height: 52, type: 'hurdle' });
            } else {
              g.obstacles.push({ x: spawnX, width: 44, height: 38, type: 'rock' });
            }
            g.nextSpawnTimer = minGap + Math.random() * (maxGap - minGap);
          }
        }

        const px = getPlayerX();
        const playerBox = {
          left: px - 19,
          right: px + 19,
          bottom: GROUND_Y - g.playerY - 6,
          top: GROUND_Y - g.playerY - 74,
        };

        let collided = false;
        g.obstacles.forEach((obs) => {
          obs.x -= speed * dt;
          const obsBox = {
            left: obs.x + 6,
            right: obs.x + obs.width - 6,
            top: GROUND_Y - obs.height + 6,
            bottom: GROUND_Y,
          };
          if (
            playerBox.right > obsBox.left &&
            playerBox.left < obsBox.right &&
            playerBox.bottom > obsBox.top &&
            playerBox.top < obsBox.bottom
          ) {
            collided = true;
          }
        });
        g.obstacles = g.obstacles.filter((obs) => obs.x + obs.width > -40);

        if (collided) {
          audioEngine.playHit();
          setPhase('GAME_OVER');
        } else if (g.elapsed >= GAME_DURATION_SEC) {
          triggerVictory();
        }
      }

      drawScene();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [avocadoReady, triggerVictory]);

  const progressPct = Math.min(100, (elapsedSec / GAME_DURATION_SEC) * 100);
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const difficultyLabel =
    elapsedSec < 30
      ? 'Easy'
      : elapsedSec < 60
        ? 'Moderate'
        : elapsedSec < 90
          ? 'Slightly Challenging'
          : 'Final Challenge';

  return (
    <section
      id="avocado-runner"
      className="relative border-t border-white/10 bg-[#0F1113] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1100px] px-4 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
              05 · Game 01
            </p>
            <h2 className="mt-2 font-serif text-3xl text-white sm:text-4xl">
              Avocado Runner
            </h2>
          </div>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex min-h-[44px] items-center gap-2 self-start border border-white/20 px-4 text-xs font-medium tracking-[0.16em] text-[#E3E8E8] uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Games Menu</span>
          </button>
        </div>

        {/* Game HUD Bar */}
        <div className="mt-6 rounded-2xl border border-white/12 bg-[#123138]/30 p-4 sm:mt-8 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5 sm:gap-6">
              <div>
                <div className="text-[10px] tracking-[0.18em] text-[#E3E8E8]/60 uppercase">
                  Timer
                </div>
                <div className="font-mono text-base tabular-nums text-white sm:text-lg">
                  {formatTime(elapsedSec)} / 02:00
                </div>
              </div>
              <div>
                <div className="text-[10px] tracking-[0.18em] text-[#E3E8E8]/60 uppercase">
                  Stage
                </div>
                <div className="text-sm font-medium text-[#C2B280]">{difficultyLabel}</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {(phase === 'PLAYING' || phase === 'PAUSED') && (
                <button
                  type="button"
                  onClick={() => setPhase(phase === 'PLAYING' ? 'PAUSED' : 'PLAYING')}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-white/20 bg-white/5 px-4 text-xs font-medium tracking-[0.16em] text-white uppercase hover:border-[#C2B280]"
                >
                  {phase === 'PLAYING' ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => resetGameState('PLAYING')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#C2B280]/60 bg-[#C2B280]/10 px-4 text-xs font-medium tracking-[0.16em] text-[#C2B280] uppercase hover:bg-[#C2B280] hover:text-[#0F1113]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#C2B280] to-[#F3E5AB] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Game Canvas Viewport (Responsive Height on Mobile + Desktop) */}
        <div
          ref={stageWrapRef}
          className={`relative mt-4 h-[380px] sm:h-[420px] overflow-hidden rounded-2xl border border-white/15 bg-[#0F1113] shadow-2xl ${
            phase === 'PLAYING' ? 'touch-none' : 'touch-pan-y'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (phase === 'PLAYING') {
                e.preventDefault();
                triggerJump();
              }
            }}
            className="block h-full w-full cursor-pointer select-none"
          />

          {/* START SCREEN WITH EXACT DISCLAIMER */}
          {phase === 'READY' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F1113]/90 p-5 text-center backdrop-blur-sm sm:p-6">
              {avocadoPreviewUrl && (
                <img
                  src={avocadoPreviewUrl}
                  alt="Avocado Runner Character"
                  className="mb-3 h-20 w-auto object-contain sm:h-28"
                />
              )}
              <div className="w-full max-w-md rounded-xl border border-[#C2B280]/45 bg-[#123138]/75 px-5 py-3.5 sm:px-6 sm:py-4">
                <p className="text-xs font-bold tracking-[0.2em] text-[#FACC15] uppercase">
                  ⚠️ PLAY AT YOUR OWN RISK
                </p>
                <p className="mt-1.5 text-sm text-[#E3E8E8] sm:text-base">If you lose...</p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#FFFFFF] sm:text-2xl">
                  I WILL BE YOUR BF ❤️
                </p>
              </div>
              <p className="mt-3 max-w-sm text-xs text-[#E3E8E8]/75">
                Tap Jump or press Spacebar to leap obstacles. Reach 2:00 to win!
              </p>
              <button
                type="button"
                onClick={() => resetGameState('PLAYING')}
                className="mt-4 inline-flex min-h-[48px] items-center gap-2.5 border border-[#C2B280] bg-[#C2B280] px-8 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase transition-colors hover:bg-[#d6c796]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>START RUN</span>
              </button>
            </div>
          )}

          {/* PAUSE OVERLAY */}
          {phase === 'PAUSED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F1113]/80 p-6 text-center backdrop-blur-sm">
              <h3 className="font-serif text-3xl text-white">Game Paused</h3>
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 border border-[#C2B280] bg-[#C2B280] px-7 text-xs font-semibold tracking-[0.2em] text-[#0F1113] uppercase"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>
            </div>
          )}

          {/* GAME OVER SCREEN */}
          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F1113]/90 p-5 text-center backdrop-blur-sm animate-fade-in-up">
              <p className="text-xs font-semibold tracking-[0.22em] text-rose-300 uppercase">
                Obstacle Hit · {formatTime(elapsedSec)}
              </p>
              <h3 className="mt-2 font-serif text-2xl text-white sm:text-4xl">
                Uh oh! Remember the deal...
              </h3>
              <p className="mt-2 font-serif text-xl text-[#C2B280]">
                I WILL BE YOUR BF ❤️
              </p>
              <div className="mt-6 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => resetGameState('PLAYING')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-[#C2B280] bg-[#C2B280] px-7 text-xs font-semibold tracking-[0.2em] text-[#0F1113] uppercase hover:bg-[#d6c796]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-white/25 px-6 text-xs font-medium tracking-[0.18em] text-white uppercase hover:border-[#C2B280]"
                >
                  <span>Back to Menu</span>
                </button>
              </div>
            </div>
          )}

          {/* VICTORY CELEBRATION SCREEN */}
          {phase === 'VICTORY' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F1113]/92 p-5 text-center backdrop-blur-sm animate-fade-in-up">
              {avocadoPreviewUrl && (
                <img
                  src={avocadoPreviewUrl}
                  alt="Dancing Avocado Character"
                  className="animate-victory-dance mb-3 h-24 w-auto object-contain sm:h-32"
                />
              )}
              <h3 className="font-serif text-2xl font-semibold tracking-wide text-[#C2B280] sm:text-5xl">
                HURRAYYYYY! YOU DID IT!
              </h3>
              <p className="mt-2.5 text-sm text-[#E3E8E8]/85">
                You crossed the 2-minute finish line like a champion!
              </p>
              <button
                type="button"
                onClick={() => {
                  resetGameState('READY');
                  onReturnToMenu();
                }}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 border border-[#C2B280] bg-[#C2B280] px-8 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase hover:bg-[#d6c796]"
              >
                <span>CONTINUE</span>
              </button>
            </div>
          )}
        </div>

        {/* Dedicated One-Handed Mobile Jump Pad During Active Play */}
        {phase === 'PLAYING' && (
          <div className="mt-3 sm:hidden">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                triggerJump();
              }}
              className="flex h-16 w-full touch-none select-none items-center justify-center rounded-xl border border-[#C2B280]/70 bg-[#123138] text-sm font-semibold tracking-[0.22em] text-[#FFFFFF] uppercase active:bg-[#C2B280] active:text-[#0F1113]"
            >
              TAP TO JUMP
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
