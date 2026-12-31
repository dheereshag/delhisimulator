import type Phaser from 'phaser';
import { cloud, cloudTones, darker, hex, horizonHaze, lighter, paintSky, skyTone, sunDisc, wisp, type SkyTone } from '../../art/terrace/heavens.ts';
import { COLONY, FAR, paintColony, paintColonyLights, paintFar, paintFarLights, paintSprawl, SPRAWL, type Tones } from '../../art/terrace/skyline.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { mixColor } from '../../light.ts';
import { daylight } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { skyAt, type Sky } from '../../weather.ts';
import { speck, SPECK_LOOKS } from './art.ts';
import { SKY } from './flight.ts';

type Image = Phaser.GameObjects.Image;

/** How far each layer moves for a pixel of the camera. */
const DEPTHS = { sky: 0.12, wisp: 0.16, far: 0.2, cloud: 0.28, colony: 0.36 } as const;
/** Bottom edges above the bottom of the screen, when the camera is down at the roofs. */
const FEET = { far: 108, colony: 76 } as const;
const FAR_KITES = 46;

interface Drifter { image: Image; speed: number; span: number }
interface FarKite { image: Image; x: number; y: number; phase: number; reach: number; layer: number }

const blend = (from: string, to: string, share: number): string => hex(mixColor(parseInt(from.slice(1), 16), parseInt(to.slice(1), 16), share));

/** The same scatter every time. */
const scatter = (i: number, salt: number): number => Math.abs(Math.sin(i * 91.7 + salt * 47.3) * 9173.31) % 1;

const tones = (tone: SkyTone, share: number, dark: number): Tones => {
  const face = horizonHaze(tone, share, dark);
  return { light: hex(lighter(face, 0.13)), face: hex(face), shade: hex(darker(face, 0.22)) };
};

/** Colour that daylight-painted things take on at this hour. */
export function lamplight(minuteOfDay: number): number {
  const day = daylight(minuteOfDay);
  const low = Math.max(0, 1 - Math.abs(minuteOfDay - 1055) / 90, 1 - Math.abs(minuteOfDay - 385) / 70);
  return mixColor(mixColor(0x6a70a8, 0xffffff, day), 0xffb98a, low * 0.55);
}

/** Everything behind the fight: sky, sun, clouds, the city and other people’s kites. Rebuilt when the window changes. */
export class Backdrop {
  private readonly scene: Phaser.Scene;
  private readonly minute: number;
  private readonly weather: Sky;
  private readonly tone: SkyTone;
  private images: Image[] = [];
  private clouds: Drifter[] = [];
  private kites: FarKite[] = [];
  private time = 0;

  constructor(scene: Phaser.Scene, day: number, minuteOfDay: number) {
    this.scene = scene;
    this.minute = minuteOfDay;
    this.weather = skyAt(day, minuteOfDay);
    this.tone = skyTone(minuteOfDay, this.weather);
    this.build();
  }

  build(): void {
    for (const image of this.images) image.destroy();
    this.images = [];
    this.clouds = [];
    this.sky();
    this.wisps();
    this.city();
    this.heaps();
    this.others();
  }

  /** How much of a layer can come into view. */
  private span(layer: number): { w: number; h: number; drop: number } {
    const { width, height } = this.scene.scale;
    const drop = Math.max(0, SKY.h - height) * layer;
    return { w: Math.ceil(width + Math.max(0, SKY.w - width) * layer), h: Math.ceil(height + drop), drop };
  }

  /** Pictures painted for this hour replace the ones from the last game. */
  private paint(key: string, sprite: Sprite): string {
    const { textures } = this.scene;
    if (textures.exists(key)) textures.remove(key);
    registerSprite(this.scene, key, sprite);
    return key;
  }

  private place(key: string, x: number, y: number, layer: number, depth: number): Image {
    const image = this.scene.add.image(Math.round(x), Math.round(y), key).setOrigin(0).setScrollFactor(layer).setDepth(depth);
    this.images.push(image);
    return image;
  }

  private sky(): void {
    const { w, h } = this.span(DEPTHS.sky);
    const height = Math.sin(Math.max(0, Math.min(1, (this.minute - 370) / 700)) * Math.PI);
    const x = Math.round(w * (0.2 + 0.6 * Math.max(0, Math.min(1, (this.minute - 370) / 700))));
    const y = Math.round(h * (0.7 - 0.62 * height));
    const up = this.minute > 372 && this.minute < 1078;
    const power = up ? this.weather.sun * (0.35 + 0.65 * (1 - height)) : 0;
    const sun = { x, y, reach: 90 + 130 * (1 - height), color: mixColor(0xfff2c0, 0xffb050, 1 - height), power };
    this.place(this.paint('kite-sky', { w, h, draw: p => paintSky(p, w, h, this.tone, power > 0.05 ? sun : undefined) }), 0, 0, DEPTHS.sky, 0);
    if (!up || this.weather.overcast > 0.6) return;
    registerSprite(this.scene, 'kite-sun', sunDisc);
    this.place('kite-sun', x - 17, y - 17, DEPTHS.sky, 1).setTint(mixColor(0xfffbe8, 0xffdc8a, (1 - height) ** 2));
  }

  private wisps(): void {
    const { w, h } = this.span(DEPTHS.wisp);
    const colors = cloudTones(this.tone, daylight(this.minute));
    for (let i = 0; i < 5; i++) {
      const key = this.paint('kite-wisp-' + i, wisp(110 + i * 22, i, colors));
      this.clouds.push({ image: this.place(key, (i * 0.31 % 1) * w, h * (0.06 + i * 0.1), DEPTHS.wisp, 2), speed: 0.05, span: w });
    }
  }

  private city(): void {
    const night = daylight(this.minute) < 0.55;
    const far = this.row(FAR.w, FAR.h, p => paintFar(p, tones(this.tone, 0.25, 0.18)), night ? paintFarLights : null);
    this.tile('kite-far', far, DEPTHS.far, FEET.far, 3);
    const roofs = tones(this.tone, 0.5, 0.42);
    const sprawl: Sprite = { ...SPRAWL, draw: p => paintSprawl(p, tones(this.tone, 0.28, 0.22), roofs, blend) };
    this.tile('kite-sprawl', sprawl, DEPTHS.far, FEET.far - SPRAWL.h + 1, 3);
    const colony = this.row(COLONY.w, COLONY.h, p => paintColony(p, roofs, tones(this.tone, 0.35, 0.3)), night ? paintColonyLights : null);
    this.tile('kite-colony', colony, DEPTHS.colony, FEET.colony, 5);
  }

  private row(w: number, h: number, draw: (p: Pix) => void, lights: ((p: Pix, row: Pix) => void) | null): Sprite {
    return { w, h, draw: (p) => { draw(p); lights?.(p, p); } };
  }

  private tile(key: string, sprite: Sprite, layer: number, feet: number, depth: number): void {
    const { w, h } = this.span(layer);
    this.paint(key, sprite);
    for (let x = 0; x < w; x += sprite.w) this.place(key, x, h - feet - sprite.h + 22, layer, depth);
  }

  private heaps(): void {
    const { w, h } = this.span(DEPTHS.cloud);
    const colors = cloudTones(this.tone, daylight(this.minute));
    const count = Math.round(3 + 6 * Math.max(this.weather.clouds, this.weather.overcast));
    for (let i = 0; i < count; i++) {
      const size = [132, 84, 108, 58, 96, 44, 120, 70, 90][i];
      const key = this.paint('kite-cloud-' + i, cloud(size, Math.round(size * 0.36), i + 3, colors));
      const y = h * (0.04 + ((i * 0.37) % 1) * 0.6);
      this.clouds.push({ image: this.place(key, ((i * 0.29 + 0.07) % 1) * w, y, DEPTHS.cloud, 4), speed: 0.1 + (i % 3) * 0.05, span: w });
    }
  }

  private others(): void {
    registerSprite(this.scene, 'kite-speck', speck);
    this.kites = Array.from({ length: FAR_KITES }, (_, i) => {
      const near = i % 5 === 0;
      const layer = near ? 0.5 : 0.24 + (i % 4) * 0.04;
      const { w, h } = this.span(layer);
      const image = this.place('kite-speck', 0, 0, layer, near ? 6 : 3.5);
      image.setFrame(Math.floor(scatter(i, 1) * SPECK_LOOKS) + (near ? 0 : SPECK_LOOKS)).setAlpha(near ? 1 : 0.85);
      return { image, x: scatter(i, 2) * w, y: h * (0.06 + scatter(i, 3) * 0.64), phase: i * 1.7, reach: near ? 16 : 7, layer };
    });
  }

  update(dt: number, wind: number): void {
    this.time += dt;
    for (const { image, speed, span } of this.clouds) {
      image.x += wind * speed * dt;
      if (image.x > span + 10) image.x = -image.width;
      else if (image.x < -image.width - 10) image.x = span;
    }
    for (const { image, x, y, phase, reach } of this.kites) {
      const t = this.time * 0.7 + phase;
      image.setPosition(Math.round(x + Math.sin(t) * reach + Math.sin(t * 2.7) * reach * 0.4), Math.round(y + Math.cos(t * 1.3) * reach * 0.6));
    }
  }
}

