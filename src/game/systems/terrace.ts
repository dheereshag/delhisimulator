import { stageAt } from '../places.ts';
import { grounded, type Outcome } from '../life/kites.ts';
import { tendByWeather } from '../life/rooftop.ts';
import type { System, World } from './world.ts';
import { minding, windy } from './terrace/news.ts';
import { Roof } from './terrace/roof.ts';
import { Stairs } from './terrace/stairs.ts';
import { Trunk } from './terrace/trunk.ts';
import { KiteMan } from './terrace/vendor.ts';

/** The roof of the PG: washing, plants, neighbours, stars, and the best kite sky in West Delhi. */
export function createTerrace(world: World): System {
  let roof: Roof | null = null;
  let stairs: Stairs | null = null;
  let man: KiteMan | null = null;
  let light = 1;

  const upHere = (): boolean => stageAt(world.player.x, world.player.y) === 'terrace';

  function build(): Roof {
    const built = new Roof(world);
    stairs?.addDoor();
    built.light(light);
    return built;
  }

  return {
    create: () => {
      man = new KiteMan(world);
      stairs = new Stairs(world, () => roof?.leave());
    },
    update: (dt) => {
      man?.update(dt);
      if (!upHere()) return roof?.leave();
      roof ??= build();
      roof.update(dt);
    },
    time: (before) => {
      world.apply(state => tendByWeather(state, state.day !== before.day));
      minding(world, before, upHere());
      windy(world);
      man?.sync();
      roof?.time(before);
    },
    light: (day) => {
      light = day;
      roof?.light(day);
    },
  };
}

/**
 * The Independence Day cup: five cuts with three kites, against the whole colony in tricolour. Works from anywhere.
 * Torn paper, half an hour, the pool and the counters are settled here; any other prize belongs to the caller.
 * Returns why nobody can fly just now, or null once it has started.
 */
export function kiteTournament(world: World, done: (outcome: Outcome) => void): string | null {
  const no = grounded(world.state);
  if (!no) new Trunk(world).fly('cup', 0, done);
  return no;
}
