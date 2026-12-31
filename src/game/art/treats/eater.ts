import { frameOf, paintBody, type Lifter } from '../gym/body.ts';
import type { Clay } from '../gym/clay.ts';
import type { Mouth } from '../gym/head.ts';
import { add, mid, vec, type Vec } from '../gym/vec.ts';

/** The picture one eater is drawn in, and the pixel under his feet. The counter hides him from the hips down. */
export const SEAT = { w: 124, h: 142, foot: [62, 138] } as const;
export const COUNTER = 52;

/** Where a right hand goes: the leaf in the left hand, the three pots, a pocket of air, and his mouth. */
export const PLACES = {
  leaf: vec(-18, -69, 24), sweet: vec(-9, -52, 28), mint: vec(13, -52, 28), chilli: vec(35, -52, 26), air: vec(16, -70, 28), mouth: vec(5, -90, 17), side: vec(22, -58, 16),
} as const;
export type Place = keyof typeof PLACES;

export interface Eating {
  /** Where the hand is. */
  hand: Vec;
  /** 0 upright to 1 with his head right back. */
  back: number;
  mouth: Mouth;
  flush: number;
  blink: boolean;
  /** Which way he is turned, in radians. */
  turn: number;
  breath: number;
  /** Both hands in front of a mouth that is on fire. */
  fan?: number;
}

export const between = (from: Place, to: Place, share: number): Vec => {
  const at = mid(PLACES[from], PLACES[to], share);
  // Never straight through the counter.
  return add(at, vec(0, -5 * Math.sin(Math.PI * share), 0));
};

/** Somebody at the counter, from the belt up. */
export function paintEater(clay: Clay, lifter: Lifter, { hand, back, mouth, flush, blink, turn, breath, fan }: Eating): void {
  const f = frameOf(lifter);
  // Short people stand on a crate, so that everybody's mouth is at about the same height.
  const lift = Math.max(0, 80 - f.hips - f.torso);
  const hip = vec(0, -f.hips - lift, 0);
  const chest = add(hip, vec(0, -f.torso, 1 - back * 5));
  const flap = fan === undefined ? 0 : Math.sin(fan * 24) * 5;
  const hands: [Vec, Vec] = fan === undefined ? [vec(-20, -64, 20), hand] : [vec(-11 - flap, -88, 21), vec(13 + flap, -88, 21)];
  paintBody(clay, lifter, {
    hip, chest, front: vec(Math.sin(turn), 0, Math.cos(turn)), hands, elbows: [vec(-0.8, 1, 0), vec(0.8, 1, 0)],
    ankles: [vec(-8, -5 - lift, 0), vec(8, -5 - lift, 0)], knees: [vec(0, 0, 1), vec(0, 0, 1)], breath,
    head: { yaw: turn * 0.7, nod: Math.round(-4 * back), mouth, blink, flush },
  });
}
