import type Phaser from 'phaser';
import { PLACES } from '../../../art/country/acres.ts';
import { place, STRIP } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did } from '../../../life/farm.ts';
import { eaten } from '../../../life/farm/crops.ts';
import { DEPTH_CEILING } from '../../depth.ts';
import type { World } from '../../world.ts';
import { FOLK } from '../painter.ts';
import { stand, type Task } from './task.ts';

const [LASTS, WALK, CLAP, CLAP_EVERY] = [24, 86, 62, 0.45];
/** Close enough to walk one up, without clapping. */
const STARTLE = 17;
/** Share of the strip one bird has in a second. */
const APPETITE = 0.0021;
const WAVES = [[0.6, 5], [6, 6], [12, 7], [17, 8]] as const;

interface Bird { image: Phaser.GameObjects.Image; to: { x: number; y: number }; state: 'coming' | 'eating' | 'gone'; clock: number }

/** They come for what is ripe. Nobody is hurt; they are only made to feel unwelcome. */
export function scaring(world: World, index: number): Task {
  const { scene } = world;
  const { x: left, y: top } = PLACES[index];
  const birds: Bird[] = [];
  let [clock, wave, lost, chased, clapIn] = [0, 0, 0, 0, 0];
  const me = { x: left + STRIP.w / 2, y: top + 24 };

  function land(count: number): void {
    for (let i = 0; i < count; i++) {
      const to = { x: left + 14 + Math.random() * (STRIP.w - 28), y: top + 6 + Math.random() * 36 };
      const from = place({ x: to.x + (Math.random() - 0.5) * 160, y: to.y - 190 });
      birds.push({ image: scene.add.image(from.x, from.y, FOLK, 'crow:0'), to: place(to), state: 'coming', clock: Math.random() });
    }
  }

  function scare(reach: number): void {
    for (const bird of birds) {
      if (bird.state !== 'eating' || Math.hypot(bird.image.x - world.player.x, (bird.image.y - world.player.y) * 1.3) > reach) continue;
      bird.state = 'gone';
      chased++;
      world.audio.cue('wings', { volume: 0.12, rate: 0.9 + Math.random() * 0.3 });
    }
  }

  function fly(bird: Bird, dt: number): void {
    const { image, to } = bird;
    bird.clock += dt;
    if (bird.state === 'eating') return void image.setFrame('crow:2').setAngle(bird.clock % 0.7 < 0.3 ? 18 : 0);
    image.setFrame(`crow:${Math.floor(bird.clock * 9) % 2}`).setAngle(0);
    if (bird.state === 'gone') return void image.setPosition(image.x + (image.x > world.player.x ? 150 : -150) * dt, image.y - 130 * dt).setDepth(DEPTH_CEILING);
    const [dx, dy] = [to.x - image.x, to.y - image.y];
    const left = Math.hypot(dx, dy);
    if (left < 4) bird.state = 'eating';
    else image.setPosition(image.x + dx / left * 130 * dt, image.y + dy / left * 130 * dt).setDepth(to.y + 30);
  }

  return {
    view: () => ({
      title: 'Crows', stats: [['Sent away', String(chased)], ['Eaten', `${(lost * 100).toFixed(1)}%`]], hint: 'Run at them, and clap with E. They have seen better actors.',
      meters: [{ label: 'Until they lose interest', value: Math.max(0, 1 - clock / LASTS) }],
    }),
    update(dt, { x, y, pressed }) {
      clock += dt;
      clapIn -= dt;
      const size = Math.hypot(x, y) || 1;
      me.x = Math.max(left - 6, Math.min(left + STRIP.w + 6, me.x + x / size * WALK * dt));
      me.y = Math.max(top - 2, Math.min(top + 48, me.y + y / size * WALK * dt));
      stand(world, me, x || y ? { x, y } : undefined, clock);
      if (wave < WAVES.length && clock > WAVES[wave][0]) land(WAVES[wave++][1]);
      scare(STARTLE);
      if (pressed && clapIn <= 0) {
        clapIn = CLAP_EVERY;
        world.audio.cue('bat-miss', { volume: 0.2, rate: 1.4 });
        world.float('Clap');
        scare(CLAP);
      }
      for (const bird of birds) fly(bird, dt);
      lost += birds.filter(({ state }) => state === 'eating').length * APPETITE * dt;
      return clock > LASTS || (wave === WAVES.length && birds.every(({ state }) => state === 'gone'));
    },
    end(finished) {
      for (const { image } of birds) image.destroy();
      if (!finished) return;
      world.apply(state => did(applyEffects(eaten(state, index, lost), { energy: -3, fun: 8, xp: { fitness: 6 } }), 'birds'));
      world.speak(lost < 0.03 ? 'They will talk about me on the wire tonight.' : 'We have come to an arrangement. It was mostly their idea.', 3400);
    },
  };
}
