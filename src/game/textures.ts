import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { campuses } from './district.ts';
import { paintLaptop, paintOffice } from './art/campus.ts';
import { paintDistrict } from './art/ringRoad.ts';
import { paintSurfaces, windowLight } from './art/surfaces.ts';
import { headlamp, nightStreet, streetShadows, sunset, tailLamp, vignette, type Scenery } from './art/light.ts';
import { washroom } from './art/washroom.ts';
import { home } from './art/home.ts';
import { office } from './art/office.ts';
import type { SimState } from './types.ts';
import { people, scooterArt } from './art/people.ts';
import { render, type Sprite } from './art/pix.ts';
import { shops } from './art/shops.ts';
import { street } from './art/street.ts';

/** Draws every sprite once. Frames are numbered from 0, also for single-frame sprites. */
export function registerGameTextures(scene: Phaser.Scene): void {
  for (const [key, sprite] of Object.entries({ ...people, ...home, ...street, ...shops, ...office })) {
    registerSprite(scene, key, sprite);
  }

  registerSprite(scene, 'washroom', washroom);
  registerSprite(scene, 'laptop', { w: 38, h: 32, draw: paintLaptop });
  for (const { id } of campuses) {
    registerSprite(scene, id, { w: 320, h: 224, draw: pix => paintOffice(pix, id) });
  }
  bake(scene, 'surfaces', WORLD_WIDTH, WORLD_HEIGHT, ctx => {
    paintSurfaces(ctx);
    paintDistrict(ctx);
  });
  bake(scene, 'sunlight', 72, 68, windowLight);
  bake(scene, 'shadow', 48, 12, shadow);
  bake(scene, 'glow', 128, 128, glow);
  bake(scene, 'smog', 2, 2, (ctx) => {
    ctx.fillStyle = '#ead2a4';
    ctx.fillRect(0, 0, 2, 2);
  });
}

function registerSprite(scene: Phaser.Scene, key: string, sprite: Sprite): void {
  if (scene.textures.exists(key)) return;
  const pix = render(sprite);
  const texture = scene.textures.createCanvas(key, pix.w, pix.h)!;
  texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  texture.refresh();
  for (let f = 0; f < (sprite.frames ?? 1); f++) texture.add(f, 0, f * sprite.w, 0, sprite.w, sprite.h);
}

export function scooterTexture(scene: Phaser.Scene, state: SimState, pose: 'parked' | 'riding' | 'pushing'): string {
  const { outfit, helmet, brokenBelt, brokenLamp, brokenMirror } = state;
  const base = pose === 'parked' ? 'scooter' : pose === 'pushing' ? `push-${outfit}` : `ride-${outfit}${helmet ? '' : '-bare'}`;
  if (!brokenBelt && !brokenLamp && !brokenMirror) return base;
  const key = base + '-' + Number(brokenBelt) + Number(brokenLamp) + Number(brokenMirror);
  if (!scene.textures.exists(key)) registerSprite(scene, key, scooterArt(state, pose));
  return key;
}

function bake(scene: Phaser.Scene, key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height)!;
  paint(texture.getContext());
  texture.refresh();
}

function shadow(brush: CanvasRenderingContext2D): void {
  brush.fillStyle = '#19142666';
  for (const radius of [5, 3]) {
    brush.beginPath();
    brush.ellipse(24, 6, radius * 4.5, radius, 0, 0, Math.PI * 2);
    brush.fill();
  }
}

function glow(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,214,140,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,190,100,0.35)');
  gradient.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
}

export function registerStreetLighting(scene: Phaser.Scene, props: Scenery[]): void {
  bake(scene, 'sunset', 256, 144, sunset);
  bake(scene, 'vignette', 256, 144, vignette);
  bake(scene, 'beam', 76, 32, headlamp);
  bake(scene, 'tail', 16, 10, tailLamp);
  bake(scene, 'night-street', WORLD_WIDTH, 352, (ctx) => nightStreet(ctx, props));
  bake(scene, 'street-shadows', WORLD_WIDTH, 240, (ctx) =>
    streetShadows(ctx, props, (key) => scene.textures.get(key).getSourceImage() as HTMLCanvasElement)
  );
}

// Canvas has no vertex tint. Reuse a single recolorable copy per window type across the whole day.
const colors = new WeakMap<Phaser.Textures.Texture, number>();

export function tintImage(image: Phaser.GameObjects.Image, color: number): Phaser.GameObjects.Image {
  if (image.scene.renderer.type === Phaser.WEBGL) return image.setTint(color);

  const textures = image.scene.textures;
  const [source] = image.texture.key.split(':');
  const key = source === 'glow' ? 'glow:' + color : source + ':tinted';
  const canvas = textures.get(source).getSourceImage() as HTMLCanvasElement;
  const target = textures.exists(key)
    ? textures.get(key) as Phaser.Textures.CanvasTexture
    : textures.createCanvas(key, canvas.width, canvas.height)!;
  if (colors.get(target) !== color) {
    colorize(canvas, target, color);
    colors.set(target, color);
  }
  return image.texture === target ? image : image.setTexture(key);
}

function colorize(source: HTMLCanvasElement, target: Phaser.Textures.CanvasTexture, color: number): void {
  const pixels = source.getContext('2d')!.getImageData(0, 0, source.width, source.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= (color >> 16) / 255;
    data[i + 1] *= ((color >> 8) & 255) / 255;
    data[i + 2] *= (color & 255) / 255;
  }
  target.getContext().putImageData(pixels, 0, 0);
  target.refresh();
}
