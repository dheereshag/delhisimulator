import type { SeasonId } from '../calendar.ts';

/** Semitones above Sa. Ragas climb by one ladder and come down by another. */
export interface Raga {
  name: string;
  up: readonly number[];
  down: readonly number[];
  /** The note it keeps returning to. */
  home: number;
  /** Turns of phrase that make it recognizable. */
  phrases: readonly (readonly number[])[];
}

const RAGAS = {
  bhairav: { name: 'Bhairav', up: [0, 1, 4, 5, 7, 8, 11, 12], down: [12, 11, 8, 7, 5, 4, 1, 0], home: 8, phrases: [[4, 5, 8, 8, 7], [4, 5, 4, 1, 0], [7, 8, 11, 12]] },
  jaunpuri: { name: 'Jaunpuri', up: [0, 2, 5, 7, 8, 10, 12], down: [12, 10, 8, 7, 5, 3, 2, 0], home: 7, phrases: [[2, 5, 7, 8, 7], [10, 8, 7, 5, 3], [5, 7, 8, 10, 12]] },
  sarang: { name: 'Vrindavani Sarang', up: [0, 2, 5, 7, 11, 12], down: [12, 10, 7, 5, 2, 0], home: 2, phrases: [[-1, 0, 2, 5, 2], [5, 7, 10, 7, 5, 2], [7, 11, 12]] },
  bhimpalasi: { name: 'Bhimpalasi', up: [-2, 0, 3, 5, 7, 10, 12], down: [12, 10, 9, 7, 5, 3, 2, 0], home: 5, phrases: [[-2, 0, 5], [5, 3, 7, 5], [5, 7, 10, 9, 7]] },
  yaman: { name: 'Yaman', up: [-1, 2, 4, 6, 9, 11, 12], down: [12, 11, 9, 7, 6, 4, 2, 0], home: 4, phrases: [[-1, 2, 4], [4, 6, 9, 7], [7, 6, 4, 2, 0], [-1, 2, 0]] },
  bageshri: { name: 'Bageshri', up: [0, 3, 5, 9, 10, 12], down: [12, 10, 9, 5, 3, 2, 0], home: 5, phrases: [[5, 9, 10, 9, 5], [3, 5, 9, 5, 3], [3, 2, 0]] },
  malkauns: { name: 'Malkauns', up: [0, 3, 5, 8, 10, 12], down: [12, 10, 8, 5, 3, 0], home: 5, phrases: [[3, 5, 8, 5], [8, 10, 12], [5, 3, 5, 3, 0]] },
  megh: { name: 'Megh', up: [0, 2, 5, 7, 10, 12], down: [12, 10, 7, 5, 2, 0], home: 2, phrases: [[2, 5, 7], [5, 2, 5, 2, 0], [7, 10, 12]] },
  bahar: { name: 'Bahar', up: [0, 3, 5, 9, 10, 11, 12], down: [12, 10, 7, 5, 3, 5, 2, 0], home: 5, phrases: [[5, 9, 11, 12], [10, 7, 5, 3, 5], [5, 2, 0]] },
} as const satisfies Record<string, Raga>;

/** Every raga has its hour. Rain and spring have their own, whatever the clock says. */
export function ragaFor(hour: number, season: SeasonId, raining: boolean): Raga {
  if (raining) return RAGAS.megh;
  if (season === 'spring' && hour >= 9 && hour < 17) return RAGAS.bahar;
  if (hour < 4) return RAGAS.malkauns;
  if (hour < 8) return RAGAS.bhairav;
  if (hour < 11) return RAGAS.jaunpuri;
  if (hour < 15) return RAGAS.sarang;
  if (hour < 17) return RAGAS.bhimpalasi;
  if (hour < 21) return RAGAS.yaman;
  return hour < 23 ? RAGAS.bageshri : RAGAS.malkauns;
}

/** A tune that wanders the ladder, now and then falls into a known phrase, and rests on the home note. */
export class Melody {
  private readonly raga: Raga;
  private readonly random: () => number;
  private queue: number[] = [];
  private at = 0;
  private rising = true;

  constructor(raga: Raga, random: () => number) {
    this.raga = raga;
    this.random = random;
  }

  next(): number {
    if (!this.queue.length && this.random() < 0.22) this.queue = [...this.raga.phrases[Math.floor(this.random() * this.raga.phrases.length)]];
    return this.at = this.queue.shift() ?? this.step();
  }

  /** Somewhere to stop for breath: the closest of Sa, Pa when he has it, and the home note. */
  rest(): number {
    const { up, home } = this.raga;
    const stops = [0, home, 12, ...(up.includes(7) ? [7] : [])];
    this.queue = [];
    return this.at = stops.reduce((best, stop) => Math.abs(stop - this.at) < Math.abs(best - this.at) ? stop : best);
  }

  private step(): number {
    const { up, down } = this.raga;
    if (this.at >= 12) this.rising = false;
    else if (this.at <= 0) this.rising = true;
    else if (this.random() < 0.2) this.rising = !this.rising;
    const found = this.rising ? up.find(note => note > this.at) : down.find(note => note < this.at);
    return found ?? (this.rising ? 12 : 0);
  }
}
