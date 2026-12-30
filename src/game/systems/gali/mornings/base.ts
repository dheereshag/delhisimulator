import type { MenuOption } from '../../../types.ts';
import type { Effects } from '../../../life/effects.ts';
import type { Rect } from '../../../map.ts';
import type { Point } from '../../world.ts';
import type { Work } from '../handwork.ts';

/** Something that is only there this morning. Frames are names in the lane's atlas. */
export interface Prop {
  frame: string;
  /** A second picture it changes to and fro. */
  also?: string;
  x: number;
  y: number;
  flip?: boolean;
  /** On the ground, over his head, or simply where its feet are. */
  layer?: 'ground' | 'over';
  /** Where it is once this is dealt with. Left out, it goes away. */
  then?: Point;
  /** Goes there and back, or there again and again. */
  runs?: { to: Point; seconds: number; again?: boolean };
  /** Walks beside him while he works. */
  follows?: Point;
}

export interface Choice extends MenuOption {
  /** What it takes. Without it, saying so is enough. */
  work?: Work;
  reply: string;
  /** Who says it, when it is not whoever was in his way. */
  who?: string;
  points?: number;
  effects?: Effects;
  /** Leaves things as they were. */
  no?: boolean;
}

/** Somebody or something in his way, and what can be done about it. All places are on the plan. */
export interface Morning {
  at: Point;
  radius?: number;
  who: string;
  props: readonly Prop[];
  /** No way through with a scooter. On foot there always is. */
  wheels?: readonly Rect[];
  /** No way through for anybody. */
  solid?: readonly Rect[];
  /** It is still solid once he is past it, until he has turned the corner. */
  stays?: boolean;
  /** Neighbours’ scooters that would be standing in the middle of it. */
  clears?: Rect;
  hello: string;
  prompt: string;
  /** First something has to be brought from somewhere else. */
  fetch?: { at: Point; first: string; prompt: string; say: string; who: string };
  ask?: (day: number) => { title: string; choices: readonly Choice[] };
  work?: Work;
  /** He goes across while he works, from whichever end he is at. */
  across?: readonly [Point, Point];
  clean: string;
  done: string;
  spoilt: string;
  points?: number;
  effects?: Effects;
  /** What it costs to get it wrong, never more than fifty rupees. */
  cost?: Effects;
  /** The thing that happens when it goes wrong. */
  mishap?: 'topple' | 'tyre';
  /** What they say when they have done it before he came. */
  eased?: string;
  /** Something decent he may do on the way past, afterwards. */
  after?: { at: Point; prompt: string; work: Work; say: string; points: number };
}
