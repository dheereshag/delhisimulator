import { dayRoll } from '../../weather.ts';

/** One card each. He never looks at his for long, but his face does. */
export interface Deal { mine: number; his: number; tell: 'sky' | 'toes' }
export type Move = 'fold' | 'stay' | 'raise';

export const ROUNDS = 5;
export const PEANUTS = 10;
const [ANTE, STAKE, RAISED] = [1, 3, 6] as const;
const [LOWEST, CARDS] = [2, 13] as const;
/** From here up he looks at the sky, except when he remembers not to. */
const GOOD = 9;
const HONEST = 0.8;
/** Below this he gives up when somebody raises. */
const TIMID = 8;

export function deal(seed: number, round: number): Deal {
  const card = (salt: number): number => LOWEST + Math.floor(dayRoll(seed, 2300 + round * 7 + salt) * CARDS);
  const his = card(0);
  const honest = dayRoll(seed, 2300 + round * 7 + 2) < HONEST;
  return { mine: card(1), his, tell: (his >= GOOD) === honest ? 'sky' : 'toes' };
}

export const givesUp = ({ his }: Deal, move: Move): boolean => move === 'raise' && his < TIMID;

/** Peanuts won or lost. */
export function settle(deal: Deal, move: Move): number {
  const { mine, his } = deal;
  if (move === 'fold') return -ANTE;
  if (givesUp(deal, move)) return STAKE;
  const stake = move === 'raise' ? RAISED : STAKE;
  return Math.sign(mine - his) * stake;
}

const FACES: Record<number, string> = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
export const cardName = (value: number): string => FACES[value] ?? String(value);
