import type Phaser from 'phaser';
import { CALLS, evening, type CallId } from '../../art/cricket.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { inPicture } from '../../view.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';

const ATLAS = 'cricket-evening';
/** The two ends of the pitch, painted on the ground by art/landmarks/grounds.ts. */
const BATTER: Point = { x: 691, y: 1309 };
const MARK: Point = { x: 520, y: 1310 };
const CREASE: Point = { x: 580, y: 1310 };
/** Where everybody comes from and goes home to. */
const GATE: Point = { x: 640, y: 1404 };
const FIELD = { left: 512, right: 752, top: 1268, bottom: 1372 } as const;
const PITCH = { left: 566, right: 706, top: 1294, bottom: 1322 } as const;

const PACE = { walk: 36, run: 74, bowl: 88 } as const;
const FLIGHT = 0.85;
const HEAD = 25;
/** How near he has to be for a ball to find him, and how long they wait for it back. */
const MIDDLE: Point = { x: 640, y: 1310 };
const NEAR = 130;
const PATIENCE = 11;
const REST = 45;
/** Nobody hears the bat from here. */
const FAR = 480;

type Name = 'Rohit' | 'Golu' | 'Imran' | 'Simran';
type Step = 'arrive' | 'walk' | 'run' | 'flight' | 'hit' | 'fetch' | 'back' | 'lost' | 'leave' | 'gone';

interface Mate extends Point { image: Phaser.GameObjects.Image; home: Point; goal: Point; pace: number; walked: number; pose: number | null }

const between = (low: number, high: number): number => low + Math.random() * (high - low);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const inside = ({ x, y }: Point, r: { left: number; right: number; top: number; bottom: number }): boolean => x > r.left && x < r.right && y > r.top && y < r.bottom;

/** Four people, one bat and one ball, for as long as the light lasts. Nobody is keeping score, out loud. */
export class Evening {
  readonly rohit: Phaser.GameObjects.Image;
  /** The ball has rolled up to him and somebody is waving. */
  asking = false;
  /** Called when he has kicked or thrown it back. */
  onReturn: () => void = () => {};
  readonly ballAt: Point = { x: 0, y: 0 };
  private readonly world: World;
  private readonly mates: Record<Name, Mate>;
  private readonly bats: Phaser.GameObjects.Image;
  private readonly ball: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Image;
  private step: Step = 'gone';
  private clock = 0;
  private words = 0;
  private from: Point = { x: 0, y: 0 };
  private to: Point = { x: 0, y: 0 };
  private rested = 12;
  private chaser: Name = 'Simran';
  /** Where the last hit was meant to go, when that was his feet. */
  private found: Point | null = null;

  constructor(world: World) {
    this.world = world;
    registerAtlas(world.scene, ATLAS, evening, 512);
    this.mates = {
      Golu: this.mate('Golu', BATTER), Simran: this.mate('Simran', MARK),
      Rohit: this.mate('Rohit', { x: 636, y: 1276 }), Imran: this.mate('Imran', { x: 622, y: 1352 }),
    };
    this.rohit = this.mates.Rohit.image;
    this.bats = this.picture('bats:1').setVisible(false);
    this.ball = this.picture('ball:0').setVisible(false);
    this.bubble = this.picture('ball:0').setDepth(DEPTH_GLOW + 1).setVisible(false);
  }

  private picture(frame: string): Phaser.GameObjects.Image {
    return this.world.scene.add.image(0, 0, ATLAS, frame).setOrigin(0.5, 1);
  }

  private mate(name: Name, home: Point): Mate {
    const image = this.picture(name + ':0').setVisible(false);
    this.world.shadow(image, true);
    return { ...GATE, image, home, goal: home, pace: PACE.walk, walked: 0, pose: null };
  }

  private get all(): [Name, Mate][] {
    return Object.entries(this.mates) as [Name, Mate][];
  }

  /** Are they out there, and not on the way home? */
  get here(): boolean {
    return this.step !== 'gone' && this.step !== 'leave';
  }

  /** Nobody plays to an empty street. The ball waits in the air until he is back. */
  private get far(): boolean {
    const { x, y } = this.world.player;
    return Math.hypot(x - MIDDLE.x, y - MIDDLE.y) > FAR && !inPicture(this.world.scene.cameras.main.worldView, MIDDLE, 120);
  }

  /** Whether it is time to play. Out of his sight they simply are where they should be. */
  gather(on: boolean): void {
    if (on === this.here) return;
    const { worldView } = this.world.scene.cameras.main;
    const seen = worldView.right > FIELD.left && worldView.left < FIELD.right && worldView.bottom > FIELD.top && worldView.top < GATE.y;
    this.asking = false;
    this.ball.setVisible(false);
    this.enter(on ? 'arrive' : 'leave');
    for (const [, mate] of this.all) {
      const place = on ? mate.home : GATE;
      this.send(mate, place, PACE.walk);
      if (!seen) [mate.x, mate.y] = [place.x, place.y];
      else if (on) [mate.x, mate.y] = [GATE.x + between(-8, 8), GATE.y + between(0, 14)];
    }
  }

  update(dt: number): void {
    if (this.step === 'gone' || this.far) return;
    this.clock += dt;
    this.rested += dt;
    this[this.step]();
    for (const [name, mate] of this.all) this.move(name, mate, dt);
    this.showBat();
    this.talk(dt);
  }

  // --- One ball after the other ---

  private enter(step: Step): void {
    this.step = step;
    this.clock = 0;
  }

  private arrive(): void {
    if (this.all.every(([, mate]) => this.there(mate))) this.enter('walk');
  }

  private leave(): void {
    if (!this.all.every(([, mate]) => this.there(mate))) return;
    this.enter('gone');
    for (const [, mate] of this.all) mate.image.setVisible(false);
    for (const image of [this.bats, this.bubble]) image.setVisible(false);
  }

  /** Back to the mark. They wait while anybody stands in the way. */
  private walk(): void {
    const { Simran } = this.mates;
    if (!this.there(Simran) || this.clock < 1.4) return;
    if (inside(this.world.player, PITCH)) {
      if (this.clock > 2.4) this.shout('pitch', 'Golu');
      this.clock = Math.min(this.clock, 1.4);
      return;
    }
    this.send(Simran, CREASE, PACE.bowl);
    this.enter('run');
  }

  private run(): void {
    if (!this.there(this.mates.Simran)) return;
    this.throwBall({ x: CREASE.x + 5, y: CREASE.y }, { x: BATTER.x - 7, y: BATTER.y });
    this.mates.Simran.pose = POSE.cheer;
    this.enter('flight');
  }

  /** Pitches once on the way. */
  private flight(): void {
    const t = Math.min(1, this.clock / FLIGHT);
    this.place(t, t < 0.7 ? 19 * (1 - (t / 0.7) ** 2) : 9 * Math.sin((t - 0.7) / 0.3 * 2));
    if (t > 0.25) this.mates.Simran.pose = null;
    if (t === 1) this.meet();
  }

  private meet(): void {
    const { player, audio, state } = this.world;
    const hit = Math.random() < 0.78;
    const near = Math.hypot(player.x - MIDDLE.x, player.y - MIDDLE.y) < 260;
    if (near) audio.cue(hit ? 'bat-hit' : 'bat-miss', { volume: 0.1 });
    const target = hit ? this.aim() : { x: BATTER.x + 26, y: BATTER.y + between(-3, 8) };
    if (Math.random() < 0.35) this.shout(hit ? 'hit' : 'miss', hit ? 'Golu' : 'Rohit');
    this.asking = hit && !state.riding && target === this.found;
    this.throwBall({ x: this.ball.x, y: this.ball.y }, target);
    this.chaser = this.nearest(target);
    if (!this.asking) this.send(this.mates[this.chaser], target, PACE.run);
    this.enter('hit');
  }

  /** Anywhere in the field, or once in a while exactly where he is standing. */
  private aim(): Point {
    const { player, free, state } = this.world;
    const close = free && !state.riding && inside(player, FIELD) && Math.hypot(player.x - MIDDLE.x, player.y - MIDDLE.y) < NEAR && !inside(player, PITCH);
    this.found = close && this.rested > REST ? { x: Math.round(player.x + (player.x < BATTER.x ? 9 : -9)), y: Math.round(player.y + 2) } : null;
    return this.found ?? { x: between(FIELD.left, BATTER.x - 20), y: Math.random() < 0.5 ? between(FIELD.top, 1290) : between(1330, FIELD.bottom) };
  }

  /** Off the bat it slows down like anything else on grass. */
  private hit(): void {
    const t = Math.min(1, this.clock / 1.5);
    const eased = 1 - (1 - t) ** 2;
    this.place(eased, 14 * Math.abs(Math.sin(eased * Math.PI * 3)) * (1 - eased));
    if (t < 1) return;
    this.rested = this.asking ? 0 : this.rested;
    if (this.asking) this.shout('ball', this.chaser);
    this.enter(this.asking ? 'lost' : 'fetch');
  }

  private fetch(): void {
    if (this.there(this.mates[this.chaser])) this.returned(this.mates[this.chaser]);
  }

  /** He may have better things to do. Then somebody comes for it. */
  private lost(): void {
    const { player } = this.world;
    if (this.asking && this.clock > 0.4 && Math.hypot(player.x - this.ball.x, player.y - this.ball.y) < 7) return this.sendBack();
    if (this.clock < PATIENCE) return;
    this.asking = false;
    this.send(this.mates[this.chaser], this.ballAt, PACE.run);
    this.enter('fetch');
  }

  sendBack(): void {
    if (!this.asking) return;
    this.asking = false;
    this.returned(this.ball);
    this.onReturn();
  }

  private returned(from: Point): void {
    this.throwBall(from, { x: MARK.x + 8, y: MARK.y });
    this.send(this.mates.Simran, MARK, PACE.walk);
    this.enter('back');
  }

  private back(): void {
    const t = Math.min(1, this.clock / 0.9);
    this.place(t, 26 * Math.sin(t * Math.PI));
    if (t < 1) return;
    this.ball.setVisible(false);
    for (const [, mate] of this.all) this.send(mate, mate.home, PACE.walk);
    this.enter('walk');
  }

  // --- Pictures ---

  private throwBall({ x, y }: Point, to: Point): void {
    this.from = { x, y };
    this.to = to;
  }

  private place(t: number, height: number): void {
    const [x, y] = [mix(this.from.x, this.to.x, t), mix(this.from.y, this.to.y, t)];
    [this.ballAt.x, this.ballAt.y] = [x, y];
    this.ball.setPosition(Math.round(x), Math.round(y - Math.max(0, height))).setDepth(y + 0.5).setVisible(true);
  }

  /** Rohit is captain. He points. */
  private nearest(at: Point): Name {
    const away = ({ x, y }: Point): number => Math.hypot(x - at.x, y - at.y);
    return away(this.mates.Imran) < away(this.mates.Simran) ? 'Imran' : 'Simran';
  }

  private send(mate: Mate, goal: Point, pace: number): void {
    [mate.goal, mate.pace, mate.pose] = [goal, pace, null];
  }

  private there({ x, y, goal }: Mate): boolean {
    return x === goal.x && y === goal.y;
  }

  private move(name: Name, mate: Mate, dt: number): void {
    const [dx, dy] = [mate.goal.x - mate.x, mate.goal.y - mate.y];
    const left = Math.hypot(dx, dy);
    const step = Math.min(left, mate.pace * dt);
    if (left > 0) [mate.x, mate.y] = step === left ? [mate.goal.x, mate.goal.y] : [mate.x + dx / left * step, mate.y + dy / left * step];
    mate.walked = left > 0 ? mate.walked + dt * mate.pace / PACE.walk : 0;
    const facing = left > 0 ? directionOf(dx, dy) : this.watching(name, mate);
    const frame = mate.pose ?? personFrame(facing, mate.walked);
    mate.image.setFrame(`${name}:${frame}`).setOrigin(0.5, 1).setPosition(Math.round(mate.x), Math.round(mate.y)).setDepth(mate.y).setVisible(true);
  }

  /** Everybody looks at the ball, and the batter at the bowler. */
  private watching(name: Name, { x, y }: Mate): ReturnType<typeof directionOf> {
    if (name === 'Golu') return 'left';
    const at = this.ball.visible ? this.ballAt : BATTER;
    return directionOf(at.x - x, at.y - y);
  }

  private showBat(): void {
    const { Golu } = this.mates;
    const frame = this.step === 'flight' ? 1 : this.step === 'hit' && this.clock < 0.5 ? 2 : 0;
    this.bats.setFrame(`bats:${frame}`).setOrigin(0.5, 1).setPosition(Math.round(Golu.x) - (frame === 1 ? 0 : 5), Math.round(Golu.y)).setDepth(Golu.y + 0.1).setVisible(true);
  }

  private shout(call: CallId, by: Name): void {
    const words = CALLS[call][Math.floor(Math.random() * CALLS[call].length)];
    const { x, y } = this.mates[by];
    this.words = 2.4;
    this.bubble.setFrame(words + ':0').setOrigin(0.5, 1).setPosition(Math.round(x), Math.round(y) - HEAD).setVisible(true);
  }

  private talk(dt: number): void {
    this.words -= dt;
    this.bubble.setVisible(this.words > 0).setAlpha(Math.min(1, Math.max(0, this.words) / 0.4));
  }
}
