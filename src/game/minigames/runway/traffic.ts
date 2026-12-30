import type Phaser from 'phaser';
import { AIRPORT_ATLAS } from '../../art/airport.ts';
import { COURSE } from '../../art/airport/runs.ts';
import { TRAVELLERS } from '../../art/airport/folk.ts';
import { headingFrame } from '../../art/voxel.ts';
import { KINDS, LANES, rowAt, type Kind, type KindId, type Skin } from './course.ts';

const UP = headingFrame(-Math.PI / 2, 32);
const DOWN = headingFrame(Math.PI / 2, 32);
const PICTURES: Partial<Record<KindId, readonly string[]>> = {
  car: ['vehicle-car-0', 'vehicle-car-1', 'vehicle-car-2', 'vehicle-car-4'], truck: ['vehicle-truck-0', 'vehicle-truck-1', 'vehicle-bus-0'], auto: ['vehicle-auto-0', 'vehicle-auto-1'], bike: ['vehicle-motorbike-0'],
};
export const NEEDED = [...new Set(Object.values(PICTURES).flat()), 'vehicle-car-3'];

export interface Thing { id: KindId; kind: Kind; image: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image | null; x: number; y: number; met: boolean; aside: number; seed: number }

/** Everything on the way that is not him, coming down the screen. */
export class Traffic {
  readonly things: Thing[] = [];
  private seed = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly skin: Skin, private readonly day: number) {}

  add(row: number, y: number): void {
    const wide = (COURSE.to - COURSE.from) / LANES;
    for (const { kind, lane } of rowAt(this.skin, row, this.day)) this.put(kind, COURSE.from + wide * (lane + 0.5) + ((row * 13 + lane * 7) % 9 - 4), y - (row * 5 + lane * 11) % 22);
  }

  private put(id: KindId, x: number, y: number): void {
    const seed = this.seed++;
    const image = this.picture(id, seed).setPosition(x, y);
    const lamp = id === 'bike' ? this.scene.add.image(x, y + 30, 'glow').setTint(0xfff0c0).setAlpha(0.8).setBlendMode('ADD').setScale(1.1).setDepth(900) : null;
    this.things.push({ id, kind: KINDS[id], image, lamp, x, y, met: false, aside: 0, seed });
  }

  private picture(id: KindId, seed: number): Phaser.GameObjects.Image {
    const { add } = this.scene;
    const keys = PICTURES[id];
    if (keys) return add.image(0, 0, keys[seed % keys.length], id === 'bike' ? DOWN : UP);
    if (id === 'walker' || id === 'coming') return add.image(0, 0, AIRPORT_ATLAS, `crowd${seed % TRAVELLERS}:0`).setOrigin(0.5, 1);
    if (id === 'buggy') return add.image(0, 0, AIRPORT_ATLAS, 'buggy:0').setOrigin(0.5, 1);
    return add.image(0, 0, `run-${id}`).setOrigin(0.5, id === 'hole' || id === 'puddle' ? 0.5 : 0.8);
  }

  /** Moves everything by what he has run, less what it has walked itself. */
  update(dt: number, speed: number, clock: number, foot: number): void {
    for (const thing of [...this.things]) {
      const { kind, image, seed } = thing;
      thing.y += (speed - kind.speed) * dt;
      if (thing.aside) thing.x = Math.max(COURSE.from + 6, Math.min(COURSE.to - 6, thing.x + thing.aside * dt * 62));
      image.setPosition(Math.round(thing.x), Math.round(thing.y)).setDepth(thing.id === 'hole' || thing.id === 'puddle' ? 1 : 10 + thing.y);
      thing.lamp?.setPosition(thing.x, thing.y + 30);
      if (thing.id === 'walker' || thing.id === 'coming') this.walk(image, thing.id === 'coming' ? 0 : 3, clock + seed);
      if (thing.y > foot + 90) this.remove(thing);
    }
  }

  private walk(image: Phaser.GameObjects.Image, first: number, clock: number): void {
    const name = image.frame.name.split(':')[0];
    image.setFrame(`${name}:${first + [1, 0, 2, 0][Math.floor(clock * 6) % 4]}`);
  }

  private remove(thing: Thing): void {
    thing.image.destroy();
    thing.lamp?.destroy();
    this.things.splice(this.things.indexOf(thing), 1);
  }

  /** Whoever hears it and is in front of him goes to one side. Trucks and cows do not hear. */
  call(x: number, y: number): number {
    const ahead = this.things.filter(thing => thing.kind.yields && !thing.aside && thing.y < y && thing.y > y - 150 && Math.abs(thing.x - x) < 38);
    for (const thing of ahead) thing.aside = thing.x < x ? -1 : 1;
    return ahead.length;
  }

  meets(x: number, y: number, half: readonly [number, number]): Thing | null {
    return this.things.find(thing => !thing.met && Math.abs(thing.x - x) < thing.kind.half[0] + half[0] && Math.abs(thing.y - y) < thing.kind.half[1] + half[1]) ?? null;
  }
}
