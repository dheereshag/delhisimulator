import type { WashId } from '../../hygiene.ts';
import { STILL, type Stance } from '../figure/portrait.ts';

/** Whether he has a bucket and a mug, or a shower head of his own. */
export type Bath = 'bucket' | 'head';

/** Seconds each of them takes to watch. */
export const LASTS: Record<WashId, number> = { brush: 4.8, shower: 4.6, shampoo: 5, perfume: 3 };
export const behindCurtain = (id: WashId): boolean => id === 'shower' || id === 'shampoo';

/** 0 before `from`, 1 after `to`, and a straight line between. */
export const along = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
/** Goes up at `from` and has come down again at `to`. */
const held = (t: number, from: number, to: number, move = 0.22): number => Math.min(along(t, from, from + move), 1 - along(t, to - move, to));

/** Without his bag. */
const AT_HOME: Stance = { ...STILL, unladen: true };

// --- At the mirror ---

export const BRUSHING = { from: 0.3, turn: 1.6, to: 2.9 } as const;
export const SPIT = { from: 2.9, to: 3.4 } as const;
const RINSE = { from: 3.4, to: 4.1 } as const;

function brushing(t: number): Stance {
  const scrub = held(t, BRUSHING.from, BRUSHING.to, 0.1);
  const side = 1 - 2 * along(t, BRUSHING.turn - 0.15, BRUSHING.turn + 0.15);
  const bend = held(t, SPIT.from, SPIT.to, 0.16);
  const rinsing = t >= RINSE.from;
  return {
    ...AT_HOME, look: side * 0.2 * scrub, nod: 2.5 * bend - 1.5 * held(t, RINSE.from, RINSE.to), slouch: 9 * bend,
    gesture: rinsing ? 'sip' : 'brush', raised: rinsing ? held(t, RINSE.from, RINSE.to, 0.18) : held(t, 0, SPIT.from + 0.1),
    stray: { x: Math.sin(t * 24) * 2.2 * scrub, y: Math.cos(t * 12) * scrub, z: 0 },
    foam: 0.95 * along(t, 0.6, 2.4) * (1 - along(t, SPIT.from + 0.15, RINSE.from + 0.3)),
    blink: rinsing && t < RINSE.to - 0.2, grin: t > RINSE.to,
  };
}

/** When the bottle is pressed. */
export const PUFFS = [0.55, 1.15] as const;
const SMELLED = 2.1;

function perfuming(t: number): Stance {
  const sniff = held(t, 1.5, SMELLED, 0.2);
  return {
    ...AT_HOME, look: 0.22 * held(t, 0.2, 1.4) - 0.2 * sniff, nod: 2 * sniff, gesture: 'spray', raised: held(t, 0.05, 1.6),
    blink: PUFFS.some(puff => t > puff && t < puff + 0.2) || sniff > 0.8, grin: t > SMELLED,
  };
}

// --- Behind the curtain ---

/** When a mug is poured over his head. */
const POURS: Record<'shower' | 'shampoo', readonly number[]> = { shower: [0.35, 1.7, 3.05], shampoo: [0.2, 3.2, 3.85] };
const POUR = { shower: 1.1, shampoo: 0.65 } as const;
export const LATHERING = { from: 1, to: 3.25 } as const;

/** How much water is coming down on him, 0 to 1. */
export function waterOn(id: 'shower' | 'shampoo', bath: Bath, t: number): number {
  if (bath === 'bucket') return Math.max(...POURS[id].map(from => held(t, from + 0.2, from + POUR[id], 0.1)));
  const running = held(t, 0.15, LASTS[id] - 0.35);
  return id === 'shampoo' ? Math.min(running, 1 - held(t, LATHERING.from, LATHERING.to, 0.1)) : running;
}
export const latherAt = (t: number): number => along(t, 1.1, 2.7) * (1 - along(t, LATHERING.to + 0.2, LASTS.shampoo - 0.4));

function lathering(t: number): Stance {
  return {
    ...STILL, gesture: 'scrub', raised: held(t, LATHERING.from, LATHERING.to), blink: true, nod: 1.5,
    stray: { x: Math.sin(t * 17) * 2, y: Math.cos(t * 17) * 2.4, z: 0 }, sway: Math.sin(t * 8) * 0.5,
  };
}

function underWater(id: 'shower' | 'shampoo', bath: Bath, t: number): Stance {
  const pour = bath === 'bucket' ? POURS[id].find(from => t >= from && t < from + POUR[id]) : undefined;
  const wet = waterOn(id, bath, t);
  const hum = { ...STILL, look: Math.sin(t * 2.6) * 0.16, sway: Math.sin(t * 2.6) * 0.7, blink: wet > 0.3, nod: -wet };
  if (pour !== undefined) return { ...hum, look: 0, gesture: 'pour', raised: held(t, pour, pour + POUR[id], 0.18) };
  if (bath === 'head') return { ...hum, gesture: 'hair', raised: held(t, 0.9, 2.1), stray: { x: Math.sin(t * 9) * 1.6, y: 0, z: 0 } };
  return hum;
}

/** How he stands at this second of it. */
export function stanceAt(id: WashId, bath: Bath, t: number): Stance {
  if (id === 'brush') return brushing(t);
  if (id === 'perfume') return perfuming(t);
  const washing = id === 'shampoo' && t > LATHERING.from && t < LATHERING.to;
  const stance = { ...(washing ? lathering(t) : underWater(id, bath, t)), lather: id === 'shampoo' ? latherAt(t) : 0 };
  return t > LASTS[id] - 0.45 ? { ...stance, blink: false, grin: true, nod: 0, look: 0, sway: 0 } : stance;
}

/** The frame of the small man on the floor plan at the same second. */
export function frameAt(id: WashId, bath: Bath, t: number): number {
  const { gesture, raised } = stanceAt(id, bath, t);
  if (!behindCurtain(id)) return id === 'brush' && t > SPIT.from && t < SPIT.to ? 2 : raised > 0.5 ? Math.floor(t * 9) % 2 : 0;
  if (raised < 0.5) return 3;
  return gesture === 'pour' ? 4 : 5;
}
