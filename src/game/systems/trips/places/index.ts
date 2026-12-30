import type { TripId } from '../../../life/outings/places.ts';
import type { Host } from '../host.ts';
import { connaught } from './connaught.ts';
import { craftMarket } from './craftMarket.ts';
import { cardRack, seats } from './everywhere.ts';
import { indiaGate } from './indiaGate.ts';
import { lakeFort } from './lakeFort.ts';
import { oldDelhi } from './oldDelhi.ts';

export interface Going { update?(): void; destroy?(): void }

const FILL: Readonly<Record<TripId, (host: Host) => Going | void>> = { chandni: oldDelhi, indiagate: indiaGate, cp: connaught, hauzkhas: lakeFort, dillihaat: craftMarket };

/** Puts everything one can do at a place into it. */
export function furnish(host: Host): Going {
  cardRack(host);
  seats(host);
  return FILL[host.place](host) ?? {};
}
