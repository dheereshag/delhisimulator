import type Phaser from 'phaser';
import { waterOf, type Setting } from '../../systems/trips/view.ts';

type Image = Phaser.GameObjects.Image;
interface Hung { image: Image; at: number; drift: number; wide: number }

/** How much more slowly the sky and the distance go by, as on the place itself. */
const DRIFT = { sky: 0.86, far: 0.3 } as const;
const SHADE = 60;

export interface Framing {
  /** The point of the picture in the top left corner of the screen. */
  x: number;
  y: number;
  scale: number;
  /** 0 by day, 1 at night. */
  dark: number;
  /** Starts again when it ends, for whoever drives along it. */
  loop?: boolean;
  /** Pieces that would stand in the way. */
  without?: readonly string[];
}

/** The place he is standing in, from closer by, out of the pictures that are hanging there already. */
export class Scenery {
  private readonly hung: Hung[] = [];
  private readonly veil: Image[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly setting: Setting, private readonly framing: Framing) {
    const { y, scale, dark, loop, without = [] } = framing;
    const { key: name, atlas, backdrop: { water, standing } } = setting;
    const layers = [[name + '-sky', DRIFT.sky, 0, 0], [name + '-far', DRIFT.far, 0, 1], ...(water ? [[waterOf(setting), DRIFT.far, water.top, 2]] : []), [name + '-near', 0, 0, 3]] as [string, number, number, number][];
    for (const [key, drift, top, depth] of layers) this.hang(this.scene.add.image(0, (top - y) * scale, key, key.includes('water') ? '0' : undefined).setOrigin(0).setDepth(depth), 0, drift);
    for (const { piece, x, y: feet, flip = false } of standing) {
      if (!without.includes(piece)) this.hang(this.scene.add.image(0, (feet - y) * scale, atlas, piece + ':0').setOrigin(0.5, 1).setFlipX(flip).setDepth(4 + feet / 1000), x, 0);
    }
    if (dark > 0.08) this.night(dark);
    if (loop) for (const { image, at, drift } of [...this.hung]) this.hang(this.scene.add.image(0, image.y, image.texture.key, image.frame.name).setOrigin(image.originX, image.originY).setFlipX(image.flipX).setDepth(image.depth).setAlpha(image.alpha).setBlendMode(image.blendMode), at + setting.rect[2], drift);
    this.look(framing.x);
  }

  private hang(image: Image, at: number, drift: number): void {
    this.hung.push({ image: image.setScale(this.framing.scale), at, drift, wide: image.width });
  }

  private night(dark: number): void {
    const { key: name, atlas, backdrop: { pieces, standing } } = this.setting;
    const { width, height } = this.scene.scale;
    const { y, scale } = this.framing;
    this.scene.add.graphics().setDepth(SHADE).fillStyle(0x0b1030, 0.48 * dark).fillRect(0, 0, width, height);
    for (const [key, drift] of [[name + '-far-lit', DRIFT.far], [name + '-near-lit', 0]] as const) {
      this.hang(this.scene.add.image(0, -y * scale, key).setOrigin(0).setDepth(drift ? 1.5 : 3.5).setAlpha(Math.min(1, dark * 1.4)), 0, drift);
    }
    for (const { piece, x, y: feet, flip = false } of standing) {
      const { lit, lamps = [] } = pieces[piece];
      if (this.framing.without?.includes(piece)) continue;
      if (lit) this.hang(this.scene.add.image(0, (feet - y) * scale, atlas, piece + ':lit:0').setOrigin(0.5, 1).setFlipX(flip).setDepth(SHADE + 1).setAlpha(dark), x, 0);
      for (const lamp of lamps) this.veil.push(this.halo(x + lamp.x, feet + lamp.y, lamp.scale, dark));
    }
  }

  private halo(x: number, y: number, scale: number, dark: number): Image {
    const image = this.scene.add.image(0, (y - this.framing.y) * this.framing.scale, 'glow').setDepth(SHADE + 1).setBlendMode('ADD').setTint(0xffd8a0).setAlpha(0.5 * dark);
    this.hang(image, x, 0);
    return image.setScale(scale * this.framing.scale);
  }

  /** Moves the frame along the picture. */
  look(x: number): void {
    const { scale, loop } = this.framing;
    const from = loop ? x % this.setting.rect[2] : x;
    for (const { image, at, drift } of this.hung) image.x = Math.round((at - from * (1 - drift)) * scale);
  }

  /** From the picture to the screen. */
  at(x: number, y: number): { x: number; y: number } {
    const { x: left, y: top, scale } = this.framing;
    return { x: (x - left) * scale, y: (y - top) * scale };
  }
}
