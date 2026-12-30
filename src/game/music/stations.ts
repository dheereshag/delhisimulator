import type { SeasonId } from '../calendar.ts';
import type { Instrument } from './instruments.ts';
import { Melody, ragaFor, type Raga } from './ragas.ts';

export interface Note {
  /** Beats from the start of the bar. */
  at: number;
  instrument: Instrument;
  /** Semitones above Sa. */
  pitch: number;
  /** Length in beats. */
  beats: number;
  gain: number;
}

/** What a station may want to know about the world. */
export interface Mood { hour: number; season: SeasonId; raining: boolean }

export interface Song {
  title: string;
  beatsPerMinute: number;
  beatsPerBar: number;
  /** Pitch of Sa in hertz. */
  sa: number;
  bars: number;
  /** Bars are asked for in order, once each. */
  bar: (index: number) => Note[];
}

type Random = () => number;
type Hit = [at: number, instrument: Instrument, gain: number];

const hits = (list: Hit[]): Note[] => list.map(([at, instrument, gain]) => ({ at, instrument, pitch: 0, beats: 0.5, gain }));
const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

// --- Akash Raga: classical, by the hour ---

const KEHERWA: Instrument[] = ['dha', 'ge', 'na', 'tin', 'na', 'ge', 'dha', 'na'];

function tabla(random: Random, busy: boolean): Note[] {
  const list: Hit[] = KEHERWA.map((stroke, i) => [i / 2, stroke, i % 4 === 0 ? 0.5 : 0.3]);
  if (busy) for (let i = 0; i < 4; i++) if (random() < 0.6) list.push([i + 0.25, pick(random, ['tin', 'na', 'ge']), 0.18]);
  return hits(list);
}

/** Four strings over two bars: Pa, high Sa twice, low Sa. */
function drone(raga: Raga, index: number): Note[] {
  const fifth = raga.up.includes(7) ? -5 : 5 - 12;
  const strings = index % 2 ? [[1, 0], [3, -12]] : [[0, fifth], [2, 0]];
  return strings.map(([at, pitch]) => ({ at, instrument: 'tanpura', pitch: pitch - 12, beats: 4, gain: 0.34 }));
}

const RHYTHMS = [[0, 1, 2, 3], [0, 0.5, 1, 2, 3], [0, 1.5, 2, 3], [0, 0.5, 1, 1.5, 2, 3], [0, 1, 1.5, 2.5, 3]];

function phrase(melody: Melody, random: Random, lead: Instrument, slow: boolean): Note[] {
  const starts = slow ? pick(random, [[0], [0, 2], [0, 1.5]]) : pick(random, RHYTHMS);
  return starts.map((at, i) => {
    const last = i === starts.length - 1;
    const beats = (starts[i + 1] ?? 4) - at;
    return { at, instrument: lead, pitch: last ? melody.rest() : melody.next(), beats: beats * 0.95, gain: slow ? 0.42 : 0.46 };
  });
}

function ragaSong({ hour, season, raining }: Mood, random: Random): Song {
  const raga = ragaFor(hour, season, raining);
  const melody = new Melody(raga, random);
  const lead = pick(random, ['santoor', 'sitar', 'flute'] as const);
  const answer: Instrument = lead === 'flute' ? 'santoor' : 'flute';
  const bars = 56;
  return {
    title: 'Raga ' + raga.name, beatsPerMinute: hour < 6 || hour >= 21 ? 62 : 84, beatsPerBar: 4, sa: 277.2, bars,
    bar: (index) => {
      const opening = index < 8 || index >= bars - 4;
      const resting = index % 8 === 7;
      const voice = opening ? 'flute' : index % 16 < 10 ? lead : answer;
      return [...drone(raga, index), ...(opening ? [] : tabla(random, index % 8 > 5)), ...(resting ? [] : phrase(melody, random, voice, opening))];
    },
  };
}

// --- Dhol FM: bhangra ---

const TUMBI = [[0, 0, 3, 0, 5, 3, 0, -2], [7, 7, 5, 3, 5, 3, 0, 0], [0, 3, 5, 7, 5, 3, 5, 0], [10, 7, 5, 7, 5, 3, 0, 3]];

function dholSong(_mood: Mood, random: Random): Song {
  const riffs = [pick(random, TUMBI), pick(random, TUMBI)];
  const roots = pick(random, [[0, 0, 5, 7], [0, 10, 5, 0], [0, 3, 5, 0]]);
  return {
    title: pick(random, ['Tractor Trance', 'Balle Bypass', 'Lassi Overdrive', 'Cousin’s Wedding (Extended)']), beatsPerMinute: 100, beatsPerBar: 4, sa: 293.7, bars: 48,
    bar: (index) => {
      const section = Math.floor(index / 8);
      const root = roots[Math.floor(index / 2) % 4];
      const swing = (step: number): number => Math.floor(step / 2) + (step % 2 ? 0.66 : 0);
      const drums: Hit[] = [[0, 'dhol', 0.62], [1.66, 'dhol', 0.5], [2, 'dhol', 0.55], [3.66, 'dhol', 0.42]];
      for (let step = 0; step < 8; step++) drums.push([swing(step), 'tilli', step % 2 ? 0.16 : 0.26]);
      if (section > 0) drums.push([1, 'clap', 0.3], [3, 'clap', 0.3]);
      const riff = section === 0 && index < 4 ? [] : riffs[section % 2].map((pitch, step): Note => ({ at: swing(step), instrument: 'tumbi', pitch: pitch + 12, beats: 0.4, gain: 0.4 }));
      const low = section < 1 ? [] : [0, 1.66, 3].map((at): Note => ({ at, instrument: 'bass', pitch: root - 24, beats: 0.8, gain: 0.5 }));
      const call = section === 2 || section === 4 ? [0, 4, 7].map((third, i): Note => ({ at: 0.02 * i, instrument: 'harmonium', pitch: root + third, beats: 1.4, gain: 0.16 })) : [];
      return [...hits(drums), ...riff, ...low, ...call];
    },
  };
}

// --- Chai and Lo-fi ---

const PROGRESSIONS = [
  [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-5, 2, 5, 11]],
  [[5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12], [0, 4, 7, 11]],
  [[-3, 0, 4, 7], [5, 9, 12, 16], [0, 4, 7, 11], [-5, -1, 2, 5]],
];
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14];

function lofiSong(_mood: Mood, random: Random): Song {
  const chords = pick(random, PROGRESSIONS);
  let at = 3;
  const wander = (): number => PENTATONIC[at = Math.max(0, Math.min(PENTATONIC.length - 1, at + pick(random, [-2, -1, -1, 1, 1, 2])))];
  return {
    title: pick(random, ['Rain on a Tin Roof', '3 AM, One More Slide', 'Balcony, Second Cup', 'Last Metro Home']), beatsPerMinute: 74, beatsPerBar: 4, sa: 261.6, bars: 40,
    bar: (index) => {
      const chord = chords[index % 4];
      const notes: Note[] = [{ at: 0, instrument: 'crackle', pitch: 0, beats: 4, gain: 0.5 }];
      chord.forEach((pitch, i) => notes.push({ at: 0.03 * i, instrument: 'keys', pitch, beats: 3, gain: 0.24 }, { at: 2.6 + 0.02 * i, instrument: 'keys', pitch, beats: 1, gain: 0.12 }));
      notes.push({ at: 0, instrument: 'bass', pitch: chord[0] - 24, beats: 1.6, gain: 0.5 }, { at: 2.6, instrument: 'bass', pitch: chord[0] - 24, beats: 0.8, gain: 0.35 });
      if (index >= 4) notes.push(...hits([[0, 'kick', 0.6], [1, 'snare', 0.3], [2.6, 'kick', 0.45], [3, 'snare', 0.3], ...[0, 0.6, 1, 1.6, 2, 2.6, 3, 3.6].map((beat, i): Hit => [beat, 'hat', i % 2 ? 0.08 : 0.13])]));
      if (index % 8 > 3) for (const beat of pick(random, [[0.6, 1.6, 2], [1, 1.6, 3], [0, 2.6]])) notes.push({ at: beat, instrument: 'santoor', pitch: wander(), beats: 1, gain: 0.2 });
      return notes;
    },
  };
}

// --- Old Gold: a film waltz from before he was born ---

const WALTZ = [[0, 0], [5, 0], [7, -1], [0, 0], [9, -1], [5, 0], [7, -1], [0, 0]] as const;
const DADRA: Instrument[] = ['dha', 'na', 'na', 'dha', 'tin', 'na'];

function waltzSong(_mood: Mood, random: Random): Song {
  const tune = Array.from({ length: 8 }, (_, i) => {
    const [root, minor] = WALTZ[i];
    return pick(random, [[0, 4, 7], [7, 4, 0], [4, 7, 12], [12, 7, 4]]).map(step => root % 12 + step + (step === 4 && minor ? -1 : 0));
  });
  return {
    title: pick(random, ['A Holiday for the Rain', 'Horse Cart in the Moonlight', 'Letter Without an Address']), beatsPerMinute: 132, beatsPerBar: 6, sa: 277.2, bars: 32,
    bar: (index) => {
      const [root, minor] = WALTZ[index % 8];
      const chord = [0, 4 + minor, 7].map((step): Note => ({ at: 0, instrument: 'pad', pitch: root - 12 + step, beats: 6, gain: 0.2 }));
      const voice: Instrument = Math.floor(index / 8) % 2 ? 'flute' : 'harmonium';
      const melody = tune[index % 8].map((pitch, i): Note => ({ at: [0, 3, 4.5][i], instrument: voice, pitch, beats: [2.8, 1.4, 1.4][i], gain: voice === 'flute' ? 0.36 : 0.22 }));
      return [...chord, { at: 0, instrument: 'bass', pitch: root - 24, beats: 2.5, gain: 0.45 }, ...hits(DADRA.map((stroke, i): Hit => [i, stroke, i % 3 ? 0.2 : 0.38])), ...melody];
    },
  };
}

export const STATIONS = {
  akash: { name: 'Radio Raga', frequency: '98.3', blurb: 'The right raga for the hour. The hour is never right.', compose: ragaSong },
  dhol: { name: 'Big Drum FM', frequency: '92.7', blurb: 'For weddings, tractors and shortcuts.', compose: dholSong },
  lofi: { name: 'Chai and Lo-fi', frequency: '104.0', blurb: 'Beats to stare at spreadsheets to.', compose: lofiSong },
  geet: { name: 'Old Gold', frequency: '100.1', blurb: 'Songs your landlady knows all the words to.', compose: waltzSong },
} as const satisfies Record<string, { name: string; frequency: string; blurb: string; compose: (mood: Mood, random: Random) => Song }>;

export type StationId = keyof typeof STATIONS;
