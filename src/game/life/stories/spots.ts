import { place } from '../../art/gali/plan.ts';
import type { NodeId } from '../../city/paths.ts';

export interface Spot {
  x: number;
  y: number;
  /** As in "at the station gate". */
  name: string;
  /** The corner of the footpaths nearest to it. Without one, people come and go when nobody is looking. */
  node?: NodeId;
  /** Dry when it rains. */
  roof?: boolean;
}

/** Where friends spend their time, and where their stories happen. */
export const SPOTS = {
  gate: { x: 950, y: 560, name: 'the metro station gate', node: 'gate', roof: true },
  stairs: { x: 1012, y: 551, name: 'the station stairs', node: 'stairs', roof: true },
  viaduct: { x: 1224, y: 516, name: 'the metro viaduct', node: 'verge', roof: true },
  busStop: { x: 1163, y: 1040, name: 'the bus stop bench', node: 'bench' },
  park: { x: 974, y: 809, name: 'the children’s park', node: 'park' },
  tank: { x: 903, y: 831, name: 'the old water tank', node: 'spill' },
  bazaar: { x: 1254, y: 802, name: 'the Sunday bazaar', node: 'bazaar' },
  prints: { x: 1318, y: 797, name: 'the end of the bazaar', node: 'bazaarEast' },
  plants: { x: 1666, y: 1050, name: 'the plant nursery', node: 'nursery' },
  metro: { x: 1412, y: 1053, name: 'the tech park gate', node: 'metro' },
  arch: { x: 1003, y: 1146, name: 'the Food Street arch', node: 'arch' },
  tables: { x: 944, y: 1301, name: 'the Food Street tables', node: 'tables', roof: true },
  stalls: { x: 1001, y: 1277, name: 'the Food Street stalls', node: 'stalls', roof: true },
  field: { x: 654, y: 1160, name: 'the cricket ground', node: 'field' },
  boundary: { x: 498, y: 1160, name: 'the far boundary', node: 'fieldWest' },
  lawn: { x: 1334, y: 1246, name: 'the garden lawn', node: 'lawn' },
  pavilion: { x: 1330, y: 1356, name: 'the old pavilion', node: 'hub', roof: true },
  pond: { x: 1450, y: 1374, name: 'the garden pond', node: 'pond' },
  gardenGate: { x: 1320, y: 1156, name: 'the garden gate', node: 'garden' },
  temple: { x: 1296, y: 1890, name: 'the Sikh temple', node: 'temple' },
  bridge: { x: 1438, y: 1746, name: 'the little bridge', node: 'bridge' },
  flats: { x: 908, y: 1886, name: 'Yamuna Apartments', node: 'flats' },
  autos: { x: 1600, y: 1642, name: 'the rickshaw rank', node: 'autos' },
  works: { x: 612, y: 1764, name: 'the building site', node: 'works' },
  stall: { x: 806, y: 327, name: 'Raghu’s tea stall', roof: true },
  store: { x: 462, y: 322, name: 'Mr. Gupta’s store', roof: true },
  repairs: { x: 592, y: 324, name: 'Raju’s mobile shop', roof: true },
  market: { x: 330, y: 432, name: 'the market road' },
  lane: { ...place({ x: 142, y: 166 }), name: 'your gate in Lane No. 9' },
} as const satisfies Record<string, Spot>;

export type SpotId = keyof typeof SPOTS;
export const spotOf = (id: SpotId): Spot => SPOTS[id];
