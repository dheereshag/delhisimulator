import { paintArrivals } from './airport/arrivals.ts';
import { fieldSprites, lamps, paintField } from './airport/field.ts';
import { flyerSprites } from './airport/folk.ts';
import { paintDepartures } from './airport/hall.ts';
import { HALL } from './airport/plan.ts';
import { propSprites } from './airport/props.ts';
import { Pix, type Sprite } from './pix.ts';
import { flying, landing } from './plane/outside.ts';

/** One picture for everything that stands, walks or rolls in an airport. */
export const AIRPORT_ATLAS = 'airport';
export const airportSprites = (): Record<string, Sprite> => ({ ...flyerSprites(), ...propSprites(), ...fieldSprites, ...flying, ...landing });

const picture = (w: number, h: number, paint: () => Pix): Sprite => ({ w, h, draw: p => { p.data.set(paint().data); } });

function cut(whole: Pix): Pix {
  const p = new Pix(1290, HALL.h);
  for (let y = 0; y < p.h; y++) p.data.set(whole.data.subarray(y * whole.w * 4, (y * whole.w + p.w) * 4), y * p.w * 4);
  return p;
}

/** For scripts/preview-art.ts. */
export const rooms = { departures: picture(HALL.w, HALL.h, () => paintDepartures(9)), japan: picture(1290, HALL.h, () => cut(paintArrivals('japan'))), home: picture(1290, HALL.h, () => cut(paintArrivals('home'))) };
export const props = { ...propSprites(), ...fieldSprites, ...flying, ...landing, field: picture(412, 132, paintField), lamps: picture(412, 132, lamps) };
