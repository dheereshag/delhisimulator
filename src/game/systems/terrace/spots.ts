import { STAGES } from '../../places.ts';
import type { Point } from '../world.ts';

const [LEFT, TOP, WIDTH, HEIGHT] = STAGES.terrace.rect;

/** From the corner of the stage to the world. */
export const at = (x: number, y: number): Point => ({ x: LEFT + x, y: TOP + y });
export const EDGE = { left: LEFT, top: TOP, right: LEFT + WIDTH, bottom: TOP + HEIGHT } as const;

/** Where things stand on the roof, by their feet. */
export const PLAN = {
  stairs: { x: 66, y: 172 }, door: { x: 47, y: 178 }, jars: { x: 128, y: 186 },
  bucket: { x: 166, y: 228 }, line: { from: 180, to: 334, y: 222, rope: 184 }, aunty: { from: 82, to: 208, y: 266, rope: 229 },
  tap: { x: 36, y: 282 }, can: { x: 62, y: 280 }, tins: { x: 196, y: 181, step: 21 },
  chair: { x: 352, y: 186 }, charpai: { x: 398, y: 236 }, kites: { x: 466, y: 187 }, dish: { x: 36, y: 232 }, junk: { x: 480, y: 286 },
  shoebox: { x: 424, y: 184 }, cat: { x: 306, y: 270 },
} as const;

/** Rain that sends people, cats and clean clothes downstairs. */
export const DAMP = 0.1;
