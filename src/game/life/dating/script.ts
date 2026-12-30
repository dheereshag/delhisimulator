import type { Feel } from './feelings.ts';

/** What a face does while something is said. */
export const FACES = ['calm', 'smile', 'laugh', 'away', 'down', 'cross', 'surprised', 'warm'] as const;
export type FaceMood = typeof FACES[number];

export interface Line { who: 'her' | 'me' | 'note' | 'other'; name?: string; text: string; face?: FaceMood }
export interface Reply { label: string; answer: Line[]; feel: Feel; flag?: string }
export interface Ask { id: string; line: Line; replies: Reply[] }
/** Nobody says anything, for as long as it lasts, and pressing anything ends it early. */
export interface Quiet { quiet: number; text: string }
export type Beat = Line | Ask | Quiet;

export const ACT_IDS = ['ride', 'puri', 'shelf', 'stoves', 'kite', 'umbrella', 'tray', 'stones', 'statues', 'dance', 'stars', 'photo', 'procession'] as const;
export type ActId = typeof ACT_IDS[number];

/** What she says about how it went, once it is over. */
export type Verdicts = Readonly<Record<'well' | 'fine' | 'badly', string>>;
export type Part = { talk: Beat[] } | { act: ActId; hint?: string; after?: Verdicts };

/** Everything the scene needs to play an evening from beginning to end. */
export interface Script { title: string; place: SetId; parts: Part[] }

export const SET_IDS = ['stall', 'street', 'puri', 'books', 'kitchen', 'roof', 'rain', 'garden', 'lawn', 'museum', 'tent', 'field', 'bridge', 'sofa', 'court', 'station', 'clinic', 'road', 'screen'] as const;
export type SetId = typeof SET_IDS[number];

export const isAsk = (beat: Beat): beat is Ask => 'replies' in beat;
export const isQuiet = (beat: Beat): beat is Quiet => 'quiet' in beat;

const FACE = new RegExp(`^\\((${FACES.join('|')})\\) `);

/** One line as it is written in the tables: `> ` for Aman, `* ` for what nobody says, `Name: ` for somebody else, and a face in brackets. */
export function line(written: string): Line {
  if (written.startsWith('> ')) return { who: 'me', text: written.slice(2) };
  if (written.startsWith('* ')) return { who: 'note', text: written.slice(2) };
  const other = /^([A-Z][\p{L}’. ]{1,18}): /u.exec(written);
  if (other) return { who: 'other', name: other[1], text: written.slice(other[0].length) };
  const face = FACE.exec(written);
  return { who: 'her', text: face ? written.slice(face[0].length) : written, face: face?.[1] as FaceMood | undefined };
}
export const lines = (written: string | readonly string[]): Line[] => (typeof written === 'string' ? [written] : written).map(line);

/** A reply as it is written in the tables. */
export type Told = readonly [label: string, answer: string | readonly string[], feel?: Feel, flag?: string];
export const reply = ([label, answer, feel = {}, flag]: Told): Reply => ({ label, answer: lines(answer), feel, flag });
export const ask = (id: string, question: string, replies: readonly Told[]): Ask => ({ id, line: line(question), replies: replies.map(reply) });

/** What the page shows while they talk. */
export interface TalkView {
  who: Line['who'];
  name: string;
  /** The colour of whatever she is wearing. */
  color: string;
  text: string;
  options: readonly string[];
  /** Which answer the keyboard is on. */
  at: number;
  /** How much of a silence is left, 1 to 0. */
  quiet?: number;
  choose: (index: number) => void;
}
