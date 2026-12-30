import type { SimState } from '../types.ts';

type Learned = Pick<SimState, 'learned'>;

interface Note {
  /** Day of the story it goes up, counted from the Monday of the week he first saw the wall. */
  from: number;
  /** What he makes of it. */
  line: string;
}

/** Two people, one wall and a neighbour. The words themselves are drawn in art/landmarks/gali.ts. */
export const NOTES: readonly Note[] = [
  { from: 1, line: 'Somebody likes somebody’s laugh. In chalk. No name.' },
  { from: 2, line: 'A reply. She wants to know who. So does the whole lane.' },
  { from: 3, line: 'Dumpling queue, blue bag. That narrows it to half of Uttam Nagar.' },
  { from: 4, line: 'She has picked a place and a time. My job interview had less planning.' },
  { from: 5, line: 'He waited. Oh no.' },
  { from: 6, line: 'There are two Momo Kings. She went to the other one. I need to sit down.' },
  { from: 7, line: 'Sunday, six, the bench in the garden. I am not going to look. I might walk past.' },
  { from: 8, line: 'Just a heart. The wall has nothing to add.' },
  { from: 10, line: 'Number 42 would like its wall back.' },
  { from: 12, line: 'They have apologised to number 42. On the wall.' },
  { from: 14, line: 'Number 42 has been following the whole thing. So have I.' },
  { from: 17, line: 'Ask my father. The letters got smaller.' },
  { from: 19, line: 'He asked. No details. I need details.' },
  { from: 20, line: 'She also needs details.' },
  { from: 21, line: 'He was told to sit, and called son. I am smiling at a wall.' },
  { from: 26, line: 'A wedding, and number 42 is invited. I helped by reading.' },
];

const PREFIX = 'wall:';
/** The heart stays when there is nothing left to say. */
const HEART = 7;
const STORY_ENDS = 40;

export const wallSeen = ({ learned }: Learned): boolean => learned.some(id => id.startsWith(PREFIX));
/** The Monday of that week, so that a note about Sunday goes up on a Sunday. */
export const wallMark = (day: number): string => PREFIX + (day - (day + 6) % 7);

/** Which note is on the wall. Before he has seen it, it is whatever the first week would say. */
export function noteOn({ learned }: Learned, day: number): number {
  const mark = learned.find(id => id.startsWith(PREFIX)) ?? wallMark(day);
  const today = day - Number(mark.slice(PREFIX.length)) + 1;
  return today >= STORY_ENDS ? HEART : NOTES.filter(({ from }) => from <= today).length - 1;
}
