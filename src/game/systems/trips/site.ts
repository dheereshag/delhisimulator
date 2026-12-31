import type { TripId } from '../../life/outings/places.ts';
import type { Street } from '../crowd/street.ts';
import type { World } from '../world.ts';
import { AMBIENT } from './ambient.ts';
import { GROUPS } from './cast.ts';
import { EDGES, SOLID } from './ground.ts';
import type { Air } from './life.ts';
import { Passers } from './passers.ts';
import { Picture } from './picture.ts';
import { settingOf } from './view.ts';

/** One of the five places while he is there. */
export class Site extends Picture {
  declare readonly air: Air;

  constructor(world: World, street: Street, readonly place: TripId, light: number) {
    super(world, street, { setting: settingOf(place), groups: GROUPS[place], solid: [...SOLID[place], ...EDGES] }, light);
    Object.assign(this.air, { place });
    this.join(new Passers(this.air), ...AMBIENT[place](this.air));
  }
}
