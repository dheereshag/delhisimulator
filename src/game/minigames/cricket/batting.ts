import type { Tone } from '../../bridge.ts';
import { BallPhase } from './ballPhase.ts';
import { foresee } from './ball.ts';
import { clamp } from './field.ts';
import type { Action } from './hands.ts';
import type { Outcome, Rally } from './rally.ts';
import { OVER, type Tally } from './score.ts';
import type { Show } from './show.ts';
import { DOWNSWING, lateness, SHOTS, strokeFor, SWEET, verdict, type ShotId } from './strike.ts';

const SHOT_FOR: Partial<Record<Action, ShotId>> = { swing: 'swing', push: 'push', loft: 'loft', defend: 'defend', click: 'swing', other: 'push' };
/** Metres a second along the crease, and how far he may wander. */
const SHUFFLE = 2.4;
const WANDER = 0.95;
/** How far his feet go by themselves. The rest is up to the player. */
const FOOTWORK = 0.34;
const REST = 0.75;
/** Longer while there is something to read first. Any key goes on. */
const READING = 3.2;
/** Above this many metres nobody is thinking about running. */
const SKY = 3;

/** The partner's opinion about a run. He is honest, and quiet until he has to take it back. */
function advise(spare: number, moving: boolean, invited: boolean): [words: string, tone: Tone] {
  if (moving) return spare < -0.1 ? ['Hurry!', 'bad'] : ['', 'info'];
  if (spare > 0.45) return ['Yes! Run!', 'good'];
  if (spare > 0.08) return ['Quick one!', 'gold'];
  return invited ? ['No! Stay!', 'bad'] : ['', 'info'];
}

/** The player has the bat. */
export class Batting extends BallPhase {
  private at = 0.1;
  private advised = '';
  private adviseIn = 0;
  private aim = 0;
  private shown = false;

  constructor(show: Show) {
    super(show, show.contest.plan());
    this.at = clamp(this.at, -WANDER, WANDER);
    this.advice();
  }

  private get lesson(): boolean {
    const { options } = this.show.contest;
    return options.lesson || options.mode === 'practice';
  }

  /** Beginners get more time to be wrong. */
  private get eye(): number {
    const { contest } = this.show;
    const kind = this.lesson ? 1.3 : 1.18 - contest.options.tier * 0.036;
    return kind * (0.86 + 0.24 * contest.striker.eye);
  }

  private get rest(): number {
    const { options, innings } = this.show.contest;
    return options.lesson && innings.balls < OVER ? READING : REST;
  }

  press(action: Action): void {
    if (this.stage === 'after') return this.hurry();
    if (this.stage === 'wait') {
      if (this.clock > 0.3 && action !== 'left' && action !== 'right') this.begin();
      return;
    }
    const { rally } = this;
    if (!rally) return;
    if (rally.stage === 'live') return this.shoutRun(rally, action);
    const shot = SHOT_FOR[action];
    if (shot) this.hit(rally, shot);
  }

  private hit(rally: Rally, shot: ShotId): void {
    const { show } = this;
    const aim = show.hands.aim();
    const coming = foresee(rally.ball, 1.6, show.contest.weather, 1 / 120).find(({ z }) => z <= SHOTS[shot].at) ?? rally.ball.p;
    // His feet help a little, so that a ball on the wrong stump is hard and not hopeless.
    this.at += clamp(coming.x - this.at, -FOOTWORK, FOOTWORK);
    rally.standing = this.at;
    if (!rally.swing({ shot, aim, stance: this.at, power: show.contest.striker.power, eye: this.eye })) return;
    show.troupe.stance(this.at, false, true);
    show.troupe.swing(strokeFor(shot, aim, coming.y));
    show.audio.cue('whoosh', { volume: shot === 'defend' ? 0.05 : 0.14, rate: 1.4 });
  }

  private shoutRun({ running }: Rally, action: Action): void {
    const { show } = this;
    if (action === 'down' || action === 'other') {
      if (running.back()) show.call('Back!', { x: 0, y: 2.1, z: 3 }, 'bad');
    } else if ((action === 'up' || action === 'click') && running.call()) show.audio.cue('tap', { volume: 0.12 });
  }

  protected waiting(dt: number): void {
    const { show } = this;
    this.shuffle(dt);
    show.troupe.stance(this.at, !!show.hands.feet, false);
    show.troupe.waits(this.planned.runUp);
    if (this.clock > this.rest) this.begin();
  }

  protected running(dt: number): void {
    this.shuffle(dt);
    this.show.troupe.stance(this.at, !!this.show.hands.feet, false);
  }

  private shuffle(dt: number): void {
    const { hands } = this.show;
    this.aim += (hands.aim() - this.aim) * Math.min(1, dt * 14);
    this.at = clamp(this.at + hands.feet * SHUFFLE * dt, -WANDER, WANDER);
  }

  protected playing(rally: Rally, dt: number): void {
    const { show } = this;
    if (rally.stage === 'flight') {
      if (!rally.swungAs) {
        this.shuffle(dt);
        rally.standing = this.at;
        show.troupe.stance(this.at, !!show.hands.feet, rally.ball.p.z < 9);
      }
      return;
    }
    if (rally.meeting && !this.shown) this.judge(rally);
    this.listen(rally, dt);
  }

  /** What the hit felt like, over his head. */
  private judge({ meeting }: Rally): void {
    this.shown = true;
    const { perfect, quality } = meeting!;
    this.show.call(verdict(meeting!), { x: this.at - 0.4, y: 2.15, z: 1 }, perfect ? 'gold' : quality > 0.55 ? 'good' : 'info');
  }

  private listen(rally: Rally, dt: number): void {
    this.adviseIn -= dt;
    if (rally.since < 0.22 || this.adviseIn > 0 || rally.outcome || rally.ball.p.y > SKY) return;
    const { running } = rally;
    const [words, tone] = advise(rally.margin(running.moving ? 0 : running.solo ? 2 : 1), running.moving, !!this.advised);
    if (!words || words === this.advised) return;
    this.advised = words;
    this.adviseIn = 0.4;
    const partner = running.runners[1];
    this.show.call(words, partner ? { x: partner.x + 1.4, y: 1.1, z: partner.z } : { x: 1.4, y: 1.4, z: 3 }, tone);
  }

  protected after(outcome: Outcome, tally: Tally): void {
    const { show, rally } = this;
    const { contest } = show;
    if (outcome.boundary === 6 && outcome.runs) show.count('sixes');
    if (!this.shown && rally?.swungAs && rally.meeting) show.call(verdict(rally.meeting), { x: this.at - 0.4, y: 2.15, z: 1 }, 'bad');
    const { says, captain } = contest.side;
    if (contest.options.mode === 'practice') return;
    if (tally.out) show.say(`${captain}: “${says.wicket}”`);
    else if (outcome.boundary === 6 && !outcome.window && Math.random() < 0.6) show.say(`${captain}: “${says.six}”`);
    else if (rally?.meeting?.quality === 0 && Math.random() < 0.4) show.say(`${captain}: “${says.miss}”`);
  }

  protected draw(): void {
    const { rally, show, lesson } = this;
    const { marks, contest } = show;
    if (this.stage === 'after') return;
    const flight = rally?.stage === 'flight';
    if (!rally || flight) marks.aim({ x: this.at, y: 0, z: 1.3 }, this.aim * 50, 0.85);
    if (!flight) return;
    const { delivery } = this.planned;
    if (rally.ball.bounces === 0 && (lesson || contest.options.tier < 5)) marks.pitchMark(delivery.line, delivery.length, 0.75);
    if (!rally.swungAs && (lesson || contest.options.tier < 2)) marks.timing(rally.ball.p, lateness(rally.ball, 'swing') + DOWNSWING, SHOTS.swing.window * this.eye * SWEET);
  }
}
