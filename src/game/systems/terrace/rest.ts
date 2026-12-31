import type Phaser from 'phaser';
import { seasonOf } from '../../calendar.ts';
import { sitFor } from '../../life/rooftop.ts';
import { clearness } from '../../life/stars.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import { legs, type Lift } from './lift.ts';
import { NOTICED, THOUGHTS, type Scene } from './lines.ts';
import type { Part } from './part.ts';
import { at, PLAN } from './spots.ts';
import { put } from './stage.ts';

/** Seconds between thoughts, and between points of fun. */
const THINKS = { first: 2.2, every: 9 } as const;
const EASES = 4;
const SEATED = 12;

/** A plastic chair facing the whole of Delhi. */
export class Rest implements Part {
  private readonly world: World;
  private readonly lift: Lift;
  private readonly walking: () => boolean;
  private readonly figure: Phaser.GameObjects.Sprite;
  private sitting = false;
  private thinkIn = 0;
  private easeIn = 0;
  private told: string[] = [];
  private full = false;

  constructor(world: World, lift: Lift) {
    this.world = world;
    this.lift = lift;
    this.walking = legs(world);
    put(world, 'chair', PLAN.chair);
    const { x, y } = at(PLAN.chair.x, PLAN.chair.y + 1);
    this.figure = world.scene.add.sprite(x, y, world.player.texture.key, SEATED).setOrigin(0.5, 1).setDepth(y + 0.5).setVisible(false);
    world.addSpot({
      id: 'terrace-chair', prompt: () => this.sitting ? 'Get up' : 'Sit and watch', radius: 20, at: { x, y: y + 5 }, use: () => this.sitting ? this.stand() : this.sit(),
    });
  }

  private sit(): void {
    const { player } = this.world;
    this.sitting = true;
    this.lift.look(this, true);
    this.thinkIn = THINKS.first;
    this.easeIn = EASES;
    this.full = false;
    this.world.teleport(this.figure.x, this.figure.y + 5);
    player.setVisible(false);
    this.figure.setTexture(player.texture.key, SEATED).setVisible(true);
    this.world.audio.cue('tap', { volume: 0.05, rate: 0.7 });
  }

  private stand(): void {
    if (!this.sitting) return;
    this.sitting = false;
    this.lift.look(this, false);
    this.figure.setVisible(false);
    this.world.player.setVisible(true);
  }

  leave(): void {
    this.stand();
  }

  /** The train and the planes, when he has nothing better to look at. */
  notice(what: 'train' | 'plane'): void {
    if (!this.sitting || this.thinkIn > THINKS.every - 3) return;
    const lines = NOTICED[what];
    this.say(lines[Math.floor(Math.random() * lines.length)]);
  }

  private say(words: string): void {
    this.world.speak(words, 5200);
    this.thinkIn = THINKS.every;
  }

  private scene(): Scene {
    const { day, minuteOfDay: minute } = this.world.state;
    return { minute, day, season: seasonOf(day).id, sky: skyAt(day, minute), clear: clearness(day, minute) };
  }

  /** What fits the hour comes first, and nothing is thought twice until everything has been. */
  private think(): void {
    const now = this.scene();
    const fitting = THOUGHTS.filter(({ when }) => !when || when(now));
    const fresh = fitting.filter(({ words }) => !this.told.includes(words));
    const pick = fresh.find(({ when }) => when && Math.random() < 0.7) ?? fresh[Math.floor(Math.random() * fresh.length)];
    if (!pick) {
      this.told = [];
      this.thinkIn = THINKS.every;
      return;
    }
    this.told.push(pick.words);
    this.say(pick.words);
  }

  private enjoy(): void {
    this.easeIn = EASES;
    const before = this.world.state;
    this.world.apply(state => sitFor(state, 1));
    if (this.world.state !== before) return this.world.float('+1 fun', 'good', { x: this.figure.x, y: this.figure.y });
    if (!this.full) this.say(NOTICED.enough);
    this.full = true;
  }

  update(dt: number): void {
    if (!this.sitting) return;
    if (!this.world.free) return;
    if (this.walking()) return this.stand();
    this.thinkIn -= dt;
    this.easeIn -= dt;
    if (this.thinkIn <= 0 && !this.full) this.think();
    if (this.easeIn <= 0 && !this.full) this.enjoy();
  }
}
