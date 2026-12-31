import type Phaser from 'phaser';
import { applyEffects } from '../../life/effects.ts';
import { printerSpot, SPOTS } from '../../life/office/day.ts';
import { credit } from '../../life/office/standing.ts';
import { happened, tick } from '../../life/office/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { World } from '../world.ts';

const FRAMES = { idle: 0, jam: 1, hit: 2 } as const;
const SULKS = ['It prints one line. The line says “no”.', 'It has eaten the paper. Slowly, looking at me.', 'It makes the sound of a much larger machine.'] as const;

/** One good hit a day, in the right place. The place changes every week and is on a yellow note somewhere. */
export function hitPrinter(world: World, printer: Phaser.GameObjects.Image): void {
  if (happened(world.state, 'printer')) return world.speak('It is purring. Leave it. Walk backwards.', 2800);
  printer.setFrame(FRAMES.jam);
  world.menu({ title: 'Paper jam. Everybody has a theory. Where do you hit it?', options: SPOTS.map((label, i) => ({ id: String(i), label: label.replace(/^./, (c) => c.toUpperCase()) })) },
    (id) => strike(world, printer, Number(id)), { onCancel: () => { printer.setFrame(FRAMES.idle); } });
}

function strike(world: World, printer: Phaser.GameObjects.Image, spot: number): void {
  const right = spot === printerSpot(world.state.day);
  world.audio.play('thud');
  world.scene.cameras.main.shake(90, 0.003);
  printer.setFrame(FRAMES.hit);
  world.scene.time.delayedCall(180, () => { if (printer.active) printer.setFrame(right ? FRAMES.idle : FRAMES.jam); });
  world.apply((state) => {
    const later = advanceMinutes(state, 2);
    return right ? tick(credit(applyEffects(later, { fun: 10 }), 'printer'), 'printer') : applyEffects(later, { fun: -2 });
  });
  if (right) {
    world.float('Bull’s eye', 'gold');
    world.audio.cue('applause', { volume: 0.05 });
    return world.speak('Forty-one pages, still warm. Somebody claps, once.', 3000);
  }
  world.speak(SULKS[(world.state.minuteOfDay + spot) % SULKS.length], 2800);
}
