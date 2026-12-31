import type Phaser from 'phaser';
import { canSleepOut, sleepOut } from '../../life/rooftop.ts';
import { starry } from '../../life/stars.ts';
import { powerCut } from '../../weather.ts';
import type { World } from '../world.ts';
import { legs } from './lift.ts';
import type { Part } from './part.ts';
import { at, PLAN } from './spots.ts';
import { put, wallAt } from './stage.ts';
import type { Stargazing } from './stargazing.ts';

const BARE = 0;
const MADE = 1;
const TAKEN = 2;

/** Four legs, some rope, and in summer the best room in the building. */
export class Charpai implements Part {
  private readonly world: World;
  private readonly stars: Stargazing;
  private readonly cot: Phaser.GameObjects.Image;
  private readonly walking: () => boolean;
  private asleep = false;
  private lying = false;

  constructor(world: World, stars: Stargazing) {
    this.world = world;
    this.stars = stars;
    this.walking = legs(world);
    const { x, y } = PLAN.charpai;
    this.cot = put(world, 'charpai', PLAN.charpai);
    wallAt(world, x - 22, y - 16, 44, 14);
    world.addSpot({
      id: 'terrace-charpai', prompt: () => this.lying ? 'Get up' : 'Lie down on the string bed', radius: 34, at: at(x, y - 4),
      use: () => this.lying ? this.stars.stop() : this.offer(),
    });
    this.time();
  }

  private offer(): void {
    const { world } = this;
    const { state } = world;
    const cold = canSleepOut(state);
    const blind = this.stars.problem();
    world.menu({
      title: powerCut(state.day, state.minuteOfDay) ? 'No light in the building. All of it is up here' : 'A string bed under the sky',
      options: [
        { id: 'stars', label: blind ? 'Look at the stars · none tonight' : 'Look at the stars', icon: 'stars' },
        { id: 'sleep', label: cold ? 'Sleep here · not tonight' : 'Sleep here · until sunrise at 6:00 · well rested, +12 fun', icon: 'charpai' },
        { id: 'nap', label: 'Just lie here for a minute', icon: 'snooze' },
      ],
    }, id => this.choose(id, cold, blind), { cancel: 'Stay standing' });
  }

  private choose(id: string, cold: string | null, blind: string | null): void {
    const { world } = this;
    if (id === 'stars') return blind ? world.speak(blind, 2800) : this.stars.start();
    if (id === 'sleep') return cold ? world.speak(cold, 3000) : this.sleep();
    world.speak('Rope in the back, sky in the front. Fair deal.', 2600);
  }

  private sleep(): void {
    const { world } = this;
    const { x, y } = PLAN.charpai;
    this.asleep = true;
    this.stars.stop();
    this.cot.setFrame(TAKEN);
    world.player.setVisible(false);
    world.speak('Goodnight, tank. Goodnight, dish.', 1400);
    world.pass(sleepOut, () => {
      this.asleep = false;
      const spot = at(x - 32, y + 6);
      world.teleport(spot.x, spot.y);
      world.player.setVisible(true);
      this.time();
      world.audio.cue('bell', { volume: 0.06 });
      world.float('+12 fun', 'good');
      world.speak('Woke up before the alarm. The sky did it, one colour at a time.', 5000);
    });
  }

  /** While he is on it the cot has him in it, and he is nowhere else. */
  update(): void {
    if (this.lying && this.world.free && this.walking()) this.stars.stop();
    this.settle();
  }

  leave(): void {
    this.stars.stop();
    this.settle();
  }

  private settle(): void {
    if (this.asleep || this.lying === this.stars.looking) return;
    this.lying = this.stars.looking;
    this.world.player.setVisible(!this.lying);
    this.time();
  }

  /** His sheet comes up only on nights when he could use it. */
  time(): void {
    if (this.asleep) return;
    const { state } = this.world;
    this.cot.setFrame(this.lying ? TAKEN : starry(state.minuteOfDay) && !canSleepOut(state) ? MADE : BARE);
  }
}
