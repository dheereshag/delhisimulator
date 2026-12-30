import type { ActId, SetId, Told } from './script.ts';
import type { SpotId } from '../stories/spots.ts';
import { TALKS, talksDone, would } from './feelings.ts';
import type { Question, Woman } from './types.ts';
import { bondOf, committed, marked, stageOf, type Bond, type WomanId } from './state.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';

/** Evenings that happen once, and change what the two of them are. */
export interface Special {
  name: string;
  about: string;
  /** What he writes to her. The name is for him, and some of them she should hear from his own mouth. */
  asks: string;
  icon: string;
  set: SetId;
  at: SpotId;
  hours: readonly number[];
  minutes: number;
  cash: number;
  act: ActId | null;
  hint?: string;
  /** Whether it can be arranged, given what they are to each other. */
  open: (state: SimState, id: WomanId, bond: Bond) => boolean;
}

/** After a “not yet” they go out again first. */
const toldToWait = ({ marks, dates }: Bond): boolean => marks.includes('notyet:' + dates);

export const SPECIALS = {
  sorry: {
    name: 'Put it right', about: 'She is waiting to see what you do about it',
    asks: 'I would like to put it right, and not in a message. Can we meet',
    icon: 'dt-mend', set: 'street', at: 'park', hours: [8, 13, 17, 18, 19, 20, 21], minutes: 40, cash: 0, act: null,
    open: (_state, _id, bond) => bond.quarrel !== null,
  },
  end: {
    name: 'Tell her that it is over', about: 'To her face, and kindly',
    asks: 'There is something that I would like to say to your face. Can we meet',
    icon: 'no', set: 'garden', at: 'park', hours: [8, 13, 17, 18, 19, 20, 21], minutes: 40, cash: 0, act: null,
    open: (_state, _id, { stage }) => ['seeing', 'together', 'home', 'engaged'].includes(stage),
  },
  friend: {
    name: 'Meet her best friend', about: 'You will be asked one question',
    asks: 'I would like to meet the friend who has heard everything about me. Is she free',
    icon: 'dt-cups', set: 'stall', at: 'tables', hours: [18, 19, 20], minutes: 90, cash: -120, act: null,
    open: (state, id, bond) => committed(bond.stage) && !marked(state, id, 'friend'),
  },
  parents: {
    name: 'Meet her family', about: 'Wash first. Eat everything',
    asks: 'I would like to meet your family. Would they have me',
    icon: 'parcel', set: 'sofa', at: 'gate', hours: [13, 17], minutes: 180, cash: -200, act: null,
    open: (state, id, bond) => committed(bond.stage) && marked(state, id, 'friend') && would.parents(bond) && !marked(state, id, 'parents'),
  },
  mum: {
    name: 'Call Mum together', about: 'She has a thousand questions. You have a battery',
    asks: 'Mum has a thousand questions, and only one of them is for me. Shall we call her',
    icon: 'screen', set: 'kitchen', at: 'lane', hours: [19, 20, 21], minutes: 60, cash: 0, act: null,
    open: (state, id, bond) => committed(bond.stage) && marked(state, id, 'friend') && !marked(state, id, 'mum'),
  },
  families: {
    name: 'Both families, one sofa', about: 'They compare horoscopes. The uncles compare horsepower. You carry the tea',
    asks: 'Both families, one sofa and all of my cups. Shall we be brave',
    icon: 'tea', set: 'sofa', at: 'lane', hours: [16], minutes: 200, cash: -900, act: 'tray',
    hint: 'Six cups, two sofas and a cat. Keep the tray level',
    open: (state, id, bond) => committed(bond.stage) && marked(state, id, 'parents') && marked(state, id, 'mum') && !marked(state, id, 'families'),
  },
  movein: {
    name: 'Ask her to move in', about: 'One key, two people, eleven boxes',
    asks: 'There is something here that I would like to give you. Would you come over',
    icon: 'key', set: 'kitchen', at: 'lane', hours: [18, 19, 20], minutes: 90, cash: 0, act: null,
    open: (state, id, bond) => bond.stage === 'together' && bond.dates >= 6 && marked(state, id, 'friend') && !marked(state, id, 'home') && !toldToWait(bond),
  },
  propose: {
    name: 'Ask her to marry you', about: 'She will answer honestly',
    asks: 'The light is good at the pond. Would you come with me',
    icon: 'dt-ring', set: 'garden', at: 'pond', hours: [6, 17, 18], minutes: 60, cash: 0, act: null,
    open: (state, id, bond) => ['together', 'home'].includes(bond.stage) && marked(state, id, 'families') && !toldToWait(bond),
  },
} as const satisfies Record<string, Special>;

export type SpecialId = keyof typeof SPECIALS;
export const SPECIAL_IDS = Object.keys(SPECIALS) as SpecialId[];
export const isSpecial = (kind: string): kind is SpecialId => kind in SPECIALS;
/** Nobody meets a mother in the middle of a quarrel. */
const DESPITE_IT: readonly SpecialId[] = ['sorry', 'end'];
export const openSpecials = (state: SimState, id: WomanId): SpecialId[] =>
  SPECIAL_IDS.filter(special => SPECIALS[special].open(state, id, bondOf(state, id)) && (!bondOf(state, id).quarrel || DESPITE_IT.includes(special)));

/** What they are waiting for, when nothing on the list says so. */
export function ahead(state: SimState, id: WomanId): string | null {
  const bond = bondOf(state, id);
  if (!['together', 'home'].includes(bond.stage) || bond.quarrel) return null;
  if (marked(state, id, 'friend') && !marked(state, id, 'parents') && !would.parents(bond)) return 'She has told her family about you. She will say when';
  if (toldToWait(bond)) return 'She said not yet. Go out again first, and ask her another time';
  return null;
}

/** Everything that still stands between them and a yes, in her words rather than in numbers. */
export function unsaid(state: SimState, woman: Woman): string[] {
  const bond = bondOf(state, woman.id);
  return [
    ...TALKS.filter(id => !bond.marks.includes('talk:' + id)).map(id => ({ money: 'You have not talked about money', city: 'You have not talked about where you will live', parents: 'You have not talked about your parents', children: 'You have not talked about children' })[id]),
    bond.quarrel ? 'There is a quarrel that nobody has finished' : null,
    would.marry(bond) ? null : 'It is still early, and she would say so',
  ].filter(line => line !== null);
}
export const saysYes = (state: SimState, id: WomanId): boolean => would.marry(bondOf(state, id)) && talksDone(bondOf(state, id)) === TALKS.length && !bondOf(state, id).quarrel;
export const mayPropose = (state: SimState, id: WomanId): boolean => ['together', 'home'].includes(stageOf(state, id));

/** Mum, who has had a list ready since he was nineteen. */
export const MUM: readonly (string | Question)[] = [
  '* Mum has propped the telephone against the rice tin. You can see her, half a cow, and Guddi’s forehead.',
  { id: 'mum1', ask: 'Mum: Question one. Does he eat? I am asking HER, Aman.', replies: [
    ['Let her answer', ['(laugh) He eats, but he stands up while he does it.', 'Mum: STANDING UP! I knew it! Question two!'], { comfort: 5, trust: 2 }],
    ['“Mum, I am a grown man”', ['Mum: You are my son, and you were standing up.'], { interest: 4, comfort: 3 }],
  ] },
  { id: 'mum2', ask: 'Mum: Question fourteen. When you two quarrel, who says sorry first?', replies: [
    ['“Whoever was wrong. It is usually me”', ['Mum: Hm. Your father used to go and repair something. The fence is still standing.'], { trust: 6 }],
    ['“Whoever gets hungry first”', ['(laugh) That is true. That is honestly how it works.', 'Mum: That is a good system. Question fifteen.'], { comfort: 6, interest: 2 }],
  ] },
  '* It gets dark. The battery is at four per cent. Mum has taken off her glasses.',
  'Mum: And you, child. Does somebody ask you, in the evening, how your day has been?',
  '(warm) ...Yes. He does, actually. Every evening.',
  '* The screen goes black. Neither of you knows if it was the battery.',
];

export const FAMILIES: { before: readonly (string | Question)[]; after: readonly (string | Question)[] } = {
  before: [
    '* Two families on two sofas, with a bowl of nuts between them. Nobody wants to be the first to take one.',
    'An uncle: We have had the horoscopes compared. Twenty-eight out of thirty-six!',
    'Another uncle: And what has the car got? ...A hundred and TEN? In this traffic?',
    '* It turns out that both of them would rather talk about the car. The horoscopes are used as a coaster.',
    { id: 'horses', ask: 'An aunt: And what do YOU say, young man? Do you believe in the stars?', replies: [
      ['“I believe in twenty-eight out of thirty-six”', ['An aunt: He is polite AND he can count.', '(laugh) Do not look at me. I am a coaster.'], { interest: 4, comfort: 3 }],
      ['“I believe in her”', ['* Somebody says “aah”. It was the uncle with the car.'], { comfort: 5, trust: 3 }],
      ['“I would rather ask her than Saturn”', ['(warm) Saturn has not got to live with your socks.'], { trust: 5, interest: 3 }],
    ] },
    '* Somebody has to bring in the tea. Everybody looks at her. You are already standing up.',
  ],
  after: ['An aunt: He carried it HIMSELF. Did you see that? Rakesh! Did you SEE that?', '* The uncle called Rakesh takes one cup back to the kitchen. A great silence falls. It is the beginning of something.'],
};

/** What he holds out while he asks. It makes no difference to the answer, and she will say so. */
const RINGS: ReadonlyArray<{ label: string; price: number; text: string }> = [
  { label: 'A ring made of grass', price: 0, text: '* It takes you four attempts. The first three are quite good knots.' },
  { label: 'A silver ring from the bazaar', price: 900, text: '* The man at the bazaar had wrapped it in newspaper. It says “Rain expected” on the inside.' },
  { label: 'A gold ring', price: 18000, text: '* It is very small, and quite heavy. The box makes a click like a very expensive door.' },
  { label: 'Nothing. Two hands', price: 0, text: '* They are shaking a bit. You leave them as they are.' },
];

/** The ones he can pay for, and any that he has kept since the last time he asked. */
export const ringsFor = (state: SimState, id: WomanId): Told[] => RINGS.flatMap(({ label, price, text }): Told[] => {
  if (!price) return [[label, text]];
  if (marked(state, id, 'ring:' + price)) return [[`${label}, the same one`, '* It has waited in a sock since the last time. It has not lost any of its shine.']];
  return state.balanceInr >= price ? [[`${label} · ${rupees(price)}`, text, {}, 'ring:' + price]] : [];
});
