import { KITES, LINES, type KiteId, type LineId } from '../../life/kites.ts';
import type { PaperId } from './art.ts';
import type { Random } from './flight.ts';
import type { Rival, Rules } from './match.ts';
import { asRival, FLYERS, stranger } from './rivals.ts';

export type RoundMode = 'ladder' | 'evening' | 'cup';

/** What the terrace tells the game. */
export interface KiteRound {
  mode: RoundMode;
  /** Place of the other one on the ladder. */
  tier: number;
  rack: readonly KiteId[];
  line: LineId;
  /** Teach him first. */
  lesson: boolean;
  /** The clothes he has on. */
  texture: string;
  /** His own radio is off, so the next roof provides. */
  music: boolean;
}

/** Cuts that win the Independence Day cup. */
export const CUP_CUTS = 5;

interface Plan extends Pick<Rules, 'lead' | 'seconds' | 'atOnce'> {
  title: (tier: number) => string;
  target: (tier: number) => number;
  next: (came: number, tier: number, random: Random) => Rival;
}

const PLANS: Record<RoundMode, Plan> = {
  ladder: {
    title: tier => FLYERS[tier].name,
    // Pappu has only two sheets of homework.
    target: tier => tier === 0 ? 2 : 3,
    lead: true,
    seconds: 180,
    atOnce: () => 1,
    next: (_came, tier) => asRival(FLYERS[tier]),
  },
  evening: {
    title: () => 'Everybody',
    target: () => 0,
    seconds: 600,
    atOnce: came => came < 3 ? 1 : came < 8 ? 2 : 3,
    next: (came, _tier, random) => stranger(came, random),
  },
  cup: {
    title: () => 'Independence Day cup',
    target: () => CUP_CUTS,
    seconds: 210,
    atOnce: came => came < 1 ? 1 : 2,
    next: (came, _tier, random) => ({ ...stranger(came, random, 0.9), design: 'tricolour' }),
  },
};

export const roundTitle = ({ mode, tier }: KiteRound): string => PLANS[mode].title(tier);

export function rulesFor({ mode, tier, rack, line }: KiteRound, random: Random): Rules {
  const { target, lead, seconds, atOnce, next } = PLANS[mode];
  return {
    rack: rack.map(id => ({ kite: KITES[id], design: id satisfies PaperId })),
    line: LINES[line], target: target(tier), lead, seconds, atOnce, next: came => next(came, tier, random),
    // Beginners have enough to look at.
    birds: tier > 0 || mode !== 'ladder' || line === 'chamak',
    snags: line === 'chamak',
  };
}
