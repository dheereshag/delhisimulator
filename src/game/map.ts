import { MAP_COLS, MAP_ROWS, SCRIPT, TILE_SIZE } from './config.ts';
import type { ZoneId } from './types.ts';

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InteractableDef {
  id: string;
  label: string;
  prompt: string;
  x: number;
  y: number;
  radius: number;
  caption?: string;
  bubble?: string;
  collider?: WorldRect;
}

export const ROOM_BOUNDS: WorldRect = {
  x: 2 * TILE_SIZE,
  y: 2 * TILE_SIZE,
  w: 12 * TILE_SIZE,
  h: 8 * TILE_SIZE,
};

export const CORRIDOR_BOUNDS: WorldRect = {
  x: 2 * TILE_SIZE,
  y: 10 * TILE_SIZE,
  w: 20 * TILE_SIZE,
  h: 4 * TILE_SIZE,
};

export const GULLY_BOUNDS: WorldRect = {
  x: 0,
  y: 14 * TILE_SIZE,
  w: MAP_COLS * TILE_SIZE,
  h: 9 * TILE_SIZE,
};

export const DOOR_ROOM_RECT: WorldRect = {
  x: 7 * TILE_SIZE,
  y: 10 * TILE_SIZE,
  w: 2 * TILE_SIZE,
  h: TILE_SIZE,
};

export const DOOR_MAIN_GATE_RECT: WorldRect = {
  x: 12 * TILE_SIZE,
  y: 14 * TILE_SIZE,
  w: 2 * TILE_SIZE,
  h: TILE_SIZE,
};

export const PLAYER_BED_POS = {
  x: 2.65 * TILE_SIZE,
  y: 3.85 * TILE_SIZE,
};

export const PLAYER_WAKE_POS = {
  x: 4.55 * TILE_SIZE,
  y: 5.15 * TILE_SIZE,
};

export const SOLID_WALLS: WorldRect[] = [
  // Room north wall & cap (y = 0..2)
  { x: 0, y: 0, w: 16 * TILE_SIZE, h: 3 * TILE_SIZE },
  // Sky/rooftop mass east of room above corridor (x = 16..32, y = 0..10)
  { x: 16 * TILE_SIZE, y: 0, w: 16 * TILE_SIZE, h: 10 * TILE_SIZE },
  // Room west wall (extends down corridor west edge)
  { x: 0, y: 3 * TILE_SIZE, w: 2 * TILE_SIZE, h: 12 * TILE_SIZE },
  // Room east wall (between room and exterior roof/facade)
  { x: 14 * TILE_SIZE, y: 3 * TILE_SIZE, w: 2 * TILE_SIZE, h: 7 * TILE_SIZE },
  // Room south wall LEFT of doorway (x = 2..6, y = 10)
  { x: 2 * TILE_SIZE, y: 10 * TILE_SIZE, w: 5 * TILE_SIZE, h: TILE_SIZE },
  // Room south wall RIGHT of doorway + corridor north wall (x = 9..22, y = 10)
  { x: 9 * TILE_SIZE, y: 10 * TILE_SIZE, w: 13 * TILE_SIZE, h: TILE_SIZE },
  // Corridor east wall + adjacent exterior building block (x = 22..32, y = 10..14)
  { x: 22 * TILE_SIZE, y: 10 * TILE_SIZE, w: 10 * TILE_SIZE, h: 5 * TILE_SIZE },
  // Corridor south facade LEFT of main gate (x = 2..11, y = 14)
  { x: 2 * TILE_SIZE, y: 14 * TILE_SIZE, w: 10 * TILE_SIZE, h: TILE_SIZE },
  // Corridor south facade RIGHT of main gate (x = 14..21, y = 14)
  { x: 14 * TILE_SIZE, y: 14 * TILE_SIZE, w: 8 * TILE_SIZE, h: TILE_SIZE },
  // Opposite gully building facades (y = 20..23)
  { x: 0, y: 20 * TILE_SIZE, w: MAP_COLS * TILE_SIZE, h: 3 * TILE_SIZE },
  // West & east street boundary edges
  { x: 0, y: 15 * TILE_SIZE, w: 10, h: 5 * TILE_SIZE },
  { x: MAP_COLS * TILE_SIZE - 10, y: 15 * TILE_SIZE, w: 10, h: 5 * TILE_SIZE },
];

export const INTERACTABLES: InteractableDef[] = [
  // --- Room 101 ---
  {
    id: 'bed',
    label: 'Mattress',
    prompt: '[E] Halka nap lo (+25 min)',
    x: 2.9 * TILE_SIZE,
    y: 4.15 * TILE_SIZE,
    radius: 30,
    collider: { x: 2 * TILE_SIZE + 2, y: 3 * TILE_SIZE + 2, w: 2 * TILE_SIZE - 4, h: 2 * TILE_SIZE - 6 },
  },
  {
    id: 'phone',
    label: 'Phone',
    prompt: '[E] Phone check karo',
    x: 4.65 * TILE_SIZE,
    y: 3.45 * TILE_SIZE,
    radius: 28,
    caption: SCRIPT.phoneInspect,
    bubble: '14% battery... 2 missed calls.',
    collider: { x: 4 * TILE_SIZE + 3, y: 3 * TILE_SIZE + 2, w: 14, h: 12 },
  },
  {
    id: 'window',
    label: 'Khidki',
    prompt: '[E] Bahar jhaank kar dekho',
    x: 9.5 * TILE_SIZE,
    y: 2.95 * TILE_SIZE,
    radius: 30,
    caption: SCRIPT.window,
    bubble: 'Uff... poora dhuaan hai bahar.',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    prompt: '[E] Calendar dekho',
    x: 6.5 * TILE_SIZE,
    y: 2.95 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.calendar,
    bubble: '5 din mein rent dena hai.',
  },
  {
    id: 'almirah',
    label: 'Almirah',
    prompt: '[E] Almirah dekho',
    x: 13.3 * TILE_SIZE,
    y: 4.1 * TILE_SIZE,
    radius: 30,
    caption: SCRIPT.almirah,
    bubble: 'Do shirt, ek jeans, rent parchi.',
    collider: { x: 13 * TILE_SIZE, y: 3 * TILE_SIZE - 2, w: TILE_SIZE - 2, h: 2 * TILE_SIZE - 2 },
  },
  {
    id: 'stove',
    label: 'Gas Stove',
    prompt: '[E] Stove & cylinder dekho',
    x: 2.95 * TILE_SIZE,
    y: 7.4 * TILE_SIZE,
    radius: 30,
    caption: SCRIPT.stove,
    bubble: 'Cylinder aadha khaali hai...',
    collider: { x: 2 * TILE_SIZE + 1, y: 7 * TILE_SIZE, w: 2 * TILE_SIZE - 2, h: 16 },
  },
  {
    id: 'tiffin',
    label: 'Tiffin',
    prompt: '[E] Tiffin kholo',
    x: 3.65 * TILE_SIZE,
    y: 7.5 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.tiffin,
    bubble: 'Raat ki thandi roti bachi hai.',
  },
  {
    id: 'bucket',
    label: 'Paani Balti',
    prompt: '[E] Balti check karo',
    x: 12.6 * TILE_SIZE,
    y: 8.5 * TILE_SIZE,
    radius: 28,
    caption: SCRIPT.bucket,
    bubble: 'Motor bas 40 min chalti hai.',
    collider: { x: 12 * TILE_SIZE + 2, y: 8 * TILE_SIZE + 4, w: 12, h: 11 },
  },
  {
    id: 'light-switch',
    label: 'Light Switch',
    prompt: '[E] Tubelight toggle karo',
    x: 6.45 * TILE_SIZE,
    y: 9.8 * TILE_SIZE,
    radius: 26,
  },
  {
    id: 'fan-switch',
    label: 'Fan Switch',
    prompt: '[E] Pankha toggle karo',
    x: 9.55 * TILE_SIZE,
    y: 9.8 * TILE_SIZE,
    radius: 26,
  },
  {
    id: 'room-door',
    label: 'Room Door',
    prompt: '[E] Darwaza kholo / band karo',
    x: 8 * TILE_SIZE,
    y: 10.5 * TILE_SIZE,
    radius: 30,
  },

  // --- Corridor ---
  {
    id: 'stairs',
    label: 'Stairs Gate',
    prompt: '[E] Seedhiyan dekho',
    x: 2.35 * TILE_SIZE,
    y: 12.6 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.stairs,
    bubble: 'Ye raasta lock hai.',
  },
  {
    id: 'water-drum',
    label: 'Water Drum',
    prompt: '[E] Paani drum dekho',
    x: 2.55 * TILE_SIZE,
    y: 11.45 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.waterDrum,
    bubble: 'Thodi kaai dikh rahi hai.',
    collider: { x: 2 * TILE_SIZE + 2, y: 11 * TILE_SIZE + 2, w: 12, h: 13 },
  },
  {
    id: 'shoe-rack',
    label: 'Shoe Rack',
    prompt: '[E] Shoe rack dekho',
    x: 5 * TILE_SIZE,
    y: 11.35 * TILE_SIZE,
    radius: 28,
    caption: SCRIPT.shoeRack,
    bubble: 'Ek chappal tooti hui hai.',
    collider: { x: 4 * TILE_SIZE + 1, y: 11 * TILE_SIZE + 2, w: 2 * TILE_SIZE - 2, h: 12 },
  },
  {
    id: 'neighbor-door',
    label: 'Room 102',
    prompt: '[E] Room 102 dekho',
    x: 18 * TILE_SIZE,
    y: 10.8 * TILE_SIZE,
    radius: 28,
    caption: SCRIPT.neighborDoor,
    bubble: 'Sharma ji so rahe hain shayad.',
  },
  {
    id: 'meter-box',
    label: 'Bijli Meter',
    prompt: '[E] Meter box dekho',
    x: 20.6 * TILE_SIZE,
    y: 10.95 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.meterBox,
    bubble: 'Taarein poori uljhi hain...',
  },
  {
    id: 'main-gate',
    label: 'Main Gate',
    prompt: '[E] Main gate kholo / band karo',
    x: 13 * TILE_SIZE,
    y: 14.55 * TILE_SIZE,
    radius: 32,
  },

  // --- Delhi Gully ---
  {
    id: 'scooter',
    label: 'Purana Scooter',
    prompt: '[E] Scooter dekho',
    x: 6.2 * TILE_SIZE,
    y: 16.05 * TILE_SIZE,
    radius: 30,
    caption: SCRIPT.scooter,
    bubble: 'Kick maarte subah nikal jaati hai.',
    collider: { x: 5 * TILE_SIZE + 8, y: 15 * TILE_SIZE + 10, w: 28, h: 14 },
  },
  {
    id: 'stray-dog',
    label: 'Bholu (Dog)',
    prompt: '[E] Bholu ko dekho',
    x: 16.6 * TILE_SIZE,
    y: 15.85 * TILE_SIZE,
    radius: 28,
    caption: SCRIPT.strayDog,
    bubble: 'Rent ki tension nahi hai isko.',
    collider: { x: 16 * TILE_SIZE + 2, y: 15 * TILE_SIZE + 8, w: 18, h: 11 },
  },
  {
    id: 'chai-tapri',
    label: 'Chai Tapri',
    prompt: '[E] Chai Tapri dekho',
    x: 25.8 * TILE_SIZE,
    y: 15.9 * TILE_SIZE,
    radius: 34,
    caption: SCRIPT.chaiTapri,
    bubble: 'Chacha 8 baje kholenge.',
    collider: { x: 23.8 * TILE_SIZE, y: 14.8 * TILE_SIZE, w: 4 * TILE_SIZE, h: 18 },
  },
  {
    id: 'gully-west',
    label: 'Main Road End',
    prompt: '[E] Gully ka mod dekho',
    x: 1.2 * TILE_SIZE,
    y: 17.5 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.gullyWestEnd,
    bubble: 'Aage heavy traffic hai.',
  },
  {
    id: 'gully-east',
    label: 'Tempo Stand End',
    prompt: '[E] Aage ka raasta dekho',
    x: 30.8 * TILE_SIZE,
    y: 17.5 * TILE_SIZE,
    radius: 26,
    caption: SCRIPT.gullyEastEnd,
    bubble: 'Abhi yahin theek hai.',
  },
];

export const POWER_WIRES: Array<[number, number, number, number, number]> = [
  // x1, y1, cx, cy, x2, y2 flattened as x1, y1, x2, y2, sag
  [0, 14.2 * TILE_SIZE, 13 * TILE_SIZE, 15.6 * TILE_SIZE, 16],
  [0, 14.6 * TILE_SIZE, 22 * TILE_SIZE, 14.3 * TILE_SIZE, 22],
  [13 * TILE_SIZE, 15.6 * TILE_SIZE, 32 * TILE_SIZE, 14.5 * TILE_SIZE, 18],
  [22 * TILE_SIZE, 14.3 * TILE_SIZE, 32 * TILE_SIZE, 19.6 * TILE_SIZE, 24],
  [8 * TILE_SIZE, 19.8 * TILE_SIZE, 22 * TILE_SIZE, 14.3 * TILE_SIZE, 19],
];

export function resolveZone(x: number, y: number): ZoneId {
  if (y < 10.5 * TILE_SIZE && x >= 2 * TILE_SIZE && x <= 14 * TILE_SIZE) {
    return 'room';
  }
  if (y >= 10.5 * TILE_SIZE && y < 14.6 * TILE_SIZE && x >= 2 * TILE_SIZE && x <= 22 * TILE_SIZE) {
    return 'corridor';
  }
  return 'gully';
}

export function isWalkableMapTile(col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= MAP_COLS || row >= MAP_ROWS) return false;
  if (col >= 2 && col <= 13 && row >= 3 && row <= 9) return true;
  if (col >= 2 && col <= 21 && row >= 11 && row <= 13) return true;
  if (row >= 15 && row <= 19) return true;
  return false;
}
