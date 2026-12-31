import { POSE } from '../../art/landmarks/folk.ts';
import { ACTS, stride, type Act, type Pose } from '../../city/acts.ts';

/** Beats a second in the dance. Everything the troupe does hangs on it, and so does what he does with them. */
export const TEMPO = 2;

const FIGURES = [POSE.clap, 0, POSE.clap, 0, POSE.cheer, POSE.cheer, 6, 9] as const;

/** Round the drum in a ring, arms up on the fifth beat. */
const dance: Act = (seconds, n) => {
  const beat = Math.floor(seconds * TEMPO);
  const angle = seconds * 0.42 + n * Math.PI * 2 / 3;
  const frame = FIGURES[beat % FIGURES.length];
  const hop = Math.abs(Math.sin(seconds * TEMPO * Math.PI));
  return { frame, dx: Math.cos(angle) * 34, dy: Math.sin(angle) * 13, lift: hop * (frame === POSE.cheer ? 4 : 1.5) };
};

const strum: Act = seconds => {
  const verse = seconds % 13;
  return { frame: verse > 9.5 ? POSE.cheer : Math.floor(seconds * 3.2) % 2 ? POSE.clap : 0, lift: Math.floor(seconds * 1.6) % 2 ? 1 : 0 };
};

const drum: Act = seconds => ({ frame: Math.floor(seconds * TEMPO * 2) % 2 ? POSE.clap : 0, lift: Math.floor(seconds * TEMPO) % 2 ? 1 : 0 });

/** Two steps back, one eye shut, and forward again. */
const paint: Act = (seconds, n) => {
  const at = (seconds + n * 5) % 11;
  const back = at > 8;
  return { frame: back ? 3 : Math.floor(seconds * 1.4 + n) % 3 ? 3 : POSE.eat, dy: back ? 5 : 0 };
};

const write: Act = seconds => ({ frame: POSE.sit, lift: 5 + (seconds % 6 < 3 && Math.floor(seconds * 5) % 2 ? 1 : 0) });

/** One hand holds the picture up, the other shows where to look. */
const pose: Act = (seconds, n) => ({ frame: [0, POSE.cheer, POSE.clap, 0][Math.floor(seconds / 2.4 + n * 0.4) % 4] });

/** The nose decides. */
const sneeze: Act = (seconds, n): Pose => {
  const at = (seconds + n * 3.7) % 7.4;
  return at > 6.9 ? { frame: POSE.bend, dy: 2 } : at > 6 ? { frame: POSE.eat, lift: 1 } : { frame: 3 };
};

/** Runs after something that flies, and never catches it. */
const run: Act = (seconds, n) => {
  const way = (seconds * 0.14 + n * 0.09) % 1;
  const there = way < 0.5;
  return { frame: stride(seconds + n, there ? 9 : 6, 9), dx: (there ? way : 1 - way) * 170 - 42, dy: Math.sin(seconds * 1.1 + n) * 5 };
};

const applaud: Act = (seconds, n) => ({ frame: Math.floor(seconds * TEMPO * 2 + n) % 2 ? POSE.clap : 0 });

const knead: Act = seconds => ({ frame: Math.floor(seconds * 0.7) % 4 ? POSE.sit : POSE.bend, lift: Math.floor(seconds * 3) % 2 });

export const STAGE_ACTS = { ...ACTS, dance, strum, drum, paint, write, pose, sneeze, run, applaud, knead } satisfies Record<string, Act>;
export type StageAct = keyof typeof STAGE_ACTS;
