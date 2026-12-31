export type Moment = 'talk' | 'sight' | 'brake' | 'doors' | 'go' | 'arrive';
/** Seconds into the ride at which each thing happens. The same every time, like the announcements. */
export const RIDE: readonly (readonly [at: number, moment: Moment])[] = [
  [2.5, 'talk'], [6, 'sight'], [10, 'brake'], [11.5, 'doors'], [15, 'go'], [17, 'talk'], [20.5, 'sight'], [24.5, 'brake'], [26, 'doors'], [30, 'go'], [31.5, 'talk'], [34.5, 'sight'], [38.5, 'brake'], [40, 'arrive'],
];
export type CoachEvent = Moment | 'seat' | 'taken' | 'lady' | 'ladySits' | 'stumble' | 'missed';

/** How long a thing outside the window stays there, and how long a free seat stays free. */
const PASSES = 3.4;
const FREE = { empty: 4, full: 1.7 } as const;
const PATIENCE = 6;
const JOLT: Partial<Record<Moment, number>> = { brake: 2.5, go: -2.5 };
const HOLDS = 4.6;
const TOPPLES = 1.1;

/** One coach, one pole, and physics. */
export class Coach {
  now = 0;
  /** -1 and 1 are on somebody’s foot. */
  lean = 0;
  speed = 0;
  seated: boolean;
  /** Seconds that are left to sit down, to look, and to stand up for her. */
  seat = 0;
  sight = 0;
  lady = 0;
  readonly counts = { kind: 0, seen: 0, fell: 0, sat: 0 };
  private falling = 0;
  private next = 0;
  private jolt = 0;
  private stops = 0;
  private moving = 0;
  private readonly crush: number;

  /** `crush` is how full it is, from 0 to 1. */
  constructor(crush: number) {
    this.crush = crush;
    this.seated = crush < 0.2;
    this.counts.sat = Number(this.seated);
  }

  step(dt: number, hold: number): CoachEvent[] {
    if (this.over) return [];
    this.now += dt;
    const events: CoachEvent[] = [];
    while (this.next < RIDE.length && RIDE[this.next][0] <= this.now) events.push(...this.happen(RIDE[this.next++][1]));
    this.speed += (this.moving - this.speed) * Math.min(1, dt * 1.1);
    if (this.now < 1) this.moving = 1;
    events.push(...this.wait(dt));
    if (!this.seated && this.sway(dt, hold)) events.push('stumble');
    return events;
  }

  private happen(moment: Moment): CoachEvent[] {
    this.jolt = JOLT[moment] ?? this.jolt;
    if (moment === 'brake') this.moving = 0;
    if (moment === 'go') this.moving = 1;
    if (moment === 'sight') this.sight = PASSES;
    if (moment !== 'doors') return [moment];
    this.stops++;
    if (this.stops === 1 && !this.seated) {
      this.seat = FREE.empty + (FREE.full - FREE.empty) * this.crush;
      return [moment, 'seat'];
    }
    if (this.stops === 1) return [moment];
    this.lady = PATIENCE;
    return [moment, 'lady'];
  }

  private wait(dt: number): CoachEvent[] {
    const events: CoachEvent[] = [];
    const runsOut = (left: number): boolean => left > 0 && left <= dt;
    if (runsOut(this.seat)) events.push('taken');
    if (runsOut(this.sight)) events.push('missed');
    if (runsOut(this.lady)) events.push('ladySits');
    this.seat = Math.max(0, this.seat - dt);
    this.sight = Math.max(0, this.sight - dt);
    this.lady = Math.max(0, this.lady - dt);
    return events;
  }

  /** An upside-down pendulum in office shoes. */
  private sway(dt: number, hold: number): boolean {
    this.jolt *= Math.exp(-dt * 1.4);
    const curve = Math.sin(this.now * 0.9) * 0.42 * this.speed + Math.sin(this.now * 2.3) * 0.25 * this.speed;
    this.falling += (this.lean * TOPPLES + this.jolt + curve + hold * HOLDS) * dt;
    this.falling *= Math.exp(-dt * 1.5);
    this.lean += this.falling * dt;
    if (Math.abs(this.lean) < 1) return false;
    this.lean = this.falling = this.jolt = 0;
    this.counts.fell++;
    return true;
  }

  /** Sits down, or stands up for her, or says a word to the young man with the headphones. */
  act(): 'sat' | 'gave' | 'asked' | null {
    if (this.lady > 0) {
      this.lady = 0;
      this.counts.kind++;
      if (!this.seated) return 'asked';
      this.seated = false;
      return 'gave';
    }
    if (this.seat <= 0) return null;
    this.seat = 0;
    this.seated = true;
    this.counts.sat = 1;
    this.lean = this.falling = 0;
    return 'sat';
  }

  look(): boolean {
    if (this.sight <= 0) return false;
    this.sight = 0;
    this.counts.seen++;
    return true;
  }

  get over(): boolean {
    return this.now >= RIDE.at(-1)![0];
  }
}
