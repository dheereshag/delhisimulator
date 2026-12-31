import type Phaser from 'phaser';
import { figure, ROOM, type Kit } from '../../art/cricket/figure.ts';
import { ACTS, type Act } from '../../art/cricket/poses.ts';
import { registerSprite } from '../../textures.ts';
import { project, type Vec } from './field.ts';

/** Metres from the ground to the top of a grown-up's hair. */
const PERSON = 1.72;
/** People are drawn at these heights, so that nobody is ever scaled. */
const HEIGHTS = [13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 29, 32, 36, 40, 44, 49, 54, 57, 62, 68];
const PREFIX = 'cricket-person:';

export const depthOf = (z: number): number => 1000 - z * 10;

function heightFor(scale: number): number {
  const wanted = PERSON * scale;
  return HEIGHTS.reduce((best, height) => Math.abs(height - wanted) < Math.abs(best - wanted) ? height : best);
}

/** Draws people the first time they are needed at some size, and hands out the pictures. */
export class Wardrobe {
  private readonly scene: Phaser.Scene;
  private readonly kits = new Map<Kit, number>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  texture(kit: Kit, act: Act, height: number): string {
    if (!this.kits.has(kit)) this.kits.set(kit, this.kits.size);
    const key = `${PREFIX}${this.kits.get(kit)}:${act}:${height}`;
    if (!this.scene.textures.exists(key)) {
      const poses = ACTS[act];
      const frames = poses.map(pose => figure(kit, pose, height));
      registerSprite(this.scene, key, { ...frames[0], frames: poses.length, draw: (p, frame) => frames[frame].draw(p, 0) });
    }
    return key;
  }

  /** Teams change from match to match, so their pictures do not stay. */
  destroy(): void {
    for (const key of this.scene.textures.getTextureKeys()) if (key.startsWith(PREFIX)) this.scene.textures.remove(key);
  }
}

/** Somebody on the ground, with what he is doing at the moment. */
export class Actor {
  kit: Kit;
  at: Vec = { x: 0, y: 0, z: 0 };
  act: Act = 'stand';
  /** Pictures a second. */
  rate = 0;
  flip = false;
  readonly image: Phaser.GameObjects.Image;
  private readonly wardrobe: Wardrobe;
  private clock = 0;
  private loops = true;

  constructor(scene: Phaser.Scene, wardrobe: Wardrobe, kit: Kit, tint = 0xffffff) {
    this.wardrobe = wardrobe;
    this.kit = kit;
    this.image = scene.add.image(0, 0, wardrobe.texture(kit, 'stand', HEIGHTS[0])).setTint(tint);
  }

  /** Goes on doing something. Starting again from the first picture only when it is something new. */
  loop(act: Act, rate: number, flip = this.flip): this {
    if (act !== this.act || !this.loops) this.clock = 0;
    Object.assign(this, { act, rate, flip, loops: true });
    return this;
  }

  /** Does something once and stays in the last position. */
  once(act: Act, rate: number, flip = this.flip): this {
    if (act === this.act && !this.loops) return this;
    Object.assign(this, { act, rate, flip, loops: false, clock: 0 });
    return this;
  }

  /** Shows one picture of a movement, for whoever keeps the time himself. */
  hold(act: Act, frame: number, flip = this.flip): this {
    Object.assign(this, { act, rate: 0, flip, loops: false, clock: frame });
    return this;
  }

  get done(): boolean {
    return !this.loops && this.clock >= ACTS[this.act].length - 1;
  }

  place(x: number, z: number, y = 0): this {
    Object.assign(this.at, { x, y, z });
    return this;
  }

  update(dt: number): void {
    const { length } = ACTS[this.act];
    this.clock += dt * this.rate;
    const frame = this.loops ? Math.floor(this.clock) % length : Math.min(length - 1, Math.floor(this.clock));
    const { x, y, scale } = project(this.at);
    const height = heightFor(scale);
    const below = Math.round(height * ROOM.below) + 1;
    this.image.setTexture(this.wardrobe.texture(this.kit, this.act, height), frame).setFlipX(this.flip);
    this.image.setOrigin(0.5, 1).setPosition(Math.round(x) + (this.image.width % 2) / 2, Math.round(y) + below).setDepth(depthOf(this.at.z));
  }
}
