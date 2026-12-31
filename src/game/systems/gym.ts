import { EXIT, place } from '../art/gym/plan.ts';
import { place as laneAt } from '../art/gali/plan.ts';
import { FRONT } from '../art/gym/doors.ts';
import type { HouseId } from '../life/gym.ts';
import { dawnOfGym } from '../life/gym/dawn.ts';
import { arrive, freeVisit, once } from '../life/gym/membership.ts';
import { PLACES, stageAt } from '../places.ts';
import { order } from './gym/commands.ts';
import { Floor } from './gym/floor.ts';
import { Fronts } from './gym/fronts.ts';
import type { Point, System, World } from './world.ts';

const FADE = 150;
const DOORSTEP: Record<HouseId, Point> = {
  popular: laneAt({ x: FRONT.stairs.x, y: FRONT.stairs.y + 14 }),
  fittown: { x: PLACES.fittown.door.x, y: PLACES.fittown.door.y + 8 },
  twentyfour: { x: PLACES.twentyfour.door.x, y: PLACES.twentyfour.door.y + 10 },
};

const PEELS: ReadonlySet<string> = new Set(['gym:peel']);

/** Three gyms: a roof, a first floor and a glass box. */
export function createGym(world: World): System {
  let fronts: Fronts;
  let floor: Floor | null = null;
  let moving = false;

  /** Something happens in the dark between two rooms. */
  const through = (change: () => void): void => {
    if (moving) return;
    moving = true;
    const { cameras, time } = world.scene;
    cameras.main.fadeOut(FADE, 12, 10, 8);
    time.delayedCall(FADE + 20, () => {
      change();
      cameras.main.fadeIn(FADE, 12, 10, 8);
      moving = false;
    });
  };

  const open = (house: HouseId): void => {
    floor = new Floor(world, house, leave);
  };

  const enter = (house: HouseId): void => {
    world.audio.play('doorOpen');
    through(() => {
      const free = freeVisit(world.state, house);
      world.apply(state => {
        const next = arrive(state, house);
        return free ? once(next, 'guest') : next;
      });
      open(house);
      const { x, y } = place({ x: EXIT.x, y: EXIT.y + 12 });
      world.teleport(x, y);
      if (free) world.toast('The first visit is free', { text: 'All of today, every machine. They would like you to know how cold it is.', icon: 'gym-card' });
    });
  };

  const leave = (): void => {
    world.audio.play('doorClose');
    through(() => {
      // Fainting on the way to the door is a way of leaving too.
      if (!floor) return;
      const { x, y } = DOORSTEP[floor.house];
      floor.destroy();
      floor = null;
      world.teleport(x, y);
    });
  };

  /** Fainting carries him off without using the door, and a saved game puts him back without using it. */
  const follow = (): void => {
    const here = stageAt(world.player.x, world.player.y) === 'gym';
    if (here && !floor) return open(world.state.life.gym.inside);
    if (here || !floor) return;
    floor.destroy();
    floor = null;
  };

  const dawn = (): void => {
    const { state, news } = dawnOfGym(world.state);
    world.apply(() => state);
    for (const { title, text, tone } of news) world.toast(title, { text, tone, icon: 'gym-card' });
  };

  return {
    create() {
      fronts = new Fronts(world, enter);
    },
    update(dt) {
      if (!moving) follow();
      floor?.update(dt);
    },
    time(before) {
      if (world.state.day !== before.day) dawn();
      floor?.time();
    },
    light(day) {
      fronts?.light(day);
      floor?.light(day);
    },
    command(action, arg) {
      if (!order(world, action, arg)) return false;
      if (PEELS.has(action)) floor?.repaint();
      floor?.tell();
      return true;
    },
    destroy() {
      fronts.destroy();
      floor?.destroy();
      floor = null;
    },
  };
}
