import type { ActId } from '../../../life/dating/script.ts';
import type { ActClass } from '../stage.ts';
import { Dance } from './dance.ts';
import { Kite } from './kite.ts';
import { Photo } from './photo.ts';
import { Procession } from './procession.ts';
import { Puri } from './puri.ts';
import { Ride } from './ride.ts';
import { Shelf } from './shelf.ts';
import { Stars } from './stars.ts';
import { Statues } from './statues.ts';
import { Stones } from './stones.ts';
import { Stoves } from './stoves.ts';
import { Tray } from './tray.ts';
import { Umbrella } from './umbrella.ts';

export const ACTS: Readonly<Record<ActId, ActClass>> = {
  ride: Ride, puri: Puri, shelf: Shelf, stoves: Stoves, kite: Kite, umbrella: Umbrella, tray: Tray, stones: Stones, statues: Statues, dance: Dance, stars: Stars, photo: Photo, procession: Procession,
};
