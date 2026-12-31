import { KITES, LINES, type KiteId, type LineId } from '../../life/kites.ts';
import type { FriendId } from '../../life/social.ts';
import type { PaperId } from './art.ts';
import type { Temper } from './brain.ts';
import type { Random } from './flight.ts';
import type { Rival } from './match.ts';

/** One of the ten people who fly from the roofs around the PG, lowest first. */
export interface Flyer {
  id: string;
  name: string;
  who: string;
  kite: KiteId;
  line: LineId;
  design: PaperId;
  temper: Temper;
  /** The habit somebody watching would notice. */
  style: string;
  /** What he shouts across when he sends one up, cuts, and is cut. */
  says: readonly [hello: string, cuts: string, cut: string];
  /** Who he is once he has been beaten, if that changes anything. */
  since?: string;
}

export const FLYERS: readonly Flyer[] = [
  {
    id: 'pappu', name: 'Pappu', who: 'nine years old', kite: 'akhbar', line: 'saddi', design: 'homework',
    style: 'Pulls, stops to think, pulls again. He has never let out line in his life.',
    temper: { read: 0, react: 0.6, habit: { pull: 1, run: 0, hold: 1 }, beat: [1.3, 2.1], tell: 0.7, height: 0.42, patience: 5, nerve: 0, lapse: { every: 6, lasts: 1.6 } },
    says: ['Mister, this one is my maths homework.', 'I cut him! Mummy! I cut the man upstairs!', 'It was only maths.'],
  },
  {
    id: 'twins', name: 'Chintu and Mintu', who: 'one kite, two opinions', kite: 'patang', line: 'saddi', design: 'twins',
    style: 'One of them pulls. Then the other one stops him.',
    temper: { read: 0.05, react: 0.5, habit: { pull: 1, run: 0.4, hold: 0.7 }, beat: [1, 1.7], tell: 0.6, height: 0.45, patience: 5, nerve: 0, lapse: { every: 6, lasts: 1.6 } },
    says: ['I am flying. No, I am flying.', 'That was me. That was me.', 'He told me to pull. He told me to let go.'],
  },
  {
    id: 'sharma', name: 'Mr Sharma', who: 'retired, electricity board', kite: 'dumdaar', line: 'nautar', design: 'postcard',
    style: 'Lets out more than he pulls. He believes in slack.',
    temper: { read: 0.1, react: 0.45, habit: { pull: 0.6, run: 1, hold: 0.2 }, beat: [1, 1.7], tell: 0.5, height: 0.5, patience: 7, nerve: 0 },
    says: ['Thirty-four years I maintained lines.', 'Scheduled power cut, son.', 'Supply will be restored shortly.'],
  },
  {
    id: 'dolly', name: 'Dolly', who: 'second year, physics', kite: 'addha', line: 'saddi', design: 'comet',
    style: 'Flies high and pulls first. Explains later.',
    temper: { read: 0.35, react: 0.4, habit: { pull: 1, run: 0.6, hold: 0.35 }, beat: [0.7, 1.2], tell: 0.42, height: 0.78, patience: 3.5, nerve: 0.35 },
    says: ['Tension, friction, angle. That is all it is.', 'As calculated.', 'Interesting. I will need a bigger sample.'],
  },
  {
    id: 'raju', name: 'Raju', who: 'live to eleven viewers', kite: 'patang', line: 'mahin', design: 'raju',
    style: 'Every few seconds he stops to read the comments. That is the moment.',
    temper: { read: 0.35, react: 0.36, habit: { pull: 0.8, run: 0.8, hold: 0.2 }, beat: [0.7, 1.2], tell: 0.4, height: 0.55, patience: 4, nerve: 0.2, lapse: { every: 8, lasts: 1.8 } },
    says: ['Guys, guys, we are live.', 'Clip that. Somebody clip that.', 'Guys, my network went.'],
  },
  {
    id: 'guddu', name: 'Guddu Painter', who: 'paints his own, two feet across', kite: 'dhaincha', line: 'nautar', design: 'tiger',
    style: 'Big kite, big pulls, and then he has to rest the shoulder.',
    temper: { read: 0.15, react: 0.4, habit: { pull: 1, run: 0.3, hold: 0.6 }, beat: [0.9, 1.4], tell: 0.42, height: 0.56, patience: 3, nerve: 0 },
    says: ['One coat of primer, two of enamel.', 'Finished. Do not touch, it is wet.', 'Two days I painted that tiger.'],
  },
  {
    id: 'aunty', name: 'Sushma aunty', who: 'your landlady, with that wrist', kite: 'patang', line: 'nautar', design: 'pickle',
    style: 'Pulls and lets out in equal parts. Not one wasted turn of the wrist.',
    temper: { read: 0.45, react: 0.34, habit: { pull: 1, run: 1, hold: 0.3 }, beat: [0.6, 1], tell: 0.3, height: 0.6, patience: 3.5, nerve: 0.2 },
    says: ['The rent is on the fifth. The kite is now.', 'Rent and kites, both on time.', 'Hm. Your water will be a little cold tomorrow.'],
  },
  {
    id: 'neha', name: 'Neha', who: 'reads you like a menu', kite: 'addha', line: 'mahin', design: 'sitara',
    style: 'She watches my hands. If I fall into a habit, she has me.',
    temper: { read: 0.72, react: 0.28, habit: { pull: 1, run: 0.8, hold: 0.3 }, beat: [0.5, 0.85], tell: 0.28, height: 0.66, patience: 3, nerve: 0.25 },
    says: ['You look left before you pull. Just saying.', 'You looked left.', 'All right. Chai is on me.'],
  },
  {
    id: 'ustad', name: 'Master Nafees', who: 'has made kites for fifty-one years', kite: 'ustadi', line: 'kalaf', design: 'ustad',
    style: 'Never rests, never hurries. He waits for me to do the same thing twice.',
    temper: { read: 0.74, react: 0.25, habit: { pull: 1, run: 1, hold: 0 }, beat: [0.55, 0.95], tell: 0.27, height: 0.6, patience: 5, nerve: 0.15 },
    says: ['Slowly. The sky is not closing.', 'You pulled with your arm. Pull with your patience.', 'Good. Again, tomorrow.'],
  },
  {
    id: 'harish', name: 'Uncle Harish', who: 'has not lost since 1998', since: 'has lost once since 1998', kite: 'ustadi', line: 'kalaf', design: 'moon',
    style: 'Reads everything. His hands blink once before they change, and that is all I get.',
    temper: { read: 0.88, react: 0.18, habit: { pull: 1, run: 1, hold: 0 }, beat: [0.45, 0.85], tell: 0.2, height: 0.72, patience: 2.5, nerve: 0.1 },
    says: ['1998. The month was February. The wind was like this.', 'Twenty-seven years, son.', 'So. That is how it feels.'],
  },
];

type Entry = Pick<Flyer, 'id' | 'name' | 'design' | 'kite' | 'line' | 'temper'>;
export const asRival = ({ id, name, design, kite, line, temper }: Entry): Rival =>
  ({ id, name, design, kite: KITES[kite], line: LINES[line], temper });

export const flyerOf = (id: string): Flyer | undefined => FLYERS.find(flyer => flyer.id === id);

/** People from the roofs further off, who only come up when everybody does. */
const OTHERS: readonly (readonly [name: string, design: PaperId])[] = [
  ['Roof with two tanks', 'rani'], ['The tailor', 'lattu'], ['Somebody’s cousin', 'patang'], ['B-14, top floor', 'dhaincha'],
  ['The newlyweds', 'twins'], ['A man in a vest', 'addha'], ['Gym boy', 'tiger'], ['Night-shift nurse', 'moon'],
  ['The dentist', 'sitara'], ['Coaching centre', 'homework'], ['The bank manager', 'postcard'], ['Pink roof', 'rani'],
];

/** Whoever comes up next on a crowded evening. Each one is a little better than the last. */
export function stranger(came: number, random: Random, ease = 0.55): Rival {
  const [name, design] = OTHERS[Math.floor(random() * OTHERS.length)];
  const like = FLYERS[Math.min(FLYERS.length - 1, Math.floor(came * ease + random() * 1.4))];
  return asRival({ ...like, id: 'roof-' + came, name, design });
}

/** Friends who also fly. */
export const FRIENDLY: Partial<Record<string, FriendId>> = { raju: 'mobile_shop', aunty: 'aunty', neha: 'neha' };
