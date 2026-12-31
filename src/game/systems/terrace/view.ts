import type Phaser from 'phaser';
import { cloud, cloudTones, type SkyTone } from '../../art/terrace/heavens.ts';
import { stairHead, roof, ROOF } from '../../art/terrace/roof.ts';
import { paintTrain, TRAIN } from '../../art/terrace/skyline.ts';
import { paintCity, paintHeaven, paintWindows, toneFor, TRAIN_Y, VIEW } from '../../art/terrace/view.ts';
import { Pix, render, type Sprite } from '../../art/pix.ts';
import { daylight } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { skyAt } from '../../weather.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { at, EDGE, PLAN } from './spots.ts';

type Image = Phaser.GameObjects.Image;

const DEPTH = { sky: 0.1, cloud: 0.2, city: 0.3, train: 0.4 } as const;
/** Minutes a painted sky lasts: at dawn and dusk it changes while one looks at it. */
const LASTS = { slow: 24, quick: 5 } as const;
const TRAIN_EVERY = 26;
const TRAIN_SPEED = 74;
const PLANE_EVERY = 47;

const quickHour = (minute: number): boolean => (minute > 320 && minute < 450) || (minute > 960 && minute < 1190);

/** The sky, the city under it, and what moves through both. Repainted a piece at a time as the light changes. */
export class CityView {
  /** Called when something worth looking up for goes by. */
  onPass: ((what: 'train' | 'plane') => void) | null = null;
  private readonly world: World;
  private readonly windows: Image;
  private readonly train: Image;
  private readonly trainLights: Image;
  /** The tanks again, over the lit train, which would otherwise shine through them. */
  private readonly tanks: Image;
  private readonly plane: Image;
  private readonly clouds: Image[];
  private jobs: (() => void)[] = [];
  private paintedAt = -1;
  private trainIn = 9;
  private planeIn = 21;
  private time = 0;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    this.canvas('terrace-sky');
    this.canvas('terrace-city');
    this.place('terrace-sky', DEPTH.sky);
    this.place('terrace-city', DEPTH.city);
    this.windows = this.place(this.lights(), DEPTH_GLOW);
    registerSprite(scene, 'terrace-train', { ...TRAIN, draw: p => paintTrain(p, false) });
    registerSprite(scene, 'terrace-train-lit', { ...TRAIN, draw: p => paintTrain(p, true) });
    registerSprite(scene, 'terrace-plane', { w: 7, h: 3, draw: (p) => { p.rect(0, 1, 6, 1, '#e8eef2'); p.dot(3, 0, '#e8eef2'); p.dot(3, 2, '#aebac4'); p.dot(6, 1, '#ffffff'); } });
    const off = at(-200, TRAIN_Y);
    this.train = scene.add.image(off.x, off.y, 'terrace-train').setOrigin(0).setDepth(DEPTH.train);
    this.trainLights = scene.add.image(off.x, off.y, 'terrace-train-lit').setOrigin(0).setDepth(DEPTH_GLOW);
    this.tanks = this.place('terrace-roof', DEPTH_GLOW + 0.01).setCrop(0, TRAIN_Y, VIEW.w, TRAIN.h);
    this.plane = scene.add.image(off.x, off.y, 'terrace-plane').setOrigin(0).setDepth(DEPTH.cloud + 0.01);
    this.clouds = [0, 1, 2].map(i => scene.add.image(at(i * 190 + 20, 0).x, at(0, 12 + (i * 17) % 40).y, 'terrace-sky').setOrigin(0).setDepth(DEPTH.cloud).setVisible(false));
    this.repaint();
    this.flush();
  }

  private canvas(key: string): void {
    const { textures } = this.world.scene;
    if (!textures.exists(key)) textures.createCanvas(key, VIEW.w, VIEW.h);
  }

  private place(key: string, depth: number): Image {
    return this.world.scene.add.image(EDGE.left, EDGE.top, key).setOrigin(0).setDepth(depth);
  }

  /** Lit windows, without those that our own things stand in front of. */
  private lights(): string {
    const near = render(roof);
    const [left, top] = [PLAN.stairs.x - stairHead.w / 2, PLAN.stairs.y - stairHead.h - 26];
    const covered = (x: number, y: number): boolean => near.data[(y * ROOF.w + x) * 4 + 3] > 0 || (x > left && x < left + stairHead.w && y > top);
    registerSprite(this.world.scene, 'terrace-windows', { ...VIEW, draw: p => paintWindows(p, covered) });
    return 'terrace-windows';
  }

  // --- Painting ---

  private repaint(): void {
    const { day, minuteOfDay } = this.world.state;
    const sky = skyAt(day, minuteOfDay);
    const tone = toneFor(minuteOfDay, sky);
    this.paintedAt = day * 1440 + minuteOfDay;
    this.jobs = [
      () => this.fill('terrace-sky', p => paintHeaven(p, minuteOfDay, sky, tone)),
      () => this.fill('terrace-city', p => paintCity(p, tone)),
      () => this.dressClouds(tone, Math.max(sky.clouds, sky.overcast * 0.9), daylight(minuteOfDay)),
    ];
  }

  private fill(key: string, draw: (p: Pix) => void): void {
    const pix = new Pix(VIEW.w, VIEW.h);
    draw(pix);
    const texture = this.world.scene.textures.get(key) as Phaser.Textures.CanvasTexture;
    texture.getContext().putImageData(new ImageData(pix.data, VIEW.w, VIEW.h), 0, 0);
    texture.refresh();
  }

  private dressClouds(tone: SkyTone, share: number, day: number): void {
    const { textures } = this.world.scene;
    const colors = cloudTones(tone, day);
    this.clouds.forEach((image, i) => {
      const key = 'terrace-cloud-' + i;
      const sprite: Sprite = cloud([104, 66, 84][i], [32, 20, 26][i], i + 4, colors);
      image.setTexture('terrace-sky').setVisible(share > i * 0.25 + 0.1);
      if (textures.exists(key)) textures.remove(key);
      registerSprite(this.world.scene, key, sprite);
      image.setTexture(key);
    });
  }

  private flush(): void {
    for (const job of this.jobs.splice(0)) job();
  }

  // --- Moving ---

  update(dt: number, wind: number): void {
    const { day, minuteOfDay } = this.world.state;
    const age = Math.abs(day * 1440 + minuteOfDay - this.paintedAt);
    if (this.jobs.length) this.jobs.shift()!();
    else if (age >= (quickHour(minuteOfDay) ? LASTS.quick : LASTS.slow)) this.repaint();
    if (age > 60) this.flush();
    this.time += dt;
    for (const [i, image] of this.clouds.entries()) {
      image.x += wind * (0.06 + i * 0.03) * dt;
      if (image.x > EDGE.right) image.x = EDGE.left - image.width;
      if (image.x < EDGE.left - image.width) image.x = EDGE.right;
    }
    this.runTrain(dt, minuteOfDay);
    this.flyPlane(dt);
  }

  private runTrain(dt: number, minute: number): void {
    this.trainIn -= dt;
    if (this.trainIn > 0) return;
    const running = minute > 330 && minute < 1410;
    const x = at(-TRAIN.w, 0).x + -this.trainIn * TRAIN_SPEED;
    if (!running || x > EDGE.right) {
      this.trainIn = TRAIN_EVERY * (0.7 + Math.random() * 0.7);
      return this.showTrain(EDGE.left - 400);
    }
    if (this.trainIn > -dt) {
      this.world.audio.cue('metro', { volume: 0.05 });
      this.onPass?.('train');
    }
    this.showTrain(x);
  }

  /** Only the part over the roofs, because the black beyond the stage has no rails. */
  private showTrain(x: number): void {
    const cut = Math.max(0, Math.round(EDGE.left - x));
    const shown = Math.min(TRAIN.w - cut, Math.round(EDGE.right - x));
    for (const image of [this.train, this.trainLights]) image.setPosition(Math.round(x), image.y).setCrop(cut, 0, Math.max(0, shown), TRAIN.h);
  }

  private flyPlane(dt: number): void {
    this.planeIn -= dt;
    const x = EDGE.left - this.planeIn * 15;
    if (this.planeIn < 0 && this.planeIn > -dt * 1.5) this.onPass?.('plane');
    if (x > EDGE.right - 8) this.planeIn = PLANE_EVERY * (0.7 + Math.random() * 0.6);
    this.plane.setVisible(this.planeIn < 0).setPosition(Math.round(x), at(0, 26).y + Math.round((x - EDGE.left) * -0.03));
    const dark = daylight(this.world.state.minuteOfDay) < 0.4;
    this.plane.setDepth(dark ? DEPTH_GLOW : DEPTH.cloud + 0.01).setAlpha(dark ? (this.time % 1.2 < 0.16 ? 1 : 0.15) : 1);
  }

  light(day: number): void {
    this.windows.setAlpha(Math.max(0, 1 - day * 1.6));
    this.trainLights.setAlpha(Math.max(0, 1 - day * 1.4));
    const grey = Math.round(255 * (0.55 + 0.45 * day));
    this.tanks.setVisible(day < 0.72).setTint(grey * 0x10101);
  }
}
