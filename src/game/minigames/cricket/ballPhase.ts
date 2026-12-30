import { moveBall, newBall, type Ball } from './ball.ts';
import type { Planned } from './bowler.ts';
import { react, tension } from './effects.ts';
import { GROUND, hidden } from './field.ts';
import type { Action } from './hands.ts';
import { BALCONY, hush, MRS_KHANNA, oneOf, remark, shoutFor } from './lines.ts';
import type { Outcome, Rally } from './rally.ts';
import type { Tally } from './score.ts';
import type { Phase, Show } from './show.ts';

/** Seconds from one ball to the next, by how much there is to enjoy. */
const PAUSE = { dull: 0.9, fine: 1.5, great: 2.3, window: 3.4 } as const;

/** One ball from the bowler's mark to the noise afterwards. Batting and bowling differ in who holds the keys. */
export abstract class BallPhase implements Phase {
  protected readonly show: Show;
  protected planned: Planned;
  protected stage: 'wait' | 'run' | 'play' | 'after' = 'wait';
  protected clock = 0;
  protected rally: Rally | null = null;
  private left = 0;
  private outcome: Outcome | null = null;
  private ghost: Ball | null = null;
  private gone = false;
  private shouted = 0;

  constructor(show: Show, planned: Planned) {
    this.show = show;
    this.planned = planned;
    show.stage.repair();
    show.marks.follow(null);
    show.troupe.lineUp(show.contest.fielders(), !show.contest.partner);
  }

  abstract press(action: Action): void;
  /** Between balls, while the bowler walks back. */
  protected abstract waiting(dt: number, real: number): void;
  protected abstract running(dt: number): void;
  /** While the ball is on its way or in play. */
  protected abstract playing(rally: Rally, dt: number, real: number): void;
  /** Guides and rings, drawn last. */
  protected draw(): void {}

  update(dt: number, real: number): void {
    const { show } = this;
    this.clock += dt;
    show.marks.clear();
    if (this.stage === 'wait') this.waiting(dt, real);
    else if (this.stage === 'run') this.runUp(dt);
    else if (this.rally) this.follow(this.rally, dt, real);
    if (this.stage === 'after') this.fade(real);
    const ball = this.rally && !this.gone ? this.ghost ?? this.rally.ball : null;
    const { troupe } = show;
    show.troupe.showDog(this.rally?.dog ?? null, dt);
    show.marks.shadows([troupe.batter, troupe.partner, ...troupe.fielders], ball && Math.abs(ball.p.x) < GROUND.side && ball.p.z < GROUND.front ? ball.p : null, troupe.dogAt);
    if (this.stage === 'play' && ball) show.marks.follow(ball.p);
    this.draw();
    show.lens.follow(this.watched(), real);
  }

  /** What the picture should keep in view, or null for home. */
  private watched() {
    const { rally } = this;
    if (!rally || rally.stage === 'flight' || this.left < 0.5 && this.stage === 'after') return null;
    return this.gone ? null : (this.ghost ?? rally.ball).p;
  }

  protected begin(): void {
    this.stage = 'run';
    this.clock = 0;
  }

  private runUp(dt: number): void {
    const { show, planned } = this;
    this.steps(dt);
    this.running(dt);
    if (this.stage !== 'run' || !show.troupe.runUp(this.clock, planned.runUp)) return;
    this.rally = show.contest.rally(planned.delivery, show.troupe.dogAt);
    this.stage = 'play';
    show.audio.cue('whoosh', { volume: 0.1, rate: 1.5 });
  }

  /** The wedding band runs in to its own drum, and the drum tells the truth. */
  private steps(dt: number): void {
    const { show, planned: { runUp } } = this;
    const beat = runUp.seconds / 4;
    const [now, before] = [this.clock, this.clock - dt].map(t => Math.floor(t / beat));
    if (now === before || show.contest.usBatting === false) return;
    if (show.contest.side.trick !== 'beat') return show.audio.cue('tap', { volume: 0.05, rate: 0.6 });
    if (!(runUp.missedBeat && now === 2)) show.audio.cue('dhol', { volume: 0.22, rate: 0.95 + now * 0.05 });
  }

  // --- The ball in play ---

  private follow(rally: Rally, dt: number, real: number): void {
    const { show } = this;
    if (this.stage === 'after') return this.drift(rally, dt);
    this.playing(rally, dt, real);
    for (const event of rally.update(dt)) react(show, event as never, rally);
    show.troupe.follow(rally, dt);
    show.audio.bed('crowd', tension(rally));
    if (rally.outcome) this.conclude(rally.outcome);
  }

  /** After the last word the ball still has somewhere to go. */
  private drift(rally: Rally, dt: number): void {
    const { show } = this;
    show.troupe.follow(rally, dt);
    if (rally.team.holder || rally.outcome?.window || this.gone) {
      if (rally.outcome?.window) show.troupe.showBall(rally.ball, 0, false);
      return;
    }
    const ball = this.ghost ??= newBall(rally.ball.p, rally.ball.v);
    if (rally.outcome?.boundary && beyondWalls(ball)) this.fall(ball, dt);
    else moveBall(ball, dt, show.contest.weather);
    show.troupe.showBall(ball, dt, !this.gone);
  }

  private fall(ball: Ball, dt: number): void {
    ball.v.y -= 9.8 * dt;
    for (const axis of ['x', 'y', 'z'] as const) ball.p[axis] += ball.v[axis] * dt;
    if (!hidden(ball.p)) return;
    this.gone = true;
    this.show.audio.cue('clank', { volume: 0.08, rate: 1.3 });
  }

  // --- What it came to ---

  /** Ends the ball, with or without anybody having bowled it. */
  protected conclude(outcome: Outcome): void {
    const { show } = this;
    const { contest } = show;
    const tally = contest.settle(this.planned.delivery, outcome);
    this.outcome = outcome;
    this.stage = 'after';
    this.tellOff(outcome, tally);
    this.left = outcome.window ? PAUSE.window : tally.out || outcome.boundary === 6 ? PAUSE.great : outcome.boundary || tally.spared ? PAUSE.fine : PAUSE.dull;
    this.after(outcome, tally);
    show.tally();
  }

  /** Room for what only one side does. */
  protected after(_outcome: Outcome, _tally: Tally): void {}

  private tellOff(outcome: Outcome, tally: Tally): void {
    const { show } = this;
    const { contest, troupe, crowd, audio } = show;
    const ours = contest.usBatting;
    const good = ours !== !!tally.out;
    const word = shoutFor(outcome, tally);
    show.shout(contest.rules.has('baby') ? hush(word) : word, outcome.window ? 'bad' : good ? 'gold' : 'bad');
    show.say(remark(outcome, tally, ours, !!this.rally?.swungAs));
    if (outcome.window) return this.scatter();
    troupe.celebrate({ ...outcome, out: tally.out });
    if (good && (tally.out || outcome.boundary)) {
      crowd.cheer(tally.out || outcome.boundary === 6 ? 2.4 : 1.4);
      audio.cue('cheer', { volume: contest.rules.has('baby') ? 0.06 : outcome.boundary === 6 ? 0.34 : 0.22 });
    } else if (tally.out || outcome.boundary) {
      crowd.groan(1.4);
      audio.cue('groan', { volume: 0.2 });
    }
    if (outcome.boundary === 6 && ours && !tally.out) this.count();
  }

  private count(): void {
    const { show } = this;
    show.bits.burst('confetti', { x: 0, y: 3, z: 26 }, show.contest.options.mode === 'cup' ? 60 : 24, 5);
  }

  private scatter(): void {
    const { show } = this;
    show.troupe.flee();
    show.crowd.rouse();
    if (show.contest.usBatting) show.count('windows');
  }

  private fade(real: number): void {
    const { show, outcome } = this;
    this.left -= real;
    if (outcome?.window && this.shouted < 3 && this.left < 2.9 - this.shouted * 0.95) {
      this.shouted++;
      show.call(oneOf(MRS_KHANNA), { ...show.crowd.window, y: show.crowd.window.y + 2 }, 'bad');
    }
    if (this.left <= 0) show.next();
  }

  /** Somebody upstairs has advice. */
  protected advice(): void {
    const { show } = this;
    if (Math.random() < 0.16 && !show.contest.rules.has('baby')) show.call(oneOf(BALCONY), { ...show.crowd.balcony, y: show.crowd.balcony.y + 2.2 }, 'info');
  }

  /** Skips the rest of the noise. */
  protected hurry(): void {
    if (this.stage === 'after' && this.left > 0.25 && this.clock > 0.5) this.left = Math.min(this.left, 0.25);
  }
}

/** Over the boundary, or about to be. */
const beyondWalls = ({ p }: Ball): boolean => p.z >= GROUND.front || Math.abs(p.x) >= GROUND.side * 0.999;
