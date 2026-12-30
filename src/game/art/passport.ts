import type { Sprite } from './pix.ts';
import { Pix } from './pix.ts';
import { folkSprites } from './passport/folk.ts';
import { hallPieces, lunchSign, paintHall, tokenBoard } from './passport/hall.ts';
import { ROOM } from './passport/plan.ts';
import { paintWorldwide, worldwidePieces } from './passport/worldwide.ts';
import { bars, ground, yard } from './passport/yard.ts';

/** One picture for everything that stands or walks on this errand. */
export const PASSPORT_ATLAS = 'passport';
export const passportSprites = (): Record<string, Sprite> => ({ ground, bars, ...yard, ...hallPieces, ...worldwidePieces, ...folkSprites() });

const picture = (w: number, h: number, paint: () => Pix): Sprite => ({ w, h, draw: p => { p.data.set(paint().data); } });
const room = (paint: () => Pix): Sprite => picture(ROOM.w, ROOM.h, paint);

/** For scripts/preview-art.ts. */
export const rooms = { hall: room(() => paintHall(false)), reformed: room(() => paintHall(true)), worldwide: room(paintWorldwide) };
const board = (paint: () => Pix): Sprite => picture(56, 18, paint);
export const signs = { called: board(() => tokenBoard('A', '047', true)), other: board(() => tokenBoard('B', '012', false)), lunch: board(lunchSign) };
