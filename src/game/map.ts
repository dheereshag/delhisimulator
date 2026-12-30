import type { ZoneId } from './types.ts';

export type Rect = readonly [x: number, y: number, w: number, h: number];

/** The floor and back wall of each place, used for lighting. The street is everything else. */
export const ZONE_RECTS: Record<ZoneId, Rect[]> = {
  room: [[32, 64, 144, 96], [95, 160, 18, 48], [192, 96, 80, 112]],
  corridor: [[32, 176, 63, 80], [113, 176, 79, 80], [192, 208, 64, 48], [95, 208, 18, 48], [127, 256, 18, 48]],
  office: [[1792, 80, 352, 176], [1882, 256, 28, 48]],
  street: [
    [0, 0, 272, 48], [192, 48, 80, 48], [272, 0, 1504, 304], [1776, 0, 384, 64], [2160, 0, 48, 304],
    [0, 272, 127, 32], [145, 272, 127, 32], [1776, 272, 106, 32], [1910, 272, 250, 32], [0, 304, 2208, 176],
  ],
};

/** Doorways cut through the walls; each is blocked while its door is shut. */
export const DOORWAYS = {
  room: [95, 160, 18, 48],
  gate: [127, 256, 18, 48],
  office: [1882, 256, 28, 48],
} as const satisfies Record<string, Rect>;

// Positions are where the feet are.
export const WAKE_POS = { x: 66, y: 122 };
export const DESK_POS = { x: 2000, y: 220 };
export const BURNER_POS = { x: 129, y: 94 };

/** What the camera may show while he is at home: his two rooms, and the building asleep around them. */
export const HOME_VIEW: Rect = [-224, -84, 720, 480];

export function resolveZone(x: number, y: number): ZoneId {
  if (x >= 192 && x < 272 && y < 208) return 'room';
  if (y < 285 && x > 1776 && x < 2160) return 'office';
  if (x >= 272 || y >= 285) return 'street';
  return y < 185 ? 'room' : 'corridor';
}
