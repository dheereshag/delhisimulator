import type { Contest } from './contest.ts';

/** One new thing for each ball of the first overs, said before it is bowled. */
const BATTING = [
  'Space swings the bat. Press it when the white ring closes on the ball.',
  'Hold ← or → while you swing to choose the side. Hit it where nobody stands.',
  'X pushes it along the ground. Then ↑ to run, if Rohit says yes.',
  'Short balls bounce high: hit those sideways. Full ones go back straight.',
  'C lifts it over the fielders. Z only keeps it out of the stumps.',
  'This one turns. A and D move your feet. ← with ↑ or ↓ finds the smaller gaps.',
] as const;

const BOWLING = [
  'The mark is where the ball will bounce. Move it with the arrows, then Space.',
  'Close to the stumps he can hardly reach it. Further back it jumps up at him.',
  'Z is fast, V is slow, X and C turn. He is expecting whatever came before.',
  'F moves the fielders. Watch where he hits it, and put somebody there.',
  'A needle in the green is not only straight. It is also harder for him to read.',
] as const;

const USUAL = [
  'Space swing · X push · C loft · Z block · arrows aim · A D feet · then ↑ run',
  'Over the wall is six. Along the ground to the wall is four.',
  'Out is: stumps hit, a clean catch, or stumps broken while you run.',
] as const;

/** Tells a beginner one thing at a time, and everybody else only where the keys are. */
export class Lesson {
  private balls = 0;
  private bowled = 0;
  private readonly contest: Contest;

  constructor(contest: Contest) {
    this.contest = contest;
  }

  /** What to say before the next ball, or nothing. */
  next(): string {
    const { lesson, mode } = this.contest.options;
    if (!this.contest.usBatting) return lesson ? BOWLING[this.bowled++] ?? '' : '';
    const ball = this.balls++;
    if (lesson) return BATTING[ball] ?? '';
    if (mode === 'practice') return USUAL[ball % (USUAL.length * 2)] ?? '';
    return ball === 0 ? USUAL[0] : '';
  }
}
