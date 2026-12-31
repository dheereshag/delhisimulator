import type Phaser from 'phaser';
import type { MinigameView } from '../../../bridge.ts';
import { place } from '../../../art/country/plan.ts';
import { WELL } from '../../../art/country/wells.ts';
import { BUCKET_LITRES, inRhythm, practised, pullsFor, RHYTHM, sloshed } from '../../../life/farm/water.ts';
import { DEPTH_AIR } from '../../depth.ts';
import { LANE_ATLAS } from '../../gali/actor.ts';
import type { Point, World } from '../../world.ts';
import { stand, type Keys, type Task } from '../work/task.ts';
import { Cutaway, WATER_ATLAS, type Hanging } from './cutaway.ts';
import { Drops } from './drops.ts';

type Phase = 'down' | 'fill' | 'up' | 'tip';

/** Where he stands, where his pot does, and where the cut-away hangs, from the middle of the well's feet. */
const [STANDS, POT, PANEL] = [{ x: 31, y: -4 }, { x: 30, y: 9 }, { x: 60, y: -136 }] as const;
/** Pixels a second, what gravity adds, and what his hands on the rope take away again. */
const DROP = { top: 150, gain: 190, brake: 420 } as const;
const [FILLING, TIPPING] = [0.85, 0.8];
/** Seconds between two hands when he is not thinking about it. */
const USUAL = 0.33;
const [BAR, SCALE] = [44, 1.1];
/** Whoever taps instead of holding gets his bucket down as well. */
const SLACK = 0.45;
/** Pixels of rope to one squeak of the wheel. */
const SQUEAK = 34;

export interface Drawing { at: Point; image: Phaser.GameObjects.Image; buckets: 1 | 2; done: (full: number) => void }

/** Down into the dark, a splash, and hand over hand up again. */
class Haul implements Task {
  private phase: Phase = 'down';
  private readonly cutaway: Cutaway;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly rope: Phaser.GameObjects.Graphics;
  private readonly caps: Phaser.GameObjects.Image[];
  private readonly pot: Phaser.GameObjects.Image;
  private readonly tipped: Phaser.GameObjects.Image;
  private readonly drops: Drops;
  private readonly hanging: Hanging = { depth: 0, sunk: 0, frame: 0, sway: 0 };
  private readonly pulls: number;
  private readonly feet: Point;
  /** Hands that know the rope get on with it until he takes over. */
  private usual: boolean;
  private speed = 0;
  /** Seconds for which the rope still runs after he has let go. */
  private slack = 0;
  private clock = 0;
  private since = 0;
  private goal = 1;
  private hand: -1 | 1 = 1;
  private side = 0;
  private full = 1;
  private worst = 1;
  private drawn = 0;
  private squeaked = 0;
  private word = '';

  constructor(private readonly world: World, private readonly job: Drawing) {
    const { scene } = world;
    this.usual = practised(world.state);
    this.pulls = pullsFor(world.state.day);
    this.feet = place(job.at);
    this.cutaway = new Cutaway(world, { x: this.feet.x + PANEL.x, y: this.feet.y + PANEL.y });
    this.bar = scene.add.graphics().setDepth(DEPTH_AIR + 6);
    this.rope = scene.add.graphics().setDepth(this.feet.y + 1);
    this.caps = ['key-left:0', 'key-right:0', 'key-e:0'].map(frame => scene.add.image(0, 0, LANE_ATLAS, frame).setDepth(DEPTH_AIR + 7).setVisible(false));
    this.pot = scene.add.image(this.feet.x + POT.x, this.feet.y + POT.y, WATER_ATLAS, 'own-pot:0').setOrigin(0.5, 1).setDepth(this.feet.y + POT.y);
    this.tipped = scene.add.image(this.feet.x + POT.x + 7, this.feet.y + POT.y - 15, WATER_ATLAS, 'bucket:1').setOrigin(0.5, 1).setDepth(this.feet.y + POT.y + 1).setVisible(false);
    this.drops = new Drops(scene, this.feet.y + POT.y + 2);
    this.pose(0);
  }

  readonly view = (): MinigameView => ({
    title: 'Drawing water', stats: [['In the bucket', this.phase === 'down' ? 'Air' : `${Math.round(this.full * BUCKET_LITRES)} l`]], hint: this.hint(), shout: this.word || undefined, tone: this.word ? 'bad' : 'info',
  });

  private hint(): string {
    if (this.usual) return 'As usual. A and D to do it yourself, Esc to leave it.';
    if (this.phase === 'down') return 'Hold E and let the rope run.';
    if (this.phase === 'up') return 'A and D in turn, hand over hand. Pull while the bar is green. E works too.';
    return this.phase === 'fill' ? 'It tips over, it thinks, and it drinks.' : 'Into the pot.';
  }

  readonly update = (dt: number, keys: Keys): boolean => {
    this.clock += dt;
    this.since += dt;
    if (this.since > 0.6) this.word = '';
    if (keys.x && this.phase === 'up') this.usual = false;
    const over = { down: () => this.lower(dt, keys), fill: () => this.fill(), up: () => this.raise(dt, keys), tip: () => this.tip() }[this.phase]();
    this.hanging.sway = Math.max(0, this.hanging.sway - dt * 0.9);
    this.cutaway.update(dt, this.hanging);
    this.drops.update(dt);
    this.draw();
    return over;
  };

  private turnTo(phase: Phase): void {
    this.phase = phase;
    this.since = 0;
  }

  /** The wheel turns with the rope, and complains about it. */
  private runRope(pixels: number, loud = 0.05): void {
    this.squeaked += Math.abs(pixels);
    this.job.image.setFrame(this.job.image.frame.name.replace(/\d$/, String(1 + Math.floor(this.hanging.depth * this.cutaway.fall / 5) % WELL.spokes)));
    if (this.squeaked < SQUEAK) return;
    this.squeaked = 0;
    this.world.audio.cue('creak', { volume: loud, rate: 0.85 + Math.random() * 0.35 });
  }

  // --- Down ---

  private lower(dt: number, { e, y }: Keys): boolean {
    this.slack = e || y > 0 ? SLACK : this.slack - dt;
    const quick = this.drawn ? 1.5 : 1;
    const running = this.usual || this.slack > 0;
    this.speed = Math.max(0, Math.min(DROP.top * quick, this.speed + (running ? DROP.gain * quick : -DROP.brake) * dt));
    const { hanging } = this;
    hanging.depth = Math.min(1, hanging.depth + this.speed * dt / this.cutaway.fall);
    this.runRope(this.speed * dt, 0.035);
    this.pose(running ? this.clock * 1.4 : 0);
    if (hanging.depth < 1) return false;
    this.cutaway.splash(26, 95);
    this.world.audio.cue('splash', { volume: 0.2, rate: 0.72 });
    this.turnTo('fill');
    return false;
  }

  private fill(): boolean {
    const t = Math.min(1, this.since / FILLING);
    this.hanging.frame = t < 0.75 ? 1 : 2;
    this.hanging.sunk = Math.round(Math.sin(t * Math.PI * 0.5) * 11);
    this.pose(0);
    if (t < 1) return false;
    this.world.audio.cue('pour', { volume: 0.06, rate: 0.7 });
    this.speed = 0;
    this.goal = 1;
    this.turnTo('up');
    return false;
  }

  // --- And up ---

  private raise(dt: number, keys: Keys): boolean {
    this.hands(keys);
    const { hanging } = this;
    const before = hanging.depth;
    hanging.depth += (this.goal - hanging.depth) * Math.min(1, dt * 9);
    hanging.sunk = Math.max(0, hanging.sunk - dt * 40);
    this.runRope((before - hanging.depth) * this.cutaway.fall);
    if (this.goal > 0.001 || hanging.depth > 0.04) return false;
    hanging.depth = 0;
    this.world.audio.cue('clank', { volume: 0.07, rate: 1.3 });
    this.turnTo('tip');
    return false;
  }

  /** One hand after the other, whichever keys he likes. */
  private hands({ x, pressed }: Keys): void {
    const fresh = x !== this.side ? x : 0;
    this.side = x;
    if (this.usual) return void (this.since >= USUAL && this.pull());
    if (pressed && practised(this.world.state)) return void (this.usual = true);
    if (pressed) return this.pull();
    if (fresh && fresh !== this.hand) this.pull();
    else if (fresh) this.word = 'Other hand';
  }

  private pull(): void {
    const steady = this.since > RHYTHM.slow || inRhythm(this.since);
    this.hand = this.hand > 0 ? -1 : 1;
    this.goal = Math.max(0, this.goal - (steady ? 1 : 0.5) / this.pulls);
    this.since = 0;
    this.word = '';
    this.pose(this.hand > 0 ? 0.05 : 0.38);
    this.world.audio.cue('scrub', { volume: 0.05, rate: 0.6 });
    if (steady) return;
    this.full = sloshed(this.full);
    this.word = 'Slower';
    this.hanging.sway = 1;
    this.cutaway.slosh(this.hanging);
    this.world.audio.cue('splash', { volume: 0.06, rate: 1.4 });
  }

  // --- Into the pot ---

  private tip(): boolean {
    const t = this.since / TIPPING;
    if (!this.tipped.visible) {
      this.tipped.setVisible(true);
      this.hanging.frame = 0;
      this.world.audio.cue('pour', { volume: 0.12 });
    }
    this.pot.setFrame(`own-pot:${t > 0.65 ? 2 : t > 0.3 ? 1 : 0}`);
    if (t > 0.8 && t < 0.9) this.drops.splash({ x: this.pot.x, y: this.pot.y - 14 }, 2, 40);
    if (t < 1) return false;
    this.worst = Math.min(this.worst, this.full);
    if (++this.drawn >= this.job.buckets) return true;
    this.again();
    return false;
  }

  /** The second one goes by itself. */
  private again(): void {
    this.tipped.setVisible(false);
    this.pot.setFrame('own-pot:0');
    [this.full, this.usual, this.word] = [1, true, ''];
    this.turnTo('down');
  }

  // --- What it looks like ---

  private pose(clock: number): void {
    const { at } = this.job;
    stand(this.world, { x: at.x + STANDS.x, y: at.y + STANDS.y }, { x: -1, y: 0 }, clock);
  }

  private draw(): void {
    this.drawRope();
    this.bar.clear();
    for (const cap of this.caps) cap.setVisible(false);
    if (this.phase === 'tip') return this.drawStream();
    if (this.usual) return;
    const [x, y] = [this.feet.x + STANDS.x, this.feet.y - 40];
    if (this.phase === 'down') return void this.caps[2].setFrame(`key-e:${this.speed > 0 || this.clock % 0.8 > 0.5 ? 1 : 0}`).setPosition(x, y).setVisible(true);
    if (this.phase === 'up') this.drawBeat(x, y);
  }

  /** From the wheel to his hands. */
  private drawRope(): void {
    const { rope, feet } = this;
    const [fromX, fromY] = [feet.x + 5, feet.y - WELL.wheel];
    const reach = this.phase === 'up' ? Math.round(Math.max(0, 1 - this.since * 5) * -4) : 0;
    const [toX, toY] = [feet.x + STANDS.x - 6, feet.y - 15 + reach];
    rope.clear();
    const steps = Math.abs(toY - fromY);
    for (let i = 0; i < steps; i++) rope.fillStyle(i % 4 < 2 ? 0xe6cf9c : 0xa8895a).fillRect(Math.round(fromX + (toX - fromX) * i / steps), fromY + i, 1, 1);
    rope.fillStyle(0xa8895a).fillRect(toX, toY, 1, 12).fillStyle(0xd9c08a).fillEllipse(toX, feet.y - 2, 9, 4);
  }

  private drawStream(): void {
    const { bar, pot, since } = this;
    if (since > TIPPING * 0.85) return;
    bar.fillStyle(0x9ad6e6).fillRect(pot.x - 1, pot.y - 21, 3, 8).fillStyle(0xf2fdff).fillRect(pot.x - 1, pot.y - 21 + Math.floor(this.clock * 30) % 6, 1, 2);
  }

  private drawBeat(x: number, y: number): void {
    const { bar, since } = this;
    const left = Math.round(x - BAR / 2);
    const px = (seconds: number): number => Math.round(Math.min(1, seconds / SCALE) * BAR);
    const good = since >= RHYTHM.quick;
    bar.fillStyle(0x1d1719).fillRect(left - 2, y + 8, BAR + 4, 9).fillStyle(0x6b5a52).fillRect(left, y + 10, BAR, 5);
    bar.fillStyle(good ? 0x8fd876 : 0x5f8f50).fillRect(left + px(RHYTHM.quick), y + 10, BAR - px(RHYTHM.quick), 5);
    bar.fillStyle(0xfff6e2).fillRect(left + px(since) - 1, y + 8, 3, 9);
    for (const [i, side] of ([-1, 1] as const).entries()) {
      const next = side !== this.hand;
      this.caps[i].setFrame(`${i ? 'key-right' : 'key-left'}:${next && good ? 1 : 0}`).setPosition(x + side * 8, y).setAlpha(next ? 1 : 0.45).setVisible(true);
    }
  }

  readonly end = (done: boolean): void => {
    for (const part of [this.cutaway, this.bar, this.rope, ...this.caps, this.pot, this.tipped, this.drops]) part.destroy();
    this.job.image.setFrame(this.job.image.frame.name.replace(/\d$/, '0'));
    if (done) this.job.done(this.worst);
  };
}

export const drawing = (world: World, job: Drawing): Task => new Haul(world, job);
