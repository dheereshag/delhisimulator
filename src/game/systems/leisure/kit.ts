import type Phaser from 'phaser';
import { signature } from '../../art/hero.ts';
import { sitter, type Sits } from '../../art/treats/little.ts';
import { figureOf } from '../../life/body.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';

export const pick = <T>(list: readonly T[], n: number): T => list[n % list.length];
export const quote = (words: string): string => `"${words}"`;
export const onFoot = ({ riding, pushing }: SimState): boolean => !riding && !pushing;

/** After work that wants E in a rhythm, one press too many should not start it again. */
export const BREATHER = 1.4;
/** Further than this from where he was, something has carried him off. */
const CARRIED = 4;

/** Lets time pass behind the curtain, and keeps his hands off everything until it opens again. */
export function curtain(world: World, change: (state: SimState) => SimState, then?: () => void): void {
  world.occupy(true);
  world.pass(change, () => {
    world.occupy(false);
    then?.();
  });
}

/** Seconds he stays where he is, for things that take a moment. */
export class Moment {
  private left = 0;
  private spent = 0;
  private then: (() => void) | null = null;
  private at: Point = { x: 0, y: 0 };
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  get busy(): boolean { return this.then !== null; }

  start(seconds: number, then: () => void): void {
    if (this.busy) return;
    const { x, y } = this.world.player;
    Object.assign(this, { left: seconds, spent: 0, then, at: { x, y } });
    this.world.occupy(true);
  }

  update(dt: number): void {
    if (!this.then) return;
    const { x, y } = this.world.player;
    if (Math.hypot(x - this.at.x, y - this.at.y) > CARRIED) return this.drop();
    this.spent += dt;
    if ((this.left -= dt) <= 0) this.end();
  }

  /** For somebody who has read it already. The press that began it does not count. */
  skip(): void {
    if (this.spent > 0.4) this.end();
  }

  private end(): void {
    const { then } = this;
    this.drop();
    then?.();
  }

  private drop(): void {
    this.then = null;
    this.world.occupy(false);
  }
}

/** Him sitting down, on the ground or on a bench. He is on his feet again as soon as he is somewhere else. */
export class Seat {
  private readonly world: World;
  private readonly image: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private at: Point | null = null;

  constructor(world: World) {
    this.world = world;
    this.image = world.scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false);
    this.shadow = world.scene.add.image(0, 0, 'shadow').setDepth(3).setDisplaySize(21, 7).setAlpha(0.7).setVisible(false);
  }

  get taken(): boolean { return this.at !== null; }

  sit({ x, y }: Point, way: Sits, covered = false): void {
    const { scene, player, state } = this.world;
    const figure = figureOf(state);
    const key = ['sitter', way, Number(covered), figure.outfit, signature(figure)].join('-');
    registerSprite(scene, key, sitter(figure, way, covered));
    this.world.teleport(x, y);
    this.at = { x: player.x, y: player.y };
    player.setVisible(false);
    this.image.setTexture(key).setOrigin(0.5, 1).setPosition(x, y).setDepth(y).setVisible(true);
    this.shadow.setPosition(x - 1, y - 2).setVisible(way !== 'bench');
  }

  update(): void {
    const { at, world: { player, state } } = this;
    if (at && (Math.hypot(player.x - at.x, player.y - at.y) > 2 || !onFoot(state))) this.rise();
  }

  /** Lifts him off the ground, on something that goes up and down. */
  lift(pixels: number): void {
    if (this.at) this.image.setY(this.at.y - pixels);
  }

  rise(): void {
    if (!this.at) return;
    this.at = null;
    this.image.setVisible(false);
    this.shadow.setVisible(false);
    this.world.player.setVisible(true);
  }
}
