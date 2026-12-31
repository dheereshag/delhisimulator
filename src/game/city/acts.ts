import { POSE, type FolkId } from '../art/landmarks/folk.ts';
import { DROPS, spin, swing, tilt } from './motion.ts';

const DOWN = 0;
const UP = 3;
const LEFT = 6;
const RIGHT = 9;
const TAU = Math.PI * 2;

/** Something in a hand, or over a head. */
export interface Carry { frame: string; dx: number; dy: number; behind?: boolean }

/** How somebody stands at one moment, relative to where they belong. */
export interface Pose {
  frame: number;
  dx?: number;
  dy?: number;
  /** Off the ground. The shadow stays behind. */
  lift?: number;
  carry?: Carry;
}

/** What people do with themselves: a pose for every moment. `n` tells members of a group apart. */
export type Act = (seconds: number, n: number) => Pose;

export const stride = (seconds: number, first: number, pace = 6): number => first + [1, 0, 2, 0][Math.floor(seconds * pace) % 4];
/** 0 to 1, different for everybody and every few seconds. */
const whim = (seconds: number, n: number, every: number): number => {
  const roll = Math.sin(Math.floor(seconds / every + n * 0.37) * 12.9898 + n * 78.233) * 43758.5453;
  return roll - Math.floor(roll);
};

function glance(seconds: number, n: number): number {
  return [DOWN, DOWN, LEFT, RIGHT][Math.floor(whim(seconds, n, 2.7) * 4)];
}

const HANDS: Carry = { frame: 'plate:0', dx: 1, dy: -11 };

function laugh(seconds: number, n: number): Pose {
  const beat = seconds % 4.2;
  if (beat < 2.4) return { frame: POSE.cheer, lift: Math.abs(Math.sin((beat + n * 0.05) * 7)) * 3 };
  return { frame: Math.floor(seconds * 5) % 2 ? POSE.clap : DOWN };
}

/** They circle, they lock, and every so often one of them learns about gravity. */
function grapple(seconds: number, n: number): Pose {
  const side = n % 2 ? 1 : -1;
  const round = seconds % 9;
  const turn = Math.sin(seconds * 0.7) * 9;
  if (round > 7.4 && n % 2) return { frame: POSE.cheer, dx: turn + 2, dy: 2 };
  if (round > 7.4) return { frame: POSE.sit, dx: turn - 12, dy: 4 };
  const gap = round < 2.5 ? 13 - round * 2 : 7 + Math.sin(seconds * 9) * 1.2;
  const push = round < 2.5 ? 0 : Math.sin(seconds * 3.1) * 3;
  return { frame: stride(seconds + n * 0.2, side < 0 ? RIGHT : LEFT, 5), dx: turn + push + side * gap, dy: Math.cos(seconds * 0.7) * 5 * side };
}

function squat(seconds: number, n: number): Pose {
  const depth = (Math.sin(seconds * 2.6 + n) + 1) / 2;
  return { frame: depth > 0.66 ? POSE.sit : depth > 0.33 ? POSE.bend : DOWN };
}

function sweep(seconds: number, n: number): Pose {
  const stroke = Math.floor(seconds * 2.6 + n) % 2;
  return {
    frame: POSE.bend, dx: Math.sin(seconds * 0.22 + n) * 26,
    carry: { frame: `broom:${stroke}`, dx: stroke ? 9 : 6, dy: 1 },
  };
}

/** From where the child belongs on the ground up to the hooks of the swing. */
const HOOKS = 31;

function onSwing(seconds: number, n: number): Pose {
  return { frame: POSE.sit, lift: HOOKS - DROPS[swing(seconds, n)] };
}

const onSeesaw: Act = (seconds, n) => ({ frame: POSE.sit, lift: 9 + (tilt(seconds) - 1) * (n ? -5 : 5) });

const onRoundabout: Act = (seconds, n) => {
  const angle = spin(seconds) + n * TAU / 3;
  return { frame: POSE.sit, dx: Math.cos(angle) * 14, dy: Math.sin(angle) * 4, lift: 7 };
};

/** Up the ladder, down the trunk, round the back, again. */
function onSlide(seconds: number, n: number): Pose {
  const at = (seconds + n * 2.4) % 7;
  if (at < 1.6) return { frame: stride(at, UP, 5), dx: -25, lift: at / 1.6 * 24 };
  if (at < 2.1) return { frame: DOWN, dx: -25 + (at - 1.6) / 0.5 * 24, lift: 27 };
  if (at < 3.1) {
    const down = at - 2.1;
    return { frame: POSE.cheer, dx: 1 + down * 28, lift: 27 * (1 - down) ** 1.7 };
  }
  const back = (at - 3.1) / 3.9;
  return { frame: stride(at, LEFT, 8), dx: 30 - back * 55, dy: 4 + Math.sin(back * Math.PI) * 6 };
}

function chase(seconds: number, n: number): Pose {
  const angle = seconds * 1.7 + n * 0.9;
  const [dx, dy] = [Math.cos(angle) * 27, Math.sin(angle * 2) * 7];
  return { frame: stride(seconds + n, Math.sin(angle) > 0 ? LEFT : RIGHT, 9), dx, dy };
}

/** Up and down his beat, stick first. */
function patrol(seconds: number, n: number): Pose {
  const way = (seconds * 0.055 + n * 0.3) % 1;
  const there = way < 0.5;
  const step = Math.floor(seconds * 2.4) % 2;
  return { frame: stride(seconds, there ? RIGHT : LEFT, 4), dx: (there ? way : 1 - way) * 150 - 38, carry: { frame: 'stick:0', dx: there ? 8 : -8, dy: -step } };
}

export const ACTS = {
  stand: (seconds, n) => ({ frame: glance(seconds, n) }),
  still: () => ({ frame: DOWN }),
  back: () => ({ frame: UP }),
  /** Pairs facing each other: even numbers on the left. */
  talk: (seconds, n) => ({ frame: whim(seconds, n, 1.9) > 0.8 ? DOWN : n % 2 ? LEFT : RIGHT, lift: whim(seconds, n >> 1, 1.3) > 0.5 === (n % 2 > 0) ? Math.abs(Math.sin(seconds * 9)) * 0.9 : 0 }),
  sit: (seconds, n) => ({ frame: POSE.sit, lift: 5 + (whim(seconds, n, 1.4) > 0.8 ? 1 : 0) }),
  ground: () => ({ frame: POSE.sit }),
  platform: (seconds, n) => ({ frame: whim(seconds, n, 3.1) > 0.9 ? POSE.cheer : POSE.sit, lift: 10 }),
  stool: (seconds, n) => ({ frame: POSE.sit, lift: 6 + Math.round(whim(seconds, n, 0.6)), carry: HANDS }),
  eat: (seconds, n) => ({ frame: whim(seconds, n, 0.7) > 0.45 ? POSE.eat : DOWN, carry: HANDS }),
  queue: (seconds, n) => ({ frame: whim(seconds, n, 2.2) > 0.75 ? LEFT : UP }),
  browse: (seconds, n) => ({ frame: whim(seconds, n, 1.7) > 0.7 ? POSE.bend : UP, dx: (whim(seconds, n + 3, 5) - 0.5) * 6 }),
  sell: (seconds, n) => ({ frame: whim(seconds, n, 1.1) > 0.72 ? POSE.cheer : whim(seconds, n, 1.1) > 0.5 ? POSE.clap : DOWN }),
  stretch: (seconds, n) => ({ frame: [DOWN, POSE.cheer, POSE.cheer, POSE.bend][Math.floor(seconds / 1.6 + n * 0.04) % 4] }),
  garden: (seconds, n) => ({ frame: whim(seconds, n, 1.2) > 0.3 ? POSE.bend : DOWN, dx: Math.sin(seconds * 0.12 + n) * 14 }),
  pump: seconds => ({ frame: Math.floor(seconds * 2.4) % 2 ? POSE.bend : DOWN }),
  carry: (seconds, n) => {
    const way = (seconds * 0.09 + n * 0.5) % 1;
    const there = way < 0.5;
    return { frame: stride(seconds, there ? RIGHT : LEFT, 5), dx: (there ? way : 1 - way) * 80 - 20 };
  },
  balloons: (seconds, n) => ({ frame: glance(seconds, n), carry: { frame: `balloons:${Math.floor(seconds * 1.3) % 2}`, dx: 8, dy: -10, behind: true } }),
  laugh, grapple, patrol, squat, sweep, swing: onSwing, seesaw: onSeesaw, ride: onRoundabout, slide: onSlide, chase,
} satisfies Record<string, Act>;

export type ActId = keyof typeof ACTS;
export type Member = readonly [who: FolkId, x: number, y: number, act: ActId];
