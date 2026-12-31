import { PLACES } from '../../../art/country/acres.ts';
import { place, STRIP } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, stripOf } from '../../../life/farm.ts';
import { CROPS, harvest, sacksFrom } from '../../../life/farm/crops.ts';
import { soilAt } from '../../../life/farm/soil.ts';
import { DEPTH_AIR } from '../../depth.ts';
import type { World } from '../../world.ts';
import type { Fields } from '../fields.ts';
import { FLAT } from '../painter.ts';
import { stand, type Task } from './task.ts';

const SWINGS = 12;
/** Seconds to gather an armful, and where in it the blade goes cleanly through. */
const [FULL, FROM, TO] = [1.05, 0.66, 0.88];
const WIDE = 44;
const STEP_TIME = 0.32;

/** Hold to gather an armful, let go to cut. Too soon and it is grass; too late and it is on his shoes. */
export function harvesting(world: World, fields: Fields, index: number): Task {
  const { scene } = world;
  const { x: left, y: top } = PLACES[index];
  const bar = scene.add.graphics().setDepth(DEPTH_AIR + 5);
  const crop = stripOf(world.state, index).crop!;
  let [swings, clean, gathered, stepping, clock] = [0, 0, 0, STEP_TIME, 0];
  let word = '';

  const xAt = (n: number): number => left + 4 + n * STRIP.w / SWINGS;

  function swing(): void {
    const good = gathered >= FROM && gathered <= TO;
    clean += good ? 1 : gathered < FROM ? 0.35 : 0.5;
    word = good ? 'Clean' : gathered < FROM ? 'Too soon' : 'On my shoes';
    swings++;
    [gathered, stepping] = [0, STEP_TIME];
    fields.cut(index, swings / SWINGS);
    world.audio.cue(good ? 'whoosh' : 'crunch', { volume: 0.14, rate: good ? 1.3 : 0.8 });
    const at = place({ x: xAt(swings - 0.5), y: top + 24 });
    for (let i = 0; i < 7; i++) {
      const straw = scene.add.image(at.x, at.y - 8, FLAT, 'straw:0').setDepth(at.y + 30).setAngle(Math.random() * 180);
      scene.tweens.add({ targets: straw, x: at.x + (Math.random() - 0.5) * 40, y: at.y + Math.random() * 20, angle: straw.angle + 160, alpha: 0, duration: 420, onComplete: () => straw.destroy() });
    }
  }

  function draw(): void {
    const [x, y] = [Math.round(world.player.x) - WIDE / 2, Math.round(world.player.y) - 36];
    bar.clear().fillStyle(0x1d1719).fillRect(x - 2, y - 2, WIDE + 4, 9).fillStyle(0x6b5a52).fillRect(x, y, WIDE, 5)
      .fillStyle(0x7fc06a).fillRect(x + WIDE * FROM, y, WIDE * (TO - FROM), 5).fillStyle(0xfff6e2).fillRect(x + Math.min(1, gathered) * WIDE - 1, y - 2, 3, 9);
  }

  return {
    view: () => ({
      title: `Harvest · ${CROPS[crop].name}`, stats: [['Armfuls', `${swings} of ${SWINGS}`], ['Clean', `${swings ? Math.round(clean / swings * 100) : 100}%`]],
      hint: 'Hold E to gather an armful. Let go in the green to cut. Esc to stop and lose nothing.', shout: word || undefined, tone: word === 'Clean' ? 'good' : 'bad',
    }),
    update(dt, { e, released }) {
      clock += dt;
      const from = xAt(Math.max(0, swings - 1));
      if (stepping > 0) {
        stepping -= dt;
        stand(world, { x: from + (xAt(swings) - from) * Math.min(1, 1 - stepping / STEP_TIME), y: top + 24 }, { x: 1, y: 0 }, clock);
        draw();
        return swings >= SWINGS && stepping <= 0;
      }
      if (e) gathered += dt / FULL * (1 + swings * 0.04);
      if (gathered > 1.12 || (released && gathered > 0.08)) swing();
      draw();
    },
    end(finished) {
      bar.destroy();
      if (!finished) return fields.refresh();
      const hands = clean / SWINGS;
      const sacks = sacksFrom(stripOf(world.state, index), world.state.day, hands, soilAt(index).yields);
      world.apply(state => did(applyEffects(harvest(state, index, hands), { energy: -8, fun: 9, mood: 'happy', xp: { fitness: 10 } }), 'harvest'));
      fields.refresh();
      world.audio.cue('quest', { volume: 0.2 });
      world.toast(`${sacks} sacks of ${CROPS[crop].name.toLowerCase()}`, { text: 'They are in the shed. The farm market is at Sweetwell.', tone: 'good' });
    },
  };
}
