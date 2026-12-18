import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, ArrowUp } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface FinalCelebrationSectionProps {
  onBackToTop: () => void;
}

export const FinalCelebrationSection: React.FC<FinalCelebrationSectionProps> = ({
  onBackToTop,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasAutoCelebrated = useRef(false);

  const launchCelebration = (withMusic: boolean) => {
    if (withMusic) {
      audioEngine.playWinFanfare();
      void audioEngine.playTrack('celebration');
    }
    const colors = ['#C2B280', '#FFFFFF', '#FDE68A', '#3A5A60'];
    void confetti({
      particleCount: 90,
      angle: 60,
      spread: 70,
      origin: { x: 0.12, y: 0.72 },
      colors,
      disableForReducedMotion: true,
    });
    void confetti({
      particleCount: 90,
      angle: 120,
      spread: 70,
      origin: { x: 0.88, y: 0.72 },
      colors,
      disableForReducedMotion: true,
    });
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAutoCelebrated.current) {
            hasAutoCelebrated.current = true;
            launchCelebration(false);
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <section
        id="celebration"
        ref={sectionRef}
        className="relative overflow-hidden border-t border-white/10 bg-gradient-to-b from-[#0F1113] via-[#123138]/65 to-[#0F1113] py-32 sm:py-40"
      >
        {/* Glowing Birthday Lights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 left-1/4 h-72 w-72 rounded-full bg-[#C2B280]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/4 bottom-12 h-80 w-80 rounded-full bg-[#3A5A60]/30 blur-3xl"
        />

        {/* Floating Golden Particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '12%', top: '20%', delay: '0.2s', dur: '6.4s' },
            { left: '26%', top: '72%', delay: '1.1s', dur: '7.5s' },
            { left: '44%', top: '26%', delay: '0.6s', dur: '5.8s' },
            { left: '62%', top: '68%', delay: '1.7s', dur: '7.2s' },
            { left: '78%', top: '22%', delay: '0.9s', dur: '6.8s' },
            { left: '89%', top: '58%', delay: '2.1s', dur: '7.8s' },
          ].map((p, idx) => (
            <span
              key={idx}
              className="animate-float-slow absolute h-2 w-2 rounded-full bg-[#C2B280]/75 shadow-[0_0_14px_rgba(194,178,128,0.9)]"
              style={
                {
                  left: p.left,
                  top: p.top,
                  '--float-delay': p.delay,
                  '--float-dur': p.dur,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto max-w-[1000px] px-6 text-center sm:px-10">
          <p className="text-xs font-medium tracking-[0.28em] text-[#C2B280] uppercase">
            09 · Finale
          </p>

          <h2 className="mt-6 font-serif text-[clamp(2rem,8.5vw,4.5rem)] font-normal tracking-tight text-white leading-[1.06]">
            <span className="block">HAPPY BIRTHDAY</span>
            <span className="mt-2 block italic text-[#C2B280]">ZUNAIRAH ❤️</span>
          </h2>

          <p className="mx-auto mt-6 max-w-lg text-sm leading-relaxed text-[#E3E8E8]/85 sm:text-base">
            Wishing you endless joy, bright days ahead, and every happiness in the world
            today and always.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4">
            <button
              type="button"
              onClick={() => launchCelebration(true)}
              className="inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2.5 border border-[#C2B280] bg-[#C2B280] px-8 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase transition-colors hover:bg-[#d8c896] sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              <span>Celebrate &amp; Play Music</span>
            </button>

            <button
              type="button"
              onClick={onBackToTop}
              className="inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2 border border-white/25 px-6 text-xs font-medium tracking-[0.18em] text-white uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280] sm:w-auto"
            >
              <ArrowUp className="h-4 w-4" />
              <span>Back to Top</span>
            </button>
          </div>

          <p className="mt-14 text-xs font-medium tracking-[0.28em] text-[#C2B280] uppercase">
            MADE WITH CARE BY FARAZ
          </p>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#0F1113] py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 text-center sm:flex-row sm:px-10">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C2B280]/55 font-serif text-xs text-[#C2B280]">
              Z
            </span>
            <span className="text-xs tracking-[0.2em] text-[#E3E8E8]/70 uppercase">
              Happy Birthday Zunairah
            </span>
          </div>

          <p className="text-xs font-medium tracking-[0.24em] text-[#C2B280] uppercase">
            MADE WITH CARE BY FARAZ
          </p>
        </div>
      </footer>
    </>
  );
};
