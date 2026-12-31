import Phaser from 'phaser';
import type { Kit } from '../art/cricket/figure.ts';
import type { HourId } from '../art/cricket/sky.ts';
import type { Tone } from '../bridge.ts';
import { skyAt } from '../weather.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { Batting } from './cricket/batting.ts';
import type { Weather } from './cricket/ball.ts';
import { Bits } from './cricket/bits.ts';
import { BowlingPhase } from './cricket/bowling.ts';
import { Wardrobe } from './cricket/cast.ts';
import { Contest, type CricketOptions } from './cricket/contest.ts';
import { Crowd } from './cricket/crowd.ts';
import { Hands } from './cricket/hands.ts';
import { dressed, heroKit } from './cricket/kits.ts';
import { Lens } from './cricket/lens.ts';
import { Lesson } from './cricket/lesson.ts';
import { NOTICED, oneOf } from './cricket/lines.ts';
import { Marks } from './cricket/marks.ts';
import type { Phase, Show } from './cricket/show.ts';
import { Stage } from './cricket/stage.ts';
import { Interval, Reminder, Result, Toss } from './cricket/talk.ts';
import { Troupe } from './cricket/troupe.ts';

type Counted = Parameters<Show['count']>[0];

/** What the sky is like while they play. */
export function hourOf(day: number, minute: number): HourId {
  const { sun, smog, overcast } = skyAt(day, minute);
  if (minute >= 19 * 60 + 5 || minute < 5 * 60 + 40) return 'night';
  if (minute >= 18 * 60 + 5) return 'dusk';
  if (smog > 0.45) return 'smog';
  if (overcast > 0.55 || sun < 0.25) return 'cloudy';
  return minute >= 16 * 60 + 15 || minute < 7 * 60 + 30 ? 'gold' : 'day';
}

/** Two overs a side on the ground behind the market: bat, bowl, catch, run away from Mrs Khanna. */
export class Cricket extends Minigame {
  private show!: Show;
  private lesson!: Lesson;
  private hero!: Kit;
  private phase!: Phase;
  private hint = '';
  private word: { text: string; tone: Tone; left: number } = { text: '', tone: 'gold', left: 0 };
  private counts: Record<Counted, number> = { windows: 0, sixes: 0, wickets: 0, catches: 0 };

  constructor() {
    super('cricket');
  }

  protected begin(): void {
    const contest = new Contest(this.options as unknown as CricketOptions, this.weather(), Math.random);
    this.hint = '';
    this.word = { text: '', tone: 'gold', left: 0 };
    this.counts = { windows: 0, sixes: 0, wickets: 0, catches: 0 };
    this.hero = heroKit(this.state);
    this.lesson = new Lesson(contest);
    this.show = this.build(contest);
    this.audio.bed('crowd', 0.05);
    this.audio.bed('birds', this.show.stage.hour.lamps > 0.5 ? 0 : 0.08);
    const { mode } = contest.options;
    this.phase = mode === 'match' || mode === 'cup' ? new Toss(this.show) : new Reminder(this.show);
    this.show.tally();
  }

  protected score(): number {
    const { contest } = this.show;
    return contest.options.mode === 'practice' ? contest.bestStreak : contest.ourRuns;
  }

  private weather(): Weather {
    const { wind, puddles } = skyAt(this.state.day, this.state.minuteOfDay);
    return { wind: Math.max(-4, Math.min(4, wind * 0.06)), wet: Math.min(1, puddles) };
  }

  private build(contest: Contest): Show {
    const cup = contest.options.mode === 'cup';
    const wardrobe = new Wardrobe(this);
    const bits = new Bits(this);
    const stage = new Stage(this, bits, hourOf(this.state.day, this.state.minuteOfDay), cup);
    const { tint } = stage.hour;
    const lens = new Lens(this);
    const resize = (): void => lens.home();
    this.scale.on('resize', resize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.audio.quiet();
      wardrobe.destroy();
    });
    const troupe = new Troupe(this, wardrobe, tint, this.hero);
    troupe.dress(dressed(contest, this.hero));
    return {
      contest, bits, stage, lens, troupe, marks: new Marks(this), crowd: new Crowd(this, wardrobe, tint, cup), audio: this.audio,
      hands: new Hands(this, (keys, callback) => this.press(keys, callback), action => this.phase.press(action)),
      ...this.voice(lens),
    };
  }

  /** How the phases talk to the page and to each other. */
  private voice(lens: Lens): Pick<Show, 'say' | 'shout' | 'call' | 'tally' | 'go' | 'next' | 'count' | 'leave'> {
    return {
      say: (line) => {
        this.hint = line;
        this.tell();
      },
      shout: (text, tone = 'gold') => {
        if (!text) return;
        this.word = { text, tone, left: 1.3 };
        this.tell();
      },
      call: (text, at, tone = 'info') => this.bridge.emit({ type: 'float', text, ...lens.onPage(at), tone }),
      tally: () => this.write(),
      go: (phase) => { this.phase = phase; },
      next: () => this.next(),
      count: (what) => { this.counts[what]++; },
      leave: () => this.leave(),
    };
  }

  update(_time: number, delta: number): void {
    const { lens, troupe, crowd, stage, bits, contest } = this.show;
    const real = Math.min(delta / 1000, 0.05);
    const dt = lens.time(real);
    this.phase.update(dt, real);
    troupe.update(dt);
    crowd.update(dt);
    stage.update(dt, contest.weather.wind);
    bits.update(dt);
    if (this.word.text && (this.word.left -= real) <= 0) {
      this.word.text = '';
      this.tell();
    }
  }

  // --- One ball after the other ---

  private next(): void {
    const { show } = this;
    const { contest, troupe } = show;
    const ended = contest.over;
    if (ended && !contest.changeOver()) {
      this.phase = new Result(show);
      return;
    }
    troupe.dress(dressed(contest, this.hero));
    if (ended) this.phase = new Interval(show);
    else {
      this.phase = contest.usBatting ? new Batting(show) : new BowlingPhase(show);
      const news = this.lesson.next() || this.news();
      if (news) show.say(news);
    }
    show.tally();
  }

  /** What there is to know before the next ball: a fielder who has moved, or a new batter. */
  private news(): string {
    const { usBatting, noticed, side, innings, striker } = this.show.contest;
    if (noticed) return `${side.captain}: “${oneOf(NOTICED)}”`;
    return usBatting && innings.balls && !innings.facing.balls ? `${striker.name} is in. ${striker.known}.` : '';
  }

  private leave(): void {
    this.finish({ finished: true, won: this.show.contest.won, score: this.score() });
  }

  /** Whoever leaves early has still broken what he has broken. */
  protected override finish(result: MinigameResult): void {
    super.finish({ ...result, extra: { ...this.counts, balls: this.show.contest.played } });
  }

  // --- What the page shows ---

  private write(): void {
    const { stage, contest } = this.show;
    const { innings, usBatting, side } = contest;
    const team = usBatting ? 'LN9' : side.short;
    const practice = contest.options.mode === 'practice';
    stage.chalk(practice ? { top: 'PRACTICE', marks: innings.marks, low: `BEST ${contest.bestStreak}` } : {
      top: `${team} ${innings.text}`, marks: innings.marks, low: innings.target === null ? `OVER ${innings.overs}` : `${innings.need} OFF ${innings.left}`,
    });
    this.tell();
  }

  private figures(): [string, string][] {
    const { contest } = this.show;
    const { innings, striker, options: { mode } } = contest;
    if (mode === 'practice') return [['In a row', String(contest.streak)], ['Best', String(contest.bestStreak)]];
    const { runs, balls } = innings.facing;
    return [
      ['Runs', innings.text], ['Balls left', String(Math.max(0, innings.left))],
      ...(innings.target === null ? [] : [['To win', String(innings.need)] as [string, string]]), [striker.name, `${runs} (${balls})`],
    ];
  }

  private tell(): void {
    if (!this.show) return;
    const { contest } = this.show;
    const { mode } = contest.options;
    const title = mode === 'practice' ? 'Practice' : contest.usBatting ? `Lane 9 v ${contest.side.name}` : `${contest.side.name} v Lane 9`;
    this.hud({ title, stats: this.figures(), hint: this.hint, shout: this.word.text, tone: this.word.tone });
  }
}
