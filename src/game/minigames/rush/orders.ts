/** What goes into a glass, or beside it, in the order of the tins on the counter. */
export const EXTRAS = ['sugar', 'ginger', 'spice', 'leaf', 'bun', 'samosa'] as const;
export type Extra = typeof EXTRAS[number];

export const EXTRA_NAMES: Record<Extra, string> = {
  sugar: 'sugar', ginger: 'ginger', spice: 'spice', leaf: 'strong', bun: 'bun and butter', samosa: 'samosa',
};

/** How far up each glass the line is painted. A clay cup shows its level only as a damp ring. */
export const GLASSES = { half: { line: 0.52 }, full: { line: 0.8 }, clay: { line: 0.7 } } as const;
export type GlassId = keyof typeof GLASSES;

export interface Order { glass: GlassId; needs: Partial<Record<Extra, number>> }

interface Taste {
  /** What they mostly drink from. */
  glass: GlassId;
  sugar: number;
  /** What they like, best first. */
  likes: readonly Extra[];
  /** Seconds more or less than most people will stand. */
  calm: number;
}

/** Everybody who may turn up at the counter. */
export const GUESTS = {
  aunty: { glass: 'full', sugar: 2, likes: ['ginger', 'spice'], calm: 0 },
  uncle: { glass: 'half', sugar: 3, likes: ['samosa', 'leaf'], calm: 2 },
  colonel: { glass: 'full', sugar: 0, likes: ['leaf', 'bun'], calm: -1 },
  student: { glass: 'half', sugar: 2, likes: ['bun', 'samosa'], calm: 1 },
  coder: { glass: 'full', sugar: 1, likes: ['leaf', 'ginger'], calm: -1 },
  manager: { glass: 'full', sugar: 0, likes: ['ginger', 'spice'], calm: -2 },
  grandma: { glass: 'clay', sugar: 1, likes: ['ginger', 'spice'], calm: 5 },
  rider: { glass: 'half', sugar: 2, likes: ['leaf', 'bun'], calm: -2 },
  nurse: { glass: 'full', sugar: 1, likes: ['ginger', 'leaf'], calm: -1 },
  driver: { glass: 'half', sugar: 3, likes: ['leaf', 'samosa'], calm: 1 },
  bowler: { glass: 'half', sugar: 2, likes: ['samosa', 'bun'], calm: 0 },
  singer: { glass: 'clay', sugar: 1, likes: ['ginger', 'leaf'], calm: 3 },
  police: { glass: 'full', sugar: 2, likes: ['ginger', 'samosa'], calm: 2 },
} as const satisfies Record<string, Taste>;
export type GuestId = keyof typeof GUESTS;

/** Which tins stand on this counter. */
export type Pantry = readonly Extra[];

type Random = () => number;
export const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

/** Somebody's order, with at most `fuss` things in it besides the chai. The first ones of the day only want chai. */
export function orderFor(who: GuestId, fuss: number, pantry: Pantry, random: Random): Order {
  const taste: Taste = GUESTS[who];
  const glass = random() < 0.7 ? taste.glass : pick(random, ['half', 'full'] as const);
  if (fuss === 0) return { glass, needs: {} };
  const wishes = taste.likes.filter(extra => pantry.includes(extra) && random() < 0.4 + fuss * 0.15);
  const needs: Order['needs'] = Object.fromEntries(wishes.slice(0, taste.sugar ? fuss - 1 : fuss).map(extra => [extra, 1]));
  if (taste.sugar) needs.sugar = taste.sugar;
  return { glass, needs };
}

/** What it costs on the slate at an ordinary tea stall. */
const PRICES: Record<Extra, number> = { sugar: 0, ginger: 2, spice: 2, leaf: 2, bun: 15, samosa: 12 };
export function billFor({ glass, needs }: Order): number {
  const extras = EXTRAS.reduce((sum, extra) => sum + (needs[extra] ? PRICES[extra] : 0), 0);
  return (glass === 'half' ? 7 : 11) + extras;
}
