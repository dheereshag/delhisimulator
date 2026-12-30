import type { HowOut, Outcome } from './rally.ts';
import type { Agreed } from './rules.ts';

export const OVER = 6;
export const OVERS = 2;

export interface Line {
  name: string;
  runs: number;
  balls: number;
  out: HowOut | null;
  /** Balls in a row without a run. */
  dots: number;
  /** The owner of the bat has used up his first life. */
  spared: boolean;
}

/** What a ball did to the scoreboard. */
export interface Tally {
  runs: number;
  out: HowOut | null;
  who: Line | null;
  /** Out, but not really. */
  spared: 'trial' | 'owner' | null;
  overDone: boolean;
}

interface InningsSetup {
  names: readonly string[];
  /** Balls he may face. */
  limit?: number;
  /** Runs needed to win, when batting second. */
  target?: number | null;
  /** Wickets after which it is over. */
  wickets?: number;
}

/** One side's turn with the bat. */
export class Innings {
  readonly lines: Line[];
  readonly limit: number;
  readonly target: number | null;
  runs = 0;
  wickets = 0;
  balls = 0;
  sixes = 0;
  /** What each ball of the current over came to, as chalked on the wall. */
  marks: string[] = [];
  /** Places in the order. There is no partner for the last one. */
  striker = 0;
  partner: number | null = 1;
  private readonly most: number;
  private next = 2;

  constructor({ names, limit = OVERS * OVER, target = null, wickets = names.length - 1 }: InningsSetup) {
    this.lines = names.map(name => ({ name, runs: 0, balls: 0, out: null, dots: 0, spared: false }));
    this.limit = limit;
    this.target = target;
    this.most = wickets;
  }

  get facing(): Line {
    return this.lines[this.striker];
  }

  get need(): number {
    return this.target === null ? Infinity : Math.max(0, this.target - this.runs);
  }

  get left(): number {
    return this.limit - this.balls;
  }

  get won(): boolean {
    return this.target !== null && this.runs >= this.target;
  }

  get text(): string {
    return `${this.runs}/${this.wickets}`;
  }

  get overs(): string {
    return `${Math.floor(this.balls / OVER)}.${this.balls % OVER}`;
  }

  over(rules: Agreed): boolean {
    const most = this.most + (rules.has('lastman') && this.most === this.lines.length - 1 ? 1 : 0);
    return this.won || this.balls >= this.limit || this.wickets >= most;
  }

  add(outcome: Outcome, rules: Agreed): Tally {
    if (outcome.wide) return this.wide(outcome.runs);
    const first = this.facing.balls === 0;
    const facing = this.facing;
    if (this.balls % OVER === 0) this.marks = [];
    this.balls++;
    facing.balls++;
    this.runs += outcome.runs;
    facing.runs += outcome.runs;
    if (outcome.boundary === 6 && outcome.runs) this.sixes++;
    facing.dots = outcome.runs ? 0 : facing.dots + 1;
    const out = outcome.out ?? (rules.has('dots') && facing.dots >= 3 ? 'three dots' : null);
    const who = out ? this.lines[outcome.who ?? this.striker] : null;
    const spared = who && this.pardon(who, out!, first, rules);
    this.marks.push(who && !spared ? 'W' : String(outcome.runs || '·'));
    const overDone = this.balls % OVER === 0;
    if (outcome.runs % 2) this.swap();
    if (who && !spared) this.dismiss(who, out!, rules);
    if (overDone) this.swap();
    return { runs: outcome.runs, out: spared ? null : out, who, spared, overDone };
  }

  private wide(runs: number): Tally {
    this.runs += runs;
    this.marks.push('wd');
    return { runs, out: null, who: null, spared: null, overDone: false };
  }

  private pardon(who: Line, out: HowOut, first: boolean, rules: Agreed): Tally['spared'] {
    if (rules.has('trial') && first && who === this.facing && out !== 'three dots') return 'trial';
    if (!rules.has('owner') || who !== this.lines[0] || who.spared) return null;
    who.spared = true;
    who.dots = 0;
    return 'owner';
  }

  private swap(): void {
    if (this.partner !== null) [this.striker, this.partner] = [this.partner, this.striker];
  }

  /** The next one takes his place. When nobody is left, the other carries on alone if that was agreed. */
  private dismiss(who: Line, out: HowOut, rules: Agreed): void {
    who.out = out;
    this.wickets++;
    const place = this.lines.indexOf(who);
    if (this.next < this.lines.length) {
      if (place === this.striker) this.striker = this.next;
      else this.partner = this.next;
      this.next++;
    } else if (rules.has('lastman')) {
      if (place === this.striker) this.striker = this.partner ?? this.striker;
      this.partner = null;
    }
  }
}

/** How a finished match is told. */
export function margin(first: Innings, second: Innings): string {
  if (second.won) return `with ${plural(second.left, 'ball')} to spare`;
  return `by ${plural(first.runs - second.runs, 'run')}`;
}

export const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
