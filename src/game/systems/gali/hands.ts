import type Phaser from 'phaser';
import { DEPTH_AIR } from '../depth.ts';
import { kindness } from '../../life/lane.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import type { Point, World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';
import { wanted } from './wanted.ts';
import { ANSWER, begin, callAt, callIndex, outcome, READING, SECOND, stirring, SWEET, watching, work, type Effort, type Hands as Held, type Outcome, type Verb, type Way, type Work } from './handwork.ts';

/** What a new pair of hands needs to be told, once. */
const LESSONS: Record<Verb | 'memory', readonly [title: string, text: string]> = {
  hold: ['Hold E', 'Let go and it slides back.'],
  creep: ['Hold E, but not while anybody looks', 'Let go when the key fades.'],
  turns: ['A, D, A, D', 'One after the other, and in no hurry.'],
  balance: ['Keep it in the green', 'A leans left, D leans right. Small taps.'],
  catch: ['Press E in the green', 'Only the one press counts, so wait for it.'],
  calls: ['Press what is called', 'A for left, D for right, before it fades.'],
  memory: ['Read them, then press them', 'A for left, D for right, in the same order. They are shown once.'],
};
/** A breath before it begins, and a longer one when he has to read first. */
const [BREATH, LESSON] = [0.35, 2.4];
/** Seconds of walking away before it counts as walking away. */
const BACK = 0.3;
const FLASH = 0.16;

const WIDE = 46;
const [INK, PAPER, GOOD, BAD, DIM] = [0x1d1719, 0xfff6e2, 0x7fc06a, 0xe0583f, 0x6b5a52];
const KEY: Record<Way, string> = { left: 'key-left', right: 'key-right' };
/** Where a call is written, above the bar. */
const OVER = 13;

export interface Job {
  work: Work;
  /** Which way things go while he works: he walks it from here to there. */
  from?: Point;
  to?: Point;
  /** Called with 0 to 1, for whatever moves along. */
  along?: (progress: number, effort: Effort) => void;
  done: (how: Outcome) => void;
}

/** Work he does without leaving the lane: a bar over his head, and his own two hands. */
export class Hands {
  private readonly world: World;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly keys: Record<'e' | 'a' | 'd' | 'left' | 'right', Phaser.Input.Keyboard.Key>;
  private readonly caps: Phaser.GameObjects.Image[];
  private job: Job | null = null;
  private effort = begin();
  /** What went wrong last, which goes a little more slowly the next time. */
  private spoilt: Verb | null = null;
  private seed = 1;
  private breath = 0;
  /** How long he has been walking away. Null until he has let go of the keys he came with. */
  private away: number | null = null;
  /** The frame of the bar lights up for every press, in the colour of how it went. */
  private flash = { left: 0, color: GOOD };

  constructor(world: World) {
    this.world = world;
    this.bar = world.scene.add.graphics().setDepth(DEPTH_AIR + 5);
    this.keys = world.scene.input.keyboard!.addKeys({ e: 'E', a: 'A', d: 'D', left: 'LEFT', right: 'RIGHT' }, false) as typeof this.keys;
    this.caps = Array.from({ length: 6 }, () => world.scene.add.image(0, 0, LANE_ATLAS, 'key-e:0').setDepth(DEPTH_AIR + 6).setVisible(false));
  }

  get busy(): boolean { return this.job !== null; }

  start(job: Job): void {
    if (this.job) return;
    this.job = job;
    this.effort = begin(this.spoilt === job.work.verb ? SECOND : 1);
    this.seed = this.world.state.day * 7 + Math.floor(this.world.state.minuteOfDay);
    this.breath = this.teach(job.work) ? LESSON : BREATH;
    this.away = null;
    this.world.occupy(true);
  }

  /** True when this is new to him. */
  private teach(task: Work): boolean {
    const id = task.verb === 'calls' && task.memory ? 'memory' : task.verb;
    const { world } = this;
    if (world.state.life.gali.did['how-' + id] !== undefined) return false;
    const [title, text] = LESSONS[id];
    world.toast(title, { text: text + ' Up or down walks away.' });
    world.apply(state => kindness(state, 'how-' + id, 0));
    return true;
  }

  /** Long enough to see what is asked. After that nobody's speech hangs in front of it. */
  private wait({ work: task }: Job, dt: number): void {
    this.draw(task, this.effort);
    if ((this.breath -= dt) <= 0) this.world.speak('', 1);
  }

  /** Nothing in this lane has to be finished today. */
  private walksOff(dt: number): boolean {
    if (!wanted(this.world).y) this.away = 0;
    else if (this.away !== null) this.away += dt;
    return (this.away ?? 0) > BACK;
  }

  /** Back to the side he came from, with nothing done. */
  private giveUp({ from }: Job): void {
    if (from) this.stand(from);
    this.drop();
  }

  private held(): Held {
    const { e, a, d, left, right } = this.keys;
    return { e: e.isDown, left: a.isDown || left.isDown, right: d.isDown || right.isDown };
  }

  update(dt: number): void {
    const { job, effort } = this;
    if (!job) return;
    if (this.walksOff(dt)) return this.giveUp(job);
    if (this.breath > 0) return this.wait(job, dt);
    // The key that started this is still down on the first frame.
    const next = this.effort = work(job.work, effort.t ? effort : { ...effort, held: this.held() }, this.held(), dt, this.seed);
    this.flash.left -= dt;
    if (next.beat !== 'none') this.answer(next.beat);
    this.walk(job, next);
    job.along?.(next.progress, next);
    const how = outcome(job.work, next);
    if (how) return this.finish(how);
    this.draw(job.work, next);
  }

  private answer(beat: 'good' | 'slip'): void {
    this.flash = { left: FLASH, color: beat === 'slip' ? BAD : GOOD };
    if (beat === 'slip') this.world.scene.cameras.main.shake(70, 0.002);
    this.world.audio.cue(beat === 'slip' ? 'error' : 'tick', { volume: 0.09, rate: beat === 'slip' ? 1 : 0.9 + this.effort.progress * 0.5 });
  }

  private walk({ from, to }: Job, { progress, t }: Effort): void {
    if (!from || !to) return;
    const { player, state } = this.world;
    this.stand({ x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress });
    if (!state.riding && !state.pushing) player.setFrame(personFrame(directionOf(to.x - from.x, to.y - from.y), t));
  }

  private stand({ x, y }: Point): void {
    const { player } = this.world;
    (player.body as Phaser.Physics.Arcade.Body).reset(x, y);
    player.setDepth(y);
  }

  private finish(how: Outcome): void {
    const { done, work: { verb } } = this.job!;
    this.spoilt = how === 'spoilt' ? verb : null;
    this.drop();
    done(how);
  }

  /** The day has moved on, or he is somewhere else, and whatever it was can wait. */
  drop(): void {
    if (!this.job) return;
    this.job = null;
    this.bar.clear();
    for (const cap of this.caps) cap.setVisible(false);
    this.world.occupy(false);
  }

  private draw(task: Work, now: Effort): void {
    const { x, y } = this.world.player;
    const lift = this.world.state.riding || this.world.state.pushing ? 42 : 34;
    const left = Math.round(x) - WIDE / 2;
    const top = Math.round(y) - lift;
    const { bar } = this;
    bar.clear().fillStyle(this.flash.left > 0 ? this.flash.color : INK).fillRect(left - 2, top - 2, WIDE + 4, 9).fillStyle(DIM).fillRect(left, top, WIDE, 5);
    if (task.verb === 'balance' || task.verb === 'catch') this.drawNeedle(task.verb, now, left, top);
    else bar.fillStyle(GOOD).fillRect(left, top, Math.round(WIDE * now.progress), 5).fillStyle(PAPER, 0.5).fillRect(left, top, Math.round(WIDE * now.progress), 1);
    this.drawKeys(task, now, x, top - OVER);
  }

  private drawNeedle(verb: 'balance' | 'catch', { at, progress }: Effort, left: number, top: number): void {
    const { bar } = this;
    const middle = left + WIDE / 2;
    const sweet = verb === 'catch' ? SWEET : 0.4;
    bar.fillStyle(GOOD).fillRect(Math.round(middle - WIDE / 2 * sweet), top, Math.round(WIDE * sweet), 5);
    bar.fillStyle(PAPER).fillRect(Math.round(middle + at * WIDE / 2) - 1, top - 2, 3, 9);
    bar.fillStyle(INK).fillRect(left - 2, top + 8, WIDE + 4, 3).fillStyle(0xf0c84a).fillRect(left, top + 9, Math.round(WIDE * progress), 1);
  }

  private cap(i: number, frame: string, x: number, y: number, alpha = 1): void {
    this.caps[i].setFrame(frame).setPosition(Math.round(x), Math.round(y)).setAlpha(alpha).setVisible(true);
  }

  private drawKeys(task: Work, now: Effort, x: number, y: number): void {
    for (const cap of this.caps) cap.setVisible(false);
    const { held, t } = now;
    switch (task.verb) {
      case 'hold': case 'catch': return this.cap(0, 'key-e:' + Number(held.e || (task.verb === 'hold' && t % 0.8 > 0.5)), x, y);
      case 'creep': return this.cap(0, 'key-e:' + Number(held.e), x, y, watching(t) ? 0.15 : stirring(t) ? 0.55 : 1);
      case 'turns': return this.drawPair(now.last === 'left' ? 'right' : 'left', x, y);
      case 'balance': return this.drawPair(now.at > 0.3 ? 'left' : now.at < -0.3 ? 'right' : null, x, y);
      case 'calls': return this.drawCalls(task.count, task.memory ?? false, now, x, y);
    }
  }

  private drawPair(wanted: Way | null, x: number, y: number): void {
    this.cap(0, KEY.left + ':' + Number(wanted === 'left'), x - 8, y, wanted === 'right' ? 0.45 : 1);
    this.cap(1, KEY.right + ':' + Number(wanted === 'right'), x + 8, y, wanted === 'left' ? 0.45 : 1);
  }

  /** The whole list while it is read out, and after that only what is being asked. */
  private drawCalls(count: number, memory: boolean, now: Effort, x: number, y: number): void {
    if (memory && now.t < READING) {
      for (let i = 0; i < count; i++) this.cap(i, KEY[callAt(this.seed, i)] + ':0', x + (i - (count - 1) / 2) * 13, y, now.t > i * 0.3 ? 1 : 0.2);
      return;
    }
    if (memory) return this.drawPair(null, x, y);
    this.cap(0, KEY[callAt(this.seed, callIndex(now, count))] + ':1', x, y, 1 - 0.6 * Math.min(1, now.since * now.pace / ANSWER));
  }
}
