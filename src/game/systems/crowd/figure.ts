import type Phaser from 'phaser';
import type { Carry } from '../../city/acts.ts';

export const LIFE_ATLAS = 'street-life';

export interface Stance {
  /** Name of the picture and its frame, such as `uncle:3`. */
  frame: string;
  x: number;
  y: number;
  flip?: boolean;
  lift?: number;
  /** Drawing order, when it is not simply where the feet are. */
  depth?: number;
  /** Width of the shadow, or 0 for none. */
  shade?: number;
  alpha?: number;
  carry?: Carry | null;
}

/** One person or animal: a picture, its shadow, and whatever it is carrying. Reused, never destroyed. */
export class Figure {
  readonly body: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private hand: Phaser.GameObjects.Image | null = null;

  constructor(scene: Phaser.Scene) {
    this.body = scene.add.image(0, 0, LIFE_ATLAS).setOrigin(0.5, 1).setVisible(false);
    this.shadow = scene.add.image(0, 0, 'shadow').setDepth(3).setVisible(false);
  }

  show({ frame, x, y, flip = false, lift = 0, depth = y, shade = 17, alpha = 1, carry = null }: Stance): void {
    const { body, shadow } = this;
    if (body.frame.name !== frame) body.setFrame(frame).setOrigin(0.5, 1);
    body.setPosition(x, y - lift).setFlipX(flip).setAlpha(alpha).setAngle(0).setVisible(true);
    if (body.depth !== depth) body.setDepth(depth);
    shadow.setVisible(shade > 0);
    if (shade > 0) shadow.setPosition(x - 1, y - 1).setDisplaySize(shade, Math.min(11, shade * 0.25 + 2.5)).setAlpha(0.7 * alpha * Math.max(0.35, 1 - lift / 60));
    this.hold(carry, x, y - lift, depth, alpha);
  }

  private hold(carry: Carry | null, x: number, y: number, depth: number, alpha: number): void {
    if (!carry) {
      this.hand?.setVisible(false);
      return;
    }
    this.hand ??= this.body.scene.add.image(0, 0, LIFE_ATLAS).setOrigin(0.5, 1);
    if (this.hand.frame.name !== carry.frame) this.hand.setFrame(carry.frame).setOrigin(0.5, 1);
    this.hand.setPosition(x + carry.dx, y + carry.dy).setDepth(depth + (carry.behind ? -0.01 : 0.01)).setAlpha(alpha).setVisible(true);
  }

  hide(): void {
    this.body.setVisible(false);
    this.shadow.setVisible(false);
    this.hand?.setVisible(false);
  }
}

/** Figures that nobody is using. */
export class Wardrobe {
  private readonly scene: Phaser.Scene;
  private readonly idle: Figure[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  take(count: number): Figure[] {
    return Array.from({ length: count }, () => this.idle.pop() ?? new Figure(this.scene));
  }

  give(figures: Figure[]): void {
    for (const figure of figures.splice(0)) {
      figure.hide();
      this.idle.push(figure);
    }
  }
}
