import { clamp, type Flat } from './field.ts';
import type { Outcome } from './rally.ts';

/** Degrees from straight, and how far from the bat somebody would have to stand to stop it. */
interface Hit { way: number; far: number }

/** Balls a captain keeps in his head, and how far apart two of them still count as the same shot, in degrees. */
const MEMORY = 6;
const SAME = 20;
/** Nobody has more than this many people to spare. */
const MOST = 2;
const DEPTH = { 0: 8.5, 4: 15, 6: 25 } as const;

/** A captain who notices where the ball keeps going, and puts somebody there. */
export class Watch {
  /** He has moved somebody since the ball before. */
  moved = false;
  private readonly patience: number;
  private hits: Hit[] = [];
  private covers: Hit[] = [];

  /** `patience` is how many times it takes. */
  constructor(patience: number) {
    this.patience = patience;
  }

  /** Only what cost runs is worth remembering. */
  remember({ way, runs, boundary }: Outcome): void {
    this.hits = [...this.hits, ...(way !== null && runs ? [{ way, far: DEPTH[boundary] }] : [])].slice(-MEMORY);
    const before = this.covers;
    this.covers = this.favourites();
    this.moved = this.covers.some(({ way: now }) => !before.some(old => Math.abs(old.way - now) < SAME));
  }

  /** The latest of every shot that has been played too often. */
  private favourites(): Hit[] {
    const chosen: Hit[] = [];
    for (const hit of [...this.hits].reverse()) {
      const often = this.hits.filter(({ way }) => Math.abs(way - hit.way) < SAME).length;
      if (often >= this.patience && !chosen.some(({ way }) => Math.abs(way - hit.way) < SAME)) chosen.push(hit);
    }
    return chosen.slice(0, MOST);
  }

  /** Sends whoever is nearest to each of those places. */
  place(spots: readonly Flat[]): Flat[] {
    const placed = [...spots];
    const free = new Set(placed.keys());
    for (const cover of this.covers) {
      const to = spotFor(cover);
      const nearest = [...free].reduce((a, b) => gap(placed[a], to) < gap(placed[b], to) ? a : b);
      placed[nearest] = to;
      free.delete(nearest);
    }
    return placed;
  }
}

const gap = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);

function spotFor({ way, far }: Hit): Flat {
  const angle = way * Math.PI / 180;
  return { x: clamp(Math.sin(angle) * far, -16.5, 16.5), z: clamp(1.3 + Math.cos(angle) * far, 2, 27) };
}
