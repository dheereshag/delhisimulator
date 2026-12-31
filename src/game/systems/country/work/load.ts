import type Phaser from 'phaser';
import { place } from '../../../art/country/plan.ts';
import type { Point, World } from '../../world.ts';
import { PIECES } from '../painter.ts';
import type { Task } from './task.ts';

/** Armfuls, whatever the harvest was. Each is a row of sacks on the bed. */
const MOST = 7;
const [WIDE, LAYER, SWING, FALL] = [30, 5, 1.7, 0.24];
const HANG = 46;

/** Sacks are thrown up from the shed, and land wherever he let go. Whatever leans now will leave at the first hole. */
export function loading(world: World, at: Point, sacks: number, done: (steady: number) => void): Task {
  const { scene } = world;
  const { x: cx, y: base } = place(at);
  const count = Math.min(MOST, sacks);
  const pile: Phaser.GameObjects.Image[] = [];
  let [clock, falling, top] = [0, 0, 0];
  const lean: number[] = [];
  let word = '';
  const flying = scene.add.image(cx, base - HANG, PIECES, 'sack:0').setOrigin(0.5, 1).setDepth(base + 60);

  const swing = (): number => Math.sin(clock * SWING * (1 + lean.length * 0.07)) * WIDE;

  function land(): void {
    const off = Math.abs(flying.x - cx - top);
    lean.push(Math.min(1, off / 16));
    word = off < 4 ? 'Square' : off < 10 ? 'Good enough' : 'It leans';
    top = flying.x - cx;
    pile.push(scene.add.image(flying.x, base - 8 - (lean.length - 1) * LAYER, PIECES, 'sack:0').setOrigin(0.5, 1).setDepth(base + 20 + lean.length));
    world.audio.cue('crunch', { volume: 0.12, rate: 0.7 });
    falling = 0;
  }

  return {
    view: () => ({
      title: 'Loading', stats: [['Rows', `${lean.length} of ${count}`]], hint: 'Press E to let go when the sack hangs over the last one. A straight pile survives the road.',
      shout: word || undefined, tone: word === 'It leans' ? 'bad' : 'good',
    }),
    update(dt, { pressed }) {
      clock += dt;
      if (falling > 0) {
        falling += dt;
        flying.y = base - HANG + (HANG - 8 - lean.length * LAYER) * Math.min(1, falling / FALL);
        if (falling >= FALL) land();
      } else {
        flying.setPosition(cx + swing(), base - HANG - lean.length * LAYER);
        if (pressed) falling = 0.001;
      }
      return lean.length >= count;
    },
    end(finished) {
      for (const image of [flying, ...pile]) image.destroy();
      if (finished) done(1 - lean.reduce((sum, each) => sum + each, 0) / lean.length);
    },
  };
}
