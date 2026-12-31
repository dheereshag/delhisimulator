import type Phaser from 'phaser';
import { encounterPeople, PEOPLE_ATLAS } from '../../art/encounters.ts';
import type { StrangerId } from '../../art/encounters/people.ts';
import { POSE, type FolkId } from '../../art/landmarks/folk.ts';
import { MISSION_PEOPLE, missionPeople, type MissionLook } from '../../art/missions.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { inHisWay } from '../bystanders.ts';
import { LIFE_ATLAS } from '../crowd/figure.ts';
import type { Point, World } from '../world.ts';

type Animal = 'dog-brown' | 'dog-black' | 'dog-cream' | 'cow-white' | 'cow-black' | 'monkey' | 'horse';
/** `aman` is a man who looks exactly like him. */
export type Look = StrangerId | FolkId | MissionLook | Animal | 'aman';
/** What somebody does while nobody has told them to walk. */
export type Act = 'stand' | 'talk' | 'wave' | 'clap' | 'cheer' | 'dance' | 'sit' | 'eat' | 'bend' | 'fret' | 'away' | 'salute' | 'rest';

/** Frame of an animal that has nothing to do. Its first two frames are always steps. */
const RESTING: Partial<Record<Look, number>> = { 'dog-brown': 2, 'dog-black': 2, 'dog-cream': 2, 'cow-white': 4, 'cow-black': 4, monkey: 2, horse: 2, duchess: 2 };
const SHADOWS: Partial<Record<Look, number>> = { horse: 40, 'cow-white': 34, 'cow-black': 34, duchess: 36 };
const NOTICES = 110;
const DODGE = { px: 20, speed: 150 } as const;

/** Frames for each act, and how many of them go by in a second. */
const ACTS: Partial<Record<Act, readonly [frames: readonly number[], rate: number]>> = {
  wave: [[POSE.cheer, 0], 2.6], clap: [[POSE.clap, 0], 5], cheer: [[POSE.cheer, POSE.clap], 3], dance: [[POSE.cheer, 6, POSE.clap, 9], 4],
  sit: [[POSE.sit], 1], eat: [[POSE.eat, 0, 0], 1.4], bend: [[POSE.bend, POSE.bend, 0], 1], fret: [[6, 7, 6, 9, 10, 9], 3], away: [[3], 1], salute: [[POSE.eat], 1],
};
const HOPS: readonly Act[] = ['dance', 'cheer'];

/** Somebody in a scene: walks where he is told, acts when he gets there, and looks at whoever comes near. */
export class Actor implements Point {
  x: number;
  y: number;
  act: Act;
  readonly name: string;
  readonly look: Look;
  readonly body: Phaser.GameObjects.Image;
  private readonly world: World;
  private readonly shadow: Phaser.GameObjects.Image;
  private hand: Phaser.GameObjects.Image | null = null;
  private grip: Point = { x: 0, y: 0 };
  private way: { to: Point; speed: number; done?: () => void } | null = null;
  private leader: { at: Point; gap: number; speed: number } | null = null;
  private age = Math.random() * 3;
  private walked = 0;
  private aside = 0;
  private side = 1;
  private talking = 0;
  /** Lifts him off the ground: a hop, a wall, a branch. */
  lift = 0;

  constructor(world: World, look: Look, { x, y }: Point, name: string, act: Act) {
    [this.world, this.look, this.x, this.y, this.name, this.act] = [world, look, x, y, name, act];
    const { scene, state } = world;
    const twin = look === 'aman';
    const key = twin ? `aman-${state.outfit === 'formal' ? 'casual' : 'formal'}` : look in encounterPeople ? PEOPLE_ATLAS : look in missionPeople ? MISSION_PEOPLE : LIFE_ATLAS;
    this.body = scene.add.image(x, y, key, twin ? 0 : `${look}:0`).setOrigin(0.5, 1);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(3).setAlpha(0.7).setDisplaySize(SHADOWS[look] ?? 17, 6);
    this.draw();
  }

  /** Puts something from one of the atlases into his hand, or takes it away. */
  hold(texture: string | null, frame = '', x = 0, y = 0): void {
    this.hand?.destroy();
    this.hand = texture ? this.world.scene.add.image(0, 0, texture, frame).setOrigin(0.5, 1) : null;
    this.grip = { x, y };
  }

  walk(to: Point, speed = 44, done?: () => void): void {
    this.leader = null;
    this.way = { to, speed, done };
  }

  follow(at: Point, gap = 20, speed = 62): void {
    this.way = null;
    this.leader = { at, gap, speed };
  }

  stay(act: Act = 'stand'): void {
    this.way = this.leader = null;
    this.act = act;
  }

  /** Moves his mouth, or the nearest thing to it at this size. */
  speak(ms: number): void {
    this.talking = ms / 1000;
  }

  distance(to: Point): number {
    return Math.hypot(to.x - this.x, to.y - this.y);
  }

  update(dt: number): void {
    this.age += dt;
    this.talking = Math.max(0, this.talking - dt);
    this.dodge(dt);
    if (!this.step(dt)) this.walked = 0;
    this.draw();
  }

  /** Everybody in this city knows how to get out of the way of a scooter. */
  private dodge(dt: number): void {
    const threatened = inHisWay(this.world, this);
    if (threatened && !this.aside) this.side = this.y >= this.world.player.y ? 1 : -1;
    const goal = threatened ? DODGE.px : 0;
    const step = DODGE.speed * (threatened ? 1 : 0.3) * dt;
    this.aside += Math.max(-step, Math.min(step, goal - this.aside));
  }

  private step(dt: number): boolean {
    const { way, leader } = this;
    if (leader) return this.distance(leader.at) > leader.gap && this.towards(leader.at, leader.speed, dt);
    if (!way) return false;
    if (this.towards(way.to, way.speed, dt)) return true;
    this.way = null;
    way.done?.();
    return false;
  }

  /** False once he is there. */
  private towards(to: Point, speed: number, dt: number): boolean {
    const [dx, dy] = [to.x - this.x, to.y - this.y];
    const far = Math.hypot(dx, dy);
    if (far < 1) return false;
    const share = Math.min(1, speed * dt / far);
    this.x += dx * share;
    this.y += dy * share;
    this.walked += dt;
    this.face(dx, dy);
    return true;
  }

  private frame = 0;
  private flip = false;

  private face(dx: number, dy: number): void {
    if (this.look in RESTING) {
      this.frame = Math.floor(this.walked * 6) % 2;
      if (Math.abs(dx) > 0.5) this.flip = dx < 0;
    } else this.frame = personFrame(directionOf(dx, dy), this.walked);
  }

  private idle(): void {
    const { act, look, age, world: { player } } = this;
    if (look in RESTING) {
      this.frame = RESTING[look]!;
      return;
    }
    const playing = look === 'aman' ? undefined : ACTS[act];
    const [dx, dy] = [player.x - this.x, player.y - this.y];
    if (playing) this.frame = playing[0][Math.floor(age * playing[1]) % playing[0].length];
    else this.frame = Math.hypot(dx, dy) < NOTICES ? personFrame(directionOf(dx, dy), 0) : act === 'talk' && age % 5 < 2.5 ? 6 : 0;
  }

  private draw(): void {
    const { body, shadow, hand, look } = this;
    if (!this.walked) this.idle();
    const bob = this.talking > 0 ? Math.floor(this.talking * 8) % 2 : HOPS.includes(this.act) && !this.walked ? Math.floor(this.age * 5) % 2 * 2 : 0;
    const [x, y] = [Math.round(this.x), Math.round(this.y + this.aside * this.side)];
    body.setFrame(look === 'aman' ? this.frame : `${look}:${this.frame}`).setOrigin(0.5, 1);
    body.setPosition(x, y - bob - Math.round(this.lift)).setFlipX(this.flip).setDepth(y);
    shadow.setPosition(x - 1, y - 1);
    hand?.setPosition(x + this.grip.x, y - bob - Math.round(this.lift) + this.grip.y).setDepth(y + 0.1);
  }

  destroy(): void {
    this.hold(null);
    this.body.destroy();
    this.shadow.destroy();
  }
}
