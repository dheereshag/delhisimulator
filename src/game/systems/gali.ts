import { STAGES } from '../places.ts';
import { skyAt } from '../weather.ts';
import { Doors } from './gali/doors.ts';
import { Home } from './gali/home.ts';
import { Life } from './gali/life.ts';
import { Stage } from './gali/stage.ts';
import { easeRound } from './gali/wanted.ts';
import type { System, World } from './world.ts';

const [LEFT, TOP, WIDE, TALL] = STAGES.gali.rect;
/** Wind at which the washing gives up. */
const GALE = 170;

/** Lane No. 9, where he lives. */
export function createGali(world: World): System {
  let stage: Stage;
  let life: Life;
  let doors: Doors;
  let home: Home;

  const inside = (): boolean => {
    const { x, y } = world.player;
    return x >= LEFT && x <= LEFT + WIDE && y >= TOP && y <= TOP + TALL;
  };

  return {
    create() {
      world.occupy(false);
      // It is only a way through now, and older saves may have left it open.
      world.apply(state => ({ ...state, devices: { ...state.devices, mainGateOpen: false } }));
      home = new Home(world);
      stage = new Stage(world);
      life = new Life(world, stage);
      doors = new Doors(world, () => stage.finish());
    },
    update(dt) {
      doors.update();
      home.update();
      const here = inside();
      // A game saved in the lane opens in the lane.
      if (here) stage.finish();
      const { day, minuteOfDay } = world.state;
      stage.update(dt, here, Math.abs(skyAt(day, minuteOfDay).wind) / GALE);
      if (!here) return life.leave();
      life.update(dt);
      easeRound(world, dt);
    },
    time: before => life.time(before),
    light(day) {
      home?.light(day);
      life?.light(day);
    },
    command(action) {
      if (action !== 'gali:out') return false;
      doors.pass('out');
      return true;
    },
    destroy() {
      life.destroy();
      stage.destroy();
    },
  };
}
