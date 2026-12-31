import type { SimState } from '../../types.ts';
import { boldness, type Boldness } from '../rate.ts';
import { papersOf, patchPapers } from '../papers.ts';

/** Everybody who has a price, how they put it, and what one gets for it. */
export interface Office {
  /** Who sits there, as the nameplate says. */
  name: string;
  counter: string;
  base: number;
  /** Never an amount, never a question. The better he is known, the shorter it gets. */
  words: Record<Boldness, string>;
  /** What the money buys. */
  buys: string;
}

export const OFFICES = {
  'permit:records': {
    name: 'Mr. Vohra', counter: 'Records window', base: 100,
    words: {
      shy: 'The cupboard is locked. The key is with a man. The man is at tea. Tea, you know, has become so expensive.',
      open: 'Again the key, again the man, again the tea. Some people simply bring the tea with them.',
      familiar: 'For you the man could be back from tea at once. You know how he likes it.',
    },
    buys: 'The man is back from tea',
  },
  'permit:tout': {
    name: 'Sunny', counter: 'Under the tree', base: 300,
    words: {
      shy: 'Sir, inside they say no. Outside, I say yes. Front token. VIP. I do it for the friendship, and the friendship has a fee.',
      open: 'Sir is back! My best customer. Front token, same friendship.',
      familiar: 'Boss. The usual?',
    },
    buys: 'Five places forward, perhaps',
  },
  'permit:copies': {
    name: 'Jaggi', counter: 'Always Right photocopies', base: 150,
    words: {
      shy: 'These are on ordinary paper. Inside they like the other paper. I do not make the rules. My cousin does.',
      open: 'The other paper again? My cousin asked about you.',
      familiar: 'Family paper for a family customer.',
    },
    buys: 'Copies on “the other paper”',
  },
  'permit:b': {
    name: 'Mr. S. K. Tuteja', counter: 'Counter B', base: 500,
    words: {
      shy: 'Hm. Hmm. This can take long. Or it can take not long. My children always say: papa, why do things take so long?',
      open: 'I remember you. A reasonable person. It is a heavy file for one man. It could be lighter.',
      familiar: 'Ah. The gentleman with the light files.',
    },
    buys: 'Stamped in two minutes',
  },
  'permit:corridor': {
    name: 'A man with an empty file', counter: 'The corridor', base: 500,
    words: {
      shy: 'You are for Madam? Madam likes things smooth. I am the one who makes them smooth.',
      open: 'Tuteja says you understand how a corridor works. Madam will be happy.',
      familiar: 'Same as last time. For Madam.',
    },
    buys: 'Smoothness',
  },
  'police:visit': {
    name: 'Head Constable Dahiya', counter: 'At your own gate', base: 500,
    words: {
      shy: 'So. The report writes itself. But the pen, you see. And petrol is a hundred and two rupees. I mention it as news.',
      open: 'I hear you are a practical man. The petrol is still a hundred and two.',
      familiar: 'Petrol, as always.',
    },
    buys: 'A clean report tonight',
  },
  'police:records': {
    name: 'Mr. Yadunath', counter: 'Verification cell', base: 300,
    words: {
      shy: 'Yours is at the bottom. Files sink. It is physics. One can work against physics, but physics has expenses.',
      open: 'At the bottom again. You know what makes a file float.',
      familiar: 'Floating or sinking, today?',
    },
    buys: 'The file floats up in five minutes',
  },
} as const satisfies Record<string, Office>;

export type OfficeId = keyof typeof OFFICES;
export const OFFICE_IDS = Object.keys(OFFICES) as OfficeId[];

export const hintOf = (state: SimState, id: OfficeId): string => OFFICES[id].words[boldness(state, id)];

/** He was there and heard it. Without this nobody could complain, and with it everybody can. */
export const hear = (state: SimState, id: OfficeId): SimState => patchPapers(state, { heard: { ...papersOf(state).heard, [id]: { day: state.day, minute: state.minuteOfDay } } });

/** Sunny keeps his word every other day. */
export const sunnyDelivers = (state: SimState): boolean => (state.day + (state.life.rate.offices['permit:tout']?.paid ?? 0)) % 2 === 0;
