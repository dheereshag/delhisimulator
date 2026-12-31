import type { Stall } from '../stall.ts';
import { dayRoll } from '../../weather.ts';
import { has, PRICES } from './gear.ts';

type Review = Stall['reviews'][number];
interface Opinion { who: string; stars: number; text: string; when: (stall: Stall) => boolean }

const missed = ({ till }: Stall): number => till.missed / Math.max(1, till.missed + till.cups);

/** What people write, and when they have a reason to. The first ones are about something. */
const OPINIONS: readonly Opinion[] = [
  { who: 'P. Arora', stars: 1, text: 'Stood for ten minutes. The milk was finished. So was I.', when: stall => missed(stall) > 0.25 },
  { who: 'Metro Regular', stars: 2, text: 'Good chai when there is chai.', when: stall => missed(stall) > 0.15 },
  { who: 'Honest Harish', stars: 2, text: 'For this price I expected a chair with a back.', when: ({ price }) => price > PRICES.fair + 5 },
  { who: 'Ritu K.', stars: 3, text: 'Tastes like hot milk that has heard of ginger.', when: ({ ginger }) => ginger <= 0 },
  { who: 'Anonymous Uncle', stars: 5, text: 'Cheaper than sitting at home.', when: ({ price }) => price < PRICES.fair - 2 },
  { who: 'Glass Half Full', stars: 3, text: 'The boy dropped my glass, apologised, dropped the next one. The third was excellent.', when: ({ staff }) => staff?.id === 'babloo' },
  { who: 'Railway Fan', stars: 5, text: 'Came for chai, stayed for the 1987 signal failure at Tundla.', when: ({ staff }) => staff?.id === 'dixit' },
  { who: 'Exact Change', stars: 5, text: 'She had my change ready before I had decided.', when: ({ staff }) => staff?.id === 'sunita' },
  { who: 'In a Hurry', stars: 4, text: 'I blinked and was holding a glass.', when: ({ staff }) => staff?.id === 'farhan' },
  { who: 'Old Song Lover', stars: 5, text: 'They played the song from my wedding. I had a second cup and called my wife.', when: stall => has(stall, 'speaker') },
  { who: 'Bench Warmer', stars: 4, text: 'Sat down for five minutes in March. Still here.', when: stall => has(stall, 'bench') },
  { who: 'Snack Critic', stars: 4, text: 'The samosa has corners. Few do these days.', when: stall => has(stall, 'samosa') },
  { who: 'Night Owl', stars: 5, text: 'You see the lights from the bridge. Then you are thirsty.', when: stall => has(stall, 'lights') },
  { who: 'Dr. Sethi', stars: 4, text: 'As a dentist I cannot recommend it. As a person, twice a day.', when: () => true },
  { who: 'New in Delhi', stars: 5, text: 'First place in this city where somebody remembered my name.', when: ({ reputation }) => reputation > 45 },
  { who: 'K. Pillai', stars: 4, text: 'Hot, sweet, on time. I have worked with people who managed none of these.', when: () => true },
];

/** About every other day somebody has an opinion, and never the same one twice in a row. */
export function reviewOf(stall: Stall): Review | null {
  const { till: { day, open }, reviews } = stall;
  if (!open || dayRoll(day, 760) > 0.5) return null;
  const known = reviews.map(({ who }) => who);
  const fitting = OPINIONS.filter(({ who, when }) => !known.includes(who) && when(stall));
  if (!fitting.length) return null;
  const pointed = fitting.filter(({ stars }) => stars < 3);
  const list = pointed.length && dayRoll(day, 761) < 0.7 ? pointed : fitting;
  const { who, stars, text } = list[Math.floor(dayRoll(day, 762) * list.length)];
  return { day, who, stars, text };
}

