import type { NeighbourId } from '../../art/gali/neighbours.ts';
import { COURT, DOORS, WALL, place as inLane } from '../../art/gali/plan.ts';
import { place as inEnclave } from '../../art/enclave/plan.ts';
import { place as inCountry } from '../../art/country/plan.ts';
import type { PlantArt } from '../../art/flowers.ts';
import type { Kind, Plant } from '../../life/flowers.ts';
import type { Point } from '../world.ts';

export type Watcher = 'guard' | 'gardener';

/** One plant that he can pick from. */
export interface Plot extends Plant, Point {
  art: PlantArt;
  /** Somebody in the lane waters this one, and wants to be asked. */
  owner?: NeighbourId;
  /** Somebody is paid to keep his hands off it. */
  watched?: Watcher;
  /** Hangs on a wall: how high its lower edge is, and where he stands to reach it. */
  hangs?: number;
}

type Row = readonly [kind: Kind, x: number, y: number];
type Extra = Partial<Pick<Plot, 'watched' | 'owner' | 'hangs' | 'art'>>;

function grown(where: string, rows: readonly Row[], to: (at: Point) => Point = at => at, extra: Extra = {}): Plot[] {
  return rows.map(([kind, x, y], i) => ({ id: `${where}-${kind}-${i}`, kind, art: `plant-${kind}` as PlantArt, ...to({ x, y }), ...extra }));
}

const potted = (owner: NeighbourId, kind: Kind, { x, y }: Point): Plot =>
  ({ id: 'pot-' + owner, kind, art: `pot-${kind}` as PlantArt, owner, ...inLane({ x, y: y + 8 }) });

export const PLOTS: readonly Plot[] = [
  // Pavilion Garden, where the sign says that nobody may
  ...grown('garden', [['rose', 1386, 1322], ['rose', 1256, 1384], ['marigold', 1218, 1300], ['marigold', 1246, 1300], ['hibiscus', 1284, 1266], ['jasmine', 1604, 1354], ['jasmine', 1204, 1392]], undefined, { watched: 'gardener' }),
  // The children's park and the verges
  ...grown('park', [['marigold', 1022, 812]]),
  ...grown('verge', [['lantana', 1006, 1064], ['lantana', 1196, 1086], ['hibiscus', 1460, 1740], ['lantana', 1172, 1960], ['marigold', 1286, 1890], ['jasmine', 1372, 1978], ['rose', 566, 760]]),
  { id: 'wall-road', kind: 'bougainvillea', art: 'plant-bougainvillea', x: 522, y: 1034, hangs: 8 },
  // The lane
  potted('lovely', 'rose', { x: DOORS.parlour.x + 22, y: WALL }),
  potted('alok', 'jasmine', { x: DOORS.alok.x + 18, y: WALL }),
  potted('kanta', 'hibiscus', { x: DOORS.kanta.x - 16, y: WALL }),
  potted('pinky', 'marigold', { x: DOORS.pinky.x - 18, y: WALL }),
  { id: 'wall-lane', kind: 'bougainvillea', art: 'plant-bougainvillea', ...inLane({ x: COURT[0] + 62, y: WALL + 1 }), hangs: 13 },
  // Orchid Enclave, where every one of them has been counted
  ...grown('enclave', [['rose', 1262, 346], ['rose', 1290, 346], ['rose', 1262, 384], ['hibiscus', 1392, 340], ['marigold', 590, 330], ['marigold', 616, 330], ['jasmine', 748, 330], ['rose', 380, 330]], inEnclave, { watched: 'guard' }),
  // Yellowfield, Sweetwell, and what grows between them
  ...grown('country', [
    ['marigold', 1056, 820], ['sunflower', 1152, 832], ['sunflower', 1174, 836], ['sunflower', 548, 744], ['lantana', 780, 730], ['lantana', 1010, 726],
    ['lantana', 1420, 728], ['jasmine', 1760, 672], ['marigold', 1500, 728], ['sunflower', 1846, 744], ['lantana', 446, 716], ['hibiscus', 1590, 730], ['rose', 1232, 832],
  ], inCountry),
];
