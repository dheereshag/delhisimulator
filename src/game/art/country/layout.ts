import type { Rect } from '../../map.ts';
import type { Piece, PieceSet } from '../landmarks/kit.ts';
import { trees } from '../landmarks/trees.ts';
import { cottages } from './cottages.ts';
import { fair } from './fair.ts';
import { homestead } from './farmhouse.ts';
import { METER, TRANSFORMER } from './acres.ts';
import { GATEWAY, HIGHWAY, LAND, PLOT, RAILWAY, SHED, SPOTS, TOLL, TURNING, UNDERPASS, WIDE } from './plan.ts';
import { village } from './village.ts';
import { wayside } from './wayside.ts';
import { waterworks } from './waterworks.ts';
import { wells } from './wells.ts';

const { neem, peepal, gulmohar, eucalyptus, banyan, shrub } = trees;
/** Everything that stands, by name. */
export const pieces: PieceSet = { ...wayside, ...cottages, ...village, ...wells, ...waterworks, ...fair, ...homestead, neem, peepal, gulmohar, eucalyptus, banyan, shrub };

/** Things that are only there sometimes. The systems decide when. */
export type Occasion = 'market' | 'fair' | 'fence' | 'pump' | 'garden' | 'wild' | 'coop' | 'found' | 'covered' | 'scarecrow';

export interface Put {
  piece: string;
  x: number;
  y: number;
  flip?: boolean;
  /** Hangs over everybody's head. */
  over?: boolean;
  when?: Occasion;
}

const put = (piece: string, x: number, y: number, more: Partial<Put> = {}): Put => ({ piece, x, y, ...more });

const HIGHWAY_SIDE: readonly Put[] = [
  put('homeward', 74, 90), put('milestone', 210, 186), put('billboard', 250, 88), put('eucalyptus', 296, 184), put('eucalyptus', 318, 90),
  put('diner', SPOTS.diner.x, SPOTS.diner.y), put('diner-table', 372, 226), put('diner-table', 428, 292), put('diner-table', 520, 292), put('diner-table', 604, 236), put('neem', 664, 282), put('neem', 348, 290),
  put('booth', TOLL.x - 34, HIGHWAY.y + 8), put('booth', TOLL.x + 34, HIGHWAY.y + 8), put('toll-roof', TOLL.x, HIGHWAY.y + 12, { over: true }),
  put('fuel-pump', SPOTS.pump.x, SPOTS.pump.y), put('flowers', 1002, 262), put('milestone', 1010, 90), put('pylon', 922, 90), put('pylon', 1500, 188), put('pylon', 1852, 90), put('eucalyptus', 1196, 186), put('eucalyptus', 1206, 88),
  put('kiln', SPOTS.kiln.x, SPOTS.kiln.y), put('brick-stack', 1590, 74), put('brick-stack', 1800, 84), put('brick-stack', 1772, 62),
  put('turn-off', 1990, 188), put('field-tree', 1602, 190), put('field-tree', 804, 88), put('field-tree', 2032, 288), put('eucalyptus', 2196, 188), put('eucalyptus', 2150, 90), put('farewell', 2196, 90, { flip: false }),
  put('bridge', UNDERPASS[0] + UNDERPASS[2] / 2, RAILWAY.bottom + 14, { over: true }),
];

const OLD_ROAD_SIDE: readonly Put[] = [
  put('transformer', TRANSFORMER.x, TRANSFORMER.y), put('meter-pole', METER.x, METER.y), put('field-tree', 1290, 432), put('field-tree', 1366, 436), put('eucalyptus', 1712, 432), put('eucalyptus', 2032, 430), put('field-tree', 1722, 560), put('neem', 1790, 566), put('field-tree', 2128, 578),
  put('milestone', 1380, 532), put('field-tree', 640, 592), put('neem', 870, 578), put('banyan', 1206, 590), put('field-tree', 440, 578), put('pylon', 700, 560), put('pylon', 1480, 604), put('pylon', 2180, 570),
  put('field-tree', 940, 566), put('shrub', 1398, 610), put('eucalyptus', 540, 590), put('eucalyptus', 520, 586),
];

const YELLOWFIELD: readonly Put[] = [
  put('accountant', SPOTS.accountant.x, SPOTS.accountant.y), put('grocery', SPOTS.grocery.x, SPOTS.grocery.y), put('tower', 772, 648), put('shrines', SPOTS.shrines.x, SPOTS.shrines.y),
  put('council', SPOTS.council.x, SPOTS.council.y), put('school', SPOTS.school.x, SPOTS.school.y), put('shelter', 1266, 650),
  put('peepal', SPOTS.square.x, SPOTS.square.y - 24), put('cot', 850, 792), put('cot', 930, 794), put('hand-pump', SPOTS.handPump.x, SPOTS.handPump.y),
  put('square-well', SPOTS.squareWell.x, SPOTS.squareWell.y), put('water-pots', 906, 757), put('field-well', SPOTS.fieldWell.x, SPOTS.fieldWell.y),
  put('house-big', SPOTS.dharampal.x, SPOTS.dharampal.y), put('house-mud', SPOTS.kamla.x, SPOTS.kamla.y), put('house-old', 850, 896), put('house-brick', 962, 896), put('house-leaf', 730, 900), put('house-tall', 602, 904),
  put('fuel', 1032, 868), put('haystack', 1222, 874), put('trough', 1160, 868), put('lamp-post', 818, 658), put('lamp-post', 1076, 658), put('lamp-post', 660, 658), put('lamp-post', 1366, 656),
  put('neem', 768, 734), put('shrub', 650, 728), put('shrub', 752, 846), put('neem', 1064, 756), put('haystack', 1048, 900), put('coop', 910, 898), put('trough', 676, 858),
  put('project-board', 1270, 612, { when: 'found' }), put('fuel', 1270, 618, { when: 'covered' }),
];

const SWEETWELL: readonly Put[] = [
  put('house-lime', 1432, 654), put('dairy', SPOTS.dairy.x, SPOTS.dairy.y), put('milk-can', 1512, 666), put('milk-can', 1524, 668), put('milk-can', 1518, 673), put('well', SPOTS.well.x, SPOTS.well.y), put('water-pots', 1679, 651),
  put('house-tall', 1838, 654, { flip: true }), put('house-rose', 1954, 654), put('house-leaf', 2058, 654, { flip: true }), put('house-mud', 1700, 902, { flip: true }), put('house-lime', 1806, 904, { flip: true }),
  put('press', SPOTS.press.x, SPOTS.press.y), put('neem', 1520, 806), put('haystack', 1674, 770), put('fuel', 1666, 738), put('gulmohar', 1660, 652), put('neem', 1770, 654), put('lamp-post', 1494, 658), put('lamp-post', 1890, 658), put('lamp-post', 1642, 722),
  put('neem', 1836, 800), put('banyan', 2162, 700), put('field-tree', 2166, 880), put('shrub', 1690, 730), put('shrub', 1806, 728), put('trough', 1532, 836), put('eucalyptus', 1352, 940), put('field-tree', 1346, 992),
];

/** The market ground. The stalls come on Wednesdays, and the fair when the season ends. */
const MARKET: readonly Put[] = [
  put('vegetables', 1872, 758, { when: 'market' }), put('spirals', 1936, 758, { when: 'market' }), put('seeds', 2032, 758, { when: 'market' }), put('tools', 1896, 850, { when: 'market' }),
  put('scale', 2080, 838), put('sack', 2102, 842, { when: 'market' }), put('sack', 2114, 836, { when: 'market' }),
  put('wheel', 1908, 870, { when: 'fair' }), put('clothes', 1872, 744, { when: 'fair' }), put('spirals', 1936, 748, { when: 'fair' }), put('bangles', 2032, 746, { when: 'fair' }), put('toys', 1996, 884, { when: 'fair' }),
  put('bunting', 1940, 700, { when: 'fair', over: true }), put('bunting', 2070, 700, { when: 'fair', over: true }),
];

const [LEFT, TOP, WIDTH, HEIGHT] = PLOT;
const POST_GAP = 32;

/** Posts and rails around the plot, with a gap where the gate goes. */
function fence(): Put[] {
  const puts: Put[] = [];
  for (let x = LEFT; x < LEFT + WIDTH; x += POST_GAP) for (const y of [TOP + 4, TOP + HEIGHT]) puts.push(put('rail', x + 16, y - 2, { when: 'fence' }), put('post', x, y, { when: 'fence' }));
  for (let y = TOP + 28; y < TOP + HEIGHT; y += 24) {
    puts.push(put('post', LEFT, y, { when: 'fence' }));
    if (y < GATEWAY.top - 2 || y > GATEWAY.bottom + 4) puts.push(put('post', LEFT + WIDTH, y, { when: 'fence' }));
  }
  return puts;
}

const FARM: readonly Put[] = [
  ...fence(), put('gate', GATEWAY.x + 2, GATEWAY.top + 2, { when: 'fence' }), put('old-well', 96, 762, { when: 'wild' }), put('solar-pump', 104, 764, { when: 'pump' }),
  put('shed', SHED.x + 22, SHED.y), put('neem', 440, 662), put('shrub', 380, 640, { when: 'wild' }), put('shrub', 330, 652, { when: 'wild' }), put('shrub', 420, 628, { when: 'wild' }), put('shrub', 146, 726, { when: 'wild' }), put('shrub', 236, 734, { when: 'wild' }),
  put('flowers', 326, 626, { when: 'garden' }), put('flowers', 368, 622, { when: 'garden' }), put('flowers', 410, 626, { when: 'garden' }), put('flowers', 286, 664, { when: 'garden' }), put('gulmohar', 312, 616, { when: 'garden' }),
  put('cot-made', 330, 690, { when: 'garden' }), put('cot', 364, 694, { when: 'garden' }), put('coop', 244, 928, { when: 'coop' }), put('scarecrow', 300, 848, { when: 'scarecrow' }),
];

export const LAYOUT: readonly Put[] = [...HIGHWAY_SIDE, ...OLD_ROAD_SIDE, ...YELLOWFIELD, ...SWEETWELL, ...MARKET, ...FARM];

/** The solid parts of a piece where it stands. */
export const solidsOf = ({ piece, x, y, flip }: Put): Rect[] =>
  ((pieces[piece] as Piece).solid ?? []).map(([left, top, w, h]) => [x + (flip ? -left - w : left), y + top, w, h]);

/** Long wires between the pylons, sagging a little more every summer. */
export const WIRES: ReadonlyArray<readonly [from: readonly [number, number], to: readonly [number, number]]> = [
  [[-60, -4], [922, 6]], [[922, 6], [1852, 6]], [[1852, 6], [LAND.w + 60, -10]], [[700, 476], [1480, 520]], [[1480, 520], [2180, 486]],
];

/** Kept clear for whoever is riding: the roads, a little wider than their tarmac. */
export const CARRIAGEWAYS: readonly Rect[] = [
  [0, HIGHWAY.y - WIDE, LAND.w, WIDE * 2], [TURNING.x - WIDE, HIGHWAY.y, WIDE * 2, TURNING.bottom - HIGHWAY.y], [1300, 437, 831, 82], [1300, 519, 52, 167], [512, 660, 1600, 52],
];
