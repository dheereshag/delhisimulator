import { Brain, type Temper } from './brain.ts';
import { regrip, wear, type Hand, type LineSpec } from './duel.ts';
import {
  clamp, crashed, fly, METRES, newCraft, SKY, speedOf, type KiteSpec, type Point, type Random, type Stick, type Wind,
} from './flight.ts';
import { crossing, distanceTo, hang, type Curve } from './string.ts';

/** Somebody to fly against. */
export interface Rival {
  id: string;
  name: string;
  /** Picture on his kite. */
  design: string;
  kite: KiteSpec;
  line: LineSpec;
  temper: Temper;
}

/** A kite and the picture on it. */
export interface Mount { kite: KiteSpec; design: string }

export interface Rules {
  /** Kites he can lose, in the order he sends them up. */
  rack: readonly Mount[];
  line: LineSpec;
  /** Cuts that win the round. 0 plays on until the kites run out. */
  target: number;
  /** When time is up, more cuts than losses win as well. */
  lead?: boolean;
  seconds: number;
  /** Who comes next, by how many have come before. Null when nobody is left. */
  next: (index: number) => Rival | null;
  /** Kites against him at the same time, by how many have come before. */
  atOnce: (came: number) => number;
  birds?: boolean;
  /** The line is of the kind that does not let go of a wing. */
  snags?: boolean;
}

/** Someone's kite, line and hands. */
export interface Flier extends Hand {
  name: string;
  design: string;
  /** Share of the line that is still sound. */
  left: number;
  brain: Brain | null;
  rival: Rival | null;
  /** Seconds left in which it climbs from the roof and nothing can touch it. */
  rising: number;
  curve: Curve;
}

/** Two lines sawing at each other. */
export interface Tangle {
  foe: Flier;
  at: Point;
  since: number;
  /** Seconds since they last touched. */
  loose: number;
  /** Which way it is going this moment: share of a line a second, positive when he is losing it. */
  push: number;
}

/** A cut kite on its way down. */
export interface Loose { x: number; y: number; vx: number; vy: number; angle: number; spin: number; age: number; design: string; mine: boolean }

export interface Flock { x: number; y: number; vx: number; size: number; scared: boolean }

export type MatchEvent =
  | { type: 'launch'; flier: Flier }
  | { type: 'touch'; tangle: Tangle; slash: number }
  | { type: 'cut'; flier: Flier; at: Point; streak: number }
  | { type: 'lost'; how: 'cut' | 'crash'; at: Point; by: Flier | null }
  | { type: 'caught'; design: string; at: Point }
  | { type: 'birds'; flock: Flock }
  | { type: 'scared'; at: Point }
  | { type: 'snagged'; at: Point }
  | { type: 'end'; won: boolean };

const RISE = 1.1;
/** Where he stands, and the roofs the others fly from. */
export const HOME: Point = { x: SKY.w / 2 - 120, y: SKY.floor + 30 };
export const ROOFS = [SKY.w / 2 + 130, SKY.w / 2 - 330, SKY.w / 2 + 330, SKY.w / 2 - 30] as const;
const THEIR_HANDS = SKY.floor + 14;
/** Lines drag on each other and come free only after this many seconds apart. */
const HOOKED = 0.4;
/** Speed that counts as slashing through a line, and the most a slash can take. */
const SLASH = { from: 90, full: 230, most: 0.14 } as const;
/** A line at rest is let out a little, so that the worn part is not at the crossing any more. */
const MEND = 0.03;
const CATCH = 19;
const BIRD = { from: 22, soon: 10, every: 24, reach: 13, cost: 0.2 } as const;
const SCORE = { cut: 100, streak: 50, caught: 60, scared: -50 } as const;

/** A round of kite fighting without any pictures. The scene feeds it a stick and draws what comes of it. */
export class Match {
  readonly me: Flier;
  readonly foes: Flier[] = [];
  readonly tangles: Tangle[] = [];
  readonly loose: Loose[] = [];
  readonly wind: Wind;
  readonly rules: Rules;
  flock: Flock | null = null;
  lost = 0;
  cuts = 0;
  caught = 0;
  scares = 0;
  streak = 0;
  bestStreak = 0;
  score = 0;
  time = 0;
  /** Seconds since the truce ended, which are the ones that count. */
  private played = 0;
  /** Highest he has been, in metres. */
  top = 0;
  over = false;
  won = false;
  /** A wing is caught in a line that will not let go. */
  snagged = false;
  /** While he finds his hands, nobody attacks. */
  truce = true;
  private readonly random: Random;
  private came = 0;
  private nextIn = 1.2;
  private flockIn: number;
  private events: MatchEvent[] = [];

  constructor(rules: Rules, wind: Wind, random: Random = Math.random) {
    this.rules = rules;
    this.wind = wind;
    this.random = random;
    this.flockIn = rules.snags ? BIRD.soon : BIRD.from;
    const [first] = rules.rack;
    this.me = this.flier('', first.design, first.kite, rules.line, HOME);
  }

  private flier(name: string, design: string, kite: KiteSpec, spec: LineSpec, hands: Point): Flier {
    const craft = newCraft(kite, hands);
    return { name, design, spec, craft, line: 'hold', grip: 1, left: 1, brain: null, rival: null, rising: RISE, curve: hang(craft.anchor, craft, 0) };
  }

  /** Moves everything on and returns what happened. */
  step(dt: number, stick: Stick): MatchEvent[] {
    this.events = [];
    this.wind.update(dt);
    if (this.over) return this.windDown(dt);
    this.time += dt;
    if (!this.truce) this.played += dt;
    this.invite(dt);
    this.move(this.me, stick, dt);
    this.top = Math.max(this.top, this.metres);
    for (const foe of this.foes) this.move(foe, foe.brain!.think(dt, this.sight(foe)), dt);
    this.tangle(dt);
    this.saw(dt);
    this.fall(dt);
    this.birds(dt);
    this.check();
    return this.events;
  }

  /** Nobody fights any more, but the wind does not stop for a result. */
  private windDown(dt: number): MatchEvent[] {
    const rest: Stick = { turn: 0, line: 'hold' };
    for (const flier of this.kites > 0 ? [this.me, ...this.foes] : this.foes) this.move(flier, rest, dt);
    this.fall(dt);
    this.glide(dt);
    return this.events;
  }

  get metres(): number {
    return Math.max(0, Math.round((SKY.floor - this.me.craft.y) * METRES));
  }

  /** Kites he still has, the one in the air included. */
  get kites(): number {
    return this.rules.rack.length - this.lost;
  }

  get secondsLeft(): number {
    return Math.max(0, Math.ceil(this.rules.seconds - this.played));
  }

  private sight(foe: Flier) {
    const ready = !this.truce && this.me.rising <= 0;
    return { me: foe, left: foe.left, foe: ready ? this.me : null, touching: this.tangles.some(tangle => tangle.foe === foe) };
  }

  private invite(dt: number): void {
    this.nextIn -= dt;
    const atOnce = this.rules.atOnce(this.came);
    if (this.nextIn > 0 || this.foes.length >= atOnce) return;
    const rival = this.rules.next(this.came);
    if (!rival) return;
    const free = ROOFS.filter(roof => !this.foes.some(({ craft }) => craft.anchor.x === roof));
    const x = atOnce === 1 ? ROOFS[0] : free[Math.floor(this.random() * free.length)];
    const foe = this.flier(rival.name, rival.design, rival.kite, rival.line, { x, y: THEIR_HANDS });
    foe.rival = rival;
    foe.brain = new Brain(rival.temper, this.random);
    this.foes.push(foe);
    this.came++;
    this.nextIn = 5;
    this.events.push({ type: 'launch', flier: foe });
  }

  private move(flier: Flier, stick: Stick, dt: number): void {
    const { craft } = flier;
    flier.rising -= dt;
    const rising = flier.rising > 0;
    regrip(flier, rising ? 'pull' : stick.line, dt);
    const crossed = this.tangles.some(({ foe }) => foe === flier || flier === this.me);
    fly(craft, rising ? { turn: 0, line: 'pull' } : stick, this.wind, dt, crossed);
    flier.curve = hang(craft.anchor, craft, craft.slack, this.wind.side(craft.y));
  }

  // --- Lines against lines ---

  private tangle(dt: number): void {
    if (this.truce) return;
    for (const foe of this.foes) {
      const at = foe.rising > 0 || this.me.rising > 0 ? null : crossing(this.me.curve, foe.curve);
      const known = this.tangles.find(tangle => tangle.foe === foe);
      if (at && known) Object.assign(known, { at, loose: 0, since: known.since + dt });
      else if (at && at.y < SKY.floor - 60) this.touch(foe, at);
      else if (known && (known.loose += dt) > HOOKED) this.tangles.splice(this.tangles.indexOf(known), 1);
    }
  }

  /** Whoever comes in fast has already cut a little. */
  private touch(foe: Flier, at: Point): void {
    const tangle = { foe, at, since: 0, loose: 0, push: 0 };
    this.tangles.push(tangle);
    const slash = (flier: Flier): number => clamp((speedOf(flier.craft) - SLASH.from) / (SLASH.full - SLASH.from)) * SLASH.most;
    const [mine, his] = [slash(this.me), slash(foe)];
    foe.left -= mine * this.me.spec.bite / foe.spec.tough;
    this.me.left -= his * foe.spec.bite / this.me.spec.tough;
    this.events.push({ type: 'touch', tangle, slash: mine });
  }

  private saw(dt: number): void {
    const { me } = this;
    for (const tangle of this.tangles) {
      const { foe, loose } = tangle;
      const [mine, his] = loose ? [0, 0] : [wear(me, foe), wear(foe, me)];
      tangle.push = mine - his;
      foe.left -= mine * dt;
      me.left -= his * dt;
    }
    if (!this.tangles.length) for (const flier of [me, ...this.foes]) if (flier.line !== 'pull') flier.left = Math.min(1, flier.left + MEND * dt);
    // Pulling into a gust strains any line.
    if (me.line === 'pull' && this.wind.gust > 0.45) me.left -= 0.06 * this.wind.gust * dt;
  }

  private check(): void {
    // When both give way in the same instant, the one who was sawing gets it.
    for (const foe of this.foes.filter(({ left, craft }) => left <= 0 || crashed(craft))) this.drop(foe);
    if (this.me.left <= 0) this.lose('cut');
    else if (crashed(this.me.craft)) this.lose('crash');
    if (this.over) return;
    const { target, lead, seconds } = this.rules;
    if (target && this.cuts >= target) this.end(true);
    else if (this.played >= seconds) this.end(!target || !!lead && this.cuts > this.lost);
  }

  private drop(foe: Flier): void {
    this.foes.splice(this.foes.indexOf(foe), 1);
    const tangle = this.tangles.findIndex(other => other.foe === foe);
    const at = tangle >= 0 ? this.tangles.splice(tangle, 1)[0].at : { x: foe.craft.x, y: foe.craft.y };
    this.cuts++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.score += SCORE.cut + SCORE.streak * (this.streak - 1);
    this.me.left = Math.min(1, this.me.left + 0.35);
    this.nextIn = 2.6;
    this.letGo(foe, false);
    this.events.push({ type: 'cut', flier: foe, at, streak: this.streak });
  }

  private lose(how: 'cut' | 'crash'): void {
    const { me } = this;
    const by = this.tangles[0]?.foe ?? null;
    const at = this.tangles[0]?.at ?? { x: me.craft.x, y: me.craft.y };
    this.lost++;
    this.streak = 0;
    this.tangles.length = 0;
    if (how === 'cut') this.letGo(me, true);
    this.events.push({ type: 'lost', how, at, by });
    if (this.kites <= 0) return this.end(false);
    const { kite, design } = this.rules.rack[this.lost];
    Object.assign(me, { craft: newCraft(kite, me.craft.anchor), design, left: 1, rising: RISE });
  }

  private end(won: boolean): void {
    this.over = true;
    this.won = won;
    this.tangles.length = 0;
    this.events.push({ type: 'end', won });
  }

  // --- What drifts ---

  private letGo({ craft: { x, y, vx, vy, heading, whirl }, design }: Flier, mine: boolean): void {
    this.loose.push({ x, y, vx, vy: vy * 0.4, angle: heading, spin: whirl * 3, age: 0, design, mine });
  }

  /** Cut kites tumble away downwind, and whoever flies into one brings it home. */
  private fall(dt: number): void {
    const { craft, rising } = this.me;
    for (const kite of [...this.loose]) {
      kite.age += dt;
      const flutter = Math.sin(kite.age * 2.6);
      kite.vx += (this.wind.side(kite.y) * 1.7 + flutter * 46 - kite.vx) * dt * 1.4;
      kite.vy += (38 + Math.cos(kite.age * 5.2) * 24 - kite.vy) * dt * 1.6;
      kite.x += kite.vx * dt;
      kite.y += kite.vy * dt;
      kite.angle += (kite.spin + flutter * 2.4) * dt;
      const near = !this.over && !kite.mine && kite.age > 0.5 && rising <= 0 && Math.hypot(kite.x - craft.x, kite.y - craft.y) < CATCH;
      if (near) this.bringHome(kite);
      if (near || kite.y > SKY.floor + 20 || kite.x < -60 || kite.x > SKY.w + 60) this.loose.splice(this.loose.indexOf(kite), 1);
    }
  }

  private bringHome({ design, x, y }: Loose): void {
    this.caught++;
    this.score += SCORE.caught;
    this.events.push({ type: 'caught', design, at: { x, y } });
  }

  /** They have the right of way. */
  private birds(dt: number): void {
    if (this.rules.birds === false) return;
    if (!this.flock) {
      this.flockIn -= dt;
      if (this.flockIn < 0) this.sendFlock();
      return;
    }
    const { flock } = this;
    this.glide(dt);
    if (!flock.scared && this.me.rising <= 0 && distanceTo(this.me.curve, flock) < BIRD.reach) this.scare(flock);
  }

  private glide(dt: number): void {
    const { flock } = this;
    if (!flock) return;
    flock.x += flock.vx * dt;
    flock.y += (flock.scared ? -46 : -5) * dt;
    if (flock.x < -90 || flock.x > SKY.w + 90) this.flock = null;
  }

  /** Birds keep to their own height, except that a line which cuts everything is sooner or later in somebody’s way. */
  private sendFlock(): void {
    const east = this.random() < 0.5;
    const y = this.rules.snags ? (this.me.craft.y + HOME.y) / 2 : 190 + this.random() * 250;
    this.flockIn = BIRD.every * (0.7 + this.random() * 0.6);
    this.flock = { x: east ? -60 : SKY.w + 60, y, vx: (east ? 1 : -1) * (54 + this.random() * 18), size: 5 + Math.floor(this.random() * 5), scared: false };
    this.events.push({ type: 'birds', flock: this.flock });
  }

  private scare(flock: Flock): void {
    const at = { x: flock.x, y: flock.y };
    flock.scared = true;
    flock.vx *= 1.7;
    if (this.rules.snags) {
      this.snagged = true;
      this.events.push({ type: 'snagged', at });
      return this.end(false);
    }
    this.scares++;
    this.score = Math.max(0, this.score + SCORE.scared);
    this.me.left = Math.max(0.08, this.me.left - BIRD.cost);
    this.events.push({ type: 'scared', at });
  }
}

