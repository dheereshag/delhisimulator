import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { patchLife } from '../index.ts';
import { track } from '../stats.ts';

export const STRINGS = 4;

export interface Note { at: number; string: number; hz: number }
export interface Song { id: string; title: string; about: string; bpm: number; notes: readonly Note[] }

/** A minor pentatonic with the seventh thrown in, from the open A. */
const HZ = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3] as const;
/** Notes of three rows of the neck share a string, so tunes that rise move to the right. */
const stringOf = (pitch: number): number => Math.min(STRINGS - 1, Math.floor(pitch / 3));

/** Tunes are written in half beats: a number is a note, a dot is a rest, a bar line is for the eye. */
function tune(id: string, title: string, about: string, bpm: number, written: string): Song {
  const half = 30 / bpm;
  const notes = written.replaceAll('|', ' ').split(/\s+/).filter(Boolean).flatMap((mark, i) =>
    mark === '.' ? [] : [{ at: i * half, string: stringOf(+mark), hz: HZ[+mark] }]);
  return { id, title, about, bpm, notes };
}

export const SONGS: readonly Song[] = [
  tune('tap', 'Water at Six', 'Three notes and a lot of waiting, like the tap.', 72,
    '0 . . . 3 . . . | 6 . . . 3 . . . | 0 . . . 3 . . . | 6 . . . 9 . . . | 6 . 6 . 3 . . . | 0 . 3 . 0 . . .'),
  tune('metro', 'Last Train to Lane 9', 'It is late, and it does not hurry.', 84,
    '0 . 3 . 5 . . . | 6 . 5 . 3 . . . | 0 . 3 . 5 . 6 . | 9 . . . 6 . . . | 8 . 6 . 5 . . . | 6 . 5 . 3 . . . | 2 . 3 . 5 . 3 . | 0 . . . 0 . . .'),
  tune('monsoon', 'Shirt on the Line', 'A song about rain, by somebody with one good shirt.', 96,
    '5 . 6 . 8 . 6 . | 5 . 3 . 5 . . . | 5 . 6 . 8 9 8 . | 6 . . . 5 . . . | 3 . 5 . 6 . 5 . | 3 . 2 . 0 . . . | 0 2 3 . 5 . 6 . | 8 . 6 . 5 . . . | 9 . 8 . 6 . 5 . | 6 . 3 . 0 . . .'),
  tune('letter', 'Dear Mum, All Well', 'Fast, because most of it is not true.', 112,
    '0 3 5 . 6 . 5 . | 3 . 5 6 8 . . . | 9 . 8 6 8 . 6 . | 5 . 6 . 3 . . . | 0 3 5 . 6 . 8 . | 9 . 11 . 9 . . . | 8 9 8 6 5 . 6 . | 3 . 5 . 0 . . . | 6 . 9 . 11 . 9 . | 8 6 5 3 5 . . . | 6 5 3 2 3 . 5 . | 0 . 3 . 0 . . .'),
];

// --- Getting better ---

export const TIERS = [
  { from: 0, name: 'A box with wires', learnt: 'The strings and your fingers have not been introduced.' },
  { from: 25, name: 'A tune, if you know which', learnt: 'Fewer dead notes. People on the stairs slow down.' },
  { from: 70, name: 'Music', learnt: 'Chords ring by themselves now.' },
  { from: 150, name: 'Somebody opens a window', learnt: 'Nobody asks you to stop. One person has asked for another.' },
] as const;

/** Songs open up at these practice points, in order. */
const OPENS = [0, 20, 60, 120] as const;

export const practice = ({ life }: SimState): number => life.flat.guitar.practice;
export const tierOf = (state: SimState): number => TIERS.filter(({ from }) => practice(state) >= from).length - 1;
export const songsOpen = (state: SimState): number => OPENS.filter(from => practice(state) >= from).length;
/** Points still missing until the next song, or null when he knows them all. */
export const untilNext = (state: SimState): number | null => {
  const next = OPENS[songsOpen(state)];
  return next === undefined ? null : Math.ceil(next - practice(state));
};

export type Touch = 'clean' | 'dull' | 'missed';

/** Hard fingertips forgive more: seconds off the beat that still ring, and that still sound at all. */
export function touch(offBy: number, tier: number): Touch {
  const late = Math.abs(offBy);
  return late <= 0.1 + tier * 0.015 ? 'clean' : late <= 0.2 + tier * 0.015 ? 'dull' : 'missed';
}

/** What every string costs that was struck when no note was near it. Hitting all of them all the time is not a song. */
const STRAY = 0.03;

export function share(touches: readonly Touch[], strays = 0): number {
  const rang = touches.reduce((sum, one) => sum + (one === 'clean' ? 1 : one === 'dull' ? 0.5 : 0), 0);
  return Math.max(0, rang / Math.max(1, touches.length) - strays * STRAY);
}

export interface Played {
  state: SimState;
  tierUp: boolean;
  song: Song | null;
  /** Better than the last time. The first time is only the first time. */
  best: boolean;
}

/** A quarter of an hour of it. The first of the day counts for the most. */
export function played(before: SimState, songId: string, score: number): Played {
  const { guitar } = before.life.flat;
  const first = guitar.on !== before.day;
  const points = Math.round((6 + 12 * score) * (first ? 1 : 0.4));
  const best = Math.max(guitar.best[songId] ?? 0, score);
  const patched = patchLife(advanceMinutes(before, 15), 'flat', { guitar: { practice: guitar.practice + points, best: { ...guitar.best, [songId]: best }, on: before.day } });
  const state = applyEffects(track(patched, 'songs'), { fun: Math.round((first ? 5 : 2) + 5 * score), energy: -2, xp: { charm: first ? 4 + Math.round(6 * score) : 2 } });
  const more = songsOpen(state) > songsOpen(before);
  return { state, tierUp: tierOf(state) > tierOf(before), song: more ? SONGS[songsOpen(state) - 1] : null, best: score > (guitar.best[songId] ?? 1) };
}

/** What comes through the wall afterwards, by how good he is. */
export const NEIGHBOURS: readonly (readonly string[])[] = [
  ['Is somebody moving furniture?', 'Son, is it broken or are you?', 'The dog has gone downstairs. By himself.', 'We have a baby here. She was asleep.'],
  ['Is that the one from the film? No? No.', 'Better. Not good. Better.', 'Play the bit you know again.', 'The dog came back.'],
  ['Turn it up. Or open the door.', 'My wife is humming it. What have you done.', 'The baby is asleep. Carry on.'],
  ['Once more, and we send up dinner.', 'Even Sushma has stopped talking.', 'My cousin is getting married in June. Think about it.'],
];
