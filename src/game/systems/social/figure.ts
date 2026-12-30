import type Phaser from 'phaser';
import { friendKey, friends, type Neighbour } from '../../art/friends.ts';
import { isZebra, NODES, route } from '../../city/paths.ts';
import { wayOut } from '../../city/ground.ts';
import { registerSprite } from '../../textures.ts';
import type { FacingDir } from '../../types.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { inHisWay } from '../bystanders.ts';
import type { Point, World } from '../world.ts';
import { Trail } from './trail.ts';

const PACE = 46;
const HURRY = 82;
const ARRIVED = 2;
const LOOKS_UP = 74;
/** Closer than this they step aside, so that neither of them stands in front of the other. */
const ELBOW_ROOM = { x: 14, y: 25 } as const;
const LEAP = 24;
/** How far behind him somebody walks who is with him. */
const ELBOW = 24;
/** Traffic this near a crossing is worth waiting for, but not for ever. */
const TRAFFIC = 105;
const CREEPING = 14;
const PATIENCE = 8;
const FADE = 2.4;

interface Leg extends Point { zebra: boolean }

/** From one place to another along the footpaths, or straight across when no path is near. */
export function legsBetween(from: Point, to: Point): Leg[] {
  const [a, b] = [wayOut(from), wayOut(to)];
  const nodes = a && b ? route(a, b) : [];
  return [...nodes.map((id, i) => ({ ...NODES[id], zebra: i > 0 && isZebra(nodes[i - 1], id) })), { x: to.x, y: to.y, zebra: false }];
}

/** One friend on the street: stands about, walks somewhere, or comes along. */
export class Figure implements Point {
  readonly sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  /** Set while they are walking with him. */
  company: Trail | null = null;
  private readonly world: World;
  private way: Leg[] = [];
  private then: (() => void) | null = null;
  private facing: FacingDir = 'down';
  private walked = 0;
  private waited = 0;
  private leaving = 0;
  private readonly aside: Point = { x: 0, y: 0 };

  constructor(world: World, id: Neighbour, { x, y }: Point) {
    this.world = world;
    [this.x, this.y] = [x, y];
    const key = friendKey(id);
    registerSprite(world.scene, key, friends[key]);
    this.sprite = world.scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y).setAlpha(0);
    world.shadow(this.sprite, true);
    world.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 500 });
  }

  get walking(): boolean { return this.way.length > 0; }
  /** Where the walk ends, or where they stand. */
  get bound(): Point { return this.way.at(-1) ?? this; }
  get gone(): boolean { return this.leaving >= FADE; }

  go(to: Point, then: (() => void) | null = null): void {
    this.leaving = 0;
    this.sprite.setAlpha(1);
    this.way = legsBetween(this, to);
    this.then = then;
  }

  /** Sets off and is out of sight before getting there. */
  leave(towards: Point): void {
    if (this.leaving) return;
    this.go(towards);
    this.leaving = 0.001;
  }

  /** Nobody waits for somebody who is still three streets away: skips the corners that he cannot see. */
  hasten(unseen: (at: Point) => boolean): void {
    if (!unseen(this)) return;
    while (this.way.length > 1 && unseen(this.way[0])) ({ x: this.x, y: this.y } = this.way.shift()!);
  }

  /** Is simply there, because nobody was looking. */
  put({ x, y }: Point): void {
    [this.x, this.y, this.way, this.leaving] = [x, y, [], 0];
    this.sprite.setAlpha(1).setPosition(x, y).setDepth(y);
    this.arrive();
  }

  update(dt: number): void {
    if (this.leaving) this.sprite.setAlpha(Math.min(1, 2 - 2 * (this.leaving += dt) / FADE));
    const moved = this.company ? this.follow(this.company, dt) : this.walk(dt);
    this.giveWay(dt);
    this.turn(moved, dt);
    const at = { x: this.x + this.aside.x, y: this.y + this.aside.y };
    this.sprite.setPosition(at.x, at.y).setDepth(at.y).setFrame(personFrame(this.facing, this.walked));
  }

  private turn(moved: Point | null, dt: number): void {
    const { player } = this.world;
    const [dx, dy] = moved ? [moved.x, moved.y] : [player.x - this.x, player.y - this.y];
    this.walked = moved ? this.walked + dt : 0;
    if (moved || Math.hypot(dx, dy) < LOOKS_UP) this.facing = directionOf(dx, dy);
  }

  /** Where the feet went this frame, or null. */
  private walk(dt: number): Point | null {
    const [next] = this.way;
    if (!next || (next.zebra && this.mustWait(next, dt))) return null;
    const [dx, dy] = [next.x - this.x, next.y - this.y];
    const far = Math.hypot(dx, dy);
    const step = Math.min(far, PACE * dt);
    if (far > 0) [this.x, this.y] = [this.x + dx / far * step, this.y + dy / far * step];
    if (far > ARRIVED) return { x: dx, y: dy };
    this.way.shift();
    this.waited = 0;
    if (!this.way.length) this.arrive();
    return { x: dx || 0.01, y: dy };
  }

  private arrive(): void {
    const { then } = this;
    this.then = null;
    then?.();
  }

  private mustWait(to: Leg, dt: number): boolean {
    if (this.waited > PATIENCE || this.waited < 0) return false;
    const middle = { x: (this.x + to.x) / 2, y: (this.y + to.y) / 2 };
    const coming = this.world.traffic.vehicles.some(({ x, y, speed }) => speed > CREEPING && Math.hypot(x - middle.x, y - middle.y) < TRAFFIC);
    this.waited = coming ? this.waited + dt : -1;
    return coming;
  }

  private follow(trail: Trail, dt: number): Point | null {
    const { player } = this.world;
    if (!trail.lead(player)) trail.jump({ x: player.x - 14, y: player.y + 2 });
    const slack = trail.behind - ELBOW;
    const step = trail.advance(Math.max(0, Math.min(slack, (slack > 30 ? HURRY : 58) * dt)));
    [this.x, this.y] = [trail.x, trail.y];
    return Math.hypot(step.x, step.y) > 0.05 ? step : null;
  }

  /** Makes room for his feet, and rather more for his front wheel. */
  private giveWay(dt: number): void {
    const { world, aside } = this;
    const leap = inHisWay(world, this);
    const goal = leap ? this.outOfTheWay() : { x: this.sidestep(), y: 0 };
    const quick = Math.min(1, dt * (leap ? 13 : 7));
    aside.x += (goal.x - aside.x) * quick;
    aside.y += (goal.y - aside.y) * quick;
  }

  /** At right angles to the scooter, on the side where they already are. */
  private outOfTheWay(): Point {
    const { player, motion: { vx, vy } } = this.world;
    const side = (this.x - player.x) * vy - (this.y - player.y) * vx > 0 ? 1 : -1;
    const speed = Math.hypot(vx, vy) || 1;
    return { x: vy / speed * LEAP * side, y: -vx / speed * LEAP * side };
  }

  /** How far to one side they have to stand to be seen beside him. */
  private sidestep(): number {
    const { player } = this.world;
    const [dx, dy] = [this.x - player.x, this.y - player.y];
    if (this.company || this.walking || Math.abs(dy) > ELBOW_ROOM.y || Math.abs(dx) >= ELBOW_ROOM.x) return 0;
    const side = Math.sign(Math.round(this.aside.x)) || Math.sign(dx) || 1;
    return side * ELBOW_ROOM.x - dx;
  }

  /** Is not here after all. */
  vanish(): void {
    this.world.scene.tweens.add({ targets: this.sprite, alpha: 0, duration: 400, onComplete: () => this.destroy() });
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
