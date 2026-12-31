
type Spot = Readonly<{ x: number; y: number }>;

/** Where feet have worn the ground. Everybody who walks here goes from one of these to the next. */
const NODES = {
  gate: [524, 664], office: [626, 664], shop: [706, 664], shrine: [868, 664], council: [1000, 664], school: [1150, 664], stop: [1270, 664], corner: [1290, 716], lane: [1366, 666],
  lime: [1432, 664], dairy: [1560, 664], well: [1716, 664], tall: [1838, 664], rose: [1954, 664], leaf: [2058, 664],
  south: [540, 716], pond: [776, 716], square: [822, 800], cards: [890, 806], bench: [972, 812], pump: [1000, 764], yard: [1040, 716], back: [1276, 716],
  mud: [1216, 830], big: [1092, 830], turn: [1276, 830], field: [1276, 918], row: [962, 918], old: [850, 918], tail: [530, 918], onions: [530, 850], bend: [1380, 918], bank: [1380, 992],
  far: [1636, 918], store: [1636, 830], press: [1590, 806], mill: [1636, 716], ring: [1740, 716], pit: [1740, 806], fairway: [1990, 716], market: [1990, 800], stalls: [1900, 800], scale: [2060, 806],
} as const satisfies Record<string, readonly [number, number]>;
type NodeId = keyof typeof NODES;

const LINES: ReadonlyArray<readonly NodeId[]> = [
  ['gate', 'office', 'shop', 'shrine', 'council', 'school', 'stop', 'lane', 'lime', 'dairy', 'well', 'tall', 'rose', 'leaf'],
  ['gate', 'south', 'pond', 'yard', 'back', 'corner', 'stop'], ['pond', 'square', 'cards', 'bench', 'pump', 'yard'], ['shop', 'pond'], ['council', 'yard'], ['south', 'onions', 'tail', 'old', 'row', 'field', 'bend', 'far', 'store', 'press'],
  ['back', 'turn', 'field'], ['turn', 'mud', 'big'], ['bend', 'bank'], ['store', 'mill', 'dairy'], ['well', 'ring', 'pit'], ['rose', 'fairway', 'market', 'stalls'], ['market', 'scale'], ['mill', 'ring', 'fairway'],
];

const at = (id: NodeId): Spot => ({ x: NODES[id][0], y: NODES[id][1] });
const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Every stretch that can be walked, both ways. */
export const STRETCHES: ReadonlyArray<readonly [Spot, Spot]> = LINES.flatMap(line => line.slice(1).map((id, i) => [at(line[i]), at(id)] as const));

const NEXT: Record<string, NodeId[]> = {};
for (const line of LINES) line.slice(1).forEach((id, i) => {
  (NEXT[line[i]] ??= []).push(id);
  (NEXT[id] ??= []).push(line[i]);
});

const nearest = (spot: Spot): NodeId => (Object.keys(NODES) as NodeId[]).reduce((best, id) => far(at(id), spot) < far(at(best), spot) ? id : best);

/** The way on foot between any two places, by the paths. */
export function route(from: Spot, to: Spot): Spot[] {
  const [start, goal] = [nearest(from), nearest(to)];
  if (far(from, to) < 60 || start === goal) return [to];
  const cost: Record<string, number> = { [start]: 0 };
  const came: Record<string, NodeId> = {};
  const open: NodeId[] = [start];
  while (open.length) {
    open.sort((a, b) => cost[a] - cost[b]);
    const here = open.shift()!;
    if (here === goal) break;
    for (const next of NEXT[here]) {
      const total = cost[here] + far(at(here), at(next));
      if (total >= (cost[next] ?? Infinity)) continue;
      [cost[next], came[next]] = [total, here];
      open.push(next);
    }
  }
  const way: Spot[] = [to];
  for (let id: NodeId | undefined = goal; id; id = came[id]) way.unshift(at(id));
  return way;
}
