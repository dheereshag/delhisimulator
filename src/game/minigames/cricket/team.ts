import { foresee, lob, speedOf, type Step } from './ball.ts';
import { distance, PITCH, type Flat } from './field.ts';
import { behindStumps, catchChance, grabChance, intercept, paceOf, pickUp, REACH, runTo, stopChance, throwSpeed, type Chance, type Fielder } from './fielding.ts';
import type { Rally } from './rally.ts';

const THINK = 0.1;
const LOOK_AHEAD = 5;
/** Two people who could both get there within this many seconds of each other will both try. */
const BOTH = 1.3;
const SHOULDERS = 1.25;
/** Seconds more that the bowler needs, because he is still falling over. */
const FOLLOW = 0.5;

/** A high ball that somebody can get under, for the player to time. */
export interface Skier { who: Fielder; left: number; at: Step }

/** The five people on the other side of the ball. */
export class Team {
  readonly fielders: Fielder[];
  holder: Fielder | null = null;
  /** The end a throw is on its way to. */
  thrown: 0 | 1 | null = null;
  /** Somebody has had a hand on it since the bat. */
  touched = false;
  /** Seconds it takes to find a volunteer for the drain. */
  fishing = 0;
  skier: Skier | null = null;
  private readonly rally: Rally;
  private path: Step[] = [];
  private chances = new Map<Fielder, Chance>();
  private chaser: Fielder | null = null;
  /** Somebody else who has shouted for the same catch. */
  private rival: Fielder | null = null;
  private think = 0;
  private held = 0;
  private grabbed: number | null = null;

  constructor(rally: Rally, fielders: Fielder[]) {
    this.rally = rally;
    this.fielders = fielders;
  }

  /** The sound of the bat: everybody needs a moment to understand it, and the bowler has to land first. */
  hear(): void {
    for (const fielder of this.fielders) fielder.busy = 0.42 - 0.18 * fielder.skill.legs + (fielder === this.fielders.at(-1) ? FOLLOW : 0);
    this.look();
  }

  get settled(): boolean {
    return !!this.holder && this.held > 0.45 && !this.rally.running.moving;
  }

  private get flying(): boolean {
    const { ball, setup: { rules } } = this.rally;
    return !this.touched && ball.bounces === 0 && !ball.rolling && (!ball.touchedWall || rules.has('alive'));
  }

  /** After one bounce, with one hand, if that was agreed. */
  private get tipped(): boolean {
    const { ball, setup: { rules } } = this.rally;
    return rules.has('tip') && !this.touched && ball.bounces === 1 && !ball.rolling && !ball.touchedWall && ball.p.y > 0.25;
  }

  update(dt: number): void {
    this.think -= dt;
    if (this.think <= 0) this.look();
    for (const fielder of this.fielders) {
      fielder.busy = Math.max(0, fielder.busy - dt);
      this.act(fielder, dt);
      if (this.rally.outcome) return;
    }
    this.countDown(dt);
    this.clash();
    if (this.holder) this.hold(dt);
  }

  // --- Reading the ball ---

  private look(): void {
    this.think = THINK;
    if (this.holder || this.rally.dog.hasBall) return;
    this.path = foresee(this.rally.ball, LOOK_AHEAD, this.rally.setup.weather);
    this.chances.clear();
    for (const fielder of this.fielders) {
      const chance = intercept(fielder, this.path);
      if (chance) this.chances.set(fielder, chance);
    }
    this.chaser = this.quickest(this.fielders);
    this.spotSkier();
  }

  private quickest(from: readonly Fielder[]): Fielder | null {
    let best: Fielder | null = null;
    for (const fielder of from) {
      if (this.chances.has(fielder) && (!best || this.chances.get(fielder)!.seconds < this.chances.get(best)!.seconds)) best = fielder;
    }
    return best;
  }

  private spotSkier(): void {
    if (!this.chaser || !this.flying) return;
    const { step } = this.chances.get(this.chaser)!;
    if (step.bounces > 0 || step.y < 0.3) return;
    this.rival = this.alsoUnder(this.chaser, step);
    if (this.skier) Object.assign(this.skier, { who: this.chaser, at: step, left: step.t });
    else if (step.t > 0.75 && this.path.some(({ y }) => y > 3)) {
      this.skier = { who: this.chaser, at: step, left: step.t };
      this.rally.emit({ kind: 'skier', who: this.chaser, seconds: step.t });
    }
  }

  /** Nobody gets in the way of the player's own catches. */
  private alsoUnder(chaser: Fielder, { x, z, t }: Step): Fielder | null {
    if (this.rally.setup.handy) return null;
    const rival = this.quickest(this.fielders.filter(fielder => fielder !== chaser));
    return rival && distance(rival.p, { x, z }) / paceOf(rival) < t + BOTH ? rival : null;
  }

  /** "Mine!" said two people. The better the side, the more often one of them means it. */
  private clash(): void {
    const { chaser, rival, rally: { setup: { roll } } } = this;
    if (!chaser || !rival || !this.skier || distance(chaser.p, rival.p) > SHOULDERS) return;
    this.rival = null;
    if (roll() < 0.3 + 0.7 * chaser.skill.hands) return;
    for (const one of [chaser, rival]) Object.assign(one, { doing: 'down', busy: 1, v: { x: 0, z: 0 } });
    this.skier = null;
    this.rally.emit({ kind: 'clash', who: chaser });
  }

  private countDown(dt: number): void {
    if (!this.skier) return;
    this.skier.left -= dt;
    if (!this.flying) this.skier = null;
  }

  /** The player closes his hands. Too early or too late is remembered. */
  grab(): boolean {
    if (!this.skier || this.grabbed !== null) return false;
    this.grabbed = this.skier.left;
    return true;
  }

  // --- What each of them does ---

  private act(fielder: Fielder, dt: number): void {
    if (fielder.busy > 0 || fielder === this.holder) {
      fielder.v = { x: 0, z: 0 };
      return;
    }
    const { ball } = this.rally;
    if (this.thrown !== null && distance(fielder.p, behindStumps(this.thrown)) < 1.2) return this.receive(fielder, dt);
    runTo(fielder, this.placeFor(fielder), dt);
    if (this.holder || this.rally.dog.hasBall || ball.stuck > 0 || ball.p.y > REACH.high) return;
    const far = distance(fielder.p, ball.p);
    if (far < REACH.arm) this.reach(fielder, false);
    else if (fielder === this.chaser && far < REACH.dive && this.slipping(fielder, far)) this.reach(fielder, true);
  }

  private placeFor(fielder: Fielder): Flat {
    if (this.rally.dog.hasBall) return fielder === this.chaser ? this.rally.dog.p : fielder.p;
    if (fielder === this.chaser && !this.holder) return this.chances.get(fielder)?.step ?? this.rally.ball.p;
    if (fielder === this.rival && this.skier) return this.skier.at;
    for (const end of [0, 1] as const) if (this.keeperOf(end) === fielder) return behindStumps(end);
    return this.chaser ? { x: (fielder.home.x * 2 + this.rally.ball.p.x) / 3, z: (fielder.home.z * 2 + this.rally.ball.p.z) / 3 } : fielder.home;
  }

  /** Whoever is nearest to an end and has nothing better to do looks after its stumps. */
  private keeperOf(end: 0 | 1): Fielder | null {
    const free = this.fielders.filter(fielder => fielder !== this.chaser && fielder !== this.holder);
    const nearest = (to: 0 | 1, others: readonly Fielder[]): Fielder | null =>
      others.reduce<Fielder | null>((best, one) => !best || distance(one.p, behindStumps(to)) < distance(best.p, behindStumps(to)) ? one : best, null);
    const far = nearest(1, free);
    return end === 1 ? far : nearest(0, free.filter(fielder => fielder !== far));
  }

  /** The ball is about to get away from him: now or never. */
  private slipping({ p }: Fielder, far: number): boolean {
    const { ball } = this.rally;
    if (speedOf(ball) < 4) return false;
    const soon = { x: ball.p.x + ball.v.x * 0.06, z: ball.p.z + ball.v.z * 0.06 };
    return distance(p, soon) >= far - 0.02 && ball.p.y < 1.6;
  }

  private reach(fielder: Fielder, diving: boolean): void {
    const { rally } = this;
    if (diving) rally.emit({ kind: 'dive', who: fielder });
    const [flying, tipped] = [this.flying, this.tipped];
    const speed = speedOf(rally.ball);
    if (flying || tipped) return this.tryCatch(fielder, speed, diving, tipped);
    if (this.fishing > 0) {
      fielder.busy = this.fishing;
      fielder.doing = 'gather';
      this.fishing = 0;
      return;
    }
    if (rally.setup.roll() < stopChance(fielder.skill, speed, diving)) this.gather(fielder, diving);
    else this.fumble(fielder, diving, 0.45);
  }

  private tryCatch(fielder: Fielder, speed: number, diving: boolean, oneHand: boolean): void {
    const { rally, skier } = this;
    const natural = catchChance(fielder.skill, speed, diving, oneHand);
    const mine = rally.setup.handy && skier?.who === fielder;
    if (rally.setup.roll() < (mine ? grabChance(natural, this.grabbed) : natural)) {
      this.gather(fielder, diving);
      rally.emit({ kind: 'catch', who: fielder, oneHand: oneHand || (mine && this.grabbed !== null) });
      return rally.caught();
    }
    this.fumble(fielder, diving, 0.25);
    rally.emit({ kind: 'drop', who: fielder });
  }

  private fumble(fielder: Fielder, diving: boolean, keep: number): void {
    const { ball, setup: { roll } } = this.rally;
    this.touched = true;
    this.skier = null;
    ball.v = { x: ball.v.x * keep + (roll() - 0.5) * 4, y: Math.abs(ball.v.y) * 0.2 + 1.2, z: ball.v.z * keep + (roll() - 0.5) * 3 };
    ball.rolling = false;
    fielder.doing = diving ? 'down' : 'fumble';
    fielder.busy = diving ? 0.9 : 0.5;
  }

  private gather(fielder: Fielder, diving: boolean): void {
    this.touched = true;
    this.thrown = null;
    this.holder = fielder;
    this.held = 0;
    fielder.doing = diving ? 'down' : 'gather';
    fielder.busy = diving ? 0.9 : pickUp(fielder);
    this.rally.emit({ kind: 'gather', who: fielder });
  }

  // --- Getting it back ---

  private hold(dt: number): void {
    const fielder = this.holder!;
    this.held += dt;
    const { ball, running } = this.rally;
    ball.p = { x: fielder.p.x + 0.2, y: fielder.doing === 'down' ? 0.15 : 0.9, z: fielder.p.z };
    ball.v = { x: 0, y: 0, z: 0 };
    if (fielder.busy > 0) return;
    if (!running.moving) {
      fielder.doing = 'hold';
      return;
    }
    const end = this.weakerEnd();
    if (distance(fielder.p, behindStumps(end)) < 1.1) return this.breakStumps(end);
    this.throwTo(end, fielder);
  }

  /** Where a batter is furthest from home. */
  private weakerEnd(): 0 | 1 {
    const { running } = this.rally;
    const worst = running.runners.filter(({ moving }) => moving).reduce((a, b) => running.left(a) > running.left(b) ? a : b);
    return worst.end;
  }

  private throwTo(end: 0 | 1, fielder: Fielder): void {
    const { ball, setup: { roll } } = this.rally;
    const from = { x: fielder.p.x, y: 1.55, z: fielder.p.z };
    const far = distance(from, { x: 0, z: PITCH.stumps[end] });
    const wild = far * 0.05 * (1.25 - fielder.skill.arm);
    const to = { x: (roll() - 0.5) * 2 * wild, y: 0.5 + (roll() - 0.3) * wild * 0.5, z: PITCH.stumps[end] };
    Object.assign(ball, { p: from, v: lob(from, to, far / throwSpeed(fielder)), rolling: false, bounces: 0, turn: 0, stuck: -1 });
    this.holder = null;
    this.thrown = end;
    fielder.doing = 'throw';
    fielder.busy = 0.4;
    this.rally.emit({ kind: 'throw', who: fielder });
    this.look();
  }

  /** At the stumps with a throw coming in: takes it if he can, and breaks them. */
  private receive(fielder: Fielder, dt: number): void {
    const { ball, setup: { roll } } = this.rally;
    const post = behindStumps(this.thrown!);
    runTo(fielder, { x: post.x * 0.3 + Math.max(-0.7, Math.min(0.7, ball.p.x)), z: post.z }, dt);
    if (distance(fielder.p, ball.p) > 0.7 || ball.p.y > REACH.high) return;
    const end = this.thrown!;
    if (roll() > 0.82 + 0.18 * fielder.skill.hands) {
      this.thrown = null;
      return this.fumble(fielder, false, 0.35);
    }
    this.gather(fielder, false);
    fielder.busy = 0.12;
    this.breakStumps(end);
  }

  private breakStumps(end: 0 | 1): void {
    const { rally } = this;
    const stranded = rally.running.stranded(end);
    if (!stranded) return;
    rally.emit({ kind: 'knock', knock: { kind: 'stumps', end, at: { x: 0, y: 0.5, z: PITCH.stumps[end] }, speed: 8 } });
    rally.runOut(stranded.who);
  }

  /** A direct hit counts as much as a safe pair of hands. */
  stumpsHit(end: 0 | 1): void {
    if (!this.touched) return;
    this.thrown = null;
    const stranded = this.rally.running.stranded(end);
    if (stranded) this.rally.runOut(stranded.who);
  }

  /** Seconds until the ball could be back at the stumps. */
  returnTime(): number {
    const { ball } = this.rally;
    if (this.thrown !== null) return distance(ball.p, { x: 0, z: PITCH.stumps[this.thrown] }) / Math.max(6, speedOf(ball));
    const fielder = this.holder ?? this.chaser;
    if (!fielder) return 4;
    const chance = this.holder ? null : this.chances.get(fielder);
    const from = this.holder ? fielder.p : chance?.step ?? ball.p;
    const wait = this.holder ? Math.max(0, fielder.busy) : (chance ? Math.max(0, chance.seconds - (THINK - this.think)) : 3) + pickUp(fielder) + this.fishing;
    const shortest = Math.min(...PITCH.stumps.map(z => distance(from, { x: 0, z })));
    return wait + shortest / throwSpeed(fielder) + 0.1;
  }
}
