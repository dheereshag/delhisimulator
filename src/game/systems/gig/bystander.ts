import type Phaser from 'phaser';
import { castKey, castSprite, type CastId } from '../../art/gig/cast.ts';
import { moodFrame } from '../../art/gig.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';

const HEAD = 24;
const NOTICES = 150;
/** Pixels a second, and how close behind he stays, when he walks along. */
const STROLL = 130;
const BEHIND = 28;

/** Things some of them have with them. */
export const BELONGINGS: Record<string, string> = {
  raghavan: 'zaldi-set-telescope', colonel: 'zaldi-set-chess', savita: 'zaldi-set-chair', vikram: 'zaldi-set-beanbag', gopal: 'zaldi-set-clock',
};

export type Feeling = Parameters<typeof moodFrame>[0];

export interface Pose {
  /** Bubble over the head until he gets there. */
  mood?: Feeling;
  /** Texture of something they brought: a telescope, a chair, a grandfather clock. */
  set?: string;
  /** Still inside, or somewhere else. Only the bubble shows where to ask. */
  away?: boolean;
}

/** Frame of somebody at `from` who is looking at `to`. */
function facing(from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? 0 : 3;
  return dx < 0 ? 6 : 9;
}

/** One person waiting at one end of an order. Turns towards Aman and leaves when it is done. */
export class Bystander {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly world: World;
  private bubble: Phaser.GameObjects.Image | null = null;
  private mood: Feeling | null = null;
  private set: Phaser.GameObjects.Image | null = null;
  private leaving = 0;
  private clock = 0;

  constructor(world: World, face: CastId, { x, y }: Point, { mood, set, away }: Pose = {}) {
    this.world = world;
    this.sprite = world.scene.add.sprite(x, y, this.dress(face), 0).setOrigin(0.5, 1).setDepth(y).setVisible(!away);
    world.shadow(this.sprite, true);
    if (set) this.set = world.scene.add.image(x + 17, y - 1, set, 0).setOrigin(0.5, 1).setDepth(y - 1);
    if (mood) this.feel(mood);
  }

  private dress(face: CastId): string {
    registerSprite(this.world.scene, castKey(face), castSprite(face));
    return castKey(face);
  }

  /** Somebody else takes over the same spot: the guard steps aside, the customer comes down. */
  become(face: CastId, mood: Feeling): void {
    this.sprite.setTexture(this.dress(face), 0).setVisible(true);
    this.feel(mood);
  }

  feel(mood: Feeling | null): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.bubble?.destroy();
    this.bubble = mood && this.world.scene.add.image(this.sprite.x, 0, 'zaldi-mood', moodFrame(mood)).setOrigin(0.5, 1).setDepth(DEPTH_GLOW);
  }

  hop(times = 2): void {
    const { y } = this.sprite;
    this.world.scene.tweens.add({ targets: this.sprite, y: y - 5, duration: 110, yoyo: true, repeat: times - 1, ease: 'Quad.easeOut' });
  }

  /** Walks off and is gone. */
  leave(after = 0): void {
    if (this.leaving) return;
    this.feel(null);
    const { scene, player } = this.world;
    this.leaving = this.sprite.x < player.x ? -1 : 1;
    scene.tweens.add({ targets: this.sprite, x: this.sprite.x + this.leaving * 46, delay: after, duration: 1900, onStart: () => { this.clock = 0.001; } });
    scene.tweens.add({ targets: [this.sprite, this.set].filter(Boolean), alpha: 0, delay: after + 900, duration: 1000, onComplete: () => this.destroy() });
  }

  update(dt: number): void {
    if (!this.sprite.active) return;
    if (this.leaving) return this.walk(dt);
    this.clock += dt;
    if (this.bubble) this.bubble.setPosition(this.sprite.x + 9, this.sprite.y - HEAD + Math.round(Math.sin(this.clock * 3)));
    const { player } = this.world;
    const near = Math.hypot(player.x - this.sprite.x, player.y - this.sprite.y) < NOTICES;
    this.sprite.setFrame(near ? facing(this.sprite, player) : 0);
  }

  /** Walks along behind somebody. Called after `update`, which only makes him look. */
  follow(leader: Point, dt: number): void {
    const { sprite } = this;
    const [dx, dy] = [leader.x - sprite.x, leader.y - sprite.y];
    const far = Math.hypot(dx, dy);
    if (far <= BEHIND) return;
    const step = Math.min(far - BEHIND, STROLL * dt) / far;
    sprite.setPosition(sprite.x + dx * step, sprite.y + dy * step).setDepth(sprite.y).setFrame(facing(sprite, leader) + this.stride());
    this.set?.setPosition(sprite.x + 17, sprite.y - 1).setDepth(sprite.y - 1);
  }

  private walk(dt: number): void {
    if (!this.clock) return;
    this.clock += dt;
    this.sprite.setFrame((this.leaving < 0 ? 6 : 9) + this.stride());
  }

  private stride(): number {
    return 1 + Math.floor(this.clock * 6) % 2;
  }

  destroy(): void {
    this.feel(null);
    this.set?.destroy();
    this.sprite.destroy();
  }
}
