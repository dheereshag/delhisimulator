import { FIGURES, upTonight, type Figure, type FigureId } from '../../../life/stars.ts';
import { clamp, shuffled, type Roll } from './shared.ts';

const SHOWS = 3;
/** A star is found when he points this near to it, in the figure's own pixels. */
const NEAR = 4.5;
const REACH = 72;

/** She draws a figure on the sky with one finger. Then he does, from memory, in the same order. */
export class Stars {
  readonly figures: FigureId[];
  index = 0;
  phase: 'show' | 'trace' = 'show';
  clock = 0;
  /** The point after which the next one follows. */
  line = 0;
  drawn = false;
  at = { x: 30, y: 24 };
  right = 0;
  wrong = 0;

  constructor(day: number, roll: Roll) {
    this.figures = shuffled(roll, upTonight(day).length ? upTonight(day) : ['dhruva' as const]).slice(0, 3);
  }

  get figure(): Figure { return FIGURES[this.figures[Math.min(this.index, this.figures.length - 1)]]; }
  /** The two ends of the line he is on, in either order. */
  get ends(): readonly [number, number] { return this.figure.lines[this.line]; }
  private from: number | null = null;
  get begun(): number | null { return this.from; }

  step(dt: number, x: number, y: number): 'trace' | null {
    if (this.over) return null;
    this.clock += dt;
    if (this.phase === 'show') {
      if (this.clock < SHOWS + this.figure.lines.length * 0.25) return null;
      Object.assign(this, { phase: 'trace', clock: 0, line: 0, from: null });
      return 'trace';
    }
    this.at = { x: clamp(this.at.x + x * 34 * dt, -4, REACH), y: clamp(this.at.y + y * 34 * dt, -4, 52) };
    return null;
  }

  get under(): number | null {
    const found = this.figure.points.findIndex(([x, y]) => Math.hypot(x - this.at.x, y - this.at.y) < NEAR);
    return found < 0 ? null : found;
  }

  /** Points at a star: the first one of a line, and then the other. Any line that is still missing will do. */
  readonly made = new Set<number>();
  point(): 'start' | 'line' | 'figure' | 'wrong' | null {
    if (this.over || this.phase !== 'trace') return null;
    const star = this.under;
    if (star === null) return null;
    if (this.from === null || this.from === star) { this.from = star; return 'start'; }
    const line = this.figure.lines.findIndex(([a, b], i) => !this.made.has(i) && (a === star && b === this.from || b === star && a === this.from));
    this.from = star;
    if (line < 0) { this.wrong++; return 'wrong'; }
    this.made.add(line);
    this.right++;
    if (this.made.size < this.figure.lines.length) return 'line';
    this.index++;
    this.made.clear();
    Object.assign(this, { phase: 'show', clock: 0 });
    this.from = null;
    return 'figure';
  }

  get over(): boolean { return this.index >= this.figures.length || this.phase === 'trace' && this.clock > 30; }
  get quality(): number {
    const all = this.figures.reduce((sum, id) => sum + FIGURES[id].lines.length, 0);
    return clamp(this.right / all - this.wrong * 0.03);
  }
}
