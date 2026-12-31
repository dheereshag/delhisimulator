import { clamp, ease } from '../gym/drill.ts';
import type { Wrestler } from './wrestlers.ts';

/** What a body can be about to do. Each has one good answer, and it is always the same one. */
export const LEANS = {
  forward: { answer: 'pull', key: '←', say: 'On his toes' },
  back: { answer: 'push', key: '→', say: 'On his heels' },
  low: { answer: 'sink', key: '↓', say: 'Going low' },
} as const;
export type Lean = keyof typeof LEANS;
export type Answer = typeof LEANS[Lean]['answer'];
const ALL = Object.keys(LEANS) as Lean[];

export const FALLS = 2;
export const LIMIT = 80;
/** Balance under which somebody can be thrown, and seconds he stays like that. */
export const OPEN = 0.24;
const OPEN_FOR = 1.5;
const THROW = 1.7;
/** Part of the tell in which an answer is a guess. */
const EARLY = 0.4;
/** Part of the tell after which a lean can turn into another one, and how much of the new one is already showing. */
const [TURNS, TURNED] = [0.6, 0.3];
const STRIKE = 0.2;

export type Moment = 'lean' | 'feint' | 'good' | 'perfect' | 'wrong' | 'hit' | 'open' | 'saved' | 'throw' | 'land' | 'woken' | 'missed' | 'end';

export interface Man {
  balance: number;
  breath: number;
  falls: number;
  /** For the picture: -1 on his heels to 1 on his toes, and 0 to 1 down. */
  lean: number;
  low: number;
}
const fresh = (): Man => ({ balance: 1, breath: 1, falls: 0, lean: 0.15, low: 0.2 });

export interface Moves { answer: Answer | null; throw: boolean; breathe: boolean }
export const STILL: Moves = { answer: null, throw: false, breathe: false };

export interface Setup {
  him: Wrestler;
  /** 0.8 to about 1.5: what training and dinner have made of him. */
  power: number;
  /** Share of the usual breath everything costs. */
  wind: number;
  /** How well he knows this one: his eyes find the lean this much sooner. 1 is a stranger. */
  read?: number;
  roll: () => number;
}

type Phase = { is: 'grips' } | { is: 'open'; left: number; who: 'me' | 'them' } | { is: 'throw'; by: 'me' | 'them'; t: number };
interface Idea { lean: Lean; t: number; meant: boolean; turns: Lean | null; answered: boolean }

/** A friendly bout: first to two falls. Everything he has to know is in how the other one stands. */
export class Bout {
  readonly me = fresh();
  readonly them = fresh();
  time = 0;
  phase: Phase = { is: 'grips' };
  idea: Idea | null = null;
  moments: Moment[] = [];
  perfect = 0;
  private wait = 1.4;
  private hang = 0;
  private hung = false;
  /** Set once the other one has been on his back, and does not mean to be there again. */
  private awake = false;
  private reach = { lean: 0.15, low: 0.2, left: 0 };
  private readonly setup: Setup;

  constructor(setup: Setup) {
    this.setup = setup;
  }

  get over(): boolean {
    return this.phase.is !== 'throw' && (this.me.falls >= FALLS || this.them.falls >= FALLS || this.time >= LIMIT);
  }

  /** On falls, and if nobody has more of those, on who is standing better. */
  get won(): boolean {
    return this.me.falls === this.them.falls ? this.me.balance > this.them.balance : this.me.falls > this.them.falls;
  }

  /** Seconds the other one needs from an idea to a move. */
  private get tell(): number {
    const { him, read = 1 } = this.setup;
    return him.tell * read * (this.awake ? 1 - him.pride : 1);
  }

  /** 0 to 1 through what he is showing, for anybody who draws it. */
  get told(): number {
    return this.idea ? clamp(this.idea.t / this.tell) : 0;
  }

  step(dt: number, moves: Moves): void {
    if (this.over) return;
    this.time += dt;
    this.stand(dt);
    if (this.phase.is === 'throw') return this.fly(dt, this.phase);
    this.breathe(dt, moves.breathe);
    if (this.phase.is === 'open') this.opening(dt, this.phase, moves);
    else this.grips(dt, moves);
    if (this.time >= LIMIT) this.moments.push('end');
  }

  private breathe(dt: number, deep: boolean): void {
    const { me } = this;
    me.breath = clamp(me.breath + (deep ? 0.42 : 0.05) * dt);
    this.deep = deep;
    if (!deep) me.balance = clamp(me.balance + 0.025 * dt);
    this.them.balance = clamp(this.them.balance + 0.03 * dt);
  }
  private deep = false;

  // --- One idea after another ---

  private grips(dt: number, moves: Moves): void {
    const { idea } = this;
    if (!idea) {
      if (moves.answer) this.lunge(moves.answer);
      if ((this.wait -= dt) <= 0) this.think();
      return;
    }
    idea.t += dt;
    // Knowing him gives more time to look at a lean, but he changes his mind when he always did.
    if (idea.turns && idea.t > this.tell / (this.setup.read ?? 1) * TURNS) {
      Object.assign(idea, { lean: idea.turns, turns: null, t: this.tell * TURNED });
      this.moments.push('feint');
    }
    if (moves.answer && !idea.answered) this.answer(idea, moves.answer);
    if (this.idea && idea.t > this.tell + STRIKE) this.strike(idea);
  }

  private think(): void {
    const { him, roll } = this.setup;
    const lean = ALL[Math.floor(roll() * ALL.length)];
    const feint = him.feint + (this.awake ? him.pride : 0);
    const others = ALL.filter(other => other !== lean);
    this.idea = { lean, t: 0, meant: roll() < him.bite, turns: roll() < feint ? others[Math.floor(roll() * 2)] : null, answered: false };
    this.moments.push('lean');
  }

  private rest(): void {
    this.idea = null;
    this.wait = this.setup.him.rest * (0.7 + 0.6 * this.setup.roll());
  }

  private spend(cost: number): number {
    const { me, setup } = this;
    const had = me.breath;
    me.breath = clamp(me.breath - cost * setup.wind);
    // Out of breath, everything is half of itself.
    return had > 0.18 ? 1 : 0.5;
  }

  /** Moving while the other one is standing well only moves air. */
  private lunge(answer: Answer): void {
    this.spend(0.12);
    this.act(answer, 0.6);
    this.moments.push('missed');
  }

  private answer(idea: Idea, answer: Answer): void {
    const { me, them, setup: { him, power } } = this;
    const early = idea.t < this.tell * EARLY;
    const strong = this.spend(0.1);
    this.act(answer, 1);
    if (answer !== LEANS[idea.lean].answer || idea.turns) {
      me.balance = clamp(me.balance - this.weigh(0.34));
      this.moments.push('wrong');
      this.rest();
      return this.check();
    }
    const perfect = idea.t > this.tell * 0.7;
    them.balance = clamp(them.balance - (early ? 0.12 : perfect ? 0.27 : 0.19) * strong * power / him.weight);
    this.perfect += Number(perfect);
    this.moments.push(perfect ? 'perfect' : 'good');
    this.rest();
    this.check();
  }

  /** What it costs his balance to be caught: worst in the middle of a deep breath, and less for somebody strong. */
  private weigh(share: number): number {
    const { him, power } = this.setup;
    return share * him.power / power * (this.deep ? 1.4 : 1);
  }

  private strike({ meant }: Idea): void {
    if (meant) {
      this.me.balance = clamp(this.me.balance - this.weigh(0.42));
      this.moments.push('hit');
    }
    this.rest();
    this.check();
  }

  // --- Going, going ---

  private check(): void {
    if (this.them.balance <= OPEN) this.phase = { is: 'open', left: OPEN_FOR, who: 'them' };
    else if (this.me.balance <= OPEN * 0.6) {
      this.phase = { is: 'open', left: OPEN_FOR, who: 'me' };
      this.hang = 0;
    } else return;
    this.idea = null;
    this.moments.push('open');
  }

  private opening(dt: number, phase: Extract<Phase, { is: 'open' }>, moves: Moves): void {
    phase.left -= dt;
    if (phase.who === 'me') return this.dangle(phase, moves);
    if (moves.throw) return this.launch('me');
    if (phase.left > 0) return;
    this.them.balance = 0.5;
    this.back('missed');
  }

  /** Once in a bout he can fight his way back onto his own feet. */
  private dangle(phase: Extract<Phase, { is: 'open' }>, moves: Moves): void {
    if (moves.answer || moves.throw) this.hang += 0.13 * (0.7 + 0.3 * this.setup.power);
    if (this.hang >= 1 && !this.hung) {
      this.hung = true;
      this.me.balance = 0.55;
      return this.back('saved');
    }
    if (phase.left <= 0) this.launch('them');
  }

  private back(moment: Moment): void {
    this.phase = { is: 'grips' };
    this.rest();
    this.moments.push(moment);
  }

  private launch(by: 'me' | 'them'): void {
    this.phase = { is: 'throw', by, t: 0 };
    this.moments.push('throw');
  }

  private fly(dt: number, phase: Extract<Phase, { is: 'throw' }>): void {
    const before = phase.t;
    phase.t += dt / THROW;
    if (before < 0.62 && phase.t >= 0.62) this.moments.push('land');
    if (phase.t < 1.25) return;
    this[phase.by].falls++;
    const last = this[phase.by].falls >= FALLS;
    for (const man of [this.me, this.them]) Object.assign(man, { balance: 1, breath: clamp(man.breath + 0.35), lean: 0.15, low: 0.2 });
    this.phase = { is: 'grips' };
    this.idea = null;
    this.wait = 1.3;
    if (last) this.moments.push('end');
    else if (phase.by === 'me' && this.setup.him.pride && !this.awake) this.wake();
  }

  /** Nobody likes the ground. The second fall is harder to get than the first. */
  private wake(): void {
    this.awake = true;
    this.moments.push('woken');
  }

  /** How far through the last chance he is, 0 to 1. */
  get holding(): number {
    return clamp(this.hang);
  }

  get canHold(): boolean {
    return !this.hung;
  }

  // --- For the picture ---

  private act(answer: Answer, size: number): void {
    this.reach = { lean: answer === 'push' ? size : answer === 'pull' ? -size : 0.2, low: answer === 'sink' ? size * 0.9 : 0.2, left: 0.3 };
  }

  private stand(dt: number): void {
    const { me, them, idea, reach } = this;
    reach.left -= dt;
    if (reach.left <= 0) [reach.lean, reach.low] = [0.15, 0.2];
    me.lean = ease(me.lean, reach.lean, 13, dt);
    me.low = ease(me.low, reach.low, 13, dt);
    const share = idea ? 0.35 + 0.65 * this.told : 0;
    const rate = idea ? 7 : 9;
    them.lean = ease(them.lean, idea?.lean === 'forward' ? share : idea?.lean === 'back' ? -share : 0.15, rate, dt);
    them.low = ease(them.low, idea?.lean === 'low' ? 0.2 + 0.8 * share : 0.2, rate, dt);
  }
}
