import { CHAPTERS, LAST, type Chapter, type Page } from '../chapters.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { dinner, numbers, WISH_PAYS } from './ending.ts';

/** One sheet of paper to read. */
export interface Leaf extends Page {
  title: string;
  /** What it is, in a few words above the title. */
  over: string;
  /** The picture that comes with it, by chapter. */
  picture?: string;
  reward?: string;
  rows?: ReadonlyArray<readonly [label: string, value: string]>;
  next: string;
}

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const chapterName = (index: number): string => `Chapter ${NUMBERS[index]}`;

const opening = ({ title, open }: Chapter, index: number): Leaf => ({ ...open, title, over: chapterName(index), next: 'Begin' });
const closing = (chapter: Chapter, index: number, more: boolean): Leaf =>
  ({ ...chapter.close, title: chapter.title, over: `The end of chapter ${NUMBERS[index]}`, picture: chapter.id, reward: chapter.reward.text, next: more ? 'Turn the page' : 'Close' });

/** The end of the whole story: the table, and then what it all comes to. */
function ending(state: SimState): Leaf[] {
  const last = CHAPTERS[LAST - 1];
  return [
    { ...dinner(state), title: last.title, over: 'The last page', picture: last.id, reward: last.reward.text, next: 'Look at it a little longer' },
    {
      kind: 'numbers', title: 'What it comes to', over: 'On the back of the calendar', rows: numbers(state), next: 'Stay a while',
      lines: [`Nobody has to go home. For whoever stays, there are eight wishes under Goals, at ${rupees(WISH_PAYS)} each. They are not urgent. Nothing is, for once.`],
    },
  ];
}

/** The very first page. */
export const firstPage = (): Leaf => opening(CHAPTERS[0], 0);

/** What there is to read when a chapter has just ended. */
export function turning(state: SimState, ended: number): Leaf[] {
  if (ended === LAST - 1) return ending(state);
  return [closing(CHAPTERS[ended], ended, true), opening(CHAPTERS[ended + 1], ended + 1)];
}

/** To read again, from the app: how it began, and how it ended if it has. */
export function readAgain(state: SimState, index: number): Leaf[] {
  const over = index < state.life.quests.chapter;
  const first = { ...opening(CHAPTERS[index], index), next: over ? 'Turn the page' : 'Close' };
  if (!over) return [first];
  return [first, ...(index === LAST - 1 ? ending(state) : [closing(CHAPTERS[index], index, false)])];
}
