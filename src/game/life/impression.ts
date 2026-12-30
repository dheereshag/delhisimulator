import { hygienePenalty } from '../hygiene.ts';
import type { SimState } from '../types.ts';
import { tight } from './body.ts';
import { dressedUp, polish } from './enclave/wardrobe.ts';

/**
 * Some people judge a man by his skin and his height. The game shows it as their mistake, and never makes it.
 * Only the dating app, matrimonial letters and a few relatives use this. Friendship, work, prices and the
 * police do not, and neither does anybody who has met him.
 */
export interface Judge {
  /** How much skin and height weigh for this person, 0 to 1. Leave them out for everybody who does not care. */
  skin?: number;
  height?: number;
}

/** Ready made ones. People who object to all this are `{}`, and should say so. */
export const JUDGES = {
  app: { skin: 1, height: 1 },
  matrimonial: { skin: 1, height: 1 },
  aunts: { skin: 0.6, height: 1 },
  nobody: {},
} as const satisfies Record<string, Judge>;

/** What the prejudice is worth, by skin tone and by height. The middle of both is worth nothing. */
const SKIN = [-1, -1, 0, 0, 0, 0, 1, 1];
const HEIGHT = [-1, 0, 0.5, 1];

/** The most that looks he was born with can take away or add, as a share of how he behaved. */
export const BORN_WITH = 0.1;
/** The same for what he can do something about. */
export const LOOKS_AFTER = 0.25;

const clamp = (value: number, limit = 1): number => Math.max(-limit, Math.min(limit, value));

/** -1 to 1: how this person's prejudice falls on him. Worth at most BORN_WITH of anything; use `impression()`. */
export function looksBias(state: SimState, { skin = 0, height = 0 }: Judge): number {
  const { look } = state.life.body;
  return clamp((skin * SKIN[look.skin] + height * HEIGHT[look.height]) / 2);
}

/** -1 to 1: clean, in clothes that close, and in shape for whatever build he has. */
export function presence(state: SimState): number {
  const { muscle, stamina } = state.life.body;
  const shape = (Math.max(muscle, stamina) - 40) / 50;
  const clean = 1 - hygienePenalty(state) * 2 / 3;
  const dressed = tight(state) ? -1 : dressedUp(state) ? 1 : 0.4;
  return clamp(0.35 * clamp(shape) + 0.4 * clean + 0.25 * dressed + 0.15 * polish(state));
}

/** What somebody makes of him, 0 to 1, when `behaviour` is how he has treated them, 0 to 1. */
export function impression(state: SimState, judge: Judge, behaviour: number): number {
  return Math.max(0, Math.min(1, behaviour * (1 + LOOKS_AFTER * presence(state) + BORN_WITH * looksBias(state, judge))));
}
