import { BallPhase } from './ballPhase.ts';
import { plan, runLikeHim, seenBefore, type Plan } from './batter.ts';
import { runUpFor } from './bowler.ts';
import { astray, DELIVERIES, lengthName, type Delivery, type DeliveryId, type LengthId } from './delivery.ts';
import { CAMERA, clamp, mix } from './field.ts';
import { FIELDS, type FieldId } from './fielding.ts';
import type { Action } from './hands.ts';
import type { Outcome, Rally } from './rally.ts';
import type { Tally } from './score.ts';
import type { Show } from './show.ts';
import { strokeFor } from './strike.ts';

const KINDS: Partial<Record<Action, DeliveryId>> = { defend: 'pace', push: 'offbreak', loft: 'legbreak', extra: 'slower' };
/** Where the needle should be, and half the width of the green for each kind. Clever balls are harder to let go of. */
const SWEET_SPOT = 0.8;
const GREEN: Partial<Record<DeliveryId, number>> = { pace: 0.055, slower: 0.05, offbreak: 0.045, legbreak: 0.038 };
/** At his toes or over his ribs there is less room for a mistake, and one at the toes ends up right under his bat. */
const BOLD = { near: 2.2, far: 8.3, green: 0.6 } as const;
const OVERSTEP = 0.945;
const MARKER = { side: 1.1, near: 0.9, far: 9.6, speed: 2.1, run: 6.5 } as const;
const LENGTH_WORDS: Record<LengthId, string> = { yorker: 'at his toes', full: 'pitched up', good: 'on a good length', short: 'short', bouncer: 'very short' };
/** Above the scoreboard, near the bowler's hand. */
const BAR_TOP = -10;
const CATCH_SLOW = 0.42;
const SURE = 0.11;

/** Kept from ball to ball, because a bowler has a plan. */
const habits: { kind: DeliveryId; line: number; length: number } = { kind: 'pace', line: 0.1, length: 4.4 };

/** The player has the ball: a spot on the pitch, a kind of delivery and a steady hand. */
export class BowlingPhase extends BallPhase {
  private readonly wanted: Delivery;
  private stopped: number | null = null;
  private mind: Plan | null = null;
  private swung = false;
  private slowed = false;
  /** Let go of exactly right. */
  private sharp = false;

  constructor(show: Show) {
    const wanted = { ...habits, pace: 1 };
    super(show, { delivery: wanted, runUp: runUpFor(wanted.kind) });
    this.wanted = wanted;
    if (show.contest.innings.balls && !show.contest.innings.facing.balls) this.introduce();
    else this.describe();
  }

  /** What Rohit knows about whoever has just walked in. */
  private introduce(): void {
    const { name, known } = this.show.contest.striker;
    this.show.say(`${name} is in. ${known}.`);
  }

  private describe(): void {
    const { contest } = this.show;
    const seen = seenBefore(this.wanted, contest.recent);
    const { label } = DELIVERIES[this.wanted.kind];
    this.show.say(`${label}, ${LENGTH_WORDS[lengthName(this.wanted.length)]}${seen > 1 ? ' · he is waiting for that one' : ''} · arrows aim · Z X C V change the ball · F field: ${contest.field} · Space bowls`);
  }

  press(action: Action): void {
    if (this.stage === 'after') return this.hurry();
    if (this.stage === 'wait') return this.prepare(action);
    if (action !== 'swing' && action !== 'click') return;
    if (this.stage === 'run' && this.stopped === null) this.letGo();
    else if (this.rally?.team.grab()) this.show.audio.cue('tap', { volume: 0.2 });
  }

  private prepare(action: Action): void {
    const { show, wanted } = this;
    const kind = KINDS[action];
    if (kind) {
      wanted.kind = habits.kind = kind;
      this.planned.runUp = runUpFor(kind);
    } else if (action === 'field') this.changeField();
    else if ((action === 'swing' || action === 'click') && this.clock > 0.25) return this.start();
    else return;
    show.audio.cue('tick', { volume: 0.12 });
    this.describe();
  }

  private changeField(): void {
    const { contest, troupe } = this.show;
    const names = Object.keys(FIELDS) as FieldId[];
    contest.field = names[(names.indexOf(contest.field) + 1) % names.length];
    troupe.lineUp(contest.fielders(), !contest.partner);
  }

  private start(): void {
    Object.assign(habits, { line: this.wanted.line, length: this.wanted.length });
    this.show.say('Space when the needle is in the green. Red is over the line.');
    this.begin();
  }

  protected waiting(_dt: number, real: number): void {
    const { hands, troupe, contest } = this.show;
    const { wanted } = this;
    const before = lengthName(wanted.length);
    if (hands.pointing) this.point();
    else {
      wanted.line = clamp(wanted.line + hands.across * MARKER.speed * real, -MARKER.side, MARKER.side);
      wanted.length = clamp(wanted.length + hands.along * MARKER.run * real, MARKER.near, MARKER.far);
    }
    if (lengthName(wanted.length) !== before) this.describe();
    troupe.waits(this.planned.runUp);
    troupe.stance(0.1, false, false);
    if (contest.innings.balls === 0 && this.clock < 1) troupe.batter.loop('stance', 4);
  }

  private point(): void {
    const { x, y } = this.show.hands.pointer;
    const deep = CAMERA.zoom * CAMERA.y / Math.max(18, y);
    this.wanted.length = clamp(deep + CAMERA.z, MARKER.near, MARKER.far);
    this.wanted.line = clamp(x * deep / CAMERA.zoom, -MARKER.side, MARKER.side);
  }

  private get needle(): number {
    return this.stopped ?? this.clock / this.planned.runUp.seconds;
  }

  private letGo(): void {
    this.stopped = this.clock / this.planned.runUp.seconds;
    const off = Math.abs(this.stopped - SWEET_SPOT);
    const { audio, call } = this.show;
    const good = off <= this.green;
    audio.cue(good ? 'pop' : 'tick', { volume: 0.2, rate: good ? 1.3 : 0.8 });
    if (this.stopped < OVERSTEP) call(good ? 'On the spot' : off < 0.16 ? 'Close' : 'Astray', { x: 2.4, y: 1.1, z: 12 }, good ? 'gold' : 'info');
  }

  private get green(): number {
    const { kind, length } = this.wanted;
    return (GREEN[kind] ?? 0.045) * (length < BOLD.near || length > BOLD.far ? BOLD.green : 1);
  }

  protected running(): void {
    this.show.troupe.stance(0.1, false, false);
    if (this.stopped !== null && this.stopped >= OVERSTEP) {
      this.conclude({ runs: 1, out: null, who: null, boundary: 0, wide: true, window: false, note: 'Over the line. One run, and again', way: null });
      return;
    }
    if (this.clock < this.planned.runUp.seconds - 0.05) return;
    const off = Math.abs((this.stopped ?? 0.1) - SWEET_SPOT);
    this.sharp = off <= this.green;
    const error = this.sharp ? 0 : clamp((off - this.green) * 2.6, 0.1, 0.75);
    this.planned.delivery = astray(this.wanted, error, Math.random() < 0.5 ? -1 : 1, this.wanted.length < BOLD.near || Math.random() < 0.6 ? 1 : -1);
  }

  protected playing(rally: Rally, _dt: number): void {
    const { contest, troupe } = this.show;
    const { innings } = contest;
    if (!this.mind) this.mind = this.think(rally);
    const { attempt, at } = this.mind;
    if (rally.stage === 'flight') {
      rally.standing = attempt.stance;
      const set = clamp(rally.time * 2.5, 0, 1);
      if (!this.swung) troupe.stance(mix(0.1, attempt.stance, set), set < 1, rally.ball.p.z < 9, (attempt.forward ?? 0) * set);
      if (!this.swung && at !== null && rally.time >= at) this.answer(rally);
      return;
    }
    runLikeHim(rally, contest.striker.risk, innings.target !== null && innings.runs + rally.running.runs >= innings.target);
    this.watchCatch(rally);
  }

  private think(rally: Rally): Plan {
    const { contest } = this.show;
    return plan({
      player: contest.striker, delivery: this.planned.delivery, before: contest.recent, innings: contest.innings, rules: contest.rules,
      fielders: rally.team.fielders.map(({ p }) => p), weather: contest.weather, sharp: this.sharp, roll: Math.random,
    });
  }

  private answer(rally: Rally): void {
    this.swung = true;
    const { attempt } = this.mind!;
    rally.swing(attempt);
    this.show.troupe.swing(strokeFor(attempt.shot, attempt.aim, rally.ball.p.y));
  }

  /** A ball in the air with somebody under it: time slows down, and it is up to the player's hands. */
  private watchCatch({ team: { skier } }: Rally): void {
    const { lens, say } = this.show;
    if (!skier || skier.left > 1.3) return;
    if (!this.slowed) say('Catch it: Space when the rings meet.');
    this.slowed = true;
    if (skier.left > 0.02) lens.slow(CATCH_SLOW, 0.1);
  }

  protected after(_outcome: Outcome, tally: Tally): void {
    if (tally.out) this.show.count('wickets');
  }

  protected draw(): void {
    const { marks, lens } = this.show;
    if (this.stage === 'wait' || this.stage === 'run') marks.pitchMark(this.wanted.line, this.wanted.length, 1);
    if (this.stage === 'run') marks.bar(0, BAR_TOP, this.needle, [SWEET_SPOT - this.green, SWEET_SPOT + this.green]);
    const skier = this.stage === 'play' ? this.rally?.team.skier : null;
    if (skier && this.slowed && lens.pace < 0.99) marks.catching({ x: skier.at.x, y: Math.min(skier.at.y, 2), z: skier.at.z }, skier.left, SURE);
  }
}
