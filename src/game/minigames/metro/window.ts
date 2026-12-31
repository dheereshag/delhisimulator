import type Phaser from 'phaser';
import { skyTone, hex, horizonHaze, lighter, darker, paintSky } from '../../art/terrace/heavens.ts';
import { FAR, paintFar, paintFarLights } from '../../art/terrace/skyline.ts';
import { COACH, HALF, paintPerch, paintRoofs, ROOFS } from '../../art/trips/coach.ts';
import { Pix } from '../../art/pix.ts';
import { skyAt } from '../../weather.ts';
import { LIFE_ATLAS } from '../../systems/crowd/figure.ts';
import type { ActStage } from '../outing/stage.ts';
import type { Sight } from './talk.ts';

type Image = Phaser.GameObjects.Image;
/** Pixels a second at full speed. */
const PASS = { far: 9, near: 104 } as const;
const [TOP, SILL] = COACH.glass.map(y => y * HALF) as [number, number];

/** Delhi from eleven metres up, going the other way. */
export class Window {
  private readonly far: Image[];
  private readonly near: Image[];
  private readonly perch: Image;
  private readonly guest: Image;
  private readonly rain: Phaser.GameObjects.Graphics;
  private readonly wall: Phaser.GameObjects.Graphics;
  private readonly wet: number;
  private gone = 0;
  private sight: Sight | null = null;

  constructor(private readonly stage: ActStage, start: number) {
    const { scene, state: { day, minuteOfDay }, dark, w } = stage;
    const sky = skyAt(day, minuteOfDay);
    const tone = skyTone(minuteOfDay, sky);
    this.wet = sky.rain;
    this.gone = start;
    const heaven = new Pix(w, SILL - TOP + 8);
    paintSky(heaven, heaven.w, heaven.h, tone);
    scene.add.image(0, TOP - 4, stage.picture('metro-sky', heaven)).setOrigin(0).setDepth(0);
    const face = horizonHaze(tone, 0.3, 0.24);
    const city = new Pix(FAR.w, FAR.h);
    paintFar(city, { light: hex(lighter(face, 0.13)), face: hex(face), shade: hex(darker(face, 0.22)) });
    const windows = new Pix(FAR.w, FAR.h);
    paintFarLights(windows, city);
    const { day: roofs, lit } = paintRoofs();
    const grey = Math.round(255 * (1 - 0.62 * dark));
    const tint = (grey << 16) | (grey << 8) | Math.min(255, grey + Math.round(34 * dark));
    const layer = (key: string, y: number, scale: number, depth: number, alpha = 1): Image[] => [0, 1].map(() => scene.add.image(0, y, key).setOrigin(0, 1).setScale(scale).setDepth(depth).setAlpha(alpha));
    this.far = [...layer(stage.picture('metro-far', city), SILL - 6, 1, 1), ...layer(stage.picture('metro-far-lit', windows), SILL - 6, 1, 1.1, dark)];
    this.near = [...layer(stage.picture('metro-roofs', roofs), SILL + 2, HALF, 2).map(image => image.setTint(tint)), ...layer(stage.picture('metro-roofs-lit', lit), SILL + 2, HALF, 2.1, dark)];
    this.perch = scene.add.image(0, SILL + 2, stage.picture('metro-perch', paintPerch())).setOrigin(0.5, 1).setScale(HALF).setDepth(2.2).setTint(tint).setVisible(false);
    this.guest = scene.add.image(0, SILL - 50, LIFE_ATLAS).setOrigin(0.5, 1).setScale(HALF).setDepth(2.3).setTint(tint).setVisible(false);
    this.rain = scene.add.graphics().setDepth(3);
    this.wall = scene.add.graphics().setDepth(4);
  }

  /** Somebody on a roof, coming towards him. */
  show(sight: Sight): void {
    this.sight = sight;
    this.perch.setX(this.stage.w * 0.94).setVisible(true);
    this.guest.setVisible(true);
  }

  /** Where it is now, for whatever is said about it. */
  get at(): number {
    return this.perch.x;
  }

  update(dt: number, speed: number, tunnel: boolean): void {
    const { stage: { clock }, perch, guest, sight } = this;
    this.gone += speed * dt;
    this.roll(this.far, FAR.w, this.gone * PASS.far);
    this.roll(this.near, ROOFS.w * HALF, this.gone * PASS.near);
    if (sight) {
      perch.x -= speed * dt * PASS.near;
      guest.setPosition(Math.round(perch.x), SILL - 50).setFrame(`${sight.look}:${sight.frames[Math.floor(clock * 3.4) % sight.frames.length]}`);
      if (perch.x < -90) this.clear();
    }
    this.drops(speed);
    this.dive(speed, tunnel);
  }

  private clear(): void {
    this.sight = null;
    this.perch.setVisible(false);
    this.guest.setVisible(false);
  }

  private roll(images: Image[], wide: number, by: number): void {
    const from = -Math.round(by % wide);
    for (const [i, image] of images.entries()) image.setX(from + (i % 2) * wide);
  }

  private drops(speed: number): void {
    const { rain, stage: { w, clock } } = this;
    rain.clear();
    if (this.wet < 0.1) return;
    rain.lineStyle(1, 0xd8ecf8, 0.5);
    for (let i = 0; i < 46 * this.wet; i++) {
      const y = TOP + (i * 37 + clock * 260) % (SILL - TOP);
      const x = (i * 71 - clock * speed * 150 % w + w * 2) % w;
      rain.lineBetween(x, y, x + 3 + speed * 12, y - 9);
    }
  }

  private dive(speed: number, tunnel: boolean): void {
    const { wall, stage: { w } } = this;
    wall.clear();
    if (!tunnel) return;
    wall.fillStyle(0x14141c, 1).fillRect(0, TOP - 4, w, SILL - TOP + 8);
    wall.fillStyle(0x24242e, 1).fillRect(0, TOP + 46, w, 3).fillRect(0, TOP + 58, w, 2);
    const from = this.gone * 260 % 190;
    for (let x = -from; x < w; x += 190) wall.fillStyle(0xfff0c0, 0.9).fillRect(x, TOP + 20, 8 + speed * 26, 3).fillStyle(0xfff0c0, 0.12).fillRect(x - 14, TOP + 8, 40 + speed * 26, 28);
  }
}
