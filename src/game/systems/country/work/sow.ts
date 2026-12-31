import { PLACES } from '../../../art/country/acres.ts';
import { place, STRIP } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { THROWS, type CropId } from '../../../life/farm.ts';
import { CROPS, sow } from '../../../life/farm/crops.ts';
import { DEPTH_AIR } from '../../depth.ts';
import type { World } from '../../world.ts';
import type { Fields } from '../fields.ts';
import { FLAT } from '../painter.ts';
import { stand, type Task } from './task.ts';

/** Seconds from one throw to the next, and how far off the beat still lands in the furrow. */
const [BEAT, NEAR, PERFECT] = [0.66, 0.2, 0.1];
const HALF = THROWS / 2;
const LEAD = 1.4;
const RING = 16;

/** Walks at his own pace: a step, a throw, a step. There on the odd ones and back on the even. */
export function sowing(world: World, fields: Fields, index: number, crop: CropId): Task {
  const { scene } = world;
  const { x: left, y: top } = PLACES[index];
  const ring = scene.add.graphics().setDepth(DEPTH_AIR + 5);
  const seeds = Array<number>(THROWS).fill(0);
  let [clock, streak, best, thrown] = [-LEAD, 0, 0, -1];
  let word = '';

  /** Which place along the strip a throw falls on: the gaps left on the way out are filled on the way home. */
  const spotOf = (n: number): number => n < HALF ? n * 2 : THROWS - 1 - (n - HALF) * 2;
  const xOf = (i: number): number => left + (i + 0.5) * STRIP.w / THROWS;

  function position(): { x: number; towards: number } {
    const at = Math.max(0, Math.min(THROWS - 1, clock / BEAT - 0.5));
    const out = at < HALF - 0.5;
    const share = out ? at / (HALF - 0.5) : 1 - (at - HALF + 0.5) / (HALF - 0.5);
    return { x: left + 6 + share * (STRIP.w - 12), towards: out ? 1 : -1 };
  }

  function scatter(good: boolean): void {
    const at = place({ x: xOf(spotOf(thrown)), y: top + 24 });
    for (let i = 0; i < (good ? 9 : 4); i++) {
      const seed = scene.add.image(world.player.x, world.player.y - 12, FLAT, good ? 'seed:0' : 'seed-astray:0').setDepth(at.y + 20);
      scene.tweens.add({ targets: seed, x: at.x + (Math.random() - 0.5) * 26, y: at.y + (Math.random() - 0.5) * 34, duration: 260 + Math.random() * 120, ease: 'Quad.easeIn', onComplete: () => seed.destroy() });
    }
  }

  function toss(): void {
    const n = Math.round(clock / BEAT - 0.5);
    const off = Math.abs(clock - (n + 0.5) * BEAT);
    if (n < 0 || n >= THROWS || n === thrown) return;
    thrown = n;
    const good = off < NEAR;
    seeds[spotOf(n)] = good ? 1 : 0;
    streak = good ? streak + 1 : 0;
    best = Math.max(best, streak);
    word = !good ? 'Into the wind' : off < PERFECT ? streak > 5 ? `${streak} in a row` : 'Lovely' : 'Fine';
    world.audio.cue(good ? 'pop' : 'error', { volume: good ? 0.12 : 0.05, rate: good ? 0.9 + Math.min(0.6, streak * 0.03) : 1 });
    scatter(good);
  }

  function draw(): void {
    const { x, y } = world.player;
    const phase = ((clock / BEAT) % 1 + 1) % 1;
    const away = Math.abs(phase - 0.5) * 2;
    const hot = away < NEAR / BEAT * 2;
    ring.clear().lineStyle(2, 0xfff6e2, 0.9).strokeCircle(x, y - 38, 6).lineStyle(2, hot ? 0x7fc06a : 0xf0c04a, 0.9).strokeCircle(x, y - 38, 6 + away * RING);
  }

  return {
    view: () => ({
      title: `Sowing ${CROPS[crop].name.toLowerCase()}`, stats: [['Throw', `${Math.max(0, Math.min(THROWS, Math.floor(clock / BEAT)))} of ${THROWS}`], ['In the furrow', String(seeds.filter(Boolean).length)]],
      hint: 'Press E when the rings meet. A step, a throw, a step. Esc to stop.', shout: word || undefined, tone: word === 'Into the wind' ? 'bad' : 'good',
    }),
    update(dt, { pressed }) {
      const before = Math.floor(clock / BEAT - 0.5);
      clock += dt;
      if (Math.floor(clock / BEAT - 0.5) !== before) world.audio.cue('tick', { volume: 0.1, rate: 0.7 });
      const { x, towards } = position();
      stand(world, { x, y: top + 24 }, { x: towards, y: 0 }, Math.max(0, clock));
      if (pressed) toss();
      draw();
      return clock > (THROWS + 0.4) * BEAT;
    },
    end(finished) {
      ring.destroy();
      if (!finished) return world.speak('The seed goes back in the bag. The bag looks relieved.', 3000);
      if (world.state.balanceInr < CROPS[crop].seed) return world.speak('The seed is still not paid for, and my pocket is empty. Back in the bag.', 3000);
      const landed = seeds.filter(Boolean).length;
      world.apply(state => applyEffects(sow(state, index, crop, seeds), { cash: -CROPS[crop].seed, energy: -4, fun: 4 + Math.round(best / 4), xp: { fitness: 5 } }));
      fields.refresh();
      world.speak(landed === THROWS ? 'Every single one. Somebody should have seen that.' : landed > THROWS * 0.7 ? 'A few bald patches. It runs in the family.' : 'The birds have written to thank me.', 3600);
    },
  };
}
