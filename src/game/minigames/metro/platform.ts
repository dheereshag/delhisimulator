import type Phaser from 'phaser';
import type { Neighbour } from '../../art/friends.ts';
import { HALF, paintPlatform, paintTrain, PLATFORM } from '../../art/trips/coach.ts';
import type { ActStage } from '../outing/stage.ts';

type Image = Phaser.GameObjects.Image;
const COMES = 2.1;
const OPENS = 2.7;
const LEAVES = 6.6;
const ALIGHT = ['clerk', 'salwar', 'student', 'uncle', 'coder'] as const;
const WAIT = ['sardar', 'hijab', 'schoolgirl', 'sareeGreen', 'visitor', 'jogger'] as const;

/** Uttam Nagar, or wherever he is going home from. The train is four minutes late, and then it is there. */
export class Platform {
  private readonly train: Image;
  private readonly me: Image;
  private readonly friend: Image | null;
  private readonly leaving: Image[];
  private readonly waiting: Image[];
  private readonly parts: Phaser.GameObjects.GameObject[] = [];
  private now = 0;
  private open = false;
  /** What he did at the doors, if anything. */
  manners: 'let' | 'squeezed' | null = null;

  constructor(private readonly stage: ActStage, name: string, crush: number, friend: Neighbour | '') {
    const { scene, w, h } = stage;
    const [half, tall] = [Math.ceil(w / HALF), Math.ceil(h / HALF)];
    const wide = half + 60;
    const add = <T extends Phaser.GameObjects.GameObject>(object: T): T => (this.parts.push(object), object);
    stage.picture('metro-train-open', paintTrain(wide, true));
    this.train = add(scene.add.image(w * 2, (PLATFORM.edge + 2) * HALF, stage.picture('metro-train', paintTrain(wide, false))).setOrigin(0.5, 1).setScale(HALF).setDepth(40));
    add(scene.add.image(0, 0, stage.picture('metro-platform', paintPlatform(half, tall, name))).setOrigin(0).setScale(HALF).setDepth(41));
    this.me = add(stage.me(w / 2 - 70, PLATFORM.feet * HALF + 8, 50, 3).setScale(HALF));
    this.friend = friend ? add(stage.friend(friend, w / 2 - 34, PLATFORM.feet * HALF + 4, 49, 6).setScale(HALF)) : null;
    this.waiting = WAIT.slice(0, 1 + Math.round(crush * 5)).map((look, i) => add(stage.person(look, w / 2 + [74, -118, 116, -164, 160, 34][i], PLATFORM.feet * HALF - (i % 2) * 8, 48 + i / 10, 3).setScale(HALF)));
    this.leaving = ALIGHT.slice(0, 2 + Math.round(crush * 3)).map((look, i) => add(stage.person(look, w / 2 - 8 + (i % 2) * 16, PLATFORM.edge * HALF + 6, 45 + i / 10, 0).setScale(HALF).setVisible(false)));
  }

  /** At the open doors: stands aside, or does not. */
  choose(manners: 'let' | 'squeezed'): boolean {
    if (this.now < OPENS || this.manners || this.now > LEAVES - 1) return false;
    this.manners = manners;
    return true;
  }

  get ready(): boolean {
    return this.now >= OPENS && !this.manners && this.now < LEAVES - 1;
  }

  /** True when it is time to be inside. */
  update(dt: number): boolean {
    const { stage, train } = this;
    const before = this.now;
    this.now += dt;
    if (before === 0) stage.audio.cue('metro', { volume: 0.14 });
    const left = Math.max(0, 1 - this.now / COMES);
    train.setX(Math.round(stage.w / 2 + left * left * (stage.w + 480)));
    if (!this.open && this.now > OPENS) {
      this.open = true;
      stage.audio.cue('metro-chime', { volume: 0.09 });
      train.setTexture('outing-metro-train-open');
    }
    if (this.open) this.crowd(dt);
    return this.now > LEAVES;
  }

  private crowd(dt: number): void {
    const { stage, now } = this;
    const step = (image: Image, x: number, y: number, pace: number): void => {
      const [dx, dy] = [x - image.x, y - image.y];
      const far = Math.hypot(dx, dy);
      const move = Math.min(far, pace * dt);
      if (far > 1) image.setPosition(image.x + dx / far * move, image.y + dy / far * move);
      const dir = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 2 : 3 : dy < 0 ? 1 : 0;
      const frame = far > 1 ? dir * 3 + 1 + Math.floor(stage.clock * 8) % 2 : 3;
      image.setFrame(image.name ? `${image.name}:${frame}` : frame);
    };
    for (const [i, image] of this.leaving.entries()) {
      if (now < OPENS + 0.25 + i * 0.32) continue;
      image.setVisible(true);
      step(image, stage.w / 2 + (i % 2 ? 1 : -1) * (stage.w / 2 + 60), PLATFORM.feet * HALF + 12 + i * 3, 105);
    }
    const goes = this.manners === 'squeezed' ? OPENS + 0.3 : LEAVES - 1.5;
    if (now > goes) this.enter(this.me, step);
    if (this.friend && now > goes + 0.3) this.enter(this.friend, step);
    for (const [i, image] of this.waiting.entries()) if (now > LEAVES - 1.7 + i * 0.12) this.enter(image, step);
  }

  private enter(image: Image, step: (image: Image, x: number, y: number, pace: number) => void): void {
    step(image, this.stage.w / 2, PLATFORM.edge * HALF + 2, 135);
    if (Math.abs(image.x - this.stage.w / 2) < 4 && image.y < PLATFORM.edge * HALF + 8) image.setVisible(false);
  }

  destroy(): void {
    for (const part of this.parts) part.destroy();
  }
}
