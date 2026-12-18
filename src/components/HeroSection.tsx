import React, { useEffect, useState } from 'react';
import { MEDIA_CONFIG } from '../config/mediaConfig';
import { audioEngine } from '../utils/audioEngine';

interface HeroSectionProps {
  onStartExperience: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartExperience }) => {
  const [scrollY, setScrollY] = useState(0);
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrollY(Math.min(window.scrollY, 900));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleStart = () => {
    void audioEngine.playTrack();
    onStartExperience();
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#0F1113]"
    >
      {/* Background Cinematic Sunset Landscape with Gentle Parallax */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: `translate3d(0, ${scrollY * 0.22}px, 0) scale(${1 + scrollY * 0.00015})`,
        }}
      >
        {!bgFailed ? (
          <img
            src={MEDIA_CONFIG.heroSunsetBackground}
            alt="Sunset over misty mountain ridges"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#123138] via-[#1b2d32] to-[#7a5a38]" />
        )}
      </div>

      {/* Atmospheric Dark Gradient Scrim Matching Screenshot */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0F1113]/85 via-[#123138]/45 to-[#0F1113]/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0F1113] via-transparent to-[#0F1113]/55"
      />

      {/* Subtle Warm Sunray Glow on Right Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] top-[38%] h-80 w-80 rounded-full bg-[#C2B280]/15 blur-3xl"
      />

      {/* Subtle Floating Golden Dust Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: '16%', top: '24%', delay: '0s', dur: '7s' },
          { left: '34%', top: '68%', delay: '1.4s', dur: '8.5s' },
          { left: '58%', top: '31%', delay: '0.7s', dur: '6.5s' },
          { left: '72%', top: '56%', delay: '2.2s', dur: '9s' },
          { left: '84%', top: '28%', delay: '1.1s', dur: '7.8s' },
          { left: '46%', top: '80%', delay: '2.9s', dur: '8.2s' },
        ].map((p, idx) => (
          <span
            key={idx}
            className="animate-float-slow absolute h-1.5 w-1.5 rounded-full bg-[#C2B280]/55 shadow-[0_0_8px_rgba(194,178,128,0.65)]"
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

      {/* Main Editorial Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-24 pb-16 sm:px-12 md:px-16">
        <div className="max-w-4xl">
          <h1 className="animate-fade-in-up font-serif uppercase tracking-[-0.02em] leading-[0.92] text-[#FFFFFF]">
            <span className="block text-[clamp(2.35rem,9vw,6.8rem)] font-normal">
              HAPPY
            </span>
            <span className="block text-[clamp(2.35rem,9vw,6.8rem)] font-normal">
              BIRTHDAY
            </span>
            <span className="mt-1 block font-serif italic text-[clamp(2.45rem,9.4vw,7.1rem)] font-medium tracking-[-0.01em] text-[#C2B280]">
              ZUNAIRAH
            </span>
          </h1>

          {/* Elegant Heart Decoration Beneath Heading */}
          <div
            className="animate-fade-in-up mt-5 flex items-center gap-4 sm:mt-6"
            style={{ animationDelay: '180ms' }}
          >
            <svg
              width="26"
              height="24"
              viewBox="0 0 28 26"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="text-[#C2B280]"
            >
              <path
                d="M14 24.5C14 24.5 2.5 17.2 2.5 8.8C2.5 4.8 5.6 1.8 9.2 1.8C11.5 1.8 13.3 3.0 14 4.6C14.7 3.0 16.5 1.8 18.8 1.8C22.4 1.8 25.5 4.8 25.5 8.8C25.5 17.2 14 24.5 14 24.5Z"
                fill="currentColor"
              />
            </svg>
            <span className="h-px w-16 bg-[#C2B280]/40" />
          </div>

          <p
            className="animate-fade-in-up mt-4 max-w-md text-base font-normal tracking-wide text-[#E3E8E8] sm:mt-5 sm:text-lg"
            style={{ animationDelay: '280ms' }}
          >
            A little world created just for you.
          </p>

          <div
            className="animate-fade-in-up mt-7 flex flex-wrap items-center gap-4 sm:mt-9"
            style={{ animationDelay: '380ms' }}
          >
            <button
              type="button"
              onClick={handleStart}
              className="group relative inline-flex min-h-[48px] items-center gap-3 border border-[#C2B280] bg-[#C2B280]/15 px-7 py-3.5 text-xs font-semibold tracking-[0.2em] text-[#FFFFFF] uppercase transition-all duration-200 hover:bg-[#C2B280] hover:text-[#0F1113] sm:px-8 sm:py-4 sm:tracking-[0.22em] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2B280]"
            >
              <span>START YOUR EXPERIENCE</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
