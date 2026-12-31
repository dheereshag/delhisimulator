import { NARROW, place, VILLAGE_ROAD } from '../../../art/country/plan.ts';
import { headingFrame } from '../../../art/voxel.ts';
import { roll } from '../../../life/farm/road.ts';
import type { Land } from '../land.ts';
import { stand, type Task } from './task.ts';

const [PACE, STEER, DRIFT, DAMPING, MOST] = [66, 46, 13, 1.5, 17];
/** This near the middle, both edges come out flat. */
const FLAT = 6;
const HEADINGS = 32;

/** Nine tonnes, one lever, and the whole length of the village looking on. */
export function rolling({ world, stage }: Land, done: (straight: number) => void): Task {
  const { scene, player } = world;
  const image = scene.add.image(0, 0, 'country-roller', headingFrame(Math.PI, HEADINGS));
  const from = VILLAGE_ROAD.to - 40;
  const long = from - VILLAGE_ROAD.from - 20;
  let [along, offset, drift, clock, good] = [0, 0, 0, 0, 0];
  player.setVisible(false);

  function draw(): void {
    const spot = { x: from - along, y: VILLAGE_ROAD.y + 6 + offset };
    const { x, y } = place(spot);
    image.setPosition(x, y - Math.floor(clock * 9) % 2).setDepth(y + 4);
    stand(world, spot);
  }

  return {
    view: () => ({
      title: 'The roller', stats: [['Flat', `${along ? Math.round(good / along * 100) : 100}%`]], hint: 'W and S steer, slowly. Keep to the middle. Nine tonnes do not change their mind quickly.',
      meters: [{ label: 'Road', value: along / long, tone: Math.abs(offset) < FLAT ? 'good' : 'bad' }],
    }),
    update(dt, { y }) {
      clock += dt;
      drift += (y * STEER + (Math.sin(clock * 0.9) + Math.sin(clock * 0.37 + 1)) * DRIFT - drift * DAMPING) * dt;
      offset = Math.max(-MOST, Math.min(MOST, offset + drift * dt));
      along += PACE * dt;
      if (Math.abs(offset) < FLAT) good += PACE * dt;
      stage.layBehind(from - along - NARROW);
      draw();
      if (Math.floor(clock * 5) !== Math.floor((clock - dt) * 5)) world.audio.cue('tick', { volume: 0.05, rate: 0.35 });
      return along >= long;
    },
    end(finished) {
      image.destroy();
      player.setVisible(true);
      stand(world, { x: from - along, y: VILLAGE_ROAD.y + 18 });
      if (!finished) return stage.layBehind(null);
      const straight = Math.min(1, good / long);
      world.apply(state => roll(state, straight));
      done(straight);
    },
  };
}
