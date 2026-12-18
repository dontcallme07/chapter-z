import React, { useEffect, useState } from 'react';
import { Play, Disc3 } from 'lucide-react';
import { MEDIA_CONFIG } from '../config/mediaConfig';
import { loadTransparentAvocadoCanvas } from '../utils/avocadoImageProcessor';

interface GamesMenuSectionProps {
  onStartAvocadoRunner: () => void;
  onStartLuckySpin: () => void;
}

export const GamesMenuSection: React.FC<GamesMenuSectionProps> = ({
  onStartAvocadoRunner,
  onStartLuckySpin,
}) => {
  const [avocadoDataUrl, setAvocadoDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadTransparentAvocadoCanvas(MEDIA_CONFIG.avocadoCharacter)
      .then((canvas) => {
        if (active) {
          setAvocadoDataUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {
        if (active) {
          setAvocadoDataUrl(MEDIA_CONFIG.avocadoCharacter);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="games"
      className="relative border-t border-white/10 bg-[#0F1113] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
            04 · Games Menu
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-[#FFFFFF] sm:text-5xl text-balance">
            Choose Your Birthday Challenge
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#E3E8E8]/80">
            Two interactive games crafted for your birthday. Pick a game below whenever
            you are ready to play.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* GAME 1 — AVOCADO RUNNER */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-[#123138]/55 to-[#0F1113] p-8 transition-colors hover:border-[#C2B280]/55">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-[0.2em] text-[#C2B280] uppercase">
                  Game 01 · Arcade Runner
                </span>
                <span className="text-xs tabular-nums text-[#E3E8E8]/60">120s Run</span>
              </div>

              <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-white/10 bg-[#0F1113]/65 p-4">
                {avocadoDataUrl ? (
                  <img
                    src={avocadoDataUrl}
                    alt="Original Avocado Character"
                    className="h-36 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <img
                    src={MEDIA_CONFIG.avocadoCharacter}
                    alt="Original Avocado Character"
                    className="h-36 w-auto object-contain"
                  />
                )}
              </div>

              <h3 className="mt-6 font-serif text-2xl text-white sm:text-3xl">
                AVOCADO RUNNER
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E3E8E8]/80">
                Guide the avocado across a two-minute mountain run, leap past obstacles,
                and make it across the finish line.
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={onStartAvocadoRunner}
                className="inline-flex h-12 w-full items-center justify-center gap-2.5 border border-[#C2B280] bg-[#C2B280] px-6 text-xs font-semibold tracking-[0.2em] text-[#0F1113] uppercase transition-colors hover:bg-[#d4c595] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>START</span>
              </button>
            </div>
          </div>

          {/* GAME 2 — LUCKY SPIN */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-[#123138]/55 to-[#0F1113] p-8 transition-colors hover:border-[#C2B280]/55">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-[0.2em] text-[#C2B280] uppercase">
                  Game 02 · Prize Wheel
                </span>
                <span className="text-xs text-[#E3E8E8]/60">5 Rewards</span>
              </div>

              <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-white/10 bg-[#0F1113]/65 p-4">
                <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-4 border-[#C2B280]/70 bg-[#123138]/70 shadow-[0_0_30px_rgba(194,178,128,0.2)] transition-transform duration-500 group-hover:rotate-45">
                  <Disc3 className="h-16 w-16 text-[#C2B280]" />
                </div>
              </div>

              <h3 className="mt-6 font-serif text-2xl text-white sm:text-3xl">
                LUCKY SPIN
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E3E8E8]/80">
                Spin the birthday reward wheel for Makeup Kit, Biryani, College Pick
                &amp; Drop, Bangles, or a Surprise Gift.
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={onStartLuckySpin}
                className="inline-flex h-12 w-full items-center justify-center gap-2.5 border border-[#C2B280] bg-transparent px-6 text-xs font-semibold tracking-[0.2em] text-[#C2B280] uppercase transition-colors hover:bg-[#C2B280] hover:text-[#0F1113] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>START</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
