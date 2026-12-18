import React, { useEffect, useState } from 'react';
import {
  Headphones,
  Menu,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Music,
  ChevronRight,
} from 'lucide-react';
import { AUDIO_TRACKS, SECTION_LINKS } from '../config/mediaConfig';
import { audioEngine, type AudioEngineState } from '../utils/audioEngine';

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeSection, onNavigate }) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [menuOpen, setMenuOpen] = useState(false);
  const [musicDrawerOpen, setMusicDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const unsub = audioEngine.subscribe(setAudioState);
    return unsub;
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const currentSectionNum =
    SECTION_LINKS.find((s) => s.id === activeSection)?.num || '01';

  const handleSoundButtonClick = () => {
    if (!audioState.hasInteracted && !audioState.isPlaying) {
      void audioEngine.playTrack();
    }
    setMusicDrawerOpen((prev) => !prev);
  };

  const handleLinkClick = (id: string) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'bg-[#0F1113]/85 border-b border-white/10 backdrop-blur-md'
            : 'bg-gradient-to-b from-[#0F1113]/70 to-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-10 sm:py-4">
          {/* Left: Circular Z logo + ZUNAIRAH / 01 */}
          <button
            type="button"
            onClick={() => handleLinkClick('hero')}
            className="group flex min-h-[44px] items-center gap-2.5 sm:gap-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2B280]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C2B280]/55 bg-[#0F1113]/50 font-serif text-sm font-medium text-[#C2B280] transition-colors group-hover:border-[#C2B280] group-hover:bg-[#C2B280]/15">
              Z
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium tracking-[0.14em] text-[#E3E8E8]/90 uppercase sm:text-[11px] sm:tracking-[0.22em]">
              ZUNAIRAH <span className="hidden xs:inline sm:inline mx-1 text-[#C2B280]/60">/</span>{' '}
              <span className="hidden xs:inline sm:inline tabular-nums text-[#FFFFFF]">{currentSectionNum}</span>
            </span>
          </button>

          {/* Right: Sound Control + Menu Button */}
          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={handleSoundButtonClick}
                aria-label="Toggle music player and sound"
                className="flex min-h-[44px] items-center gap-2 px-2.5 py-2 text-[10px] font-medium tracking-[0.14em] text-[#E3E8E8] uppercase transition-colors hover:text-[#C2B280] whitespace-nowrap shrink-0 sm:px-3 sm:text-[11px] sm:tracking-[0.2em] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2B280]"
              >
                <Headphones className="h-4 w-4 text-[#C2B280]" />
                <span>
                  {audioState.isPlaying && !audioState.isMuted ? 'SOUND ON' : 'SOUND OFF'}
                </span>
              </button>

              {/* Expandable Music Player Popover */}
              {musicDrawerOpen && (
                <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-white/15 bg-[#0F1113]/95 p-5 shadow-2xl backdrop-blur-xl z-50">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4 text-[#C2B280]" />
                      <span className="text-xs font-semibold tracking-[0.16em] text-[#FFFFFF] uppercase">
                        Soundtrack
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMusicDrawerOpen(false)}
                      aria-label="Close soundtrack panel"
                      className="rounded p-1 text-[#E3E8E8]/70 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Track Selection */}
                  <div className="mt-3 space-y-2">
                    {AUDIO_TRACKS.map((track) => {
                      const active = audioState.currentTrackId === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => void audioEngine.selectTrack(track.id)}
                          className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? 'border-[#C2B280]/70 bg-[#123138]/70 text-white'
                              : 'border-white/10 bg-white/5 text-[#E3E8E8] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{track.title}</span>
                            {active && (
                              <span className="text-[10px] tracking-[0.15em] text-[#C2B280] uppercase shrink-0">
                                {audioState.isPlaying ? 'Playing' : 'Selected'}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#E3E8E8]/60 truncate">
                            {track.artist}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Play/Pause & Volume Controls */}
                  <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3.5">
                    <button
                      type="button"
                      onClick={() => void audioEngine.togglePlay()}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C2B280]/60 bg-[#C2B280]/15 text-[#C2B280] transition-colors hover:bg-[#C2B280] hover:text-[#0F1113]"
                      aria-label={audioState.isPlaying ? 'Pause music' : 'Play music'}
                    >
                      {audioState.isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-[1px]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => audioEngine.toggleMute()}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-[#E3E8E8] hover:border-white/30 hover:text-white"
                      aria-label={audioState.isMuted ? 'Unmute audio' : 'Mute audio'}
                    >
                      {audioState.isMuted ? (
                        <VolumeX className="h-4 w-4 text-rose-300" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#C2B280]" />
                      )}
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={audioState.isMuted ? 0 : audioState.volume}
                      onChange={(e) => audioEngine.setVolume(parseFloat(e.target.value))}
                      aria-label="Volume"
                      className="h-1.5 w-full cursor-pointer accent-[#C2B280]"
                    />
                  </div>

                  <p className="mt-3 text-[10px] leading-relaxed text-[#E3E8E8]/55">
                    {audioState.usingCustomFile
                      ? 'Playing licensed MP3 from /public/audio/.'
                      : 'Playing built-in romantic acoustic synth. Drop licensed MP3s into /public/audio/ to use custom tracks.'}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open section navigation menu"
              className="flex min-h-[44px] items-center gap-2 border border-white/35 bg-[#0F1113]/35 px-3 py-2 text-[10px] font-medium tracking-[0.16em] text-[#FFFFFF] uppercase transition-colors hover:border-[#C2B280] hover:text-[#C2B280] whitespace-nowrap shrink-0 sm:gap-2.5 sm:px-4 sm:text-[11px] sm:tracking-[0.2em] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2B280]"
            >
              <Menu className="h-4 w-4" />
              <span>MENU</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div
            className="absolute inset-0"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Experience chapters"
            className="relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-white/10 bg-[#0F1113] p-8 sm:p-10 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C2B280]/60 font-serif text-xs text-[#C2B280]">
                    Z
                  </span>
                  <span className="text-xs font-medium tracking-[0.22em] text-[#E3E8E8] uppercase">
                    Chapters
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center border border-white/15 text-[#E3E8E8] transition-colors hover:border-[#C2B280] hover:text-[#C2B280]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-6 space-y-1">
                {SECTION_LINKS.map((item) => {
                  const isCurrent = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleLinkClick(item.id)}
                        className={`group flex w-full items-center justify-between border-b border-white/5 py-3.5 text-left transition-colors ${
                          isCurrent ? 'text-[#C2B280]' : 'text-[#E3E8E8] hover:text-white'
                        }`}
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="font-mono text-xs tabular-nums text-[#C2B280]/70">
                            {item.num}
                          </span>
                          <span className="font-serif text-xl tracking-wide">
                            {item.label}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 opacity-50 transition-transform group-hover:translate-x-1 group-hover:opacity-100" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <p className="text-[11px] tracking-[0.24em] text-[#C2B280]/80 uppercase">
                MADE WITH CARE BY FARAZ
              </p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
