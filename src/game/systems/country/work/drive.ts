import type Phaser from 'phaser';
import { countryHole, countrySurface, LAND, local, place, roadworks } from '../../../art/country/plan.ts';
import { headingFrame } from '../../../art/voxel.ts';
import type { Point, World } from '../../world.ts';
import { HITCH } from '../convoy.ts';
import { stand, type Keys, type Task } from './task.ts';
import { hitsWall } from './solid.ts';

const HEADINGS = 32;
const [PULL, BRAKE, ROLL, TURN] = [70, 190, 60, 2.6];
const TOP_SPEED = { road: 132, track: 104, grass: 88 } as const;
const [HALF, TALL] = [13, 7];
/** Fast enough for a hole to be felt, and the breath between two of them. */
const [FELT, BREATH] = [48, 0.7];

/** What stands on the road when nobody is driving it. */
export interface Rig extends Point { heading: number; behind: Point & { heading: number }; loaded: boolean }

export interface Drive {
  rig: Rig;
  engine: Phaser.GameObjects.Image;
  trolley: Phaser.GameObjects.Image;
  sacks: () => number;
  /** A hole, taken this fast, from 0 to 1. */
  jolt: (hard: number) => void;
  /** Told how far she went, in pixels. */
  done: (driven: number) => void;
}

const turnTo = (from: number, to: number, most: number): number => {
  const off = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, off));
};

/** Puts both halves where the rig says they are. */
export function drawRig({ rig, engine, trolley }: Pick<Drive, 'rig' | 'engine' | 'trolley'>, driver: boolean, shake = 0): void {
  const [at, back] = [place(rig), place(rig.behind)];
  engine.setTexture(driver ? 'country-queenie' : 'country-queenie-alone', headingFrame(rig.heading, HEADINGS)).setPosition(at.x, at.y - shake).setDepth(at.y + 2);
  trolley.setTexture(rig.loaded ? 'country-sacks' : 'country-trolley', headingFrame(rig.behind.heading, HEADINGS)).setPosition(back.x, back.y - shake).setDepth(back.y + 2).setVisible(rig.loaded);
}

/** Queenie on the open road, at the speed at which one notices things. */
export function driving(world: World, drive: Drive): Task {
  const { rig } = drive;
  let [speed, clock, since, driven] = [0, 0, 0, 0];

  function steer(dt: number, { x, y }: Keys): void {
    const pushing = x !== 0 || y !== 0;
    const surface = countrySurface(place(rig).x, place(rig).y);
    const top = TOP_SPEED[surface as keyof typeof TOP_SPEED] ?? TOP_SPEED.grass;
    if (pushing) rig.heading = turnTo(rig.heading, Math.atan2(y, x), TURN * dt * Math.min(1, 0.35 + speed / 60));
    const along = pushing ? Math.cos(Math.atan2(y, x) - rig.heading) : 0;
    const change = !pushing ? -ROLL : along < -0.2 ? -BRAKE : speed > top ? -BRAKE : PULL;
    speed = Math.max(pushing && along >= -0.2 ? 14 : 0, speed + change * dt);
  }

  function move(dt: number): void {
    const step = { x: rig.x + Math.cos(rig.heading) * speed * dt, y: rig.y + Math.sin(rig.heading) * speed * dt };
    const free = (at: Point): boolean => at.x > 16 && at.x < LAND.w - 16 && !hitsWall(world, place(at), HALF, TALL);
    const to = [step, { x: step.x, y: rig.y }, { x: rig.x, y: step.y }].find(free);
    if (!to) {
      if (speed > 50) world.audio.cue('clank', { volume: 0.12 });
      speed = 0;
      return;
    }
    if (to !== step) speed *= 0.9;
    Object.assign(rig, to);
    driven += speed * dt;
    follow();
  }

  function follow(): void {
    const { behind } = rig;
    const [dx, dy] = [rig.x - behind.x, rig.y - behind.y];
    const far = Math.hypot(dx, dy) || 1;
    Object.assign(behind, { x: rig.x - dx / far * HITCH, y: rig.y - dy / far * HITCH, heading: Math.atan2(dy, dx) });
  }

  function feel(dt: number): void {
    since += dt;
    const under = [rig, rig.behind].map(place).some(({ x, y }) => countryHole(x, y));
    if (!under || since < BREATH || speed < FELT) return;
    since = 0;
    world.scene.cameras.main.shake(110, 0.0035);
    world.audio.cue('clank', { volume: 0.1, rate: 0.7 });
    drive.jolt(Math.min(1, speed / 110));
  }

  return {
    view: () => ({
      title: 'Queenie', stats: [['Speed', `${Math.round(speed / 4.4)} km/h`], ...(rig.loaded ? [['Sacks', String(drive.sacks())] as const] : [])],
      hint: rig.loaded ? `To the scale at the farm market, at the east end.${roadworks.mended ? '' : ' Slowly over the holes.'} E to get down.` : 'Steer with WASD or the arrows. E to get down.',
    }),
    update(dt, keys) {
      clock += dt;
      steer(dt, keys);
      move(dt);
      feel(dt);
      stand(world, rig);
      drawRig(drive, true, speed > 3 ? Math.floor(clock * 13) % 2 : 0);
      if (Math.floor(clock * 8) !== Math.floor((clock - dt) * 8)) world.audio.cue('tick', { volume: 0.025, rate: 0.4 + speed / 300 });
      return keys.pressed;
    },
    end() {
      drawRig(drive, false);
      world.player.setVisible(true);
      stand(world, stepDown(world, rig));
      drive.done(driven);
    },
  };
}

/** Whichever side of the wheel has room for two feet. */
export function stepDown(world: World, { x, y }: Point): Point {
  const spots = [[0, 20], [0, -18], [26, 0], [-26, 0], [30, 24], [-30, 24]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
  return spots.find(at => !hitsWall(world, place(at), 6)) ?? local(world.player);
}
