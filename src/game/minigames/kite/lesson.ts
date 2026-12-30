import { heightOf, type Craft, type Stick } from './flight.ts';

/** What his hands should be doing, as a picture beside his kite. */
export type Cue = 'pull' | 'run' | 'turn' | 'rest';

interface Step {
  cue: Cue;
  keys: string;
  mouse: string;
  /** Seconds of doing it that are enough. */
  seconds: number;
  doing: (stick: Stick) => boolean;
  ready?: (craft: Craft) => boolean;
}

const STEPS: readonly Step[] = [
  {
    cue: 'pull', keys: 'Hold ↑ to pull. A pulled kite goes where its nose points.', mouse: 'Hold the left button to pull. The nose follows the pointer.',
    seconds: 0.9, doing: ({ line }) => line === 'pull', ready: ({ y }) => heightOf(y) > 0.34,
  },
  {
    cue: 'turn', keys: 'Turn the nose with ← and →, and pull again.', mouse: 'Move the pointer to one side and pull again.',
    seconds: 0.8, doing: ({ turn, line }) => turn !== 0 && line !== 'run',
  },
  {
    cue: 'run', keys: 'Hold ↓ to let line out. It drifts with the wind and starts to spin.', mouse: 'Hold the right button to let line out. It drifts and starts to spin.',
    seconds: 0.8, doing: ({ line }) => line === 'run',
  },
];

/** Nobody is kept in school longer than this for one step. */
const PATIENCE = 10;

/** The first twenty seconds, learnt by doing them. Each step waits until he has, or clearly will not. */
export class Lesson {
  private step = 0;
  private done = 0;
  private waited = 0;

  get over(): boolean {
    return this.step >= STEPS.length;
  }

  /** True when a step has just been learnt. */
  update(dt: number, craft: Craft, stick: Stick): boolean {
    if (this.over) return false;
    const { seconds, doing, ready } = STEPS[this.step];
    if (doing(stick)) this.done += dt;
    this.waited += dt;
    if (this.waited < PATIENCE && (this.done < seconds || ready?.(craft) === false)) return false;
    this.step++;
    this.done = this.waited = 0;
    return true;
  }

  get cue(): Cue | null {
    return STEPS[this.step]?.cue ?? null;
  }

  hint(mouse: boolean): string {
    const step = STEPS[this.step];
    return step ? (mouse ? step.mouse : step.keys) : '';
  }
}
