import type Phaser from 'phaser';
import { backdrop, nightLights, passing, PEOPLE, people, streak, VIEW, type PlaceId } from '../../art/stall/backdrop.ts';
import { counterTop, fringe } from '../../art/stall/counter.ts';
import { registerSprite } from '../../textures.ts';
import type { Layout } from './layout.ts';

type Image = Phaser.GameObjects.Image;
interface Goer { image: Image; speed: number; walks: boolean }

/** Whatever changes from one rush to the next: the place, the lamp and the sky. */
export interface Setting {
  place: PlaceId;
  /** Tint of the street, and how dark it is, 0 to 1. */
  light: number;
  dark: number;
  rain: number;
  cloth: readonly [string, string];
}

/** Height of the feet and wheels above the edge of the counter, for both ways, and of the pavement behind them. */
const LANES = { left: 16, right: 2, path: 31 } as const;
const GONE = 150;
const WET = 0.15;
const STRIDE = 7;

/** Everything that is not chai: the road, the light, the awning and the planks. */
export class Street {
  private readonly goers: Goer[] = [];
  private readonly scene: Phaser.Scene;
  private readonly at: Layout;
  private readonly setting: Setting;
  private readonly rain: Phaser.GameObjects.Particles.ParticleEmitter | null;
  private clock = 0;
  private nextIn = 1;
  private walksIn = 0.3;

  constructor(scene: Phaser.Scene, at: Layout, setting: Setting) {
    this.scene = scene;
    this.at = at;
    this.setting = setting;
    this.build();
    for (const [name, sprite] of Object.entries({ ...passing, ...people, streak })) registerSprite(scene, 'rush-' + name, sprite);
    this.rain = setting.rain > WET ? this.pour(setting.rain) : null;
  }

  private build(): void {
    const { scene, at: { w, edge }, setting: { place, light, dark, cloth } } = this;
    const wide = (key: string, sprite: Parameters<typeof registerSprite>[2]): string => {
      registerSprite(scene, `rush-${key}-${w}`, sprite);
      return `rush-${key}-${w}`;
    };
    const top = edge + 6 - VIEW;
    if (top > 0) scene.add.graphics().fillStyle(0xe7d4bd).fillRect(0, 0, w, top + 1);
    scene.add.image(0, top, wide('back-' + place, backdrop(place, w))).setOrigin(0).setTint(light);
    if (dark > 0.05) scene.add.image(0, top, wide('lights-' + place, nightLights(place, w))).setOrigin(0).setAlpha(dark).setDepth(1);
    scene.add.image(0, edge, wide('counter', counterTop(w))).setOrigin(0).setDepth(6);
    scene.add.image(0, 0, wide('fringe-' + cloth[0], fringe(w, ...cloth))).setOrigin(0).setDepth(18);
  }

  /** Rain on the road, and none behind the counter. */
  private pour(rain: number): Phaser.GameObjects.Particles.ParticleEmitter {
    const { w, edge } = this.at;
    return this.scene.add.particles(0, 0, 'rush-streak', {
      x: { min: 0, max: w + 30 }, y: 12, speedY: 420, speedX: -40, lifespan: Math.round((edge - 16) / 420 * 1000),
      frequency: 24, quantity: Math.ceil(rain * w / 60), alpha: { min: 0.35, max: 0.8 },
    }).setDepth(3);
  }

  update(dt: number): void {
    this.clock += dt;
    this.nextIn -= dt;
    this.walksIn -= dt;
    if (this.nextIn <= 0) this.drive();
    if (this.walksIn <= 0) this.stroll();
    for (const { image, speed, walks } of this.goers) {
      if (!image.visible) continue;
      image.x += speed * dt;
      if (walks) image.setFrame(Math.floor(this.clock * STRIDE + image.y) % 4);
      if (image.x < -GONE || image.x > this.at.w + GONE) image.setVisible(false);
    }
  }

  private drive(): void {
    this.nextIn = 1.4 + Math.random() * 3;
    const kind = Math.random() < 0.18 ? 'bus' : Math.random() < 0.5 ? 'auto' : Math.random() < 0.6 ? 'rider' : 'courier';
    const left = Math.random() < 0.5;
    this.send(kind, left, kind === 'bus' || kind === 'auto' ? 85 : 120, left ? LANES.left : LANES.right, false);
  }

  private stroll(): void {
    const wet = this.rain !== null;
    this.walksIn = (wet ? 3 : 1.6) + Math.random() * 3.4;
    const seen = this.goers.filter(({ image }) => image.visible).map(({ image }) => image.texture.key);
    const others = PEOPLE.map(name => name + (wet ? '-wet' : '')).filter(name => !seen.includes('rush-' + name));
    if (others.length) this.send(others[Math.floor(Math.random() * others.length)], Math.random() < 0.5, wet ? 44 : 27, LANES.path, true);
  }

  private send(kind: string, left: boolean, pace: number, height: number, walks: boolean): void {
    const { at: { w, edge }, setting: { light } } = this;
    let goer = this.goers.find(({ image }) => !image.visible);
    if (!goer) this.goers.push(goer = { image: this.scene.add.image(0, 0, 'rush-auto').setOrigin(0.5, 1).setTint(light), speed: 0, walks });
    goer.walks = walks;
    goer.speed = (left ? -1 : 1) * pace * (0.8 + Math.random() * 0.4);
    goer.image.setTexture('rush-' + kind, 0).setFlipX(left).setPosition(left ? w + GONE - 20 : 20 - GONE, edge - height).setDepth(2 - height / 100).setVisible(true);
  }
}
