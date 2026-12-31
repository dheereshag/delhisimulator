import type { Action } from './hands.ts';
import { RULES } from './rules.ts';
import type { Phase, Show } from './show.ts';

/** A pause with something to read. Any press goes on. */
class Pause implements Phase {
  protected readonly show: Show;
  protected clock = 0;
  private readonly most: number;
  private readonly least: number;

  constructor(show: Show, least: number, most: number) {
    this.show = show;
    this.least = least;
    this.most = most;
  }

  update(dt: number, real: number): void {
    const { marks, troupe, lens } = this.show;
    this.clock += real;
    marks.clear();
    troupe.showDog(null, dt);
    marks.shadows([troupe.batter, troupe.partner, ...troupe.fielders], null, troupe.dogAt);
    lens.follow(null, real);
    if (this.clock > this.most) this.done();
  }

  press(_action: Action): void {
    if (this.clock > this.least) this.done();
  }

  protected done(): void {
    this.clock = -Infinity;
  }
}

/** A flat stone with one wet side. Nobody ever has a coin. */
export class Toss extends Pause {
  private step: 'hello' | 'call' | 'spin' | 'choose' | 'told' = 'hello';
  private won = false;
  private stone: 'wet' | 'dry' = 'wet';
  private called: 'wet' | 'dry' = 'wet';

  constructor(show: Show) {
    super(show, 0.35, Infinity);
    const { captain, says } = show.contest.side;
    show.say(`${captain}: “${says.hello}”`);
    this.standAbout();
  }

  private standAbout(): void {
    const { troupe, contest } = this.show;
    troupe.lineUp(contest.fielders(), false);
    troupe.batter.place(-0.9, 5).loop('batIdle', 0.6);
    troupe.partner.place(-2.2, 5.6).loop('stand', 0.5);
    troupe.bowler.place(1.3, 5.4).loop('stand', 0.6);
    troupe.bowler.image.setVisible(true);
  }

  update(dt: number, real: number): void {
    super.update(dt, real);
    if (this.step === 'hello' && this.clock > 3.2) this.ask();
    if (this.step === 'spin') this.fly();
    if (this.step === 'told' && this.clock > 1.7) this.done();
  }

  press(action: Action): void {
    if (this.clock < 0.35) return;
    if (this.step === 'hello') this.ask();
    else if (this.step === 'call') this.answer(this.isLeft(action));
    else if (this.step === 'choose') this.begin(this.isLeft(action));
    else if (this.step === 'told') this.done();
  }

  /** Two answers: left and right, or the left and right half of the picture. */
  private isLeft(action: Action): boolean {
    if (action === 'click' || action === 'other') return this.show.hands.pointer.x < 0;
    return action !== 'right';
  }

  private ask(): void {
    this.step = 'call';
    this.clock = 0;
    this.show.say('Rohit throws up a flat stone with one wet side. ← Wet · Dry →');
  }

  private answer(wet: boolean): void {
    this.called = wet ? 'wet' : 'dry';
    this.stone = Math.random() < 0.5 ? 'wet' : 'dry';
    this.won = this.called === this.stone;
    this.step = 'spin';
    this.clock = 0;
    this.show.say(`${wet ? 'Wet' : 'Dry'}, you say.`);
    this.show.audio.cue('whoosh', { volume: 0.12, rate: 1.4 });
  }

  /** Up, over and down again. */
  private fly(): void {
    const { troupe, audio, say, shout } = this.show;
    const t = this.clock / 0.95;
    if (t < 1) return troupe.showBall({ p: { x: 0.2, y: 1.2 + Math.sin(t * Math.PI) * 2.6, z: 4.6 }, v: { x: 0, y: 12, z: 0 } }, 1 / 60, true);
    troupe.showBall({ p: { x: 0.2, y: 0, z: 4.6 }, v: { x: 0, y: 0, z: 0 } }, 0, false);
    audio.cue('tap', { volume: 0.3, rate: 0.7 });
    this.clock = 0;
    shout(this.stone === 'wet' ? 'WET!' : 'DRY!', this.won ? 'good' : 'bad');
    if (this.won) {
      this.step = 'choose';
      say('Your toss. ← Bat first · Bowl first →');
      return;
    }
    this.begin(Math.random() < 0.5, true);
  }

  private begin(usBatting: boolean, theirs = false): void {
    const { contest, say } = this.show;
    contest.open(usBatting);
    this.step = 'told';
    this.clock = 0;
    this.show.tally();
    say(theirs ? `${contest.side.captain} wins it. ${usBatting ? 'You bat first.' : 'They bat first.'}` : usBatting ? 'We bat first.' : 'We bowl first.');
  }

  protected done(): void {
    if (this.clock < 0) return;
    super.done();
    this.show.go(new Reminder(this.show));
  }
}

const PRIMER = [
  'Cricket, quickly: hit the ball, then run to the other end. That is one run. Most runs wins.',
  'Along the ground to the wall is four without running. Over the wall is six.',
  'You are out if it hits the stumps behind you, or if somebody catches it before it bounces.',
] as const;

/** The whole game in three lines, for somebody who has never seen it. */
class Primer extends Pause {
  private page = 0;

  constructor(show: Show) {
    super(show, 0.4, 6.5);
    show.say(PRIMER[0]);
  }

  protected done(): void {
    if (this.clock < 0) return;
    const { show } = this;
    this.clock = 0;
    this.page++;
    if (this.page < PRIMER.length) return show.say(PRIMER[this.page]);
    super.done();
    show.next();
  }
}

/** The three rules, once more, because somebody was not listening. */
export class Reminder extends Pause {
  constructor(show: Show) {
    super(show, 0.4, 5);
    const { contest, troupe } = show;
    const names = [...contest.rules].map(id => RULES[id].name);
    troupe.lineUp(contest.fielders(), !contest.partner);
    troupe.stance(0.1, false, false);
    show.say(names.length ? `Agreed: ${names.join(' · ')}` : 'You have the bat. Esc when you have had enough.');
  }

  protected done(): void {
    if (this.clock < 0) return;
    super.done();
    const { show } = this;
    if (show.contest.options.lesson) show.go(new Primer(show));
    else show.next();
  }
}

/** Water, blame and the target. */
export class Interval extends Pause {
  constructor(show: Show) {
    super(show, 0.6, 6);
    const { contest } = show;
    const { usBatting, innings, decider } = contest;
    show.troupe.lineUp(contest.fielders(), false);
    show.audio.cue('applause', { volume: 0.14 });
    if (decider) {
      show.shout('LEVEL!', 'gold');
      show.say(innings.target ? `${usBatting ? 'We need' : 'They need'} ${innings.need} off one ball.` : 'All square. One ball each, and nobody goes home before that.');
      return;
    }
    show.shout(usBatting ? `NEED ${innings.target}` : `DEFEND ${innings.target! - 1}`, 'gold');
    show.say(usBatting ? `${innings.target} to win off ${innings.limit} balls.` : `They need ${innings.target} off ${innings.limit}. Your turn with the ball.`);
  }

  protected done(): void {
    if (this.clock < 0) return;
    super.done();
    this.show.next();
  }
}

/** Hands are shaken. Then somebody's mother calls. */
export class Result extends Pause {
  constructor(show: Show) {
    super(show, 1, 7);
    const { contest, crowd, audio, troupe, bits } = show;
    const { won, side, options, by } = contest;
    const cup = options.mode === 'cup';
    show.shout(won ? cup ? 'CHAMPIONS!' : 'WE WIN!' : 'WE LOSE', won ? 'gold' : 'bad');
    show.say(`${won ? 'Won' : 'Lost'} ${by}. ${side.captain}: “${won ? side.says.lost : side.says.won}”`);
    troupe.celebrate({ runs: 0, out: won === contest.usBatting ? null : 'bowled', who: null, boundary: won && contest.usBatting ? 6 : 0, wide: false, window: false, note: '', way: null });
    if (won) {
      crowd.cheer(6);
      audio.cue(cup ? 'level-up' : 'cheer', { volume: 0.32 });
      for (const x of cup ? [-10, 0, 10] : [0]) bits.burst('confetti', { x, y: 5, z: 18 }, 60, 6);
    } else {
      crowd.groan(2);
      audio.cue('applause', { volume: 0.12 });
    }
  }

  protected done(): void {
    if (this.clock < 0) return;
    super.done();
    this.show.leave();
  }
}
