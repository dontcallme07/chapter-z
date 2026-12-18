export interface AudioTrackConfig {
  id: string;
  title: string;
  artist: string;
  filePath: string;
  tempoBpm: number;
  mood: 'romantic' | 'mashup' | 'celebration';
}

import heroSunsetBackground from '../assets/images/hero_sunset_mountains_1797523471374.jpg';
import { publicAsset } from '../utils/publicAsset';

export const MEDIA_CONFIG = {
  heroSunsetBackground,
  avocadoCharacter: publicAsset('assets/aistudio/WhatsApp_Image_2026-12-15_at_9.19.56_PM_b9edb1c0.jpeg'),
};

/**
 * Audio Track Configuration
 * Place licensed MP3 files in /public/audio/ matching these exact filePaths:
 *   1. public/audio/pehli-nazar-mein.mp3
 *   2. public/audio/romantic-mashup.mp3
 *   3. public/audio/celebration-theme.mp3
 * When local MP3 files are not present yet, the built-in Web Audio ambient
 * synthesizer automatically plays a smooth original romantic instrumental.
 */
export const AUDIO_TRACKS: AudioTrackConfig[] = [
  {
    id: 'pehli-nazar',
    title: 'Pehli Nazar Mein',
    artist: 'Atif Aslam (Add MP3 in /public/audio/pehli-nazar-mein.mp3)',
    filePath: '/audio/pehli-nazar-mein.mp3',
    tempoBpm: 76,
    mood: 'romantic',
  },
  {
    id: 'romantic-mashup',
    title: 'Romantic Acoustic Mashup',
    artist: 'Atif & Arijit Style (Add MP3 in /public/audio/romantic-mashup.mp3)',
    filePath: '/audio/romantic-mashup.mp3',
    tempoBpm: 82,
    mood: 'mashup',
  },
  {
    id: 'celebration',
    title: 'Birthday Celebration Melody',
    artist: 'Festive Instrumental',
    filePath: '/audio/celebration-theme.mp3',
    tempoBpm: 112,
    mood: 'celebration',
  },
];

export const SECTION_LINKS = [
  { id: 'hero', num: '01', label: 'Birthday Hero' },
  { id: 'balloons', num: '02', label: 'Balloon Celebration' },
  { id: 'games', num: '03', label: 'Games Menu' },
  { id: 'avocado-runner', num: '04', label: 'Avocado Runner' },
  { id: 'lucky-spin', num: '05', label: 'Lucky Spin' },
  { id: 'letter', num: '06', label: 'Birthday Letter' },
  { id: 'cake', num: '07', label: '3D Cake & Candles' },
  { id: 'celebration', num: '08', label: 'Final Celebration' },
];
