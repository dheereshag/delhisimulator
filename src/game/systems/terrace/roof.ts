import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import { Charpai } from './charpai.ts';
import { Corners } from './corners.ts';
import { Garden } from './garden.ts';
import { Lift } from './lift.ts';
import { Neighbours } from './neighbours.ts';
import type { Part } from './part.ts';
import { Pigeons } from './pigeons.ts';
import { Rest } from './rest.ts';
import { at, PLAN } from './spots.ts';
import { put, Stage } from './stage.ts';
import { Stargazing } from './stargazing.ts';
import { Trunk } from './trunk.ts';
import { CityView } from './view.ts';
import { Washing } from './washing.ts';

/** Everything on the roof and beyond it. Made the first time he comes up. */
export class Roof {
  private readonly world: World;
  private readonly view: CityView;
  private readonly parts: Part[];
  private here = false;

  constructor(world: World) {
    this.world = world;
    new Stage(world);
    this.view = new CityView(world);
    const lift = new Lift(world);
    const rest = new Rest(world, lift);
    this.view.onPass = what => rest.notice(what);
    const stars = new Stargazing(world, lift);
    this.parts = [
      new Washing(world), new Garden(world), new Corners(world), new Pigeons(world), new Neighbours(world), rest, stars, new Charpai(world, stars), lift,
    ];
    const trunk = new Trunk(world);
    put(world, 'kite-box', PLAN.kites);
    world.addSpot({ id: 'terrace-kites', prompt: 'Open the kite trunk', radius: 24, at: at(PLAN.kites.x, PLAN.kites.y + 6), use: () => trunk.open() });
  }

  update(dt: number): void {
    this.here = true;
    const { day, minuteOfDay } = this.world.state;
    this.view.update(dt, skyAt(day, minuteOfDay).wind);
    for (const part of this.parts) part.update?.(dt);
  }

  time(before: SimState): void {
    for (const part of this.parts) part.time?.(before);
  }

  light(day: number): void {
    this.view.light(day);
    for (const part of this.parts) part.light?.(day);
  }

  /** Called for as long as he is somewhere else, and does its work once. */
  leave(): void {
    if (!this.here) return;
    this.here = false;
    for (const part of this.parts) part.leave?.();
  }
}
