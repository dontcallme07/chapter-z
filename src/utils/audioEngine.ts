import { AUDIO_TRACKS, type AudioTrackConfig } from '../config/mediaConfig';
import { publicAsset } from './publicAsset';

type AudioListener = (state: AudioEngineState) => void;

export interface AudioEngineState {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTrackId: string;
  usingCustomFile: boolean;
  hasInteracted: boolean;
}

class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private websiteAudio: HTMLAudioElement | null = null;
  private gameAudio: HTMLAudioElement | null = null;
  private htmlSource: MediaElementAudioSourceNode | null = null;
  private synthTimer: number | null = null;
  private synthStep = 0;
  private websiteLimitReached = false;
  private timeUpdateAttached = false;
  private websitePath = publicAsset('assets/tum-tak.mp3');

  private state: AudioEngineState = {
    isPlaying: false,
    isMuted: false,
    volume: 0.25,
    currentTrackId: AUDIO_TRACKS[0].id,
    usingCustomFile: false,
    hasInteracted: false,
  };

  private listeners = new Set<AudioListener>();
  private checkedFiles = new Map<string, boolean>();

  subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioEngineState {
    return { ...this.state };
  }

  private emit() {
    const snapshot = { ...this.state };
    this.listeners.forEach((cb) => cb(snapshot));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyGainValues();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.state.hasInteracted) {
      this.state.hasInteracted = true;
      this.emit();
    }

    return this.ctx;
  }

  private applyGainValues() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const effective = this.state.isMuted ? 0 : this.state.volume;
    this.masterGain.gain.setTargetAtTime(effective, now, 0.04);
    this.musicGain.gain.setTargetAtTime(0.45, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(0.95, now, 0.02);
    if (this.websiteAudio) {
      this.websiteAudio.volume = this.state.isMuted ? 0 : 0.25;
      this.websiteAudio.muted = this.state.isMuted;
    }
    if (this.gameAudio) {
      this.gameAudio.volume = this.state.isMuted ? 0 : this.state.volume;
      this.gameAudio.muted = this.state.isMuted;
    }
  }

  private async checkAudioFileExists(path: string): Promise<boolean> {
    if (this.checkedFiles.has(path)) {
      return this.checkedFiles.get(path)!;
    }
    try {
      const res = await fetch(path, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      const valid = res.ok && (contentType.includes('audio') || contentType.includes('octet-stream'));
      this.checkedFiles.set(path, valid);
      return valid;
    } catch {
      this.checkedFiles.set(path, false);
      return false;
    }
  }

  private stopAllMusicSources() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    this.websiteAudio?.pause();
    this.gameAudio?.pause();
  }

  async playTrack(trackId?: string) {
    this.ensureContext();
    if (this.websiteLimitReached) return;

    if (!this.websiteAudio) {
      this.websiteAudio = new Audio();
      this.websiteAudio.loop = false;
      this.websiteAudio.preload = 'auto';
      this.attachWebsiteLimitListener();
    }
    if (this.websiteAudio.src !== new URL(this.websitePath, window.location.href).href) {
      this.websiteAudio.src = this.websitePath;
    }
    this.websiteAudio.volume = this.state.isMuted ? 0 : 0.25;
    this.websiteAudio.muted = this.state.isMuted;
    this.state.currentTrackId = 'website';
    this.state.usingCustomFile = true;
    this.state.isPlaying = true;
    this.emit();
    try {
      await this.websiteAudio.play();
    } catch {
      this.state.isPlaying = false;
      this.emit();
    }
  }

  private attachWebsiteLimitListener() {
    if (!this.websiteAudio || this.timeUpdateAttached) return;
    this.timeUpdateAttached = true;
    this.websiteAudio.addEventListener('timeupdate', () => {
      if (!this.websiteAudio) return;
      if (this.websiteAudio.currentTime >= 105) {
        this.websiteLimitReached = true;
        this.websiteAudio.pause();
        this.state.isPlaying = false;
        this.emit();
      }
    });
  }

  pauseWebsite() {
    this.websiteAudio?.pause();
    this.state.isPlaying = false;
    this.emit();
  }

  stopWebsite(reset = false) {
    this.websiteAudio?.pause();
    if (reset && this.websiteAudio) {
      try {
        this.websiteAudio.currentTime = 0;
      } catch {
        // Position reset may wait for media metadata in some browsers.
      }
    }
    this.state.isPlaying = false;
    this.emit();
  }

  resumeWebsite() {
    if (!this.gameMusicEnabled() || this.websiteLimitReached) return;
    void this.playTrack('website');
  }

  private gameMusicEnabled() {
    return !this.state.isMuted;
  }

  explicitStart() {
    if (this.websiteLimitReached) return;
    void this.playTrack('website');
  }

  private startRomanticSynthLoop(track: AudioTrackConfig) {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
    }

    const romanticChords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];

    const mashupChords = [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 277.18, 329.63, 440.0], // A7sus
    ];

    const celebrationChords = [
      [261.63, 329.63, 392.0, 523.25],
      [293.66, 369.99, 440.0, 587.33],
      [329.63, 415.3, 493.88, 659.25],
      [392.0, 493.88, 587.33, 783.99],
    ];

    const chords =
      track.mood === 'celebration'
        ? celebrationChords
        : track.mood === 'mashup'
          ? mashupChords
          : romanticChords;

    const melodyNotes =
      track.mood === 'celebration'
        ? [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880.0, 1046.5]
        : [523.25, 493.88, 440.0, 392.0, 440.0, 493.88, 523.25, 659.25];

    const stepMs = track.mood === 'celebration' ? 420 : 620;
    this.synthStep = 0;

    const playStep = () => {
      if (!this.ctx || !this.musicGain || !this.state.isPlaying || this.state.isMuted) return;
      const now = this.ctx.currentTime;
      const chordIdx = Math.floor(this.synthStep / 4) % chords.length;
      const chord = chords[chordIdx];

      // Warm pad on downbeat of each 4-step bar
      if (this.synthStep % 4 === 0) {
        chord.forEach((freq) => {
          if (!this.ctx || !this.musicGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.5, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.06, now + 0.45);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (stepMs * 4) / 1000);
          osc.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + (stepMs * 4.1) / 1000);
        });
      }

      // Gentle acoustic bell/piano arpeggio note
      const arpFreq = chord[this.synthStep % chord.length];
      this.triggerSoftTone(arpFreq, now, 0.08, 1.35, 'triangle');

      // Expressive top melody every 2nd step
      if (this.synthStep % 2 === 0) {
        const melFreq = melodyNotes[(this.synthStep / 2) % melodyNotes.length];
        this.triggerSoftTone(melFreq, now + 0.05, 0.055, 1.6, 'sine');
      }

      this.synthStep += 1;
    };

    playStep();
    this.synthTimer = window.setInterval(playStep, stepMs);
  }

  private triggerSoftTone(
    freq: number,
    startTime: number,
    peakGain: number,
    durationSec: number,
    type: OscillatorType
  ) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  pause() {
    this.stopAllMusicSources();
    this.state.isPlaying = false;
    this.emit();
  }

  playGameMusic(filePath: string) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const state = this.getState();
    if (state.isPlaying && state.currentTrackId === 'game-music' && this.gameAudio && !this.gameAudio.paused) {
      return;
    }

    this.websiteAudio?.pause();
    this.state.currentTrackId = 'game-music';
    this.state.isPlaying = true;
    this.applyGainValues();

    if (!this.gameAudio) {
      this.gameAudio = new Audio();
      this.gameAudio.loop = true;
      this.gameAudio.preload = 'auto';
    }

    if (this.gameAudio.src !== new URL(filePath, window.location.href).href) {
      this.gameAudio.src = filePath;
      this.gameAudio.load();
    }
    this.gameAudio.volume = this.state.isMuted ? 0 : this.state.volume;
    this.gameAudio.muted = this.state.isMuted;

    this.state.usingCustomFile = true;
    this.emit();

    const playPromise = this.gameAudio.play();
    if (playPromise) {
      void playPromise.catch(() => {
        this.state.isPlaying = false;
        this.emit();
      });
    }
  }

  stopGameMusic(reset = true) {
    this.gameAudio?.pause();
    if (reset && this.gameAudio) {
      try {
        this.gameAudio.currentTime = 0;
      } catch {
        // Position reset may wait for media metadata in some browsers.
      }
    }
  }

  async togglePlay() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      await this.playTrack(this.state.currentTrackId);
    }
  }

  toggleMute() {
    this.ensureContext();
    this.state.isMuted = !this.state.isMuted;
    this.applyGainValues();
    this.emit();
  }

  setVolume(val: number) {
    this.ensureContext();
    this.state.volume = Math.max(0, Math.min(1, val));
    if (this.state.volume > 0 && this.state.isMuted) {
      this.state.isMuted = false;
    }
    this.applyGainValues();
    this.emit();
  }

  async selectTrack(trackId: string) {
    this.state.currentTrackId = trackId;
    this.emit();
    if (this.state.isPlaying) {
      await this.playTrack(trackId);
    }
  }

  // ---- SOUND EFFECTS ----

  playBalloonPop(isGolden = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;

    // 1. Short crisp noise pop
    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isGolden ? 1600 : 1200, now);
    filter.Q.value = 1.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.75, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noise.start(now);

    // 2. Low-end membrane thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(240, now);
    thump.frequency.exponentialRampToValueAtTime(55, now + 0.08);
    thumpGain.gain.setValueAtTime(0.55, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.1);

    // 3. Extra golden sparkle chime for special golden balloon
    if (isGolden) {
      [783.99, 987.77, 1174.66, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        g.gain.setValueAtTime(0.001, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.055 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.45);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.5);
      });
    }
  }

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playHit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.28);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  playTick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playWinFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[i];
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.28, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  playCandleLight() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  playBlowOut() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.state.isMuted) return;
    const now = ctx.currentTime;
    const duration = 0.75;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = lastOut * 3.5 * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  speakVictory(text = 'HURRAYYYYY! YOU DID IT!') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || this.state.isMuted) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance('Hurray! You did it!');
      utterance.rate = 0.96;
      utterance.pitch = 1.12;
      utterance.volume = Math.min(1, this.state.volume + 0.25);

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            /natural|google|samantha|victoria|karen|zira|aria/i.test(v.name)
        ) || voices.find((v) => v.lang.startsWith('en'));

      if (preferred) {
        utterance.voice = preferred;
      }
      window.speechSynthesis.speak(utterance);
      void text;
    } catch {
      // Speech synthesis gracefully skipped if unavailable
    }
  }
}

export const audioEngine = new BirthdayAudioEngine();
