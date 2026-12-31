import { AIRPORT_ATLAS } from './airport.ts';
import { Pix, type Sprite } from './pix.ts';
import { paintBelow, paintCloud } from './plane/below.ts';
import { CABIN, cabinSprites, paintCabin } from './plane/cabin.ts';

/** Seats, tables and trolleys. Whoever sits in them comes from the airport. */
export const CABIN_ATLAS = 'cabin';
export { AIRPORT_ATLAS, cabinSprites };

const picture = (w: number, h: number, paint: () => Pix): Sprite => ({ w, h, draw: p => { p.data.set(paint().data); } });
/** For scripts/preview-art.ts. */
export const views = { cabin: picture(CABIN.w, CABIN.h, paintCabin), land: picture(CABIN.w, 1500, () => paintBelow().land), cloud: picture(130, 60, () => paintCloud(3, 130, 60)) };
