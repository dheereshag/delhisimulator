import { inCar } from '../../life/garage.ts';
import { skyAt } from '../../weather.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';

const DROPS = 44;
const REACH = 150;
/** Radians to either side of straight up, and how often it goes there and back. */
const SWEEP = 1.25;
const PER_SECOND = 0.55;
/** The older Sparrow has a wiper that has opinions. */
const STUBBORN = 0.3;

interface Drop { image: Phaser.GameObjects.Image; angle: number; away: number }

/** Rain on a windscreen, and the arm that keeps losing to it. */
export class Glass {
  private drops: Drop[] = [];
  private arm: Phaser.GameObjects.Image | null = null;
  private clock = 0;
  private before = 0;

  constructor(private readonly world: World) {}

  update(dt: number): void {
    const { state } = this.world;
    const rain = state.riding && inCar(state) ? skyAt(state.day, state.minuteOfDay).rain : 0;
    if (rain < 0.1) return this.dry();
    if (!this.arm) this.wet();
    this.clock += dt;
    const angle = Math.sin(this.clock * Math.PI * 2 * PER_SECOND) * SWEEP;
    this.place(this.arm!, angle, REACH * 0.55);
    this.arm!.setRotation(angle);
    for (const drop of this.drops) this.fall(drop, angle, rain, dt);
    if (Math.sign(angle) !== Math.sign(this.before) && this.clock > 1) this.world.audio.cue('whoosh', { volume: 0.012, rate: 0.7 });
    this.before = angle;
  }

  private wet(): void {
    const { scene } = this.world;
    const add = (alpha: number): Phaser.GameObjects.Image => scene.add.image(0, 0, 'speck').setScrollFactor(0).setDepth(DEPTH_AIR + 5).setAlpha(alpha);
    this.arm = add(0.28).setDisplaySize(2, REACH).setTint(0x1d191b);
    this.drops = Array.from({ length: DROPS }, () => ({ image: add(0).setDisplaySize(2, 3).setTint(0xd8ecf4), angle: 0, away: 0 }));
  }

  /** Measured from the middle of the lower edge of the screen. */
  private place(image: Phaser.GameObjects.Image, angle: number, away: number): void {
    const { width, height, zoom } = this.world.scene.cameras.main;
    image.setPosition(width / 2 + Math.sin(angle) * away * 1.35, height / 2 + height / zoom / 2 - Math.cos(angle) * away);
  }

  private fall(drop: Drop, arm: number, rain: number, dt: number): void {
    const { image } = drop;
    if (image.alpha > 0 && Math.abs(drop.angle - arm) < 0.09 && Math.random() > STUBBORN) image.setAlpha(0);
    if (image.alpha > 0 || Math.random() > rain * dt * 5) return;
    drop.angle = (Math.random() * 2 - 1) * 1.45;
    drop.away = 14 + Math.random() * REACH;
    this.place(image, drop.angle, drop.away);
    image.setAlpha(0.35 + Math.random() * 0.3);
  }

  private dry(): void {
    this.arm?.destroy();
    for (const { image } of this.drops) image.destroy();
    this.arm = null;
    this.drops = [];
  }
}
