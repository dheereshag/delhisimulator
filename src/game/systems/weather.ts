import { buyGear, GEAR, type GearId } from '../comfort.ts';
import { patchLife } from '../life/index.ts';
import type { SimState } from '../types.ts';
import type { System, World } from './world.ts';
import { Barrow, BARROW } from './weather/barrow.ts';
import { Boat } from './weather/boat.ts';
import { Candles } from './weather/candles.ts';
import { Climate, type Part } from './weather/climate.ts';
import { Drift, Fireflies } from './weather/drift.ts';
import { Guardpost } from './weather/guardpost.ts';
import { Birds, Kites, NightSky } from './weather/heavens.ts';
import { Lens } from './weather/lens.ts';
import { Moments } from './weather/moments.ts';
import { KerbStreams, Puddles } from './weather/puddles.ts';
import { Rain } from './weather/rain.ts';
import { Shelter } from './weather/shelter.ts';
import { Signs } from './weather/signs.ts';
import { Thunder } from './weather/thunder.ts';
import { Veil } from './weather/veil.ts';
import { Wear } from './weather/wear.ts';
import { Windows } from './weather/windows.ts';

/** Everything the sky does to the street, and what he can do about it. */
export function createWeather(world: World): System {
  let climate: Climate;
  let moments: Moments;
  let signs: Signs;
  let parts: Part[] = [];

  function build(): void {
    climate = new Climate(world);
    const lens = new Lens(world);
    const shelter = new Shelter(world);
    const wear = new Wear(world, shelter);
    moments = new Moments(world);
    signs = new Signs(world);
    signs.time();
    parts = [
      new Puddles(world), new KerbStreams(world), new Rain(world), shelter, wear, new Thunder(world, lens),
      new Drift(world), new Fireflies(world), new Kites(world), new Birds(world), new NightSky(world),
      new Barrow(world), new Guardpost(world), new Boat(world), new Candles(world), new Windows(world, lens), moments, lens,
    ];
    if (!lens.air) parts.push(new Veil(world, lens));
  }

  /** Aunty only makes it for people who are standing in her corridor looking miserable. */
  function kadha(): void {
    if (!['room', 'corridor'].includes(world.state.zone)) return world.toast('The brew is made at home', { text: 'Aunty does not deliver.', icon: 'kadha' });
    world.apply(state => buyGear(state, 'kadha'));
    world.audio.cue('slurp');
    world.speak(`${GEAR.kadha.blurb} My ancestors felt that.`, 3200);
  }

  const commands: Record<string, (arg?: string) => void> = {
    'weather:mask': () => world.apply(state => patchLife(state, 'comfort', { masked: !state.life.comfort.masked })),
    'weather:kadha': kadha,
    'weather:find': (id) => world.track('weather:barrow', {
      title: `Buy ${GEAR[id as GearId].label.toLowerCase()} from Bablu`, detail: 'Barrow outside the gate in Lane No. 9, 8 AM to 9 PM', icon: id, target: BARROW, order: 20,
    }),
  };

  return {
    create: build,
    update(dt): void {
      climate.update(dt);
      for (const part of parts) part.update(dt, climate);
    },
    time(before: SimState): void {
      const { day, minuteOfDay } = world.state;
      const jump = (day - before.day) * 1440 + minuteOfDay - before.minuteOfDay > 20;
      climate.refresh(jump);
      moments.time(before, jump);
      signs.time();
      if (day !== before.day) world.track('weather:barrow', null);
    },
    light: () => climate.refresh(false),
    command(action, arg): boolean {
      commands[action]?.(arg);
      return action in commands;
    },
    destroy(): void {
      for (const part of parts) part.destroy?.();
      parts = [];
    },
  };
}
