import { clamp, oneOf, shuffled, type Roll } from './shared.ts';

export const COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export const SIGNS = ['bird', 'moon', 'tree', 'boat'] as const;
export interface Book { color: typeof COLORS[number]; thick: boolean; sign: typeof SIGNS[number] }
export const [ACROSS, ROWS] = [8, 4];
const CLUE_EVERY = 3.4;
const TIME = 52;
export const WANTED = 3;

const every: readonly Book[] = COLORS.flatMap(color => SIGNS.flatMap(sign => [true, false].map(thick => ({ color, thick, sign }))));

const TELLS: Record<keyof Book, (book: Book) => readonly string[]> = {
  color: ({ color }) => [`It was ${color}. I am nearly sure`, `The cover is ${color}. Or it was, once`],
  thick: ({ thick }) => thick ? ['Fat. You could stop a door with it', 'It took me a whole summer'] : ['A thin one. I read it on one bus', 'Slim. Easy to lose, as you see'],
  sign: ({ sign }) => [`There was a ${sign} on it`, `I remember a small ${sign}`],
};

/** Every book on it is different, and she remembers the one she wants a piece at a time. */
export class Shelf {
  readonly books: (Book | null)[];
  target = 0;
  at = { x: 3, y: 1 };
  clues: string[] = [];
  found = 0;
  wrong = 0;
  time = 0;
  private order: (keyof Book)[] = [];
  private since = CLUE_EVERY;
  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.books = shuffled(roll, every);
    this.think();
  }

  private think(): void {
    const left = this.books.flatMap((book, i) => book ? [i] : []);
    this.target = oneOf(this.roll, left);
    this.order = shuffled(this.roll, ['color', 'thick', 'sign'] as const);
    this.clues = [];
    this.since = CLUE_EVERY;
  }

  step(dt: number): 'clue' | null {
    if (this.over) return null;
    this.time += dt;
    this.since += dt;
    if (this.since < CLUE_EVERY || !this.order.length) return null;
    this.since = 0;
    this.clues.push(oneOf(this.roll, TELLS[this.order.shift()!](this.books[this.target]!)));
    return 'clue';
  }

  move(x: number, y: number): void {
    this.at = { x: (this.at.x + x + ACROSS) % ACROSS, y: (this.at.y + y + ROWS) % ROWS };
  }

  /** Null for a gap, otherwise whether it was the one. */
  take(): boolean | null {
    const index = this.at.y * ACROSS + this.at.x;
    if (this.over || !this.books[index]) return null;
    const good = index === this.target;
    this.books[index] = null;
    if (good) { this.found++; if (!this.over) this.think(); } else this.wrong++;
    return good;
  }

  get left(): number { return Math.max(0, TIME - this.time); }
  get over(): boolean { return this.found >= WANTED || this.time >= TIME; }
  get quality(): number { return clamp(this.found / WANTED - this.wrong * 0.06 + (this.found === WANTED ? Math.min(0.1, this.left / 200) : 0)); }
}
