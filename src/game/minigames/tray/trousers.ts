import type Phaser from 'phaser';
import { shorts, trousers } from '../../art/airport/security.ts';
import { registerSprite } from '../../textures.ts';

const SLIP = 0.15;
const LIES = 1.5;
const FALL = 27;

/** Without the belt they have plans of their own. */
export class Trousers {
  private readonly him: Phaser.GameObjects.Image;
  private readonly under: Phaser.GameObjects.Image;
  private readonly cloth: Phaser.GameObjects.Image;
  private loose = false;
  private slip = 0;
  private down = 0;
  falls = 0;

  constructor(scene: Phaser.Scene, outfit: string, private readonly x: number, private readonly y: number) {
    registerSprite(scene, 'tray-shorts', shorts);
    registerSprite(scene, 'tray-trousers', trousers);
    this.him = scene.add.image(x, y, `aman-${outfit}`, 3).setOrigin(0.5, 1).setScale(3).setDepth(20);
    this.under = scene.add.image(x, y - 31, 'tray-shorts').setOrigin(0.5, 0).setDepth(21).setVisible(false);
    this.cloth = scene.add.image(x, y - 31, 'tray-trousers').setOrigin(0.5, 0).setDepth(22).setVisible(false);
  }

  free(): void { this.loose = true; }
  fasten(): void {
    this.loose = false;
    this.slip = 0;
  }
  get level(): number { return this.loose ? 1 - this.slip : 1; }
  get isLoose(): boolean { return this.loose; }
  get embarrassed(): boolean { return this.down > 0; }

  /** One hand for his dignity. */
  hitch(): boolean {
    if (!this.loose || this.down > 0) return false;
    this.slip = 0;
    return true;
  }

  /** True at the moment at which they reach the floor. */
  update(dt: number, hurry: number): boolean {
    this.draw();
    if (this.down > 0) {
      this.down -= dt;
      if (this.down <= 0) this.slip = 0;
      return false;
    }
    if (!this.loose) return false;
    this.slip += dt * SLIP * hurry;
    if (this.slip < 1) return false;
    this.falls++;
    this.down = LIES;
    return true;
  }

  private draw(): void {
    const drop = this.down > 0 ? FALL : this.loose ? this.slip * 11 : 0;
    this.under.setVisible(drop > 1);
    this.cloth.setVisible(drop > 1).setY(this.y - 31 + Math.min(drop, 20)).setCrop(0, 0, 36, 27 - Math.min(20, drop) * 0.35);
    this.him.setX(this.x + (this.down > 0 ? Math.sin(this.down * 40) : 0));
  }
}
