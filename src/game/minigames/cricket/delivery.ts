import { foresee, lob, newBall, RADIUS, type Ball } from './ball.ts';
import { clamp, type Vec } from './field.ts';

export const DELIVERIES = {
  pace: { label: 'Fast ball', speed: 17.5, turn: 0, swing: 0 },
  slower: { label: 'Slower ball', speed: 12, turn: 0, swing: 0 },
  offbreak: { label: 'Off break, turns right', speed: 11.5, turn: 1.9, swing: 0 },
  legbreak: { label: 'Leg break, turns left', speed: 11.5, turn: -1.9, swing: 0 },
  outswing: { label: 'Outswinger', speed: 15.5, turn: 0.3, swing: 3.4 },
  inswing: { label: 'Inswinger', speed: 15.5, turn: -0.3, swing: -3.4 },
  moon: { label: 'Moon ball', speed: 6.6, turn: 0, swing: 0 },
} as const;

export type DeliveryId = keyof typeof DELIVERIES;

export interface Delivery {
  kind: DeliveryId;
  /** Where it pitches: metres right of middle stump, and metres in front of the batter's stumps. */
  line: number;
  length: number;
  /** 1 is what is usual for the kind. */
  pace: number;
}

/** Lengths by what a batter calls them. */
export const LENGTHS = { yorker: 1.5, full: 3.1, good: 4.9, short: 7.4, bouncer: 9.2 } as const;
export type LengthId = keyof typeof LENGTHS;

export function lengthName(metres: number): LengthId {
  const names = Object.keys(LENGTHS) as LengthId[];
  return names.reduce((best, name) => Math.abs(LENGTHS[name] - metres) < Math.abs(LENGTHS[best] - metres) ? name : best);
}

export const HAND: Vec = { x: 0.32, y: 1.95, z: 14.4 };
/** With the baby asleep nobody may bowl faster than this. */
export const HUSH = 12;

const STILL = { wind: 0, wet: 0 };

/** Lets go of the ball so that it pitches where it was meant to, however long it spends in the air. */
export function release({ kind, line, length, pace }: Delivery, limit = Infinity): Ball {
  const { speed, turn, swing } = DELIVERIES[kind];
  const target = { x: line, y: RADIUS, z: Math.max(length, 0.4) };
  const seconds = Math.hypot(HAND.z - target.z, HAND.x - target.x) / Math.min(limit, speed * pace);
  const aim = { ...target };
  let ball = newBall(HAND, lob(HAND, aim, seconds), { turn, swing });
  // A bowler learns how much to allow for drift and drag by missing first.
  for (let i = 0; i < 3; i++) {
    const { x, z } = foresee(ball, seconds + 1, STILL, 1 / 120).find(({ bounces }) => bounces > 0)!;
    aim.x += target.x - x;
    aim.z += target.z - z;
    ball = newBall(HAND, lob(HAND, aim, seconds), { turn, swing });
  }
  return ball;
}

/** What the bowler meant, blurred by how well he let go. `error` is 0 for perfect. */
export function astray(delivery: Delivery, error: number, side: number, along: number): Delivery {
  return {
    ...delivery,
    line: clamp(delivery.line + side * error * 0.8, -1.7, 1.7),
    length: clamp(delivery.length + along * error * 2.6, 0.5, 11),
    pace: delivery.pace * (1 - 0.12 * error),
  };
}
