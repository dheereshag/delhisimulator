import type Phaser from 'phaser';
import { clothSheet, SWINGS, type ClothId } from '../../art/terrace/props.ts';
import { bucket, hangUp, isDry, takeDown, terraceOf, type Garment } from '../../life/rooftop.ts';
import { registerSprite } from '../../textures.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import type { Part } from './part.ts';
import { at, DAMP, PLAN } from './spots.ts';
import { put } from './stage.ts';

const NAMES: Record<Garment, string> = { shirt: 'shirt', jeans: 'jeans', kurta: 'long shirt', towel: 'towel' };
const SLOT = { first: 204, step: 35 } as const;
const slotX = (index: number): number => SLOT.first + index * SLOT.step;
/** Aunty’s own things hang on her own line and are nobody’s business. */
const HERS: readonly (readonly [cloth: ClothId, x: number])[] = [['saree', 112], ['dupatta', 155], ['vest', 182]];

interface Hanging { sprite: Phaser.GameObjects.Sprite; phase: number }

/** Two lines of washing that know what the wind is doing. */
export class Washing implements Part {
  private readonly world: World;
  private readonly mine = new Map<Garment, Hanging>();
  private readonly hers: Hanging[];
  private readonly bucket: Phaser.GameObjects.Image;
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.rope(PLAN.line);
    this.rope(PLAN.aunty);
    this.bucket = put(world, 'bucket', PLAN.bucket);
    this.hers = HERS.map(([cloth, x], i) => this.hang(cloth, x, PLAN.aunty, i * 1.9));
    this.time();
    world.addSpot({ id: 'terrace-washing', prompt: () => this.prompt(), radius: 30, at: this.spot(), use: () => this.work() });
  }

  /** Sagging in the middle, like everybody’s plans. */
  private rope({ from, to, y, rope }: { from: number; to: number; y: number; rope: number }): void {
    for (const x of [from, to]) put(this.world, 'pole', { x, y }, false);
    const depth = at(0, y).y;
    const line = this.world.scene.add.graphics().setDepth(depth - 0.2);
    line.fillStyle(0x3f8fd0);
    for (let x = from; x <= to; x++) {
      const spot = at(x, rope + this.sag((x - from) / (to - from)));
      line.fillRect(spot.x, Math.round(spot.y), 1, 1);
    }
  }

  private sag(share: number): number {
    return Math.sin(share * Math.PI) * 4;
  }

  private hang(cloth: ClothId, x: number, { from, to, y, rope }: { from: number; to: number; y: number; rope: number }, phase: number): Hanging {
    registerSprite(this.world.scene, 'terrace-cloth-' + cloth, clothSheet(cloth));
    const spot = at(x, rope + Math.round(this.sag((x - from) / (to - from))) - 1);
    return { sprite: this.world.scene.add.sprite(spot.x, spot.y, 'terrace-cloth-' + cloth, 0).setOrigin(0.5, 0).setDepth(at(0, y).y), phase };
  }

  /** The place he should walk to: the next free peg, the last piece, or the bucket. */
  private spot(): { x: number; y: number } {
    const washing = this;
    return {
      get x() { return at(slotX(washing.nextSlot()), 0).x; },
      get y() { return at(0, PLAN.line.y + 4).y; },
    };
  }

  private nextSlot(): number {
    const { hung } = terraceOf(this.world.state);
    return bucket(this.world.state).length ? hung.length : Math.max(0, hung.length - 1);
  }

  private prompt(): string | null {
    const { state } = this.world;
    const [next] = bucket(state);
    if (next) return `Hang up the ${NAMES[next]}`;
    const { hung, wet } = terraceOf(state);
    if (!hung.length) return null;
    const last = NAMES[hung.at(-1) as Garment];
    return isDry(state) ? `Take down the ${last}` : `Feel the ${last} · ${Math.round(wet)}% wet`;
  }

  private work(): void {
    const { world } = this;
    const { state, audio } = world;
    if (bucket(state).length) {
      world.apply(hangUp);
      audio.cue('pop', { volume: 0.07, rate: 0.8 });
      if (!bucket(world.state).length) world.speak(this.forecast(), 3400);
    } else if (!isDry(state)) world.speak(this.damp(), 2600);
    else this.fold();
    this.sync();
  }

  private fold(): void {
    const { world } = this;
    world.apply(takeDown);
    world.audio.cue('whoosh', { volume: 0.05, rate: 1.4 });
    if (terraceOf(world.state).hung.length || terraceOf(world.state).folded.length) return;
    world.float('+8 fun', 'good', this.bucket);
    world.toast('Washing done', { text: 'Dried in the sun. You will smell respectable for five hours.', tone: 'good', icon: 'laundry' });
    world.speak('Warm from the sun. I am going to stand here and smell a towel.', 3600);
  }

  private forecast(): string {
    const { day, minuteOfDay } = this.world.state;
    for (let ahead = 20; ahead < 300; ahead += 20) {
      if (skyAt(day, Math.min(1439, minuteOfDay + ahead)).rain > 0.1) return 'All up. Now I watch that cloud like a teacher in an exam.';
    }
    return minuteOfDay > 1000 ? 'All up. It will be stiff as a file by morning.' : 'All up. Sun and wind, the rest is your job.';
  }

  private damp(): string {
    const { wet } = terraceOf(this.world.state);
    return wet > 70 ? 'Dripping. So is everything I own.' : wet > 30 ? 'Damp. Wearable by a very confident man.' : 'Nearly. The collar is still thinking.';
  }

  /** Puts on the line what the state says is on the line. */
  private sync(): void {
    const { hung } = terraceOf(this.world.state);
    for (const [piece, { sprite }] of this.mine) {
      if (hung.includes(piece)) continue;
      sprite.destroy();
      this.mine.delete(piece);
    }
    hung.forEach((piece, i) => {
      if (!this.mine.has(piece as Garment)) this.mine.set(piece as Garment, this.hang(piece as Garment, slotX(i), PLAN.line, i * 1.3));
    });
    this.bucket.setFrame(bucket(this.world.state).length ? 1 : 0);
  }

  update(dt: number): void {
    this.age += dt;
    const { day, minuteOfDay, life: { terrace } } = this.world.state;
    const wind = skyAt(day, minuteOfDay).wind;
    const gale = Math.abs(wind) > 44 ? 2 : Math.abs(wind) > 13 ? 1 : 0;
    for (const { sprite, phase } of [...this.hers, ...this.mine.values()]) {
      const swing = Math.floor(this.age * (4 + gale * 3) + phase) % SWINGS;
      sprite.setFrame(gale * SWINGS + swing).setFlipX(wind < 0);
    }
    const soaked = Math.round(terrace.wet / 25);
    for (const { sprite } of this.mine.values()) sprite.setTint([0xffffff, 0xf0f2f8, 0xdde2ee, 0xc8d0e2, 0xb4bed6][soaked]);
  }

  /** Aunty can smell rain, and hers are inside before the first drop. His she leaves, unless she likes him. */
  time(): void {
    this.sync();
    const { day, minuteOfDay } = this.world.state;
    const dry = skyAt(day, minuteOfDay).rain < DAMP;
    for (const { sprite } of this.hers) sprite.setVisible(dry);
  }
}
