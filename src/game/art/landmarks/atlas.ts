import type Phaser from 'phaser';
import { Pix, render, type Sprite } from '../pix.ts';
import type { Piece } from './kit.ts';

interface Strip { name: string; pix: Pix; frames: number; x: number; y: number }

const GAP = 1;

/** Rows of pictures, tallest first. Returns the height they need. */
export function shelve(strips: Array<Pick<Strip, 'pix' | 'x' | 'y'>>, width: number): number {
  strips.sort((a, b) => b.pix.h - a.pix.h);
  let [x, y, tall] = [0, 0, 0];
  for (const strip of strips) {
    if (x + strip.pix.w > width) [x, y, tall] = [0, y + tall + GAP, 0];
    [strip.x, strip.y] = [x, y];
    x += strip.pix.w + GAP;
    tall = Math.max(tall, strip.pix.h);
  }
  return y + tall;
}

function strips(sprites: Record<string, Sprite & Pick<Piece, 'lit'>>): Strip[] {
  return Object.entries(sprites).flatMap(([name, sprite]) => {
    const found: Strip[] = [{ name, pix: render(sprite), frames: sprite.frames ?? 1, x: 0, y: 0 }];
    if (sprite.lit) {
      const pix = new Pix(sprite.w, sprite.h);
      sprite.lit(pix);
      found.push({ name: name + ':lit', pix, frames: 1, x: 0, y: 0 });
    }
    return found;
  });
}

/** Puts many sprites into one texture, so that a street full of them is one draw call. Frames are called `name:0`, `name:1` and `name:lit:0`. */
export function registerAtlas(scene: Phaser.Scene, key: string, sprites: Record<string, Sprite & Pick<Piece, 'lit'>>, width = 1024): void {
  if (scene.textures.exists(key)) return;
  const packed = strips(sprites);
  // The frames of one sprite stay in a row, however long it is.
  const room = Math.max(width, ...packed.map(({ pix }) => pix.w));
  const texture = scene.textures.createCanvas(key, room, shelve(packed, room))!;
  for (const { name, pix, frames, x, y } of packed) {
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), x, y);
    const w = pix.w / frames;
    for (let i = 0; i < frames; i++) texture.add(`${name}:${i}`, 0, x + i * w, y, w, pix.h);
  }
  texture.refresh();
}
