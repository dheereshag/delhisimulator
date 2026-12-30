import type { Face } from '../../life/papers.ts';

/** What the operator wants, and where he wants the chin while he says it. */
export const ORDERS = [
  { words: 'Chin up.', x: 0, y: -0.5 }, { words: 'Less chin.', x: 0.1, y: 0.35 }, { words: 'More to the wall.', x: 0.6, y: 0 },
  { words: 'The other wall.', x: -0.6, y: 0.1 }, { words: 'Normal chin.', x: 0, y: 0 }, { words: 'Both ears, please.', x: 0, y: 0.15 },
] as const;

const EACH = 2.5;
const [DRIFT, PUSH] = [0.75, 2.6];
/** The lamp is on for this long before the shutter, and the shutter has never waited for anybody. */
export const LAMP = 0.85;
/** How far off the frame may be. */
export const ROOM = 0.4;
/** Eyes start to water after so many seconds of being serious. */
const SERIOUS = 2.1;

export interface PoseInput { x: number; y: number; hold: boolean }

/** His head, his mouth and his eyes, against a machine that decides by itself. */
export class Pose {
  x = 0.2;
  y = 0;
  smile = 0.2;
  /** 1 is a tear, and eyes that close by themselves. */
  water = 0;
  startle = 0;
  time = 0;
  taken: Face | null = null;
  readonly shutter: number;
  readonly orders: readonly typeof ORDERS[number][];
  private vx = 0;
  private vy = 0;

  constructor(roll: () => number, rounds = 3) {
    const first = Math.floor(roll() * ORDERS.length);
    this.orders = Array.from({ length: rounds }, (_, i) => ORDERS[(first + i * 2) % ORDERS.length]);
    this.shutter = rounds * EACH + 0.6 + roll() * 2.6;
  }

  get order(): typeof ORDERS[number] {
    return this.orders[Math.min(this.orders.length - 1, Math.floor(this.time / EACH))];
  }
  get lamp(): boolean {
    return this.time > this.shutter - LAMP && !this.taken;
  }
  /** Out of the frame by so much. */
  get off(): number {
    return Math.hypot(this.x - this.order.x, this.y - this.order.y);
  }

  step(dt: number, { x, y, hold }: PoseInput): void {
    if (this.taken) return;
    const dark = this.lamp;
    this.time += dt;
    this.vx += (x * PUSH + Math.sin(this.time * 1.9) * DRIFT) * dt;
    this.vy += (y * PUSH + Math.cos(this.time * 1.3) * DRIFT * 0.8) * dt;
    this.vx *= Math.exp(-2.4 * dt);
    this.vy *= Math.exp(-2.4 * dt);
    this.x = Math.max(-1, Math.min(1, this.x + this.vx * dt));
    this.y = Math.max(-1, Math.min(1, this.y + this.vy * dt));
    this.smile = Math.max(0, Math.min(1, this.smile + (hold ? -4 : 0.42) * dt));
    this.water = Math.max(0, Math.min(1, this.water + (hold ? 1 / SERIOUS : -0.8) * dt));
    this.startle = Math.max(0, this.startle - dt / LAMP);
    if (!dark && this.lamp && !hold) this.startle = 1;
    if (hold) this.startle = Math.max(0, this.startle - 5 * dt);
    if (this.time >= this.shutter) this.taken = this.face();
  }

  /** What there would be to see at this moment. */
  face(): Face {
    if (this.water >= 1) return 'blink';
    if (this.off > ROOM) return 'crooked';
    if (this.smile > 0.5) return 'smile';
    return this.startle > 0 ? 'surprised' : 'calm';
  }
}

export const evenly = (seed: number): (() => number) => {
  let at = seed;
  return () => {
    at = (at * 9301 + 49297) % 233280;
    return at / 233280;
  };
};
