import type Phaser from 'phaser';
import { ballSize, cricketProps } from '../../art/cricket/props.ts';
import type { Kit } from '../../art/cricket/figure.ts';
import { CONTACT, LETS_GO, type Act } from '../../art/cricket/poses.ts';
import { registerSprite } from '../../textures.ts';
import { RADIUS, speedOf } from './ball.ts';
import type { RunUp } from './bowler.ts';
import { Actor, depthOf, type Wardrobe } from './cast.ts';
import type { Dog } from './dog.ts';
import { clamp, GROUND, mix, PITCH, project, type Flat, type Vec } from './field.ts';
import type { Fielder } from './fielding.ts';
import type { Outcome, Rally } from './rally.ts';
import type { Runner } from './running.ts';
import { DOWNSWING, type Stroke } from './strike.ts';

/** Metres between his feet and the middle of his bat. */
export const ARMS = 0.45;
/** Pictures a second while bowling, and the moment of release in seconds. */
const ARM_RATE = 14;
const ARM = LETS_GO / ARM_RATE;
/** The ball is drawn larger than life, or nobody would see it. */
const BALL_METRES = 0.27;
const HAND_Z = 14.4;
/** Where the bowler stands about until somebody tells him what to bowl. */
const MARK = { from: 5 } as const;

export interface Dressed {
  batter: Kit;
  partner: Kit | null;
  bowler: Kit;
  fielders: readonly Kit[];
}

/** Everybody on the ground and the ball: shows what the rally says is happening. */
export class Troupe {
  readonly batter: Actor;
  readonly partner: Actor;
  readonly fielders: Actor[];
  readonly dog: Phaser.GameObjects.Image;
  readonly ball: Phaser.GameObjects.Image;
  dogAt: Flat = { x: 7, z: 18 };
  private readonly scene: Phaser.Scene;
  private readonly tint: number;
  private stroke: { act: Stroke; clock: number } | null = null;
  private dogClock = 0;
  private spin = 0;
  private fleeing = false;

  constructor(scene: Phaser.Scene, wardrobe: Wardrobe, tint: number, kit: Kit) {
    this.scene = scene;
    this.tint = tint;
    const actor = (): Actor => new Actor(scene, wardrobe, kit, tint);
    this.batter = actor();
    this.partner = actor();
    this.fielders = Array.from({ length: 5 }, actor);
    this.dog = this.prop('dog').setOrigin(0.5, 1);
    for (const name of Object.keys(cricketProps)) if (name.startsWith('ball-')) registerSprite(scene, 'cricket-' + name, cricketProps[name as 'dog']);
    this.ball = scene.add.image(0, 0, 'cricket-ball-9', 0).setVisible(false);
  }

  private prop(name: 'dog'): Phaser.GameObjects.Image {
    registerSprite(this.scene, 'cricket-' + name, cricketProps[name]);
    return this.scene.add.image(0, 0, 'cricket-' + name, 0).setTint(this.tint);
  }

  /** The bowler is the last of the fielders. */
  get bowler(): Actor {
    return this.fielders.at(-1)!;
  }

  dress({ batter, partner, bowler, fielders }: Dressed): void {
    this.batter.kit = batter;
    if (partner) this.partner.kit = partner;
    this.fielders.forEach((actor, i) => { actor.kit = i === 4 ? bowler : fielders[i % fielders.length]; });
    this.fleeing = false;
  }

  /** Everybody in his place before the ball. A missing fielder has an order to deliver. */
  lineUp(fielders: readonly Fielder[], alone: boolean): void {
    this.stroke = null;
    this.ball.setVisible(false);
    this.partner.image.setVisible(!alone);
    this.partner.place(1.5, PITCH.crease[1] + 0.2).loop('batIdle', 0.7, true);
    this.waits(MARK);
    const few = fielders.length - 1;
    this.fielders.forEach((actor, i) => {
      if (actor !== this.bowler) actor.image.setVisible(i < few);
      if (i < few) actor.place(fielders[i].home.x, fielders[i].home.z).loop('ready', 0.8 + i * 0.13);
    });
  }

  /** The dog. Between balls he stays wherever the last one left him. */
  showDog(dog: Dog | null, dt: number): void {
    if (dog) this.dogAt = { ...dog.p };
    const { p, v, mood } = dog ?? { p: this.dogAt, v: { x: 0, z: 0 }, mood: 'sitting' as const };
    this.dogClock += dt;
    const moving = mood === 'chasing' || mood === 'carrying';
    const act = moving ? Math.floor(this.dogClock * 11) % 2 : mood === 'asleep' ? 3 : mood === 'pleased' ? 4 : 2;
    const { x, y } = project({ x: p.x, y: 0, z: p.z });
    this.dog.setPosition(Math.round(x), Math.round(y) + 2).setDepth(depthOf(p.z)).setFrame(act + (mood === 'carrying' ? 5 : 0));
    if (Math.abs(v.x) > 0.5) this.dog.setFlipX(v.x < 0);
  }

  // --- Before the bat ---

  /** `forward` is how many metres he has come down the pitch. */
  stance(at: number, moving: boolean, ready: boolean, forward = 0): void {
    if (this.stroke) return;
    this.batter.place(at - ARMS, PITCH.crease[0] + forward);
    if (moving) this.batter.loop('stance', 9, false);
    else if (ready) this.batter.once('backlift', 16, false);
    else this.batter.loop('stance', 1.6, false);
  }

  /** `t` seconds into the run-up. Returns true once the arm has come over. */
  runUp(t: number, { seconds, from }: RunUp): boolean {
    const running = seconds - ARM;
    const share = clamp(t / running, 0, 1);
    this.bowler.image.setVisible(true);
    this.bowler.place(mix(0.9, 0, share), HAND_Z + 0.2 + from * (1 - share));
    if (t < running) this.bowler.loop('toward', from > 5 ? 11 : 7);
    else this.bowler.once('bowl', ARM_RATE, true);
    return t >= seconds;
  }

  /** Waits at the top of his run, turning the ball over in his hands. */
  waits({ from }: Pick<RunUp, 'from'>): void {
    this.bowler.image.setVisible(true);
    this.bowler.place(0.9, HAND_Z + 0.2 + from).loop('cup', 1.4);
  }

  swing(act: Stroke): void {
    this.stroke = { act, clock: 0 };
  }

  // --- While the ball is about ---

  follow(rally: Rally, dt: number): void {
    this.playStroke(dt);
    this.showBall(rally.ball, dt, true);
    if (this.fleeing) return;
    if (rally.stage !== 'flight') {
      const [striker, partner] = rally.running.runners;
      this.showRunner(this.batter, striker, rally.running.moving && rally.running.follow <= 0);
      if (partner) this.showRunner(this.partner, partner, rally.running.moving && rally.running.follow <= 0);
    }
    rally.team.fielders.forEach((fielder, i) => this.showFielder(this.actorFor(i, rally.team.fielders.length), fielder, rally));
  }

  /** The bowler keeps his own body, however many are left in the field. */
  actorFor(i: number, count: number): Actor {
    return i === count - 1 ? this.bowler : this.fielders[i];
  }

  private playStroke(dt: number): void {
    if (!this.stroke) return;
    const { act, clock } = this.stroke;
    const frame = clock < DOWNSWING ? clock / DOWNSWING * CONTACT : CONTACT + (clock - DOWNSWING) * 15;
    this.stroke.clock += dt;
    this.batter.hold(act, frame, false);
  }

  private showRunner(actor: Actor, runner: Runner, moving: boolean): void {
    if (!moving) {
      if (this.stroke && actor === this.batter && !runner.end && runner.z === PITCH.crease[0]) return;
      actor.place(actor.at.x, runner.z).loop('batIdle', 0.8, runner.end === 1);
      return;
    }
    if (actor === this.batter) this.stroke = null;
    const x = actor.at.x + (runner.x - actor.at.x) * 0.08;
    actor.place(x, runner.z).loop(runner.end ? 'batAway' : 'batToward', 13, false);
  }

  private showFielder(actor: Actor, fielder: Fielder, rally: Rally): void {
    const { p, v, doing } = fielder;
    actor.place(p.x, p.z);
    const under = rally.team.skier?.who === fielder && rally.ball.p.y > 1.4;
    if (doing === 'run') return void this.run(actor, v.x, v.z);
    if (doing === 'down') return void actor.once('dive', 14, rally.ball.p.x < p.x);
    if (doing === 'gather') return void actor.once('pick', 14, rally.ball.p.x < p.x);
    if (doing === 'throw') return void actor.once('throw', 14, p.x > 0);
    if (doing === 'fumble') return void actor.loop('despair', 3);
    if (doing === 'hold') return void actor.loop('stand', 1);
    // The bowler still has his follow-through to finish.
    if (actor.act === 'bowl' && !actor.done) return;
    actor.loop(under ? 'reach' : 'ready', 2);
  }

  private run(actor: Actor, vx: number, vz: number): void {
    const act: Act = Math.abs(vx) > Math.abs(vz) * 0.8 ? 'side' : vz > 0 ? 'away' : 'toward';
    actor.loop(act, 12, vx < 0);
  }

  showBall(ball: { p: Vec; v: Vec }, dt: number, visible: boolean): void {
    const { x, y, scale } = project({ ...ball.p, y: ball.p.y + RADIUS });
    this.spin += dt * Math.min(30, speedOf(ball as never) * 1.6);
    const size = ballSize(scale * BALL_METRES);
    this.ball.setVisible(visible && ball.p.y > -0.5).setTexture('cricket-ball-' + size, Math.floor(this.spin) % 4)
      .setPosition(Math.round(x), Math.round(y)).setDepth(depthOf(ball.p.z) + 1);
  }

  // --- After it ---

  /** Arms go up on one side and hands on heads on the other. */
  celebrate({ out, boundary, runs }: Outcome): void {
    if (this.fleeing) return;
    if (out) {
      this.fielders.forEach((actor, i) => actor.loop('joy', 5 + i * 0.4));
      if (out !== 'run out') this.batter.loop('batIdle', 0.5, false);
    } else if (boundary) {
      this.stroke = null;
      this.batter.once('raise', 8, false);
      this.fielders.forEach((actor, i) => actor.loop(i % 2 ? 'despair' : 'stand', 1.2));
    } else if (runs) this.batter.loop('batIdle', 0.8);
  }

  appeal(): void {
    this.fielders.forEach(actor => actor.loop('appeal', 7));
  }

  /** The window has gone, and so has everybody else. */
  flee(): void {
    this.fleeing = true;
    this.stroke = null;
  }

  update(dt: number): void {
    if (this.fleeing) [this.batter, this.partner, ...this.fielders].forEach((actor, i) => this.escape(actor, i, dt));
    for (const actor of [this.batter, this.partner, ...this.fielders]) if (actor.image.visible) actor.update(dt);
  }

  private escape(actor: Actor, i: number, dt: number): void {
    const way = actor.at.x < 0 ? -1 : 1;
    const x = clamp(actor.at.x + way * (6 + i % 3) * dt, -GROUND.side, GROUND.side);
    actor.place(x, Math.max(1.5, actor.at.z - (1.5 + i % 2) * dt)).loop(Math.abs(x) >= GROUND.side ? 'watch' : 'side', 13, way < 0);
  }
}
