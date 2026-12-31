import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { bubble } from '../../art/landmarks/bubble.ts';
import type { Rect } from '../../map.ts';
import type { Street } from '../crowd/street.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, Spot, World } from '../world.ts';
import type { Group } from './cast.ts';
import type { Living, Surroundings } from './life.ts';
import { Troupe } from './troupe.ts';
import { View, type Setting } from './view.ts';

const HEAD = 26;
const LASTS = 2.8;

/** Everything that a stage consists of besides what is only true of one of them. */
export interface Plan { setting: Setting; groups: readonly Group[]; solid: readonly Rect[] }

/** A stage while he is on it: the picture, everybody in it, its walls, and what E does. */
export class Picture {
  readonly view: View;
  readonly troupe: Troupe;
  readonly air: Surroundings;
  /** Everything that nobody can walk through, on the picture. */
  readonly solid: readonly Rect[];
  private readonly lives: Living[];
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[];
  private readonly spots: Spot[] = [];
  private readonly bubbles: { image: Phaser.GameObjects.Image; age: number }[];

  constructor(readonly world: World, readonly street: Street, private readonly plan: Plan, light: number) {
    const { setting, groups } = plan;
    this.view = new View(world, setting);
    this.view.light(light);
    this.bubbles = this.speech();
    this.air = { street, view: this.view, origin: { x: setting.rect[0], y: setting.rect[1] }, chat: (words, at) => this.chat(words, at) };
    this.troupe = new Troupe(this.air, groups, setting.atlas);
    this.lives = [this.troupe];
    this.solid = this.obstacles();
    this.bodies = this.solid.map(([x, y, w, h]) => {
      const at = this.onMap({ x, y });
      return world.addWall([at.x, at.y, w, h]);
    });
  }

  /** Whatever else moves here. */
  join(...lives: Living[]): void {
    this.lives.push(...lives);
  }

  /** From a point on the picture to one on the map. */
  onMap({ x, y }: Point): Point {
    const [left, top] = this.plan.setting.rect;
    return { x: left + x, y: top + y };
  }

  private obstacles(): Rect[] {
    const { setting: { backdrop: { pieces, standing } }, solid } = this.plan;
    return [...solid, ...standing.flatMap(({ piece, x, y }) => (pieces[piece].solid ?? []).map(([dx, dy, w, h]): Rect => [x + dx, y + dy, w, h]))];
  }

  private speech(): Picture['bubbles'] {
    const { scene } = this.world;
    const { setting: { atlas }, groups } = this.plan;
    const key = atlas + '-talk';
    registerAtlas(scene, key, Object.fromEntries(groups.flatMap(({ calls = [] }) => calls.map(words => [words, bubble(words)]))), 512);
    return [0, 1, 2].map(() => ({ image: scene.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(DEPTH_GLOW + 1).setVisible(false), age: LASTS }));
  }

  private chat(words: string, { x, y }: Point): void {
    const free = this.bubbles.find(({ age }) => age >= LASTS);
    if (!free) return;
    free.age = 0;
    free.image.setFrame(words + ':0').setOrigin(0.5, 1).setPosition(Math.round(x), Math.round(y) - HEAD);
  }

  /** Something E works on, placed on the picture. */
  spot({ at, ...rest }: Spot): void {
    this.spots.push(this.world.addSpot({ ...rest, at: this.onMap(at) }));
  }

  /** The same, wherever he stands. */
  follow(id: string, prompt: () => string | null, use: () => void): void {
    this.spots.push(this.world.addSpot({ id, prompt, use, radius: 4, at: this.world.player }));
  }

  living<T extends Living>(Kind: new (...args: never[]) => T): T | undefined {
    return this.lives.find((life): life is T => life instanceof Kind);
  }

  update(dt: number): void {
    this.view.update(this.street.now);
    for (const life of this.lives) life.update(dt);
    for (const bubble of this.bubbles) {
      bubble.age += dt;
      bubble.image.setVisible(bubble.age < LASTS).setAlpha(Math.min(1, bubble.age / 0.14, Math.max(0, (LASTS - bubble.age) / 0.4)));
    }
  }

  destroy(): void {
    for (const life of this.lives) life.leave();
    for (const spot of this.spots) this.world.removeSpot(spot);
    for (const body of this.bodies) this.world.removeWall(body);
    for (const { image } of this.bubbles) image.destroy();
    this.view.destroy();
  }
}
