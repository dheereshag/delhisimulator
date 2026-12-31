import type Phaser from 'phaser';
import { CAT, catSprite, COATS, type CatPose } from '../../art/cats.ts';
import type { CatId } from '../../life/cats.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, World } from '../world.ts';

/** Seconds a frame of each pose is held. */
const BEAT: Record<CatPose, number> = {
  walk: 0.11, run: 0.075, sit: 0.9, blink: 1, wash: 0.2, stretch: 0.7, loaf: 1.1, sleep: 1.3, arch: 1, eat: 0.22, crouch: 0.3, leap: 1, paw: 0.28, rub: 0.3,
};
const PACE = { walk: 24, run: 92 } as const;
/** Rows below its feet in the picture, and pixels up for a second of a jump. */
const FOOT = 17 / 20;
const HOP = 0.42;

/** One cat as a picture that can walk, run, jump on things, and hold still in thirteen ways. */
export class Cat implements Point {
  readonly image: Phaser.GameObjects.Image;
  x = 0;
  y = 0;
  lift = 0;
  under = false;
  pose: CatPose = 'sit';
  private clock = Math.random() * 5;
  private goal: (Point & { lift: number; run: boolean; then?: () => void }) | null = null;
  private hop: { from: Point & { lift: number }; t: number } | null = null;
  private readonly shadow: Phaser.GameObjects.Image;
  private left = false;

  constructor(readonly id: CatId, { scene }: World) {
    registerSprite(scene, 'cat-' + id, catSprite(COATS[id]));
    this.image = scene.add.image(0, 0, 'cat-' + id, 0).setOrigin(0.5, FOOT).setVisible(false);
    this.shadow = scene.add.image(0, 0, 'shadow').setDepth(3).setDisplaySize(17, 6).setAlpha(0.6).setVisible(false);
  }

  get moving(): boolean { return this.goal !== null; }

  put({ x, y, lift = 0, under = false }: Point & { lift?: number; under?: boolean }, pose: CatPose = 'sit'): this {
    Object.assign(this, { x, y, lift, under, pose, goal: null, hop: null });
    return this;
  }

  hold(pose: CatPose): void {
    if (this.pose !== pose) this.clock = 0;
    this.pose = pose;
  }

  look(at: Point): void { this.left = at.x < this.x; }

  /** Walks there, and jumps for the last bit when it is higher up than here. */
  go({ x, y }: Point, { run = false, lift = 0, then }: { run?: boolean; lift?: number; then?: () => void } = {}): void {
    this.under = false;
    this.goal = { x, y, lift, run, then };
  }

  stop(): void { this.goal = null; }

  show(visible: boolean): void {
    if (this.image.visible === visible) return;
    this.image.setVisible(visible);
    this.shadow.setVisible(visible);
  }

  update(dt: number): void {
    this.clock += dt;
    if (this.hop) this.fly(dt);
    else if (this.goal) this.step(dt, this.goal);
    this.draw();
  }

  private step(dt: number, goal: NonNullable<Cat['goal']>): void {
    const [dx, dy] = [goal.x - this.x, goal.y - this.y];
    const far = Math.hypot(dx, dy);
    if (far > 1) this.left = Math.abs(dx) > 1 ? dx < 0 : this.left;
    if (this.lift !== goal.lift && (this.lift > 0 || far < 18)) return this.leap();
    if (far < 1) return this.arrive(goal);
    const step = Math.min(far, PACE[goal.run ? 'run' : 'walk'] * dt);
    this.x += dx / far * step;
    this.y += dy / far * step;
    this.hold(goal.run ? 'run' : 'walk');
  }

  private leap(): void {
    this.hop = { from: { x: this.x, y: this.y, lift: this.lift }, t: 0 };
    this.hold('leap');
  }

  /** Up onto something at the goal, or down off it towards the goal. */
  private fly(dt: number): void {
    const { hop, goal } = this;
    if (!hop || !goal) return void (this.hop = null);
    hop.t = Math.min(1, hop.t + dt / HOP);
    const { from, t } = hop;
    const down = goal.lift < from.lift;
    const far = Math.hypot(goal.x - from.x, goal.y - from.y) || 1;
    const share = down ? Math.min(1, 14 / far) : 1;
    this.x = from.x + (goal.x - from.x) * share * t;
    this.y = from.y + (goal.y - from.y) * share * t;
    this.lift = from.lift + (goal.lift - from.lift) * t + 9 * Math.sin(t * Math.PI);
    if (t < 1) return;
    this.hop = null;
    this.lift = goal.lift;
  }

  private arrive({ then }: NonNullable<Cat['goal']>): void {
    this.goal = null;
    this.hold('sit');
    then?.();
  }

  private draw(): void {
    const { image, shadow, pose } = this;
    if (!image.visible) return;
    const [from, count] = CAT[pose];
    const frame = from + Math.floor(this.clock / BEAT[pose]) % count;
    if (Number(image.frame.name) !== frame) image.setFrame(frame);
    image.setFlipX(this.left).setPosition(Math.round(this.x), Math.round(this.y - this.lift)).setDepth(this.y + (this.lift > 0 ? 1.5 : this.under ? -6 : 0));
    shadow.setPosition(Math.round(this.x) - 1, Math.round(this.y) - 1).setVisible(this.lift < 4 && !this.under);
  }

  destroy(): void {
    this.image.destroy();
    this.shadow.destroy();
  }
}
