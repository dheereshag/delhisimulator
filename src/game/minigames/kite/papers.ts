import type Phaser from 'phaser';
import { registerSprite } from '../../textures.ts';
import { kiteFrame, kiteSheet, PAPERS, type PaperId } from './art.ts';
import type { Point } from './flight.ts';
import type { Flier, Loose, Match } from './match.ts';
import { dragTail, drawTail } from './ropes.ts';

type Sprite = Phaser.GameObjects.Sprite;

interface Flying { sprite: Sprite; tail: Point[] }

/** Colour of the rags on kites that have them. */
const RAGS: Partial<Record<string, number>> = { dumdaar: 0x7a4bd0, postcard: 0xb99b6a };
const LINKS = 9;

/** The kites themselves: whoever is in the air, and whatever is falling out of it. */
export class Papers {
  private readonly scene: Phaser.Scene;
  private readonly light: number;
  private readonly flying = new Map<Flier, Flying>();
  private readonly falling = new Map<Loose, Sprite>();
  private time = 0;

  constructor(scene: Phaser.Scene, light: number) {
    this.scene = scene;
    this.light = light;
  }

  private sprite(design: string, { x, y }: Point): Sprite {
    const key = 'kite-paper-' + design;
    registerSprite(this.scene, key, kiteSheet(PAPERS[design as PaperId] ?? PAPERS.patang));
    return this.scene.add.sprite(x, y, key, 0).setDepth(22).setTint(this.light);
  }

  private launch(flier: Flier): Flying {
    const { craft, design } = flier;
    const tail = design in RAGS ? Array.from({ length: LINKS }, () => ({ x: craft.x, y: craft.y })) : [];
    const flying = { sprite: this.sprite(design, craft), tail };
    this.flying.set(flier, flying);
    return flying;
  }

  private land(flier: Flier): void {
    this.flying.get(flier)?.sprite.destroy();
    this.flying.delete(flier);
  }

  update(dt: number, match: Match, ropes: Phaser.GameObjects.Graphics): void {
    this.time += dt;
    const fliers = [match.me, ...match.foes];
    for (const flier of [...this.flying.keys()]) if (!fliers.includes(flier) || match.kites <= 0 && flier === match.me) this.land(flier);
    for (const flier of fliers) if (flier !== match.me || match.kites > 0) this.fly(flier, match, dt, ropes);
    this.fall(match.loose);
  }

  private fly(flier: Flier, match: Match, dt: number, ropes: Phaser.GameObjects.Graphics): void {
    let flying = this.flying.get(flier);
    if (flying && flying.sprite.texture.key !== 'kite-paper-' + flier.design) this.land(flier);
    if (!flying || !this.flying.has(flier)) flying = this.launch(flier);
    const { craft: { x, y, heading, slack }, design } = flier;
    const flutter = slack > 0.45 ? Math.floor(Math.abs(Math.sin(this.time * 7 + x * 0.01)) * 2.4) : 0;
    flying.sprite.setPosition(Math.round(x), Math.round(y)).setFrame(kiteFrame(heading, flutter));
    if (flying.tail.length) {
      dragTail(flying.tail, { x: x - Math.cos(heading) * 14, y: y - Math.sin(heading) * 14 }, match.wind.side(y), dt);
      drawTail(ropes, flying.tail, RAGS[design]!);
    }
  }

  private fall(loose: readonly Loose[]): void {
    for (const [kite, sprite] of this.falling) {
      if (loose.includes(kite)) continue;
      sprite.destroy();
      this.falling.delete(kite);
    }
    for (const kite of loose) {
      let sprite = this.falling.get(kite);
      if (!sprite) this.falling.set(kite, sprite = this.sprite(kite.design, kite).setDepth(21));
      const tilt = Math.floor(Math.abs(Math.sin(kite.age * 3.4)) * 2.99);
      sprite.setPosition(Math.round(kite.x), Math.round(kite.y)).setFrame(kiteFrame(kite.angle, tilt));
    }
  }
}
