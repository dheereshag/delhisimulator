import { clamp, type Craft, type LineMove } from './flight.ts';

/** What a line is good for. Plain cotton is 1 all round. */
export interface LineSpec {
  /** How fast it wears through others. */
  bite: number;
  /** How much wear it takes. */
  tough: number;
}

/** One side of a tangle. */
export interface Hand {
  craft: Craft;
  line: LineMove;
  /** How firmly a changed grip has settled, from 0 to 1. */
  grip: number;
  spec: LineSpec;
}

/** Share of a plain line worn through in a second by a perfect move against a line that does nothing. */
const WEAR = 0.36;
/** Below this a move has gone on too long and counts as doing nothing. */
export const STALE = 0.32;

/** Seconds until a changed grip bites with full weight, and what it is worth at first. */
const GRIP = { settles: 0.8, least: 0 } as const;

/**
 * What my move does to his line, by his move. Each beats one of the others: a running thread cuts a tight one, a pull
 * saws through hands that have stopped, and a line held firm lets a running one wear itself out.
 */
const BITE: Record<LineMove, Record<LineMove, number>> = {
  hold: { hold: 0.05, pull: 0.1, run: 0.85 },
  pull: { hold: 1, pull: 0.32, run: 0.12 },
  run: { hold: 0.12, pull: 1, run: 0.32 },
};

const freshness = ({ craft, line }: Hand): number => line === 'hold' ? 1 : craft.fresh[line];
/** What the other line feels: a tired move is no move. */
export const effective = (hand: Hand): LineMove => freshness(hand) < STALE ? 'hold' : hand.line;

/** Called every moment with what the hands do now. Changing one's mind costs the first bite. */
export function regrip(hand: Hand, line: LineMove, dt: number): void {
  hand.grip = hand.line === line ? Math.min(1, hand.grip + dt / GRIP.settles) : 0;
  hand.line = line;
}

/** From above one leans on the other line with one's whole weight. */
export function heightEdge(mine: Craft, his: Craft): number {
  return clamp((his.y - mine.y) / 130, -1) * 0.35;
}

/** Share of his line worn away in a second. */
export function wear(mine: Hand, his: Hand): number {
  const power = (0.08 + 0.92 * freshness(mine)) * (GRIP.least + (1 - GRIP.least) * mine.grip);
  return WEAR * BITE[mine.line][effective(his)] * power * (1 + heightEdge(mine.craft, his.craft)) * mine.spec.bite / his.spec.tough;
}

const ANSWER: Record<LineMove, LineMove> = { pull: 'run', run: 'hold', hold: 'pull' };
/** What beats the move the other one is making. */
export const counter = (his: Hand): LineMove => ANSWER[effective(his)];
