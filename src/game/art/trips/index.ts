import type { TripId } from '../../life/outings/places.ts';
import { connaught } from './connaught.ts';
import { craftMarket } from './craftMarket.ts';
import { indiaGate } from './indiaGate.ts';
import type { Backdrop } from './kit.ts';
import { lakeFort } from './lakeFort.ts';
import { oldDelhi } from './oldDelhi.ts';

export const backdrops: Readonly<Record<TripId, Backdrop>> = { chandni: oldDelhi, indiagate: indiaGate, cp: connaught, hauzkhas: lakeFort, dillihaat: craftMarket };
