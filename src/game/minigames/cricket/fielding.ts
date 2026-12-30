import type { Step } from './ball.ts';
import { clamp, distance, GROUND, PITCH, type Flat } from './field.ts';

/** How good a side is in the field, each from 0 to 1. */
export interface FieldSkill {
  legs: number;
  hands: number;
  arm: number;
}

export type Doing = 'ready' | 'run' | 'dive' | 'down' | 'gather' | 'hold' | 'throw' | 'catch' | 'fumble';

export interface Fielder {
  id: number;
  home: Flat;
  p: Flat;
  /** Metres a second, for his legs and the way he faces. */
  v: Flat;
  doing: Doing;
  /** Seconds until he can do something else. */
  busy: number;
  skill: FieldSkill;
}

export const newFielder = (id: number, home: Flat, skill: FieldSkill): Fielder =>
  ({ id, home, p: { ...home }, v: { x: 0, z: 0 }, doing: 'ready', busy: 0, skill });

export const paceOf = ({ skill }: Fielder): number => 3.5 + 1.7 * skill.legs;
export const throwSpeed = ({ skill }: Fielder): number => 13 + 9 * skill.arm;
/** Seconds to pick it up, turn round and let go. This is where a single comes from. */
export const pickUp = ({ skill }: Fielder): number => 0.75 - 0.3 * skill.arm;

/** What he can take without diving, and with everything he has. */
export const REACH = { arm: 0.8, dive: 1.75, high: 2.15 } as const;

/** Runs towards a spot and slows down only on arrival. */
export function runTo(fielder: Fielder, to: Flat, dt: number, share = 1): void {
  const far = distance(fielder.p, to);
  const top = paceOf(fielder) * share;
  const want = far < 0.08 ? 0 : Math.min(top, far / 0.12);
  const [ux, uz] = far ? [(to.x - fielder.p.x) / far, (to.z - fielder.p.z) / far] : [0, 0];
  const ease = Math.min(1, dt * 9);
  fielder.v.x += (ux * want - fielder.v.x) * ease;
  fielder.v.z += (uz * want - fielder.v.z) * ease;
  fielder.p.x = clamp(fielder.p.x + fielder.v.x * dt, -GROUND.side + 0.5, GROUND.side - 0.5);
  fielder.p.z = clamp(fielder.p.z + fielder.v.z * dt, GROUND.back + 0.4, GROUND.front - 0.6);
  fielder.doing = Math.hypot(fielder.v.x, fielder.v.z) > 0.7 ? 'run' : 'ready';
}

export interface Chance { step: Step; seconds: number }

/** The first moment at which he can get to the ball, if he can see where it is going. */
export function intercept(fielder: Fielder, path: readonly Step[], reaction = 0): Chance | null {
  const pace = paceOf(fielder) * 0.94;
  for (const step of path) {
    if (step.y > REACH.high - 0.15) continue;
    const seconds = fielder.busy + reaction + Math.max(0, distance(fielder.p, step) - 0.55) / pace;
    if (seconds <= step.t) return { step, seconds: step.t };
  }
  const last = path.at(-1);
  return last ? { step: last, seconds: Math.max(last.t, reaction + distance(fielder.p, last) / pace) } : null;
}

/** How likely he is to hold a ball that has not bounced. Height, pace, a dive and one hand all make it harder. */
export function catchChance({ hands }: FieldSkill, speed: number, diving: boolean, oneHanded: boolean): number {
  const hard = clamp((speed - 9) / 18, 0, 1) * 0.55 + (diving ? 0.32 : 0) + (oneHanded ? 0.22 : 0);
  return clamp(0.8 + 0.2 * hands - hard * (1.25 - 0.8 * hands), 0.04, 0.99);
}

/** Ground balls are mostly stopped; hard ones sometimes go through the legs. */
export function stopChance({ hands }: FieldSkill, speed: number, diving: boolean): number {
  return clamp(0.97 - clamp((speed - 10) / 16, 0, 1) * (0.5 - 0.4 * hands) - (diving ? 0.22 * (1 - hands) : 0), 0.3, 0.99);
}

/** Seconds between the player's key and the ball. Within the first figure he cannot drop it. */
const GRAB = { sure: 0.11, likely: 0.26 } as const;

/** His own timing replaces most of the luck. No key at all leaves it to the fielder's nerves. */
export function grabChance(natural: number, offset: number | null): number {
  if (offset === null) return natural * 0.55;
  const off = Math.abs(offset);
  if (off <= GRAB.sure) return 1;
  return off <= GRAB.likely ? 0.55 + natural * 0.35 : natural * 0.3;
}

const STUMP_SPOTS: readonly Flat[] = PITCH.stumps.map((z, end) => ({ x: 0.45, z: z + (end ? 0.5 : -0.5) }));
export const behindStumps = (end: 0 | 1): Flat => STUMP_SPOTS[end];

/** Where the other four stand. The bowler makes five. */
export const FIELDS = {
  spread: [[-13, 17], [12.5, 15], [-4.5, 26], [5.5, 25]],
  ring: [[-9.5, 10], [10, 11], [-5, 21], [5, 21]],
  offside: [[9.5, 8], [13, 17], [4, 26], [-9, 20]],
  legside: [[-9.5, 8], [-13, 18], [-3.5, 26], [9, 18]],
  deep: [[-13.5, 23], [-1, 28], [13, 22], [15.5, 10]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;
export type FieldId = keyof typeof FIELDS;
