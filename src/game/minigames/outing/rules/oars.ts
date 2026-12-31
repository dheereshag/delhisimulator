export const WATER = { w: 210, far: 1250, time: 46 } as const;
export interface Floating { kind: 'lily' | 'ducks' | 'boat'; x: number; at: number; drift: number; hit: boolean }
export type OarEvent = 'stroke' | 'crab' | 'bump' | 'brush' | 'bank' | 'end';

const PULL = 34;
const DRAG = 0.55;
const FASTEST = 74;
/** Degrees that one oar turns him, and how quickly the water straightens him again. */
const TURN = 19;
const LIMIT = 72;
/** Pulling again before the oar is back catches nothing but water. */
const RECOVERS = 0.34;
const SIZE = { lily: 13, ducks: 15, boat: 22 } as const;

export function drifting(roll: () => number): Floating[] {
  return Array.from({ length: 11 }, (_, i) => {
    const kind = (['lily', 'ducks', 'boat'] as const)[i % 5 === 4 ? 2 : i % 2];
    return { kind, x: 26 + roll() * (WATER.w - 52), at: 170 + i * 92 + roll() * 30, drift: kind === 'lily' ? 0 : (roll() < 0.5 ? -1 : 1) * (9 + roll() * 9), hit: false };
  });
}

/** Two oars. Each of them only knows one direction. */
export class Oars {
  x = WATER.w / 2;
  at = 0;
  speed = 0;
  turn = 0;
  left: number = WATER.time;
  bumps = 0;
  readonly rest = { left: 0, right: 0 };
  readonly floating: Floating[];

  constructor(roll: () => number) {
    this.floating = drifting(roll);
  }

  /** The left oar turns the bow to the right. This is the whole secret. */
  pull(side: 'left' | 'right'): OarEvent {
    const early = this.rest[side] > 0;
    this.rest[side] = RECOVERS;
    if (early) {
      this.speed *= 0.72;
      return 'crab';
    }
    this.speed = Math.min(FASTEST, this.speed + PULL * (this.rest[side === 'left' ? 'right' : 'left'] > 0 ? 1.15 : 0.9));
    this.turn = Math.max(-LIMIT, Math.min(LIMIT, this.turn + (side === 'left' ? TURN : -TURN)));
    return 'stroke';
  }

  step(dt: number): OarEvent[] {
    if (this.over) return [];
    this.left = Math.max(0, this.left - dt);
    this.rest.left = Math.max(0, this.rest.left - dt);
    this.rest.right = Math.max(0, this.rest.right - dt);
    this.speed *= Math.exp(-DRAG * dt);
    this.turn *= Math.exp(-0.8 * dt);
    const angle = this.turn * Math.PI / 180;
    this.at += Math.cos(angle) * this.speed * dt;
    this.x += Math.sin(angle) * this.speed * 1.5 * dt;
    const events = [...this.banks(), ...this.floats(dt)];
    return this.over ? [...events, 'end'] : events;
  }

  private banks(): OarEvent[] {
    const inside = Math.max(14, Math.min(WATER.w - 14, this.x));
    if (inside === this.x) return [];
    this.x = inside;
    this.turn *= -0.5;
    this.speed *= 0.4;
    return ['bank'];
  }

  private floats(dt: number): OarEvent[] {
    const events: OarEvent[] = [];
    for (const each of this.floating) {
      each.x += each.drift * dt;
      if (each.x < 18 || each.x > WATER.w - 18) each.drift *= -1;
      if (each.hit || Math.abs(each.at - this.at) > SIZE[each.kind] || Math.abs(each.x - this.x) > SIZE[each.kind]) continue;
      each.hit = true;
      this.speed *= each.kind === 'lily' ? 0.55 : 0.35;
      if (each.kind !== 'lily') this.bumps++;
      events.push(each.kind === 'lily' ? 'brush' : 'bump');
    }
    return events;
  }

  get over(): boolean {
    return this.left <= 0 || this.at >= WATER.far;
  }

  get quality(): number {
    if (this.at < WATER.far) return 0.3 * this.at / WATER.far;
    return Math.max(0.3, Math.min(1, 0.55 + this.left / WATER.time * 1.4 - this.bumps * 0.14));
  }
}
