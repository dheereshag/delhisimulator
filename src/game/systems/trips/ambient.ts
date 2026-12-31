import type Phaser from 'phaser';
import { POSE } from '../../art/landmarks/folk.ts';
import { festivalOn, seasonOf } from '../../calendar.ts';
import type { TripId } from '../../life/outings/places.ts';
import { DEPTH_AIR, DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import { LIFE_ATLAS, type Figure } from '../crowd/figure.ts';
import { Pigeons } from '../crowd/pigeons.ts';
import { between } from '../crowd/street.ts';
import type { Point } from '../world.ts';
import { giveBack, show, type Air, type Living } from './life.ts';
import { DrumFire } from './drumFire.ts';
import { atlasOf } from './view.ts';

/** A few borrowed figures that go by a clock of their own, while `out`. */
abstract class Few implements Living {
  protected figures: Figure[] = [];

  constructor(protected readonly air: Air, private readonly count: number) {}

  protected abstract get out(): boolean;
  protected abstract draw(figure: Figure, i: number, dt: number): void;

  update(dt: number): void {
    if (!this.out) return this.rest();
    if (!this.figures.length) this.figures = this.air.street.wardrobe.take(this.count);
    for (const [i, figure] of this.figures.entries()) this.draw(figure, i, dt);
  }

  private rest(): void {
    if (this.figures.length) giveBack(this.air, this.figures);
  }

  leave(): void {
    this.rest();
  }
}

/** Rings, and comes through whether there is room or not. */
class PassingRickshaw extends Few {
  private x = -200;
  private way = 1;
  private rung = false;

  constructor(air: Air) { super(air, 1); }

  protected get out(): boolean { return this.air.street.hour > 6 && this.air.street.hour < 23.5; }

  protected draw(figure: Figure, _: number, dt: number): void {
    const { street, origin } = this.air;
    const { x: px, y: py } = street.world.player;
    const ahead = (px - origin.x - this.x) * this.way;
    const blocked = ahead > 0 && ahead < 46 && Math.abs(py - origin.y - 200) < 16;
    if (ahead > 0 && ahead < 90 && !this.rung) {
      this.rung = true;
      street.world.audio.cue('bell', { volume: 0.05, rate: 1.7 });
    }
    if (!blocked) this.x += this.way * 46 * dt;
    if (this.x < -540 || this.x > 1580) this.turn();
    show(this.air, figure, atlasOf(this.air.place), { frame: `puller:${blocked ? 0 : Math.floor(street.now * 7) % 4}`, x: this.x, y: 200, flip: this.way < 0, shade: 48 });
  }

  private turn(): void {
    this.way = Math.random() < 0.5 ? 1 : -1;
    this.x = this.way > 0 ? -between(60, 500) : 1040 + between(60, 500);
    this.rung = false;
  }
}

/** The telephone company has never dared to ask whose wires they are. */
class WireMonkeys extends Few {
  constructor(air: Air) { super(air, 3); }

  protected get out(): boolean { return this.air.street.hour > 6.5 && this.air.street.hour < 18.5 && this.air.street.sky.rain < 0.2; }

  protected draw(figure: Figure, i: number): void {
    const t = this.air.street.now * 0.05 + i * 0.34;
    const way = t % 1;
    const there = way < 0.5;
    const resting = Math.floor(this.air.street.now / 6 + i) % 3 === 0;
    const x = 440 + (there ? way : 1 - way) * 2 * 330;
    show(this.air, figure, LIFE_ATLAS, { frame: `monkey:${resting ? 2 : Math.floor(this.air.street.now * 6) % 2}`, x, y: 62 + Math.round(Math.sin(x * 0.045) * 4), flip: !there, shade: 0, depth: DEPTH_CEILING + 2 });
  }
}

const FLYERS = [{ x: 372, y: 270, who: 'boy', kite: 0, high: 156 }, { x: 604, y: 282, who: 'patkaBoy', kite: 3, high: 172 }, { x: 860, y: 268, who: 'girl', kite: 1, high: 140 }] as const;

/** Children on the lawn, paper in the sky. */
class LawnKites extends Few {
  private readonly threads: Phaser.GameObjects.Graphics;

  constructor(air: Air) {
    super(air, FLYERS.length * 2);
    this.threads = air.street.world.scene.add.graphics().setDepth(DEPTH_CEILING + 9);
  }

  protected get out(): boolean {
    const { hour, sky } = this.air.street;
    return hour > 14 && hour < 18.75 && sky.rain < 0.02 && sky.fog < 0.4;
  }

  override update(dt: number): void {
    this.threads.clear();
    super.update(dt);
  }

  protected draw(figure: Figure, i: number): void {
    const { x, y, who, kite, high } = FLYERS[i >> 1];
    const { now, sky } = this.air.street;
    const t = now + (i >> 1) * 13;
    const pull = Math.sin(t * 0.9) > 0.5;
    const wind = Math.max(-1, Math.min(1, sky.wind / 60)) || 0.4;
    const at = { x: x + wind * 64 + Math.sin(t * 0.7) * 24, y: y - high + Math.cos(t * 0.9) * 12 };
    if (i % 2) {
      show(this.air, figure, LIFE_ATLAS, { frame: `paper-kite:${kite}`, x: at.x, y: at.y + 8, shade: 0, depth: DEPTH_CEILING + 10 });
      figure.body.setAngle(Math.sin(t * 1.7) * 16 + wind * 14);
      return this.thread({ x: x + 3, y: y - 17 }, at);
    }
    show(this.air, figure, LIFE_ATLAS, { frame: `${who}:${pull ? Math.floor(t * 5) % 2 ? POSE.cheer : POSE.clap : 3}`, x, y });
  }

  private thread(hand: Point, kite: Point): void {
    const { origin } = this.air;
    this.threads.lineStyle(1, 0xf4efe2, 0.55).beginPath().moveTo(origin.x + hand.x, origin.y + hand.y);
    for (let i = 1; i <= 10; i++) this.threads.lineTo(origin.x + hand.x + (kite.x - hand.x) * i / 10, origin.y + hand.y + (kite.y - hand.y) * i / 10 + Math.sin(i / 10 * Math.PI) * 14);
    this.threads.strokePath();
  }

  override leave(): void {
    super.leave();
    this.threads.destroy();
  }
}

/** `painted`: with a name on its side, which must not be turned round. */
interface Float { frame: string; y: number; from: number; to: number; pace: number; bob?: number; painted?: boolean }

/** Whatever goes to and fro on the water. */
class Afloat extends Few {
  constructor(air: Air, private readonly fleet: readonly Float[], private readonly hours: readonly [number, number], private readonly atlas: string) { super(air, fleet.length); }

  protected get out(): boolean { return this.air.street.hour > this.hours[0] && this.air.street.hour < this.hours[1]; }

  protected draw(figure: Figure, i: number): void {
    const { frame, y, from, to, pace, bob = 1, painted } = this.fleet[i];
    const { now } = this.air.street;
    const way = (now * pace / Math.max(1, to - from) / 2 + i * 0.37) % 1;
    const there = way < 0.5;
    const beat = frame.startsWith('duck') ? ((now * 0.6 + i * 0.4) % 3 < 0.5 ? 1 : 0) : 0;
    show(this.air, figure, this.atlas, { frame: `${frame}:${beat}`, x: from + (there ? way : 1 - way) * 2 * (to - from), y: y + Math.round(Math.sin(now * 1.4 + i * 2) * bob), flip: !there && !painted, shade: 0 });
  }
}

const HERD = [{ x: 178, y: 250, flip: false }, { x: 214, y: 268, flip: true }, { x: 262, y: 256, flip: false }] as const;
const NERVOUS = 74;
/** A second of standing still is worth this many pixels of trust. */
const TRUST = 8;

/** They come nearer to anybody who can stand still. They have more time than he has. */
export class Deer extends Few {
  private calm = 0;
  private readonly at = HERD.map(({ x, y }) => ({ x, y, flip: false, fear: 0 }));
  private last: Point = { x: 0, y: 0 };

  constructor(air: Air) { super(air, HERD.length); }

  protected get out(): boolean { return this.air.street.hour > 5.25 && this.air.street.hour < 19.25; }

  /** Whether one of them stands close enough to be met. */
  get close(): boolean {
    return this.figures.length > 0 && this.at.some(each => each.fear <= 0 && this.far(each) < 34);
  }

  private far({ x, y }: Point): number {
    const { street: { world: { player } }, origin } = this.air;
    return Math.hypot(player.x - origin.x - x, player.y - origin.y - y);
  }

  override update(dt: number): void {
    const { player } = this.air.street.world;
    const moved = Math.hypot(player.x - this.last.x, player.y - this.last.y);
    this.calm = moved > 0.3 ? 0 : this.calm + dt;
    this.last = { x: player.x, y: player.y };
    super.update(dt);
  }

  protected draw(figure: Figure, i: number, dt: number): void {
    const deer = this.at[i];
    const home = HERD[i];
    const { street, origin } = this.air;
    const away = this.far(deer);
    if (away < Math.max(26, NERVOUS - this.calm * TRUST) && this.calm < 1) deer.fear = 1.6;
    deer.fear -= dt;
    const near = { x: street.world.player.x - origin.x - 24 + i * 22, y: street.world.player.y - origin.y + 4 + i * 5 };
    const curious = this.calm > 5 + i * 3 && this.far(home) < 150;
    const goal = deer.fear > 0 ? { x: home.x - 70 + i * 60, y: home.y + 8 } : curious ? near : home;
    const pace = deer.fear > 0 ? 92 : 13;
    const [dx, dy] = [goal.x - deer.x, goal.y - deer.y];
    const left = Math.hypot(dx, dy);
    const going = left > 3;
    if (going) {
      deer.x += dx / left * Math.min(left, pace * dt);
      deer.y += dy / left * Math.min(left, pace * dt);
      deer.flip = dx < 0;
    } else if (curious) deer.flip = near.x > street.world.player.x - origin.x;
    const idle = Math.floor(street.now / 4 + i * 1.7) % 3 ? 1 : 0;
    const frame = !going ? (curious ? 0 : idle) : deer.fear > 0 ? (Math.floor(street.now * 9) % 2 ? 4 : 2) : 2 + Math.floor(street.now * 4) % 2;
    show(this.air, figure, atlasOf(this.air.place), { frame: `deer:${frame}`, x: deer.x, y: deer.y, flip: deer.flip, shade: 24, lift: frame === 4 ? 4 : 0 });
  }
}

/** Animals that have retired. */
class Dozers extends Few {
  constructor(air: Air, private readonly beds: readonly (Point & { frame: string; lift?: number })[]) { super(air, beds.length); }

  protected get out(): boolean { return this.air.street.sky.rain < 0.3; }

  protected draw(figure: Figure, i: number): void {
    const { frame, x, y, lift = 0 } = this.beds[i];
    show(this.air, figure, LIFE_ATLAS, { frame: `${frame}:${frame === 'cat' ? 4 : 3 + Math.floor(this.air.street.now / 1.6 + i) % 2}`, x, y, lift, shade: lift ? 0 : 18, depth: this.air.origin.y + y + lift });
  }
}

/** Little lights: toys that are shot into the evening and come down turning, or insects with a similar idea. */
class Lights implements Living {
  private readonly images: Phaser.GameObjects.Image[];

  constructor(private readonly air: Air, private readonly kind: 'toys' | 'fireflies', count: number) {
    const { scene } = air.street.world;
    this.images = Array.from({ length: count }, () => scene.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(DEPTH_GLOW + 0.6).setVisible(false));
  }

  private get out(): boolean {
    const { hour, sky, world: { state: { day } } } = this.air.street;
    if (sky.rain > 0.1) return false;
    return this.kind === 'toys' ? hour > 18 && hour < 23.25 : (hour > 19 || hour < 4) && ['summer', 'monsoon', 'spring'].includes(seasonOf(day).id);
  }

  update(): void {
    const { out, air: { street: { now }, origin } } = this;
    for (const [i, image] of this.images.entries()) {
      image.setVisible(out);
      if (!out) continue;
      if (this.kind === 'toys') this.toy(image, i, now, origin);
      else image.setPosition(Math.round(origin.x + 880 + Math.sin(now * 0.31 + i * 5) * 120), Math.round(origin.y + 226 + Math.cos(now * 0.43 + i * 3) * 34)).setScale(0.05).setTint(0xd8ff7a).setAlpha(Math.max(0, Math.sin(now * 1.3 + i * 2.1)));
    }
  }

  /** Up in one second, down in four. */
  private toy(image: Phaser.GameObjects.Image, i: number, now: number, origin: Point): void {
    const at = (now + i * 1.9) % 6.5;
    const height = at < 0.9 ? (at / 0.9) ** 0.6 : Math.max(0, 1 - (at - 0.9) / 3.6);
    const seed = Math.floor((now + i * 1.9) / 6.5) * 7 + i * 3;
    image.setPosition(Math.round(origin.x + 690 + (seed * 53) % 230 + Math.sin(at * 3 + i) * (at > 0.9 ? 9 : 1)), Math.round(origin.y + 232 - height * 160))
      .setTint([0x58a8ff, 0xff6ad0, 0x6affa0, 0xffc84a][seed % 4]).setScale(0.09 + (at * 9 % 1 > 0.5 ? 0.02 : 0)).setAlpha(at < 4.5 ? 0.95 : 0);
  }

  leave(): void {
    for (const image of this.images) image.destroy();
  }
}

/** Steam over whatever is being cooked. */
class Steam implements Living {
  private readonly emitters: Phaser.GameObjects.Particles.ParticleEmitter[];

  constructor(private readonly air: Air, private readonly pots: readonly (readonly [x: number, y: number, from: number, to: number])[]) {
    const { scene } = air.street.world;
    this.emitters = pots.map(([x, y]) => scene.add.particles(air.origin.x + x, air.origin.y + y, 'smog', {
      x: { min: -4, max: 4 }, speedX: { min: -3, max: 5 }, speedY: { min: -13, max: -7 }, scale: { start: 0.5, end: 2.2 }, alpha: { start: 0.55, end: 0 }, lifespan: 1700, frequency: 190, maxAliveParticles: 10, emitting: false,
    }).setDepth(air.origin.y + y + 40).setBlendMode('ADD'));
  }

  update(): void {
    const { hour } = this.air.street;
    for (const [i, [, , from, to]] of this.pots.entries()) this.emitters[i].emitting = hour >= from && hour < to;
  }

  leave(): void {
    for (const emitter of this.emitters) emitter.destroy();
  }
}

/** Things that hang over the street, and fairy lights on nights that have a name. */
class Hangings implements Living {
  private readonly images: Phaser.GameObjects.Image[];
  private readonly bulbs: Phaser.GameObjects.Image[] = [];

  constructor(private readonly air: Air, piece: string, private readonly spots: readonly Point[]) {
    const { origin, street: { world: { scene, state } } } = air;
    this.images = spots.map(({ x, y }) => scene.add.image(origin.x + x, origin.y + y, atlasOf(air.place), piece + ':0').setOrigin(0.5, 0).setDepth(DEPTH_CEILING + 1));
    if (!festivalOn(state.day)) return;
    for (let i = 0; i < 52; i++) {
      const sag = Math.sin(i % 8.66 / 8.66 * Math.PI) * 12;
      this.bulbs.push(scene.add.image(origin.x + 10 + i * 20, Math.round(origin.y + 88 + sag), 'glow').setBlendMode('ADD').setScale(0.075).setDepth(DEPTH_AIR - 1).setTint([0xffc84a, 0xff6a5a, 0x6affa0, 0x7ab8ff][i % 4]));
    }
  }

  update(): void {
    const { now } = this.air.street;
    for (const [i, bulb] of this.bulbs.entries()) bulb.setAlpha((0.25 + this.air.view.darkness * 0.75) * (Math.floor(now * 1.5 + i) % 4 ? 1 : 0.3));
    for (const [i, image] of this.images.entries()) image.y = Math.round(this.air.origin.y + this.spots[i].y + Math.sin(now * 1.2 + i) * 0.8);
  }

  leave(): void {
    for (const image of [...this.images, ...this.bulbs]) image.destroy();
  }
}

/** A flock on open ground, borrowed from the city. */
class Flock implements Living {
  private readonly birds: Pigeons;

  constructor({ street, origin }: Air, x: number, y: number, rx: number, ry: number, birds: number) {
    this.birds = new Pigeons(street, { x: origin.x + x, y: origin.y + y, rx, ry, birds });
  }

  update(dt: number): void { this.birds.update(dt); }
  /** By now the camera is elsewhere, and they notice. */
  leave(): void { this.birds.update(0); }
}

/** What is going on at each place besides the people. */
export const AMBIENT: Readonly<Record<TripId, (air: Air) => Living[]>> = {
  chandni: air => [
    new PassingRickshaw(air), new WireMonkeys(air), new Flock(air, 988, 200, 30, 10, 12), new DrumFire(air, { x: 918, y: 216 }), new Steam(air, [[284, 142, 10.5, 23], [318, 142, 10.5, 23], [378, 146, 8, 22.5]]),
    new Hangings(air, 'garland', [{ x: 560, y: 74 }, { x: 850, y: 78 }]), new Dozers(air, [{ frame: 'dog-cream', x: 560, y: 186 }, { frame: 'cat', x: 150, y: 176 }]),
  ],
  indiagate: air => [
    new LawnKites(air), new Lights(air, 'toys', 5), new Afloat(air, [{ frame: 'boat', y: 186, from: 200, to: 420, pace: 9 }, { frame: 'boat', y: 192, from: 470, to: 880, pace: 12 }], [10, 19], atlasOf(air.place)),
    new Steam(air, [[660, 196, 14, 23]]), new Hangings(air, '', []), new Dozers(air, [{ frame: 'dog-brown', x: 452, y: 284 }]),
  ],
  cp: air => [new Flock(air, 600, 232, 34, 12, 11), new Hangings(air, '', []), new Dozers(air, [{ frame: 'dog-black', x: 392, y: 190 }, { frame: 'dog-cream', x: 770, y: 262 }])],
  hauzkhas: air => [
    new Deer(air), new Afloat(air, [{ frame: 'duck', y: 150, from: 130, to: 260, pace: 7 }, { frame: 'duck', y: 160, from: 160, to: 300, pace: 6 }, { frame: 'duck', y: 172, from: 420, to: 520, pace: 8 }], [6, 19], LIFE_ATLAS),
    new Afloat(air, [{ painted: true, frame: 'boatRed', y: 184, from: 340, to: 341, pace: 0.02 }, { painted: true, frame: 'boatGreen', y: 158, from: 220, to: 480, pace: 8 }, { painted: true, frame: 'boatMeera', y: 190, from: 430, to: 431, pace: 0.02 }], [0, 24], atlasOf(air.place)),
    new Lights(air, 'fireflies', 9), new Steam(air, [[610, 200, 12, 21]]), new Hangings(air, '', []), new Dozers(air, [{ frame: 'dog-cream', x: 724, y: 262 }]),
  ],
  dillihaat: air => [
    new Steam(air, [[329, 146, 11, 21.5], [419, 146, 11, 21.5], [649, 146, 11, 21.5], [739, 146, 11, 21.5]]), new Flock(air, 700, 256, 24, 8, 7),
    new Hangings(air, 'bunting', [{ x: 300, y: 70 }, { x: 420, y: 74 }, { x: 650, y: 74 }, { x: 770, y: 70 }]), new Dozers(air, [{ frame: 'cat', x: 372, y: 178 }]),
  ],
};
