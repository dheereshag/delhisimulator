import { MAP_COLS, MAP_ROWS, TILE_SIZE } from './config.ts';
import type { ZoneId } from './types.ts';

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Interactable {
  id: string;
  prompt: string;
  x: number;
  y: number;
  radius: number;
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
