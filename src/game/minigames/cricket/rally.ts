import { moveBall, speedOf, type Ball, type Knock, type Weather } from './ball.ts';
import { release, HUSH, type Delivery } from './delivery.ts';
import { Dog } from './dog.ts';
import { clamp, PITCH, type Flat } from './field.ts';
import type { Fielder } from './fielding.ts';
import type { Agreed } from './rules.ts';
import { Running, type Runner } from './running.ts';
import { DOWNSWING, SHOTS, strike, type Attempt, type Meeting, type ShotId } from './strike.ts';
import { Team } from './team.ts';

export type HowOut = 'bowled' | 'caught' | 'run out' | 'six and out' | 'broke 402' | 'three dots';

/** What one ball came to. */
export interface Outcome {
  runs: number;
  out: HowOut | null;
  /** The batter who is out, by his place in the order. */
  who: number | null;
  /** 4 or 6 when it was hit there. */
  boundary: 0 | 4 | 6;
  wide: boolean;
  /** Fifty rupees, and an apology. */
  window: boolean;
  /** Something to be said about it, for the scoreboard. */
  note: string;
  /** Degrees from straight at which it left the bat, to the right above zero. Null when it never did. */
  way: number | null;
}

export type RallyEvent =
  | { kind: 'knock'; knock: Knock }
  | { kind: 'swing'; meeting: Meeting }
  | { kind: 'pads' | 'dog' | 'run' | 'legside' | 'over' }
  | { kind: 'gather' | 'catch' | 'drop' | 'dive' | 'throw' | 'skier' | 'clash'; who: Fielder; seconds?: number; oneHand?: boolean };

export interface RallySetup {
  delivery: Delivery;
  weather: Weather;
  rules: Agreed;
  fielders: Fielder[];
  runners: Runner[];
  /** The player does the catching, with his own timing. */
  handy: boolean;
  /** Where Third Man is, and whether he can be bothered. */
  dogAt: Flat;
  dogAwake: boolean;
  roll: () => number;
}

export type RallyStage = 'flight' | 'live' | 'over';
const STEP = 1 / 120;
/** Nobody wants to watch a ball in a drain for longer than this. */
const PATIENCE = 14;
/** Metres a second below which a ball on its way to the bat has given up. */
const STILL = 0.1;
/** With nobody running and the ball back among the fielders, it is dead. */
const CALM = 1.2;
/** Straighter than this is not the leg side. */
const LEG_ANGLE = -13;

/** One ball, from the bowler's hand until everybody has stopped arguing. Knows the ground and the rules, but nothing of the picture. */
export class Rally {
  readonly ball: Ball;
  readonly running: Running;
  readonly team: Team;
  readonly dog: Dog;
  readonly setup: RallySetup;
  stage: RallyStage = 'flight';
  outcome: Outcome | null = null;
  /** Seconds since it left the hand, and since it met the bat. */
  time = 0;
  since = 0;
  meeting: Meeting | null = null;
  swungAs: ShotId | null = null;
  /** The bat is on its way down. */
  private swinging: { attempt: Attempt; left: number } | null = null;
  private swung = false;
  private legside = false;
  private way: number | null = null;
  private spare = 0;
  /** Seconds since anybody was running, once a fielder has touched it. */
  private calm = 0;
  private events: RallyEvent[] = [];

  constructor(setup: RallySetup) {
    this.setup = setup;
    this.ball = release(setup.delivery, setup.rules.has('baby') ? HUSH : Infinity);
    this.running = new Running(setup.runners);
    this.team = new Team(this, setup.fielders);
    this.dog = new Dog(setup.dogAt, setup.dogAwake, setup.roll);
  }

  /** Begins the downswing. One a ball, as in life. */
  swing(attempt: Attempt): boolean {
    if (this.swung || this.stage !== 'flight') return false;
    this.swung = true;
    this.swungAs = attempt.shot;
    this.swinging = { attempt, left: DOWNSWING };
    return true;
  }

  emit(event: RallyEvent): void {
    this.events.push(event);
  }

  update(dt: number): RallyEvent[] {
    this.events = [];
    this.spare += Math.min(dt, 0.1);
    while (this.spare >= STEP && this.stage !== 'over') {
      this.spare -= STEP;
      this.tick(STEP);
    }
    return this.events;
  }

  private tick(dt: number): void {
    this.time += dt;
    if (this.stage === 'flight') this.fly(dt);
    else this.play(dt);
  }

  // --- On its way to the bat ---

  private fly(dt: number): void {
    if (this.swinging && (this.swinging.left -= dt) <= 0) this.meet(this.swinging.attempt);
    if (this.stage !== 'flight') return;
    const before = this.ball.p.z;
    for (const knock of moveBall(this.ball, dt, this.setup.weather)) this.incoming(knock);
    if (this.outcome || this.stage !== 'flight') return;
    const line = PITCH.crease[0] - 0.4;
    if (before > line && this.ball.p.z <= line) this.passes();
    if (this.ball.p.z < 0 && this.ball.v.z > -1) this.end({});
    if (this.ball.rolling && speedOf(this.ball) < STILL) this.stops(this.ball.p.z > line);
  }

  /** Water has it. Short of the batter that is the bowler's fault, unless he swung at it all the same. */
  private stops(short: boolean): void {
    this.end(short && !this.swung ? { runs: 1, wide: true, note: 'It never arrived. One run, and again' } : {});
  }

  private meet(attempt: Attempt): void {
    this.swinging = null;
    const { roll } = this.setup;
    const meeting = strike(this.ball, attempt, [roll() * 2 - 1, roll() * 2 - 1]);
    this.meeting = meeting;
    this.emit({ kind: 'swing', meeting });
    if (!meeting.quality) return;
    Object.assign(this.ball, { v: { ...meeting.v }, bounces: 0, rolling: false, turn: 0, swing: 0, touchedWall: false });
    this.ball.p.y = Math.max(this.ball.p.y, 0.12);
    this.stage = 'live';
    this.running.follow = SHOTS[attempt.shot].follow;
    this.way = Math.atan2(meeting.v.x, meeting.v.z) * 180 / Math.PI;
    this.legside = this.setup.rules.has('leg') && this.way < LEG_ANGLE;
    if (this.legside) this.emit({ kind: 'legside' });
    this.team.hear();
  }

  private incoming(knock: Knock): void {
    this.emit({ kind: 'knock', knock });
    if (knock.kind === 'stumps' && knock.end === 0) this.end({ out: 'bowled', who: this.striker });
  }

  /** Level with the batter and untouched: past him, into him, a wide, or not much of a ball at all. */
  private passes(): void {
    const { x, y } = this.ball.p;
    const body = (this.standing ?? 0) - 0.45;
    if (Math.abs(x) > 1.2 && !this.swung) return this.end({ runs: 1, wide: true, note: 'Wide' });
    if (this.ball.bounces > 1 && !this.swung) return this.end({ runs: 1, wide: true, note: 'It bounced twice. One run, and again' });
    if (Math.abs(x - body) > 0.24 || y > 1.5 || y < 0.05) return;
    this.emit({ kind: 'pads' });
    this.end({ note: 'No leg before wicket. Nobody would agree' });
  }

  /** Where the batter's guard is. The scene moves him; the ball only needs to know when it gets there. */
  standing: number | null = null;

  private get striker(): number {
    return this.setup.runners[0].who;
  }

  // --- After the bat ---

  private play(dt: number): void {
    this.since += dt;
    if (!this.dog.hasBall && !this.team.holder) for (const knock of moveBall(this.ball, dt, this.setup.weather)) this.strikes(knock);
    if (this.outcome) return;
    if (this.running.update(dt)) this.emit({ kind: 'run' });
    this.team.update(dt);
    if (this.outcome) return;
    this.watchDog(dt);
    this.calm = this.running.moving || !this.team.touched ? 0 : this.calm + dt;
    if (!this.outcome && (this.team.settled || this.calm > CALM || this.since > PATIENCE)) this.end({ runs: this.running.runs });
  }

  private strikes(knock: Knock): void {
    this.emit({ kind: 'knock', knock });
    const { rules } = this.setup;
    const { team } = this;
    if (knock.kind === 'stumps') return void team.stumpsHit(knock.end);
    if (team.touched) return;
    if (knock.kind === 'over') return this.boundary(this.ball.bounces ? 4 : 6);
    if (knock.kind === 'window') return this.window();
    if (knock.kind === 'wall' && !rules.has('alive')) return this.boundary(4);
    if (knock.kind === 'drain') {
      if (rules.has('drain')) this.end({ runs: 2, note: 'Drain ball. A volunteer is found' });
      else team.fishing = 1.5;
    }
  }

  private boundary(value: 4 | 6): void {
    if (value === 6 && this.setup.rules.has('sixout')) return this.end({ runs: 6, boundary: 6, out: 'six and out', who: this.striker });
    this.end({ runs: value, boundary: value });
  }

  private window(): void {
    const out = this.setup.rules.has('window') || this.setup.rules.has('sixout');
    this.end({ runs: this.setup.rules.has('window') ? 0 : 6, boundary: 6, window: true, out: out ? 'broke 402' : null, who: out ? this.striker : null });
  }

  private watchDog(dt: number): void {
    const { team } = this;
    if (!this.dog.update(dt, this.ball, !team.holder && !team.thrown && speedOf(this.ball) > 0.4)) return;
    this.emit({ kind: 'dog' });
    if (this.setup.rules.has('dog') && !team.touched) this.end({ runs: 4, boundary: 4, note: 'Third Man touched it' });
  }

  // --- The end of it ---

  caught(): void {
    this.end({ out: 'caught', who: this.striker });
  }

  runOut(who: number): void {
    this.end({ runs: this.running.runs, out: 'run out', who });
  }

  private end(result: Partial<Outcome>): void {
    if (this.outcome) return;
    const outcome: Outcome = { runs: 0, out: null, who: null, boundary: 0, wide: false, window: false, note: '', way: this.way, ...result };
    if (this.legside && outcome.runs) Object.assign(outcome, { runs: 0, boundary: 0, note: 'Leg side. It does not count' });
    this.outcome = outcome;
    this.stage = 'over';
    this.emit({ kind: 'over' });
  }

  /** Seconds to spare for the run in progress and `more` after it. Below zero somebody is in trouble. */
  margin(more: number): number {
    return clamp(this.team.returnTime() - this.running.needs(more), -5, 5);
  }
}
