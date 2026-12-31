import type Phaser from 'phaser';
import { PLACES } from '../../../art/country/acres.ts';
import { place, STRIP } from '../../../art/country/plan.ts';
import { headingFrame } from '../../../art/voxel.ts';
import { soil } from '../../../hygiene.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, SAMPLES, stripOf } from '../../../life/farm.ts';
import { plough, straightness } from '../../../life/farm/crops.ts';
import type { World } from '../../world.ts';
import type { Fields } from '../fields.ts';
import { stand, type Task } from './task.ts';

const PACE = 58;
/** She pulls to her left, she always has, and she answers slowly. */
const [PULL, STEER, DAMPING] = [15, 58, 1.7];
const WOBBLE = 20;
const MOST = 15;
const HEADINGS = 32;
/** Where on the strip each pass runs. */
const LINE = [13, 35] as const;
const TURN = 1.1;

/** Two passes with Queenie: there, and back. Every bend stays in the field until the harvest. */
export function ploughing(world: World, fields: Fields, index: number, done: () => void): Task {
  const { scene, player } = world;
  const { x: left, y: top } = PLACES[index];
  const image: Phaser.GameObjects.Image = scene.add.image(0, 0, 'country-queenie', 0);
  let [pass, along, offset, drift, clock, turning] = [stripOf(world.state, index).furrows.length % 2, 0, 0, 0, 0, 0];
  let furrow: number[] = [];
  player.setVisible(false);
  world.audio.play('engineStart');

  const way = (): 1 | -1 => pass === 0 ? -1 : 1;
  const x = (): number => way() < 0 ? left + STRIP.w - along : left + along;

  function draw(): void {
    const y = top + LINE[pass] + offset;
    const at = place({ x: x(), y });
    const heading = (way() < 0 ? Math.PI : 0) + Math.max(-0.3, Math.min(0.3, drift / 60)) * way();
    image.setTexture('country-queenie', headingFrame(heading, HEADINGS)).setPosition(at.x, at.y + 4 - Math.floor(clock * 12) % 2).setDepth(at.y + 6);
    stand(world, { x: x(), y });
  }

  function endPass(): boolean {
    // Written down from the west end, whichever way he came.
    const west = pass === 0 ? [...furrow].reverse() : furrow;
    world.apply(state => did(plough(state, index, west), 'plough'));
    fields.refresh();
    if (pass === 1) return true;
    [pass, along, offset, drift, turning] = [1, 0, 0, 0, TURN];
    furrow = [];
    world.audio.cue('tick', { volume: 0.12 });
    return false;
  }

  draw();
  return {
    view: () => ({
      title: 'Ploughing', stats: [['Pass', `${pass + 1} of 2`], ['Off the line', `${Math.round(Math.abs(offset) * 7)} cm`]],
      hint: 'W and S steer. She pulls to her left. Look at the far end, not at the wheel. Esc to stop.',
      meters: [{ label: 'Furrow', value: along / STRIP.w }],
    }),
    update(dt, { y }) {
      clock += dt;
      if ((turning -= dt) > 0) return draw();
      const pull = way() * PULL + Math.sin(clock * 1.9 + index) * WOBBLE * 0.5 + Math.sin(clock * 0.8) * WOBBLE * 0.5;
      drift += (y * STEER + pull - drift * DAMPING) * dt;
      offset = Math.max(-MOST, Math.min(MOST, offset + drift * dt));
      if (Math.abs(offset) === MOST) drift = 0;
      along += PACE * dt;
      while (furrow.length < SAMPLES && along >= STRIP.w * (furrow.length + 0.5) / SAMPLES) {
        furrow.push(Math.round(offset * 10) / 10);
        fields.scratch(index, pass, x(), offset);
      }
      draw();
      if (Math.floor(clock * 7) !== Math.floor((clock - dt) * 7)) world.audio.cue('tick', { volume: 0.03, rate: 0.5 });
      return along >= STRIP.w && endPass();
    },
    end(finished) {
      image.destroy();
      player.setVisible(true);
      stand(world, { x: left + STRIP.w + 8, y: top + 24 });
      fields.refresh();
      done();
      if (!finished) return;
      const straight = straightness(stripOf(world.state, index));
      world.apply(state => soil(applyEffects(state, { energy: -5, fun: 5, xp: { fitness: 6 } }), 'field'));
      world.speak(straight > 0.86 ? 'A ruler could lie down in that.' : straight > 0.7 ? 'Mostly straight. The bends have character.' : 'From above it probably spells something.', 3600);
    },
  };
}
