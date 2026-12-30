export type Skin = 'road' | 'hall';
/** How something moves, and what it does to him: a hole shakes, water slides, everything else stops. */
export interface Kind { half: readonly [x: number, y: number]; speed: number; does?: 'shake' | 'slide'; yields?: boolean }

export const KINDS = {
  car: { half: [12, 15], speed: 96, yields: true }, truck: { half: [15, 24], speed: 62 }, auto: { half: [10, 13], speed: 70, yields: true },
  hole: { half: [10, 4], speed: 0, does: 'shake' }, barrier: { half: [20, 5], speed: 0 }, cow: { half: [16, 6], speed: 0 }, bike: { half: [7, 12], speed: -60 },
  walker: { half: [7, 5], speed: 26, yields: true }, coming: { half: [7, 5], speed: -30, yields: true }, wet: { half: [7, 5], speed: 0 }, puddle: { half: [16, 5], speed: 0, does: 'slide' }, carts: { half: [12, 24], speed: 18 }, buggy: { half: [13, 14], speed: -48 },
} as const satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;

/** Rows by lane, left to right. A dot is air, and every row has some. */
const ROWS: Record<Skin, { signs: Record<string, KindId>; rows: readonly string[]; every: number }> = {
  road: {
    signs: { c: 'car', t: 'truck', a: 'auto', o: 'hole', b: 'barrier', k: 'cow', m: 'bike' }, every: 146,
    rows: ['.c..', 'o..a', 't.o.', '..bb', 'bb..', 'c..t', '.k..', 'a.m.', '.o.c', 'k..o', '.t.a', 'm..c', 'o.o.', '.cc.', 'b..b'],
  },
  hall: {
    signs: { w: 'walker', n: 'coming', s: 'wet', p: 'puddle', r: 'carts', g: 'buggy' }, every: 100,
    rows: ['.w.w', 'n.ww', 'wwn.', 'p..w', '.r.n', 'www.', 'g.w.', '.sp.', 'n..r', '.www', 'w.g.', 'pn.w', 'nn.n', 'r..s'],
  },
};
export const EVERY = { road: ROWS.road.every, hall: ROWS.hall.every } as const;
export const LENGTH = { road: 5400, hall: 3300 } as const;
export const LANES = 4;

/** What stands in row `n` of a run. Never the same day twice, never a wall. */
export function rowAt(skin: Skin, n: number, day: number): Array<{ kind: KindId; lane: number }> {
  const { rows, signs } = ROWS[skin];
  return [...rows[(n * 7 + day * 5) % rows.length]].flatMap((sign, lane) => sign === '.' ? [] : [{ kind: signs[sign], lane }]);
}

export interface Outcome { seconds: number; hits: number; jolts: number }
const PAR: Record<Skin, number> = { road: 29, hall: 27 };
export const scoreOf = (skin: Skin, { seconds, hits, jolts }: Outcome): number =>
  Math.max(0, Math.min(100, Math.round(100 - hits * 8 - jolts * 2 - Math.max(0, seconds - PAR[skin]) * 2)));
/** Minutes on the clock: a road is long, a hall only feels like it. */
export const minutesOf = (skin: Skin, { seconds, hits }: Outcome): number =>
  skin === 'road' ? Math.round(20 + seconds * 0.45 + hits * 3) : Math.round(2 + seconds / 7 + hits);
