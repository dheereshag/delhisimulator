import { place, STRIP, STRIPS } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { drink } from '../../../life/farm/crops.ts';
import type { World } from '../../world.ts';
import { stand, type Task } from './task.ts';

/** Places where the ditch is plugged with mud, and the last one, which has to be shut instead. */
const PLUGS = [168, 236, 304, 372, 436] as const;
const SHUT_FROM = 452;
const END = STRIP.x + STRIP.w;
const [FLOW, WALK, DIG, REACH] = [31, 82, 0.38, 13];
/** Where it all starts, by the well. */
const SOURCE = { x: STRIP.x - 13, y: 768 } as const;
/** Water that stands against a plug spills this much of a strip a second. */
const SPILL = 0.16;

/** Water is let in at the well. He runs along the bank ahead of it, and at the end he has to stop it. */
export function watering(world: World, index: number): Task {
  const { scene } = world;
  const paint = scene.add.graphics().setDepth(1.3);
  const y = STRIPS[index] - 5;
  const down = y - SOURCE.y;
  const open = PLUGS.map(() => false);
  let [head, spilt, dug, clock, x, shut] = [0, 0, 0, 0, STRIP.x + 6, false];
  let onions = false;

  /** The end of the ditch is a plug as well, once he has shut it. */
  const waterX = (): number => STRIP.x + head - down;
  const plugAt = (): number => PLUGS.findIndex((at, i) => !open[i] && Math.abs(at - x) < REACH);
  const blocked = (): boolean => PLUGS.some((at, i) => !open[i] && waterX() >= at - 3 && waterX() < at + 4);

  function draw(): void {
    paint.clear().fillStyle(0x7fb4c0);
    const fall = place(SOURCE);
    paint.fillRect(fall.x, fall.y, 4, Math.min(down, head));
    const from = place({ x: STRIP.x - 13, y });
    const long = Math.max(0, waterX() - STRIP.x + 13);
    if (head > down) paint.fillRect(from.x, from.y, long, 3).fillStyle(0xd8f0f0).fillRect(from.x + (clock * 60) % Math.max(1, long), from.y + 1, 5, 1);
    if (spilt > 0) paint.fillStyle(0x7fb4c0, 0.55).fillEllipse(place({ x: Math.min(waterX(), END), y }).x, from.y + 8, 16 + spilt * 50, 7 + spilt * 22);
    if (onions) paint.fillStyle(0x7fb4c0, 0.6).fillEllipse(place({ x: 516, y }).x, from.y + 4, 40, 18);
    for (const [i, at] of PLUGS.entries()) {
      const spot = place({ x: at, y });
      if (!open[i]) paint.fillStyle(0x5b432b).fillRect(spot.x - 4, spot.y - 2, 9, 7).fillStyle(0xb48d64).fillRect(spot.x - 4, spot.y - 2, 9, 2);
    }
    if (shut) paint.fillStyle(0x5b432b).fillRect(place({ x: SHUT_FROM + 14, y }).x, from.y - 2, 9, 7);
    if (dug) paint.fillStyle(0x7fc06a).fillRect(world.player.x - 10, world.player.y - 34, 20 * dug / DIG, 3);
  }

  function dig(dt: number, e: boolean): void {
    const plug = plugAt();
    const last = plug < 0 && x > SHUT_FROM && !shut;
    if (!e || (plug < 0 && !last)) return void (dug = 0);
    if ((dug += dt) < DIG) return;
    dug = 0;
    if (last) shut = true;
    else open[plug] = true;
    world.audio.cue(last ? 'thunder' : 'splash', { volume: last ? 0.02 : 0.12 });
  }

  function flow(dt: number): boolean {
    if (blocked()) {
      spilt = Math.min(1, spilt + SPILL * dt);
      return false;
    }
    head += FLOW * dt;
    if (waterX() < END + 4) return shut && waterX() > SHUT_FROM + 10;
    if (shut) return true;
    if (!onions) world.audio.cue('splash', { volume: 0.2 });
    onions = true;
    spilt = Math.min(1, spilt + SPILL * dt);
    return waterX() > END + 40;
  }

  draw();
  return {
    view: () => ({
      title: 'Watering', stats: [['Plugs left', String(open.filter(each => !each).length)], ['Spilt', `${Math.round(spilt * 100)}%`]],
      hint: x > SHUT_FROM && !shut ? 'Hold E here to shut the ditch before the water reaches Kamla’s onions.' : 'Run ahead of the water. Hold E at each plug to dig it out, then shut the far end.',
      tone: blocked() || onions ? 'bad' : undefined, shout: onions ? 'My onions!' : blocked() ? 'It is over the bank' : undefined,
    }),
    update(dt, { x: dx, e }) {
      clock += dt;
      if (!e) x = Math.max(STRIP.x - 8, Math.min(END + 6, x + dx * WALK * dt));
      dig(dt, e);
      stand(world, { x, y: y + 13 }, { x: dx || 0.001, y: 0 }, dx && !e ? clock : 0);
      const over = flow(dt);
      draw();
      return over;
    },
    end(finished) {
      if (finished) scene.tweens.add({ targets: paint, alpha: 0, duration: 5000, onComplete: () => paint.destroy() });
      else paint.destroy();
      if (!finished) return;
      world.apply(state => applyEffects(drink(state, index, spilt), { energy: -3, fun: spilt < 0.1 ? 6 : 3, xp: { fitness: 5 } }));
      if (onions) world.speak('Kamla’s onions have had a drink on me. I should say something.', 3600);
      else world.speak(spilt < 0.1 ? 'It went where I told it to. Nothing at the office does that.' : 'Most of it went to the field. The rest has made other plans.', 3600);
    },
  };
}
