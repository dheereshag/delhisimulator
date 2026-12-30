import Phaser from 'phaser';
import { render } from '../../art/pix.ts';
import { weatherAtlas } from '../../art/weather.ts';

const ATLAS = 'weather-atlas';
const GAP = 1;

/** One sprite to a row, so that everything in the air can be drawn from a single texture. */
function buildAtlas(scene: Phaser.Scene): void {
  if (scene.textures.exists(ATLAS)) return;
  const sheets = Object.entries(weatherAtlas).map(([name, sprite]) => ({ name, sprite, pix: render(sprite) }));
  const width = Math.max(...sheets.map(({ pix }) => pix.w));
  const height = sheets.reduce((sum, { pix }) => sum + pix.h + GAP, 0);
  const texture = scene.textures.createCanvas(ATLAS, width, height)!;
  let y = 0;
  for (const { name, sprite, pix } of sheets) {
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, y);
    for (let f = 0; f < (sprite.frames ?? 1); f++) texture.add(`${name}/${f}`, 0, f * sprite.w, y, sprite.w, sprite.h);
    y += pix.h + GAP;
  }
  texture.refresh();
}

/** A fixed number of little pictures that share one draw call. Nothing is created after the scene has started. */
export class Flock {
  private readonly bobs: Phaser.GameObjects.Bob[];
  private readonly blitter: Phaser.GameObjects.Blitter;
  private readonly frames = new Map<string, Phaser.Textures.Frame>();

  constructor(scene: Phaser.Scene, count: number, depth: number, blend: Phaser.BlendModes | null = null) {
    buildAtlas(scene);
    this.blitter = scene.add.blitter(0, 0, ATLAS, 'spray/0').setDepth(depth);
    if (blend !== null) this.blitter.setBlendMode(blend);
    // Phaser 4.3 takes the camera's scroll off twice when it draws these on Canvas.
    if (scene.renderer.type !== Phaser.WEBGL) this.blitter.setScrollFactor(0);
    this.bobs = this.blitter.createMultiple(count, 'spray/0', false);
  }

  /** Puts picture `i` with its middle at x and its bottom edge at y, on whole pixels. */
  show(i: number, frame: string, x: number, y: number, alpha = 1, tint = 0xffffff): void {
    const bob = this.bobs[i];
    let look = this.frames.get(frame);
    if (!look) this.frames.set(frame, look = this.blitter.texture.get(frame));
    bob.setFrame(look);
    bob.x = Math.round(x - look.width / 2);
    bob.y = Math.round(y - look.height);
    bob.tint = tint;
    bob.alpha = alpha;
    if (!bob.visible) bob.visible = true;
  }

  hide(i: number): void {
    if (this.bobs[i].visible) this.bobs[i].visible = false;
  }

  setVisible(visible: boolean): void {
    this.blitter.setVisible(visible);
  }

  setDepth(depth: number): void {
    lift(this.blitter, depth);
  }
}

/** Setting a depth sorts the whole display list, so do it only when it changes. */
export function lift(thing: Phaser.GameObjects.Components.Depth, depth: number): void {
  if (thing.depth !== depth) thing.setDepth(depth);
}

export const between = (low: number, high: number): number => low + Math.random() * (high - low);

export interface Area { x: number; y: number; w: number; h: number }
export const inside = ({ x, y, w, h }: Area, px: number, py: number, margin = 0): boolean =>
  px >= x - margin && px <= x + w + margin && py >= y - margin && py <= y + h + margin;
