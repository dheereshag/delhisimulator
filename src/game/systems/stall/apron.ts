import Phaser from 'phaser';
import { FITTINGS } from '../../art/stall.ts';
import { rupees } from '../../format.ts';
import { has } from '../../life/stall/gear.ts';
import { standThere } from '../../life/stall/owner.ts';
import { staffed, stallOf } from '../../life/stall/trade.ts';
import type { World } from '../world.ts';
import { COUNTER, siteOf } from './sites.ts';

/** Minutes that go by at once, and the seconds it takes them. An hour lasts about five seconds. */
const STEP = 10;
const EVERY = 0.8;
const HOUR = 60;
const REACH = 70;
const CLOSING = 'Closing time. My feet have lodged a complaint.';
const cupsOf = (count: number): string => `${count} ${count === 1 ? 'cup' : 'cups'}`;
/** Beside the helper there is just room for one more. */
const ASIDE = { alone: 14, wide: 33 } as const;

/** Him behind his own counter while the hours go by. People come, coins ring, and E ends it at the full hour. */
export class Apron {
  private readonly world: World;
  private readonly closed: () => string | null;
  private readonly use: Phaser.Input.Keyboard.Key[];
  private on = false;
  private leaving = false;
  /** The key was down in the frame before, and an old press does not count. */
  private held = true;
  private stepIn = 0;
  private worked = 0;
  private sold = 0;
  private earned = 0;

  /** `closed` says why nobody can work there now, or null. */
  constructor(world: World, closed: () => string | null) {
    [this.world, this.closed] = [world, closed];
    const { E, ENTER, SPACE } = Phaser.Input.Keyboard.KeyCodes;
    this.use = [E, ENTER, SPACE].map(code => world.scene.input.keyboard!.addKey(code, false));
  }

  /** Whether he stands there at this moment. */
  get worn(): boolean {
    return this.on;
  }

  tieOn(): void {
    const { world } = this;
    const stall = stallOf(world.state);
    const { at } = siteOf(stall);
    const { day, minuteOfDay } = world.state;
    const helped = staffed(stall, day, Math.floor(minuteOfDay / HOUR));
    const aside = !helped ? 0 : has(stall, 'stove') ? ASIDE.wide : ASIDE.alone;
    Object.assign(this, { on: true, leaving: false, held: true, stepIn: EVERY, worked: 0, sold: 0, earned: 0 });
    world.occupy(true);
    world.player.setPosition(at.x + FITTINGS.keeper.x + aside, at.y + FITTINGS.keeper.y).setDepth(at.y - 1).setFrame(0);
    this.tell();
  }

  private tell(): void {
    const detail = this.leaving ? 'Finishing this hour' : 'E stops at the end of the hour';
    const amount = this.sold ? `${cupsOf(this.sold)}, ${rupees(this.earned)}` : 'Behind your counter';
    this.world.track('stall:apron', { title: amount, detail, icon: 'stall-cart', order: 1, progress: this.worked % HOUR / HOUR, tone: 'gold' });
  }

  update(dt: number): void {
    const { menu, incident, phase } = this.world.state;
    if (!this.on || menu || incident) return;
    if (phase !== 'exploring' || !this.there) return this.takeOff();
    if (this.shut) return this.takeOff(CLOSING);
    if (this.pressed() && !this.leaving) {
      this.leaving = true;
      this.tell();
    }
    this.stepIn -= dt;
    if (this.stepIn > 0) return;
    this.stepIn = EVERY;
    this.pour();
  }

  /** Something else may have carried him off in the meantime. */
  private get there(): boolean {
    const { player, state } = this.world;
    const { at } = siteOf(stallOf(state));
    return state.zone === 'street' && Math.hypot(player.x - at.x, player.y - at.y) < REACH;
  }

  /** The day is in the book, and the tin belongs to tomorrow. */
  private get shut(): boolean {
    const { state } = this.world;
    return stallOf(state).till.day !== state.day;
  }

  private pressed(): boolean {
    const down = this.use.some(({ isDown }) => isDown);
    const fresh = down && !this.held;
    this.held = down;
    return fresh;
  }

  /** Ten more minutes. */
  private pour(): void {
    const { world } = this;
    const before = stallOf(world.state).till;
    world.apply(state => standThere(state, STEP));
    if (!this.on) return;
    this.worked += STEP;
    const { till } = stallOf(world.state);
    if (this.shut) return this.takeOff(CLOSING);
    this.ring(Math.round(till.cups - before.cups), Math.round(till.takings - before.takings));
    if (this.closed()) return this.takeOff();
    if (this.leaving && this.worked % HOUR === 0) return this.takeOff();
    this.tell();
  }

  private ring(cups: number, takings: number): void {
    if (cups <= 0) return;
    this.sold += cups;
    this.earned += takings;
    this.world.audio.cue('coin', { volume: 0.08 });
    this.world.float(`${cupsOf(cups)} · +${rupees(takings)}`, 'good');
  }

  /** Back to the front of the stall, with a word about how it went. */
  takeOff(words = this.summary): void {
    if (!this.on) return;
    this.on = false;
    const { world } = this;
    const { at } = siteOf(stallOf(world.state));
    world.track('stall:apron', null);
    world.occupy(false);
    if (world.state.phase !== 'exploring' || !this.there) return;
    world.player.setPosition(at.x + COUNTER.x, at.y + COUNTER.y).setDepth(at.y + COUNTER.y);
    world.speak(words, 3400);
  }

  private get summary(): string {
    const why = this.closed();
    if (!this.sold) return why ? `${why}.` : 'Nobody came. The kettle and I had a long talk.';
    return `${cupsOf(this.sold)}, ${rupees(this.earned)} in the tin.${why ? ` ${why}.` : ''}`;
  }

  destroy(): void {
    this.on = false;
  }
}
