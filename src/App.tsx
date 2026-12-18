import { useCallback, useEffect, useState } from 'react';
import { SECTION_LINKS } from './config/mediaConfig';
import { audioEngine, type AudioEngineState } from './utils/audioEngine';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { BalloonSection } from './components/BalloonSection';
import { GamesMenuSection } from './components/GamesMenuSection';
import { AvocadoRunnerSection } from './components/AvocadoRunnerSection';
import { LuckySpinSection } from './components/LuckySpinSection';
import { BirthdayLetterSection } from './components/BirthdayLetterSection';
import { BirthdayCakeSection } from './components/BirthdayCakeSection';
import { FinalCelebrationSection } from './components/FinalCelebrationSection';
import { publicAsset } from './utils/publicAsset';

export default function App() {
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [avocadoActivationToken, setAvocadoActivationToken] = useState(0);
  const [gameMusicEnabled, setGameMusicEnabled] = useState(true);
  const [activeGame, setActiveGame] = useState<'avocado' | 'spin' | null>(null);
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());

  useEffect(() => audioEngine.subscribe(setAudioState), []);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-35% 0px -45% 0px',
        threshold: 0.05,
      }
    );

    SECTION_LINKS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleStartAvocadoRunner = () => {
    setActiveGame('avocado');
    audioEngine.pauseWebsite();
    if (gameMusicEnabled) audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
    setAvocadoActivationToken((prev) => prev + 1);
    scrollToSection('avocado-runner');
  };

  const handleStartLuckySpin = () => {
    setActiveGame('spin');
    setAvocadoActivationToken((prev) => prev + 1);
    audioEngine.pauseWebsite();
    if (gameMusicEnabled) audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
    scrollToSection('lucky-spin');
  };

  const stopGameMusic = () => {
    setActiveGame(null);
    audioEngine.stopGameMusic(true);
    if (gameMusicEnabled) audioEngine.resumeWebsite();
  };

  const handleGameFinished = useCallback(() => {
    // Game music intentionally continues on win, lose, and result screens.
  }, []);

  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'avocado-runner' || sectionId === 'lucky-spin') {
      setActiveGame(sectionId === 'avocado-runner' ? 'avocado' : 'spin');
      setAvocadoActivationToken((prev) => prev + 1);
      audioEngine.pauseWebsite();
      if (gameMusicEnabled) audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
    } else if (activeGame) {
      stopGameMusic();
    }
    scrollToSection(sectionId);
  };

  const toggleGameMusic = () => {
    const nextEnabled = !gameMusicEnabled;
    setGameMusicEnabled(nextEnabled);
    if (nextEnabled) {
      if (activeGame) {
        audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
      } else {
        audioEngine.explicitStart();
      }
    } else {
      audioEngine.pauseWebsite();
      audioEngine.stopGameMusic(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1113] text-[#FFFFFF]">
      <Navbar activeSection={activeSection} onNavigate={handleNavigate} />
      <button
        type="button"
        onClick={toggleGameMusic}
        aria-pressed={gameMusicEnabled && !audioState.isMuted && audioState.isPlaying && audioState.currentTrackId === 'website'}
        className="fixed right-4 bottom-4 z-[60] rounded-full border border-[#C2B280]/70 bg-[#0F1113]/95 px-3 py-2 text-[10px] font-semibold tracking-[0.16em] text-[#C2B280] shadow-lg backdrop-blur"
      >
        MUSIC {gameMusicEnabled && !audioState.isMuted && audioState.isPlaying && audioState.currentTrackId === 'website' ? 'ON' : 'OFF'}
      </button>

      <main>
        {/* 1. Birthday Hero */}
        <HeroSection onStartExperience={() => scrollToSection('balloons')} />

        {/* 2. Birthday Balloon Celebration */}
        <BalloonSection />

        {/* 3. Games Menu */}
        <GamesMenuSection
          onStartAvocadoRunner={handleStartAvocadoRunner}
          onStartLuckySpin={handleStartLuckySpin}
        />

        {/* 4. Avocado Runner Game */}
        <AvocadoRunnerSection
          activationToken={avocadoActivationToken}
          onGameFinished={handleGameFinished}
          onGameStarted={() => {
            setActiveGame('avocado');
            if (gameMusicEnabled) audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
          }}
          onReturnToMenu={() => {
            stopGameMusic();
            scrollToSection('games');
          }}
        />

        {/* 5. Lucky Spin Game */}
        <LuckySpinSection
          onGameFinished={handleGameFinished}
          onGameStarted={() => {
            setActiveGame('spin');
            if (gameMusicEnabled) audioEngine.playGameMusic(publicAsset('assets/blue-instrumental.mp3'));
          }}
          onReturnToMenu={() => {
            stopGameMusic();
            scrollToSection('games');
          }}
        />

        {/* 6. Birthday Letter */}
        <BirthdayLetterSection />

        {/* 7. Birthday Cake and Candles */}
        <BirthdayCakeSection />

        {/* 8. Final Birthday Celebration & Footer */}
        <FinalCelebrationSection onBackToTop={() => scrollToSection('hero')} />
      </main>
    </div>
  );
}
