import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { HOME_VIEW, resolveZone, type Rect } from './map.ts';

/**
 * Where everything beyond the market is. Artists draw inside `rect`, systems put people and targets at the
 * other points, and riders stop at `curb`, which is always on a road or clear ground.
 */
export const PLACES = {
  station: { name: 'Metro station', rect: [830, 470, 200, 110], door: { x: 930, y: 566 }, curb: { x: 1070, y: 600 } },
  maidan: { name: 'Cricket ground', rect: [470, 1180, 330, 220], door: { x: 640, y: 1392 }, curb: { x: 640, y: 1130 } },
  khau: { name: 'Food Street', rect: [830, 1180, 200, 215], door: { x: 930, y: 1300 }, curb: { x: 1070, y: 1290 } },
  garden: { name: 'Pavilion Garden', rect: [1190, 1180, 420, 230], door: { x: 1300, y: 1390 }, curb: { x: 1380, y: 1130 } },
  akhada: { name: 'The wrestling pit', rect: [1630, 1190, 140, 200], door: { x: 1700, y: 1300 }, curb: { x: 1690, y: 1130 } },
  gurudwara: { name: 'Sikh temple', rect: [1185, 1752, 250, 140], door: { x: 1310, y: 1880 }, curb: { x: 1310, y: 1720 } },
  colony: { name: 'Yamuna Apartments', rect: [770, 1752, 250, 140], door: { x: 895, y: 1880 }, curb: { x: 895, y: 1720 } },
  park: { name: 'Children’s park', rect: [900, 705, 135, 110], door: { x: 960, y: 806 }, curb: { x: 1070, y: 760 } },
  permit: { name: 'The Permit House', rect: [40, 1112, 270, 228], door: { x: 150, y: 1276 }, curb: { x: 352, y: 1276 } },
  bazaar: { name: 'Sunday bazaar', rect: [1172, 705, 140, 110], door: { x: 1240, y: 806 }, curb: { x: 1140, y: 760 } },
  wheels: { name: 'Ritu Two-Wheelers', rect: [458, 1424, 176, 120], door: { x: 546, y: 1520 }, curb: { x: 391, y: 1520 } },
  socket: { name: 'The Socket, electric', rect: [1584, 1418, 172, 116], door: { x: 1696, y: 1514 }, curb: { x: 1817, y: 1520 } },
  family: { name: 'Happy Family Motors', rect: [264, 576, 288, 160], door: { x: 400, y: 706 }, curb: { x: 686, y: 720 } },
  used: { name: 'Second Love Motors', rect: [1880, 1632, 256, 144], door: { x: 2080, y: 1722 }, curb: { x: 1770, y: 1648 } },
  yard: { name: 'The auction yard', rect: [1776, 1856, 336, 176], door: { x: 1860, y: 1900 }, curb: { x: 1622, y: 1850 } },
  popular: { name: 'Popular Welding Works', rect: [98, 232, 76, 64], door: { x: 136, y: 320 }, curb: { x: 136, y: 356 } },
  fittown: { name: 'FitTown', rect: [595, 206, 90, 90], door: { x: 679, y: 314 }, curb: { x: 679, y: 356 } },
  twentyfour: { name: 'TwentyFour', rect: [1704, 578, 260, 174], door: { x: 1824, y: 700 }, curb: { x: 1611, y: 792 } },
  enclave: { name: 'Orchid Enclave', rect: [1880, 1484, 320, 112], door: { x: 2080, y: 1540 }, curb: { x: 1811, y: 1540 } },
} as const satisfies Record<string, { name: string; rect: Rect; door: { x: number; y: number }; curb: { x: number; y: number } }>;

export type PlaceId = keyof typeof PLACES;

export function placeAt(x: number, y: number, margin = 0): PlaceId | null {
  for (const [id, { rect: [left, top, w, h] }] of Object.entries(PLACES)) {
    if (x >= left - margin && x <= left + w + margin && y >= top - margin && y <= top + h + margin) return id as PlaceId;
  }
  return null;
}

/** The elevated line runs above the verge between the main road and the ring. */
export const VIADUCT = { top: 440, bottom: 496, foot: 566, spacing: 184 } as const;

const STAGE_GAP = 760;
const FIRST_STAGE = WORLD_HEIGHT + 400;

/** Every stage has a row to itself, so a wide window never shows two. */
const row = (n: number): number => FIRST_STAGE + STAGE_GAP * n;
/** The tall ones come last, one below the other. The lane has kept the plot it had when it was longer, or everything below it would move. */
const GALI = { top: row(22), h: 380, plot: 620 } as const;
const ENCLAVE = { top: GALI.top + GALI.plot + STAGE_GAP - 300, h: 420 } as const;
const COUNTRY = { top: ENCLAVE.top + ENCLAVE.h + STAGE_GAP - 300, h: 1100 } as const;
const VILLA = { top: COUNTRY.top + COUNTRY.h + STAGE_GAP - 300, h: 300 } as const;

/** Everywhere that is not the city, laid out far below it: roofs, day trips, offices, homes, other countries. */
export const STAGES = {
  terrace: { name: 'The roof terrace', rect: [40, row(0), 520, 300] },
  chandni: { name: 'Old Delhi', rect: [0, row(1), 1040, 300] },
  indiagate: { name: 'India Gate', rect: [0, row(2), 1040, 300] },
  cp: { name: 'Connaught Place', rect: [0, row(3), 1040, 300] },
  hauzkhas: { name: 'The lake fort', rect: [0, row(4), 1040, 300] },
  dillihaat: { name: 'The craft market', rect: [0, row(5), 1040, 300] },
  passport: { name: 'The Permit House', rect: [0, row(6), 680, 300] },
  airport: { name: 'Airport', rect: [0, row(7), 1700, 300] },
  cabin: { name: 'On the plane', rect: [0, row(8), 640, 300] },
  tokyo: { name: 'Tokyo', rect: [0, row(9), 1240, 300] },
  kyoto: { name: 'Kyoto', rect: [0, row(10), 1040, 300] },
  alps: { name: 'Switzerland', rect: [0, row(11), 1040, 300] },
  singapore: { name: 'Singapore', rect: [0, row(12), 1040, 300] },
  dubai: { name: 'Dubai', rect: [0, row(13), 1040, 300] },
  london: { name: 'London', rect: [0, row(14), 1040, 300] },
  kitchenette: { name: 'One room and a kitchen', rect: [0, row(15), 480, 300] },
  flat: { name: 'Yamuna Apartments', rect: [0, row(16), 560, 300] },
  floor: { name: 'Gulmohar House', rect: [0, row(17), 680, 300] },
  farmhouse: { name: 'The farmhouse', rect: [0, row(18), 680, 300] },
  /** Rooms a feature needs for a while: an interview, a wedding hall, somebody’s parents’ sofa. */
  hall: { name: 'The hall', rect: [0, row(19), 680, 300] },
  gym: { name: 'The gym', rect: [0, row(20), 760, 300] },
  showroom: { name: 'The showroom', rect: [0, row(21), 900, 300] },
  /** Where he lives. No car has ever come in, and only one came out. */
  gali: { name: 'Lane No. 9', rect: [0, GALI.top, 1000, GALI.h] },
  enclave: { name: 'Orchid Enclave', rect: [0, ENCLAVE.top, 1800, ENCLAVE.h] },
  country: { name: 'The countryside', rect: [0, COUNTRY.top, WORLD_WIDTH, COUNTRY.h] },
  villa: { name: 'The house in Orchid Enclave', rect: [0, VILLA.top, 760, VILLA.h] },
} as const satisfies Record<string, { name: string; rect: Rect }>;

export type StageId = keyof typeof STAGES;

/** At the stand for two-wheelers by the main road, a few steps from the mouth of the lane. */
export const SCOOTER_START = { x: 190, y: 324 } as const;

/** Bottom of the lowest stage: the limit for physics, saves and depth sorting. */
export const TOTAL_HEIGHT = VILLA.top + VILLA.h + 400;

export function stageAt(x: number, y: number): StageId | null {
  if (y <= WORLD_HEIGHT) return null;
  for (const [id, { rect: [left, top, w, h] }] of Object.entries(STAGES)) {
    if (x >= left && x <= left + w && y >= top && y <= top + h) return id as StageId;
  }
  return null;
}

/** Delhi's weather, a proper roof, or a sky of its own that Delhi's weather has nothing to do with. */
export type Overhead = 'sky' | 'roof' | 'elsewhere';

/** Every stage that is not simply outdoors in Delhi. List a new one here, or it will rain on the furniture. */
const OVERHEAD: Partial<Record<StageId, Overhead>> = {
  passport: 'roof', airport: 'roof', kitchenette: 'roof', flat: 'roof', floor: 'roof', farmhouse: 'roof', villa: 'roof', hall: 'roof', gym: 'roof', showroom: 'roof',
  cabin: 'elsewhere', tokyo: 'elsewhere', kyoto: 'elsewhere', alps: 'elsewhere', singapore: 'elsewhere', dubai: 'elsewhere', london: 'elsewhere',
};

export function overheadAt(x: number, y: number): Overhead {
  const stage = stageAt(x, y);
  return stage ? OVERHEAD[stage] ?? 'sky' : 'sky';
}

/** How much of the city’s smoke gets that far. The fields are the reason to go. */
export function airAt(x: number, y: number): number {
  const stage = stageAt(x, y);
  return stage === 'country' || stage === 'farmhouse' ? 0.4 : 1;
}

/** What the camera may show around a point. */
export function viewBounds(x: number, y: number): Rect {
  const stage = stageAt(x, y);
  if (stage) return STAGES[stage].rect;
  return ['room', 'corridor'].includes(resolveZone(x, y)) ? HOME_VIEW : [0, 0, WORLD_WIDTH, WORLD_HEIGHT];
}
