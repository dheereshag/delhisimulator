import type Phaser from 'phaser';
import { note } from '../../art/gym/writing.ts';
import { seasonOf } from '../../calendar.ts';
import { clothesFor, type Clothes, type Occasion } from '../../art/dating/wardrobe.ts';
import { EDGE, gloom, paintSet } from '../../art/dating/sets.ts';
import { registerLittle } from '../../art/dating/little.ts';
import { props } from '../../art/dating/props.ts';
import { heroSprite, signature } from '../../art/hero.ts';
import { Pix } from '../../art/pix.ts';
import type { AudioEngine } from '../../audio.ts';
import type { MinigameView } from '../../bridge.ts';
import { figureOf } from '../../life/body.ts';
import type { SetId } from '../../life/dating/script.ts';
import type { WomanId } from '../../life/dating/state.ts';
import { groomIn } from '../../life/dating/wedding.ts';
import { mixColor } from '../../light.ts';
import { daylight } from '../../simulation.ts';
import type { OutfitId, SimState } from '../../types.ts';
import { registerSprite } from '../../textures.ts';
import { skyAt } from '../../weather.ts';
import { canvas } from '../gym/picture.ts';
import { Actor } from './actor.ts';

export const DEPTH = { back: 0, far: 5, people: 10, front: 20, things: 30, air: 40, paper: 60 } as const;

export interface Act { update(dt: number): void; view(): Pick<MinigameView, 'title' | 'stats' | 'hint' | 'meters'> }
export interface Ending { quality: number; words: string }
export type ActClass = new (stage: DateStage) => Act;

/** The place, the two of them, and everything an act borrows and has to give back. */
export class DateStage {
  readonly him: Actor;
  readonly her: Actor | null;
  readonly clothes: Clothes | null;
  readonly dark: number;
  clock = 0;
  private spoken: Phaser.GameObjects.Image | null = null;
  private quietAt = 0;
  private fixed: ReadonlySet<Phaser.GameObjects.GameObject>;
  private readonly keys: [string, (event: KeyboardEvent) => void][] = [];
  private readonly back: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly rain: number;
  private drops: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(
    readonly scene: Phaser.Scene, readonly audio: AudioEngine, readonly state: SimState, readonly place: SetId, readonly who: WomanId | null, readonly occasion: Occasion,
    readonly end: (ending: Ending) => void, readonly shout: (text: string, tone: MinigameView['tone']) => void,
  ) {
    const { day, minuteOfDay } = state;
    const { rain } = skyAt(day, minuteOfDay);
    this.rain = place === 'rain' ? 1 : rain;
    this.dark = Math.max(1 - daylight(minuteOfDay), rain * 0.3);
    this.back = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setScale(2).setDepth(DEPTH.back).setName('back');
    this.front = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setScale(2).setDepth(DEPTH.front);
    this.paint();
    this.clothes = who && clothesFor(who, occasion, day);
    this.him = new Actor(scene, { him: { ...figureOf(state), outfit: this.outfit } }, 0, this.table + 26, DEPTH.people, 0.35);
    this.her = who && new Actor(scene, { her: who, clothes: this.clothes! }, 0, this.table + 26, DEPTH.people, -0.35);
    const tint = mixColor(0xffffff, 0x6a70b0, gloom(place, this.dark));
    for (const image of [this.him.image, this.her?.image]) image?.setTint(tint);
    for (const [key, sprite] of Object.entries(props)) registerSprite(scene, key, sprite);
    registerLittle(scene, who, this.clothes);
    const figure = { ...figureOf(state), outfit: this.outfit };
    this.his = `date-aman-${this.outfit}-${signature(figure)}`;
    registerSprite(scene, this.his, heroSprite(figure, true));
    this.sit(16);
    this.pour();
    this.fixed = new Set(scene.children.list);
  }

  /** The place from one edge of the window to the other. */
  private paint(): void {
    const { scene, place, dark, rain, state: { day } } = this;
    const { back, front } = paintSet(place, Math.ceil(this.w / 2), Math.max(134, Math.ceil(this.h / 2)), { dark, rain, season: seasonOf(day).id });
    this.back.setTexture(canvas(scene, 'date-back', back));
    this.front.setTexture(canvas(scene, 'date-front', front));
  }

  /** The window has another size: the same table, from the beginning. */
  refit(): void {
    this.clear();
    this.paint();
    this.drops?.destroy();
    this.pour();
    this.fixed = new Set(this.scene.children.list);
  }

  get w(): number { return this.scene.scale.width; }
  get h(): number { return this.scene.scale.height; }
  /** Where the table begins. */
  get table(): number { return EDGE * 2; }
  /** Him, drawn small, without his bag. */
  readonly his: string;
  get outfit(): OutfitId { return this.occasion === 'bride' ? groomIn(this.state) : this.state.outfit; }

  /** Puts them next to each other with so many pixels of doubt in between. */
  sit(gap: number, glide = 0): void {
    const half = 46 + gap;
    const middle = this.w / 2;
    this.settle(this.him, this.her ? middle - half : middle, glide);
    if (this.her) this.settle(this.her, middle + half, glide);
  }
  /** A silence that both of them like takes a few pixels away. */
  nearer(): void {
    if (!this.her) return;
    for (const [{ image }, by] of [[this.him, 6], [this.her, -6]] as const) this.scene.tweens.add({ targets: image, x: image.x + by, duration: 1600, ease: 'Sine.easeInOut' });
  }
  private settle({ image }: Actor, x: number, ms: number): void {
    if (ms) this.scene.tweens.add({ targets: image, x: Math.round(x), duration: ms, ease: 'Sine.easeInOut' });
    else image.setX(Math.round(x));
  }

  /** Clears the table for something that needs all of it. */
  bare(people = false, front = false): void {
    for (const actor of [this.him, this.her]) actor?.image.setVisible(people);
    this.front.setVisible(front);
  }

  private pour(): void {
    const { rain } = this;
    if (rain <= 0.15) return;
    const streak = new Pix(1, 6);
    streak.rect(0, 0, 1, 6, '#d7e4f0', 0.6);
    this.drops = this.scene.add.particles(0, 0, this.pix('streak', streak), {
      x: { min: -20, max: this.w + 40 }, y: -10, speedY: { min: 330, max: 420 }, speedX: -36, lifespan: 1000, quantity: Math.ceil(rain * 4), frequency: 24, alpha: 0.7, scaleX: 1, scaleY: 1.6,
    }).setDepth(DEPTH.air);
  }

  // --- What acts use ---

  /** A picture made here and now, or made again. */
  pix(name: string, pix: Pix): string { return canvas(this.scene, 'date-' + name, pix); }
  image(key: string, x: number, y: number, depth: number, scale = 2): Phaser.GameObjects.Image {
    return this.scene.add.image(Math.round(x), Math.round(y), key).setOrigin(0.5, 1).setScale(scale).setDepth(depth);
  }
  pen(depth: number = DEPTH.things): Phaser.GameObjects.Graphics { return this.scene.add.graphics().setDepth(depth); }
  /** Somebody from the street at twice the size: him, her, or one of the guests. */
  little(key: string, x: number, y: number, frame = 0, depth: number = DEPTH.things): Phaser.GameObjects.Image {
    return this.scene.add.image(Math.round(x), Math.round(y), key, frame).setOrigin(0.5, 1).setScale(2).setDepth(depth);
  }

  press(keys: string, run: () => void): void {
    for (const key of keys.split(' ')) {
      const listen = (event: KeyboardEvent): void => { if (!event.repeat) run(); };
      this.keys.push(['keydown-' + key, listen]);
      this.scene.input.keyboard!.on('keydown-' + key, listen);
    }
  }
  hold(keys: string): () => boolean {
    const held = keys.split(' ').map(key => this.scene.input.keyboard!.addKey(key, false));
    return () => held.some(({ isDown }) => isDown);
  }

  /** On a scrap of paper, over whoever says it. */
  say(words: string, x: number, y: number, seconds = 2.4): void {
    this.spoken?.destroy();
    const pix = note(words);
    const left = Math.round(Math.max(6, Math.min(this.w - pix.w - 6, x - pix.w / 2)));
    this.spoken = this.scene.add.image(left, Math.round(Math.max(38, y - pix.h)), this.pix('note', pix)).setOrigin(0).setDepth(DEPTH.paper);
    this.quietAt = this.clock + seconds;
  }

  step(dt: number): void {
    this.clock += dt;
    this.him.update(dt);
    this.her?.update(dt);
    if (this.spoken && this.clock > this.quietAt) {
      this.spoken.destroy();
      this.spoken = null;
    }
  }

  /** The game is over: its keys do nothing any more, and whatever was running or frying falls silent. */
  hush(): void {
    for (const [event, listen] of this.keys.splice(0)) this.scene.input.keyboard?.off(event, listen);
    this.audio.quiet();
  }

  /** Puts everything away that was not there when they sat down. */
  clear(): void {
    this.spoken = null;
    for (const thing of [...this.scene.children.list]) if (!this.fixed.has(thing)) {
      this.scene.tweens.killTweensOf(thing);
      thing.destroy();
    }
    this.hush();
    for (const actor of [this.him, this.her]) actor?.image.setAngle(0).setY(this.table + 26);
    this.bare(true, true);
  }
}
