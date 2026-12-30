import type Phaser from 'phaser';
import { mix } from '../../art/figure/solid.ts';
import { BUBBLE, bubble, bubbleWidth, pointer } from '../../art/stall/counter.ts';
import { FACES, guests, type Face } from '../../art/stall/faces.ts';
import { glasses, LEVELS, wishes, type Wish } from '../../art/stall/kitchen.ts';
import { title } from '../../art/landmarks/kit.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { registerSprite } from '../../textures.ts';
import { LEAVING, type Guest } from './guest.ts';
import type { Layout, Spot } from './layout.ts';
import { EXTRAS, type Extra, type GuestId } from './orders.ts';

type Image = Phaser.GameObjects.Image;
const CELLS = 5;
const KEYS = 7;
/** Under this much patience the regular says it again, slowly. */
const REPEATS = 0.6;

/** What to press, under each wish. The first one is the space bar. */
const keycap: Sprite = { w: 13, h: 8, frames: KEYS, draw: (p: Pix, frame) => {
  p.rect(frame ? 3 : 0, 0, frame ? 7 : 13, 8, '#3a333f');
  p.rect(frame ? 3 : 0, 7, frame ? 7 : 13, 1, '#17131a');
  if (frame) p.text(5, 1, String(frame), '#ffd98a');
  else p.rect(3, 3, 7, 2, '#ffd98a');
} };
const usual: Sprite = { ...bubble(4), draw: (p, frame) => {
  bubble(4).draw(p, frame);
  title(p, bubbleWidth(4) / 2, 2, 'THE', '#8a2620');
  title(p, bubbleWidth(4) / 2, 13, 'USUAL', '#c43c33');
} };

export function registerStand(scene: Phaser.Scene): void {
  for (const [id, sprite] of Object.entries(guests)) registerSprite(scene, 'rush-who-' + id, sprite);
  for (const [id, sprite] of Object.entries(glasses)) registerSprite(scene, 'rush-glass-' + id, sprite);
  for (const [id, sprite] of Object.entries(wishes)) registerSprite(scene, 'rush-wish-' + id, sprite);
  for (let cells = 1; cells <= CELLS; cells++) registerSprite(scene, 'rush-bubble-' + cells, bubble(cells));
  registerSprite(scene, 'rush-usual', usual);
  registerSprite(scene, 'rush-key', keycap);
  registerSprite(scene, 'rush-pointer', pointer);
}

interface Cell { icon: Image; key: Image; tick: Image }
interface Item { wish: Wish; key: number; done: boolean }

const wishOf = (guest: Guest, extra: Extra): Wish => extra === 'sugar' ? `sugar-${Math.max(1, Math.min(3, guest.left('sugar') || guest.order.needs.sugar!))}` as Wish : extra;

/** The bubble, read from left to right: which glass, then everything that goes with it. */
function itemsOf(guest: Guest, noSugar: boolean): Item[] {
  const items: Item[] = [{ wish: guest.order.glass, key: 0, done: guest.quality !== null }];
  if (noSugar && !guest.order.needs.sugar) items.push({ wish: 'sugar-0', key: -1, done: false });
  for (const extra of EXTRAS) {
    if (guest.order.needs[extra]) items.push({ wish: wishOf(guest, extra), key: EXTRAS.indexOf(extra) + 1, done: guest.left(extra) <= 0 });
  }
  return items;
}

const ease = (t: number): number => 1 - (1 - Math.min(1, t)) ** 3;

/** One place at the counter: whoever stands there, what he says, and the glass in front of him. */
export class Stand {
  readonly glass: Image;
  private readonly person: Image;
  private readonly bubble: Image;
  private readonly cells: Cell[];
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly foot: Spot;
  private readonly edge: number;
  private jump = 0;
  private shake = 0;
  private blinkIn = 2;
  private clock = Math.random() * 9;

  constructor(scene: Phaser.Scene, at: Layout, slot: number) {
    this.foot = at.glasses[slot];
    this.edge = at.edge;
    const add = (key: string, depth: number): Image => scene.add.image(0, 0, key, 0).setDepth(depth).setVisible(false);
    this.person = add('rush-who-aunty', 4).setOrigin(0.5, 1);
    this.glass = add('rush-glass-full', 9).setOrigin(0.5, 1);
    this.bubble = add('rush-bubble-1', 16).setOrigin(0.5, 1);
    this.cells = Array.from({ length: CELLS }, () => ({ icon: add('rush-wish-full', 17), key: add('rush-key', 17), tick: add('rush-wish-tick', 17.5) }));
    this.bar = scene.add.graphics().setDepth(17);
  }

  /** Where the tea goes in. */
  get rim(): Spot {
    return { x: this.foot.x, y: this.foot.y - (this.glass.visible ? this.glass.height : 30) };
  }

  hop(): void {
    this.jump = 1;
  }

  shiver(): void {
    this.shake = 1;
  }

  update(dt: number, guest: Guest | null, noSugar: boolean, frozen: boolean): void {
    this.clock += dt;
    this.jump = Math.max(0, this.jump - dt * 2.6);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.person.setVisible(Boolean(guest));
    this.bar.clear();
    if (!guest) {
      this.glass.setVisible(false);
      this.talk([], 0);
      return;
    }
    this.stand(dt, guest);
    this.serve(guest);
    const quiet = frozen || guest.state === 'gone' || guest.state === 'served';
    if (quiet) this.talk([], 0);
    else if (guest.usual && guest.patience > REPEATS) this.sayUsual(guest);
    else this.talk(itemsOf(guest, noSugar), guest.time);
    if (!quiet && guest.state === 'waiting') this.patience(guest);
  }

  private stand(dt: number, guest: Guest): void {
    const { state, time } = guest;
    const pleased = guest.quality !== null && guest.ready;
    const coming = state === 'coming' ? 1 - ease(time / 0.45) : 0;
    const going = state === 'gone' ? Math.min(1, time / LEAVING) : 0;
    const bob = state === 'waiting' ? Math.round(Math.sin(this.clock * (guest.mood === 'cross' ? 9 : 2.2)) * 0.7) : 0;
    const shake = this.shake ? Math.round(Math.sin(this.clock * 50) * 2 * this.shake) : 0;
    const side = pleased ? 1 : -1;
    this.person.setTexture('rush-who-' + guest.who, this.face(dt, guest, pleased))
      .setPosition(this.foot.x + shake + Math.round(going * going * 40 * side), this.edge + 5 + bob + Math.round(coming * 34 + going * 12 - Math.sin(this.jump * Math.PI) * 7))
      .setAlpha(Math.min(1, 1 - going, 1.2 - coming));
  }

  private face(dt: number, guest: Guest, pleased: boolean): number {
    this.blinkIn -= dt;
    if (this.blinkIn < -0.12) this.blinkIn = 1.5 + Math.random() * 3;
    const face: Face = pleased ? guest.forgets && guest.state === 'served' ? 'waiting' : 'delighted' : guest.state === 'gone' ? 'cross' : this.blinkIn < 0 && guest.mood !== 'cross' ? 'blink' : guest.mood;
    return FACES.indexOf(face);
  }

  private serve(guest: Guest): void {
    const { order, fill, state, time } = guest;
    const given = state === 'served' || state === 'gone' && guest.ready;
    const along = given ? state === 'gone' ? 1 : ease(time / 0.15) : 0;
    this.glass.setTexture('rush-glass-' + order.glass, Math.round(Math.min(1, fill) * LEVELS))
      .setPosition(this.foot.x + (state === 'gone' ? this.person.x - this.foot.x : 0), this.foot.y - Math.round(along * 22))
      .setVisible(state === 'waiting' || state === 'coming' && time > 0.3 || given)
      .setAlpha(state === 'gone' ? this.person.alpha : 1);
  }

  private sayUsual({ time }: Guest): void {
    this.talk([], 0);
    this.show('rush-usual', time);
  }

  private show(key: string, time: number): void {
    const pop = ease(time / 0.25);
    this.bubble.setTexture(key, 0).setOrigin(0.5, 1).setPosition(this.foot.x, this.top + Math.round((1 - pop) * 6)).setAlpha(pop).setVisible(true);
  }

  private get top(): number {
    return this.edge - 59;
  }

  private talk(items: Item[], time: number): void {
    if (items.length) this.show('rush-bubble-' + items.length, time);
    else this.bubble.setVisible(false);
    const left = this.foot.x - Math.floor(bubbleWidth(items.length) / 2) + 4 + BUBBLE.cell / 2;
    const y = this.top - BUBBLE.h - BUBBLE.tail + 10;
    const pop = ease(time / 0.25);
    for (const [i, { icon, key, tick }] of this.cells.entries()) {
      const item = items[i];
      const x = Math.round(left + i * BUBBLE.cell);
      icon.setVisible(Boolean(item));
      key.setVisible(Boolean(item) && item.key >= 0 && !item.done);
      tick.setVisible(Boolean(item?.done));
      if (!item) continue;
      icon.setTexture('rush-wish-' + item.wish, 0).setPosition(x, y).setAlpha(item.done ? 0.35 : pop);
      key.setPosition(x, y + 12).setFrame(Math.max(0, item.key)).setAlpha(pop);
      tick.setPosition(x, y + 1);
    }
  }

  /** A thin line at the bottom of the bubble, for people who do not read faces. */
  private patience({ patience }: Guest): void {
    const w = this.bubble.width - 8;
    const color = patience > 0.36 ? mix('#e8a83a', '#3fae62', Math.min(1, (patience - 0.36) / 0.3)) : '#d2352a';
    this.bar.fillStyle(0xd8c8b0).fillRect(Math.round(this.foot.x - w / 2), this.top - BUBBLE.tail - 6, w, 2);
    this.bar.fillStyle(parseInt(color.slice(1), 16)).fillRect(Math.round(this.foot.x - w / 2), this.top - BUBBLE.tail - 6, Math.round(w * patience), 2);
  }
}

/** Heads behind the shoulders of the ones in front. */
export class Queue {
  private readonly heads: Image[];
  private readonly at: Layout;
  private clock = 0;

  constructor(scene: Phaser.Scene, at: Layout) {
    this.at = at;
    this.heads = Array.from({ length: 6 }, () => scene.add.image(0, 0, 'rush-who-aunty', 1).setOrigin(0.5, 1).setDepth(2).setTint(0x8f8496).setVisible(false));
  }

  update(dt: number, queue: readonly GuestId[]): void {
    this.clock += dt;
    const [first, second] = [this.at.glasses[0].x, this.at.glasses[1].x];
    for (const [i, head] of this.heads.entries()) {
      const who = queue[i];
      head.setVisible(Boolean(who));
      if (!who) continue;
      const x = first + (second - first) * (i + 0.5);
      head.setTexture('rush-who-' + who, FACES.indexOf('waiting')).setPosition(Math.round(x > this.at.w - 20 ? x - (second - first) * 3.7 : x), this.at.edge - 5 + Math.round(Math.sin(this.clock * 1.7 + i * 2) * 1));
    }
  }
}
