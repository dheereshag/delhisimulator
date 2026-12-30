/**
 * Who has the word. There is one bubble, so a line that has only just appeared is not cut off by the next one:
 * an answer to something the player did comes at once, his own thoughts wait a moment, and passers-by only for a breath.
 * Whatever has waited longer than that is out of date and is never said.
 */
export type Weight = 'answer' | 'thought' | 'aside';

export interface Said<Where> {
  words: string;
  speaker: string | null;
  /** Whoever says it, or null for himself. */
  at: Where | null;
  ms: number;
  weight: Weight;
}
type Timed<Where> = Said<Where> & { since: number };

export interface Floor<Where> {
  now: Timed<Where> | null;
  waiting: ReadonlyArray<Timed<Where>>;
  /** What was said lately, and when, so that nobody makes the same remark all afternoon. */
  heard: Readonly<Record<string, number>>;
}

/** Milliseconds for which a line that has to wait is still worth saying. */
const PATIENCE: Record<Weight, number> = { answer: 6000, thought: 5000, aside: 1800 };
const ORDER: readonly Weight[] = ['answer', 'thought', 'aside'];
const QUEUE = 2;
/** For this long the same words are not news, unless he asked. */
const STALE = 420_000;

export const SILENCE: Floor<never> = { now: null, waiting: [], heard: {} };

/** The time it takes to read something. */
export const reading = (words: string): number => Math.min(9000, 1300 + words.length * 42);
/** Nobody may take the word away before this: long enough for a quick reader. */
export const atLeast = (words: string): number => Math.min(5000, 600 + words.length * 34);

const start = <Where>(line: Timed<Where>, time: number): Timed<Where> => ({ ...line, since: time, ms: Math.max(line.ms, reading(line.words)) });
/** Hands the word to somebody. */
const give = <Where>({ heard }: Floor<Where>, line: Timed<Where>, waiting: Floor<Where>['waiting'], time: number): Floor<Where> =>
  ({ now: start(line, time), waiting, heard: { ...heard, [line.words]: time } });
const settled = <Where>({ now }: Floor<Where>, time: number): boolean => !now || time - now.since >= Math.min(now.ms, atLeast(now.words));

/** Somebody has something to say. */
export function say<Where>(floor: Floor<Where>, said: Said<Where>, time: number): Floor<Where> {
  const line = { ...said, since: time };
  if (said.weight === 'answer') return give(floor, line, [], time);
  if (floor.now?.words === said.words || floor.waiting.some(({ words }) => words === said.words)) return floor;
  if (time - (floor.heard[said.words] ?? -STALE) < STALE) return floor;
  if (settled(floor, time) && !floor.waiting.length) return give(floor, line, [], time);
  return later(floor, said, time);
}

/** The same while something else hangs in the place of the bubble. */
export function later<Where>(floor: Floor<Where>, said: Said<Where>, time: number): Floor<Where> {
  const line = { ...said, since: time };
  const waiting = [...floor.waiting, line].sort((a, b) => ORDER.indexOf(a.weight) - ORDER.indexOf(b.weight)).slice(0, QUEUE);
  return { ...floor, waiting };
}

/** Everybody is quiet, and remembers what was said. */
export const silenced = <Where>({ heard }: Floor<Where>): Floor<Where> => ({ now: null, waiting: [], heard });

/** Lets time go by. Returns the same floor when nothing changes. */
export function listen<Where>(floor: Floor<Where>, time: number): Floor<Where> {
  const { now, waiting } = floor;
  if (!now && !waiting.length) return floor;
  const fresh = waiting.filter(({ weight, since }) => time - since <= PATIENCE[weight]);
  const [next, ...rest] = fresh;
  if (next && settled(floor, time)) return give(floor, next, rest, time);
  const over = !!now && time - now.since >= now.ms;
  return over || fresh.length < waiting.length ? { ...floor, now: over ? null : now, waiting: fresh } : floor;
}
