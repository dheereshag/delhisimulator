import type Phaser from 'phaser';
import type { Point } from '../world.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Air, Living } from './life.ts';
import { present } from './troupe.ts';
import { atlasOf } from './view.ts';

type Image = Phaser.GameObjects.Image;
const FRAMES = 3;
/** How far off it can still be heard. */
const CRACKLES = 90;

/** Winter evenings in Old Delhi: a fire in half a drum, and the quilts of the men who are looking after it. */
export class DrumFire implements Living {
  private readonly fire: Image;
  private readonly quilts: Image;
  private readonly glow: Image;
  private heard = false;

  constructor(private readonly air: Air, at: Point) {
    const { origin, place, street: { world: { scene } } } = air;
    const [x, y] = [origin.x + at.x, origin.y + at.y];
    const add = (frame: string, feet: number): Image => scene.add.image(x, feet, atlasOf(place), frame).setOrigin(0.5, 1).setDepth(feet);
    this.fire = add('drumFire:0', y);
    this.quilts = add('quilts:0', y - 12);
    this.glow = scene.add.image(x, y - 12, 'glow').setBlendMode('ADD').setDepth(DEPTH_GLOW + 0.4).setTint(0xff9a4a);
  }

  update(): void {
    const { place, view, street: { now, hour, sky, world: { state } } } = this.air;
    const lit = present(place, 'quilts', state.day, hour, sky.rain);
    for (const image of [this.fire, this.quilts, this.glow]) image.setVisible(lit);
    if (lit) {
      this.fire.setFrame('drumFire:' + Math.floor(now * 7) % FRAMES);
      this.glow.setAlpha((0.35 + Math.sin(now * 9) * 0.04 + Math.sin(now * 23) * 0.03) * (0.3 + view.darkness)).setScale(0.62);
    }
    this.crackle(lit);
  }

  /** Silenced only once, because other fires use the same sound. */
  private crackle(lit: boolean): void {
    const { player, audio } = this.air.street.world;
    const near = lit && Math.hypot(player.x - this.fire.x, player.y - this.fire.y) < CRACKLES;
    if (near || this.heard) audio.bed('bonfire', near ? 0.05 : 0);
    this.heard = near;
  }

  leave(): void {
    this.crackle(false);
    for (const image of [this.fire, this.quilts, this.glow]) image.destroy();
  }
}
