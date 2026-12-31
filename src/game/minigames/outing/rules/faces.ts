export const FAMILY = 5;
export const FILM = 3;
export const SITTING = 36;
export type Mood = 'look' | 'away' | 'blink' | 'gone';
export interface Face { mood: Mood; left: number; /** Has heard the duck, and will look at it for so many seconds. */ duck?: number }

const LASTS: Readonly<Record<Mood, readonly [number, number]>> = { look: [0.9, 2.1], away: [0.8, 2.2], blink: [0.18, 0.34], gone: [2.6, 3.6] };
/** The boy. He has seen a dog. */
export const RUNNER = 4;
/** How long the rubber duck holds five people, how much of that is left each time, and how slowly the last of them turns round. */
const DUCK = { holds: 1.05, wears: 0.8, rests: 3, turns: 1 } as const;

/** Five people who have never yet all looked in the same direction. */
export class Faces {
  private readonly roll: () => number;
  readonly faces: Face[];
  readonly shots: number[] = [];
  left = SITTING;
  rest = 0;
  private squeaks = 0;

  constructor(roll: () => number) {
    this.roll = roll;
    this.faces = Array.from({ length: FAMILY }, () => this.next('away'));
  }

  private next(mood: Mood): Face {
    const [least, most] = LASTS[mood];
    return { mood, left: least + this.roll() * (most - least) };
  }

  private turn(face: Face, who: number): Face {
    return face.duck ? { mood: 'look', left: face.duck } : this.next(this.after(face, who));
  }

  private after({ mood }: Face, who: number): Mood {
    const roll = this.roll();
    if (mood === 'blink') return 'look';
    if (mood !== 'look') return roll < 0.75 ? 'look' : 'away';
    if (who === RUNNER && roll < 0.24) return 'gone';
    return roll < 0.4 ? 'blink' : 'away';
  }

  step(dt: number): boolean {
    const before = this.left;
    this.left = Math.max(0, this.left - dt);
    this.rest = Math.max(0, this.rest - dt);
    for (const [i, face] of this.faces.entries()) if ((face.left -= dt) <= 0) this.faces[i] = this.turn(face, i);
    return before > 0 && this.over;
  }

  /** Everybody looks at a duck, though not at the same moment. The second time it is a duck they know. */
  squeak(): boolean {
    if (this.rest > 0 || this.over) return false;
    const holds = DUCK.holds * DUCK.wears ** this.squeaks++;
    this.rest = DUCK.rests;
    for (const [i, face] of this.faces.entries()) if (face.mood !== 'gone') this.faces[i] = { mood: 'away', left: 0.1 + this.roll() * DUCK.turns, duck: holds * (0.6 + this.roll() * 0.6) };
    return true;
  }

  /** The flash goes off in ten eyes, so the next picture is a new one. */
  shoot(): number | null {
    if (this.over) return null;
    const good = this.faces.filter(({ mood }) => mood === 'look').length;
    this.shots.push(good);
    for (const [i, { mood }] of this.faces.entries()) if (mood === 'look') this.faces[i] = this.next(this.roll() < 0.5 ? 'blink' : 'away');
    return good;
  }

  get over(): boolean {
    return this.left <= 0 || this.shots.length >= FILM;
  }

  get best(): number {
    return Math.max(0, ...this.shots);
  }

  /** One for the wall, and one to send to the aunt. */
  get quality(): number {
    const [first = 0, second = 0] = [...this.shots].sort((a, b) => b - a);
    return (first * 0.75 + second * 0.25) / FAMILY;
  }
}
