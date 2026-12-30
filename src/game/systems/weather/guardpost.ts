import type Phaser from 'phaser';
import { seasonOf } from '../../calendar.ts';
import { fireside } from '../../comfort.ts';
import { patchLife } from '../../life/index.ts';
import { changeNeeds } from '../../life/needs.ts';
import { raining, temperatureAt } from '../../weather.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';

const POST = { x: 78, y: 323 } as const;
const WARMTH_REACH = 46;

const FIRESIDE = [
  '"Sit, son. The fire is free. The advice is also free, and worth less."',
  '"Thirty-one winters I have guarded this gate. Nobody has stolen it."',
  '"My boy says, buy a heater. I say, can a heater bake a sweet potato?"',
  '"At four in the morning even the dogs come and stand here. Nobody barks."',
  '"You youngsters look up the weather in the phone. I look it up in my knee."',
  '"My wife rings at two every night to ask if I am awake. That is love. Also strategy."',
];

/** The night guard outside the PG: a fire in winter, clay pots of water in summer. */
export class Guardpost implements Part {
  private readonly world: World;
  private readonly fire: Phaser.GameObjects.Sprite;
  private readonly pots: Phaser.GameObjects.Image;
  private readonly guard: Phaser.GameObjects.Sprite;
  private readonly glow: Phaser.GameObjects.Image;
  private age = 0;
  private line = 0;
  private sitting = false;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    const { x, y } = POST;
    this.fire = scene.add.sprite(x, y, 'brazier', 0).setOrigin(0.5, 1).setDepth(y);
    this.pots = scene.add.image(x, y, 'water-pots', 0).setOrigin(0.5, 1).setDepth(y);
    this.guard = scene.add.sprite(x - 21, y, 'person-police', 9).setOrigin(0.5, 1).setDepth(y);
    this.glow = world.glow(x, y - 8, 0.9, { tint: 0xff9a4a, always: true });
    world.shadow(this.guard, true);
    world.addSpot({
      id: 'guard', radius: 26, at: { x, y: y + 3 }, speaker: 'Guard',
      prompt: () => this.burning ? 'Sit by the fire · 10 min' : this.pouring ? 'Drink cold water' : null,
      use: () => this.burning ? this.sit() : this.drink(),
    });
  }

  private get hour(): number {
    return this.world.state.minuteOfDay / 60;
  }

  private get burning(): boolean {
    const { day, minuteOfDay } = this.world.state;
    return (this.hour >= 18.5 || this.hour < 7.5) && temperatureAt(day, minuteOfDay) < 16 && !raining(day, minuteOfDay);
  }

  private get pouring(): boolean {
    return seasonOf(this.world.state.day).id === 'summer' && this.hour >= 8 && this.hour < 20;
  }

  update(dt: number, { sky }: Climate): void {
    const { burning, pouring } = this;
    this.age += dt;
    this.fire.setVisible(burning).setFrame(Math.floor(this.age * 8) % 4);
    this.glow.setAlpha(burning ? 0.42 + 0.06 * Math.sin(this.age * 9) + 0.04 * Math.sin(this.age * 23) : 0);
    this.pots.setVisible(pouring);
    this.guard.setVisible((this.hour >= 19 || this.hour < 7.5) && sky.rain < 0.3);
    this.notice(burning);
  }

  private notice(burning: boolean): void {
    const { player, state } = this.world;
    const warmed = burning && Math.hypot(player.x - POST.x, player.y - POST.y) < WARMTH_REACH;
    if (warmed) this.world.audio.bed('bonfire', 0.045);
    if (warmed === state.life.comfort.warmed) return;
    this.world.apply(before => patchLife(before, 'comfort', { warmed }));
    // Let go only once, because the big bonfire at Lohri uses the same sound.
    if (!warmed) this.world.audio.bed('bonfire', 0);
  }

  private sit(): void {
    if (this.sitting) return;
    this.sitting = true;
    this.world.pass(fireside, () => {
      this.sitting = false;
      this.world.speak(FIRESIDE[this.line++ % FIRESIDE.length], 3800);
    });
  }

  private drink(): void {
    const { world } = this;
    const { cooledUntil } = world.state.life.comfort;
    const minute = (world.state.day - 1) * 1440 + world.state.minuteOfDay;
    if (cooledUntil > minute + 20) return world.speak('One more glass and I will slosh.', 2200);
    world.audio.cue('pour');
    world.apply(state => changeNeeds(patchLife(state, 'comfort', { cooledUntil: minute + 60 }), { energy: 2 }));
    world.speak('Clay-cold. It tastes of rain and somebody’s kindness.', 3000);
  }
}
