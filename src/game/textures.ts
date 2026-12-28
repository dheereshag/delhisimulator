import Phaser from 'phaser';
import { home } from './art/home.ts';
import { office } from './art/office.ts';
import { people } from './art/people.ts';
import { render } from './art/pix.ts';
import { shops } from './art/shops.ts';
import { street } from './art/street.ts';

/** Draws every sprite once. Frames are numbered from 0, also for single-frame sprites. */
export function registerGameTextures(scene: Phaser.Scene): void {
  for (const [key, sprite] of Object.entries({ ...people, ...home, ...street, ...shops, ...office })) {
    const pix = render(sprite);
    const texture = scene.textures.createCanvas(key, pix.w, pix.h)!;
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    texture.refresh();
    for (let f = 0; f < (sprite.frames ?? 1); f++) texture.add(f, 0, f * sprite.w, 0, sprite.w, sprite.h);
  }

  const glow = scene.textures.createCanvas('glow', 128, 128)!;
  const ctx = glow.getContext();
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,214,140,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,190,100,0.35)');
  gradient.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  glow.refresh();

  const smog = scene.textures.createCanvas('smog', 2, 2)!;
  smog.getContext().fillStyle = '#ead2a4';
  smog.getContext().fillRect(0, 0, 2, 2);
  smog.refresh();
}
