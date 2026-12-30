import type { IconId } from '../art/icons.ts';
import { festivalOn, seasonOf, type SeasonId } from '../calendar.ts';
import { rupees } from '../format.ts';
import { absoluteMinute, advanceMinutes, isSunday } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { dayRoll, powerCut, skyAt } from '../weather.ts';
import { affords, applyEffects, type Effects } from './effects.ts';
import { patchLife } from './index.ts';
import { tired } from './needs.ts';
import { questsOf } from './quests.ts';
import { message } from './social.ts';
import { track } from './stats.ts';

/** Kinds of ground a scene can be set on, and the few places that only suit one of them. */
export type Ground = 'footpath' | 'verge' | 'green' | 'station' | 'garden' | 'food' | 'pitch' | 'hole';
export interface Site {
  x: number;
  y: number;
  ground: readonly Ground[];
  /** Days on which somebody else needs it more. */
  taken?: (day: number) => boolean;
}

/** Festivals build on the day before. */
const festive = (day: number): boolean => !!festivalOn(day) || !!festivalOn(day + 1);
const bazaar = (day: number): boolean => isSunday(day) || festive(day);

const site = (x: number, y: number, ...ground: Ground[]): Site => ({ x, y, ground });
/** Open ground near the ways he takes. Every one has room for a small crowd on either side. */
export const SITES: readonly Site[] = [
  ...[250, 804, 1320, 1720, 1832, 1944].map(x => site(x, 430, 'footpath')), site(404, 430, 'footpath', 'hole'),
  { ...site(866, 574, 'station'), taken: festive }, site(1262, 544, 'station'),
  site(584, 650, 'verge', 'green'), site(816, 764, 'verge'), site(1400, 782, 'verge'), site(1736, 728, 'verge'), site(1770, 1950, 'verge', 'green'),
  { ...site(1230, 792, 'verge', 'green'), taken: bazaar },
  // The strips in front of the offices, where half the city waits for the other half
  ...[704, 840, 1304, 1440].map(x => site(x, 1028, 'verge')), ...[672, 808, 1264, 1400].map(x => site(x, 1620, 'verge')),
  site(1408, 1222, 'garden'), site(1272, 1318, 'garden'), site(948, 1270, 'food'), { ...site(600, 1310, 'pitch'), taken: festive },
];

type Sky = 'dry' | 'wet' | 'fog' | 'cut' | 'any';
type Need = 'groceries' | 'broke' | 'tired';

/** When and where something may happen to him. */
export interface Plan {
  at: readonly Ground[];
  hours: readonly [from: number, to: number];
  /** What the map says before he gets there. */
  rumour: string;
  /** Not before this day, unless the story has already got to this chapter. */
  from?: number;
  chapter?: number;
  days?: 'sunday' | 'weekdays';
  seasons?: readonly SeasonId[];
  /** Dry unless it says otherwise. */
  sky?: Sky;
  needs?: Need;
  /** A second act: how one of the first acts must have ended, and how many days ago. */
  after?: readonly [endings: readonly string[], days: number];
  /** Passes by itself, so it may happen in the middle of a delivery. */
  passing?: boolean;
  weight?: number;
}

const plans = {
  balloon: { at: ['footpath', 'verge'], hours: [7, 20], rumour: 'Somebody small is shouting at the sky' },
  salute: { at: ['footpath'], hours: [7, 20], rumour: 'A small person is standing very straight', after: [['balloon:caught', 'balloon:flew'], 2], passing: true },
  toffees: { at: ['footpath', 'food'], hours: [9, 21], rumour: 'Hot peanuts, and no change' },
  toffeeBank: { at: ['footpath', 'food'], hours: [9, 21], rumour: 'The peanut man owes you nothing', after: [['toffees:kept', 'toffees:coins'], 2] },
  wallet: { at: ['footpath', 'verge'], hours: [8, 20], from: 2, rumour: 'There is something on the ground' },
  owner: { at: ['footpath', 'verge'], hours: [9, 20], rumour: 'Somebody is looking for you, nicely', after: [['wallet:returned', 'wallet:handed'], 2] },
  seeker: { at: ['footpath', 'verge'], hours: [9, 20], rumour: 'Somebody is looking at the ground', after: [['wallet:kept'], 2] },
  parcel: { at: ['footpath', 'verge'], hours: [10, 20], from: 2, rumour: 'A courier with nobody to give it to' },
  neighbour: { at: ['footpath', 'verge'], hours: [10, 21], rumour: 'Somebody has come for a parcel', after: [['parcel:taken'], 1] },
  airport: { at: ['station', 'verge'], hours: [10, 18], days: 'weekdays', from: 3, rumour: 'A desk, a banner and a queue' },
  airportGone: { at: ['station', 'verge'], hours: [10, 18], rumour: 'A queue with nothing at the front', after: [['airport:paid', 'airport:left', 'airport:asked'], 2] },
  fineFile: { at: ['footpath', 'verge'], hours: [9, 20], from: 2, rumour: 'A man is arguing with his phone' },
  fineAgain: { at: ['footpath', 'verge'], hours: [9, 21], rumour: 'The man with the phone is back', after: [['fineFile:opened', 'fineFile:forwarded'], 1] },
  arrest: { at: ['station', 'verge', 'green'], hours: [10, 19], from: 4, chapter: 1, rumour: 'A woman is standing much too still' },
  helpline: { at: ['station', 'verge', 'green'], hours: [10, 19], rumour: 'Somebody is putting up a poster', after: [['arrest:hungUp', 'arrest:teased', 'arrest:walked'], 3] },
  fares: { at: ['station', 'verge'], hours: [8, 22], from: 2, rumour: 'One suitcase, two rickshaws' },
  monkey: { at: ['footpath', 'garden', 'green'], hours: [7, 18.5], from: 2, needs: 'groceries', rumour: 'Somebody is looking at your bag' },
  monkeyGift: { at: ['footpath', 'garden', 'green'], hours: [7, 18.5], rumour: 'You know that monkey', after: [['monkey:calm'], 3] },
  procession: { at: ['footpath'], hours: [18.5, 22.5], from: 2, seasons: ['smog', 'winter', 'spring'], rumour: 'Drums on the main road', weight: 2 },
  dinner: { at: ['green', 'garden'], hours: [19, 23], rumour: 'A gate made of lights', after: [['procession:danced', 'procession:tried'], 1] },
  notice: { at: ['green', 'verge'], hours: [9, 21], from: 3, rumour: 'A new notice from the residents’ association' },
  noticeBack: { at: ['green', 'verge'], hours: [9, 21], rumour: 'The notice board has visitors', after: [['notice:signed', 'notice:spelled'], 2] },
  window: { at: ['pitch'], hours: [15, 18.8], from: 2, rumour: 'It was cricket until a moment ago', weight: 2 },
  umpire: { at: ['pitch'], hours: [15, 18.8], rumour: 'Mrs Khanna is on the field', after: [['window:paid', 'window:owned', 'window:swept'], 2], weight: 2 },
  paw: { at: ['footpath', 'verge', 'green'], hours: [8, 20], from: 2, rumour: 'A dog on three legs' },
  pawBack: { at: ['footpath', 'verge', 'green'], hours: [8, 20], rumour: 'A dog on four legs', after: [['paw:called', 'paw:carried'], 3] },
  cow: { at: ['footpath'], hours: [8, 20], from: 2, rumour: 'Nobody is going anywhere, and one of them is happy' },
  elder: { at: ['station'], hours: [7, 21], rumour: 'A gentleman and a very small piece of paper' },
  elderGuide: { at: ['station'], hours: [7, 21], rumour: 'A help desk that was not here before', after: [['elder:walked', 'elder:wrote', 'elder:told'], 3] },
  papers: { at: ['green', 'verge', 'garden'], hours: [8, 18], from: 2, rumour: 'Somebody’s papers have left without him' },
  hired: { at: ['green', 'verge', 'garden', 'footpath'], hours: [9, 20], rumour: 'A man in a tie is dancing', after: [['papers:all', 'papers:most'], 3] },
  flooded: { at: ['green', 'verge'], hours: [7, 19], sky: 'wet', rumour: 'A volcano has to cross a lake', weight: 4 },
  film: { at: ['green', 'garden'], hours: [9, 18], from: 4, chapter: 1, rumour: 'Lights, a camera and forty people waiting' },
  lost: { at: ['verge', 'garden', 'station'], hours: [10, 20], from: 3, rumour: 'A small boy with a large opinion' },
  found: { at: ['verge', 'garden', 'station', 'footpath'], hours: [10, 20], rumour: 'You are being looked for', after: [['lost:found', 'lost:called'], 4] },
  leak: { at: ['footpath'], hours: [8, 18], from: 2, rumour: 'It is raining under one lorry', passing: true },
  powerCut: { at: ['green', 'verge'], hours: [18.8, 24], sky: 'cut', rumour: 'The only light for half a kilometre', weight: 6 },
  snake: { at: ['verge', 'green'], hours: [7, 19], from: 3, seasons: ['spring', 'summer', 'monsoon'], rumour: 'Eleven people around one scooter' },
  release: { at: ['green', 'garden'], hours: [7, 19], rumour: 'A bag that moves', after: [['snake:held', 'snake:helped'], 2] },
  reporter: { at: ['footpath'], hours: [9, 18], days: 'weekdays', from: 5, chapter: 2, rumour: 'A camera is looking for the common man' },
  viral: { at: ['footpath', 'food', 'station'], hours: [9, 21], rumour: 'People are pointing at you', after: [['reporter:honest', 'reporter:joked', 'reporter:waved'], 2] },
  magician: { at: ['food', 'garden', 'verge'], hours: [15, 21], from: 2, rumour: 'Three cups and one egg' },
  protest: { at: ['footpath'], hours: [9, 18], from: 4, chapter: 1, rumour: 'Four signs and a carpet' },
  hump: { at: ['footpath'], hours: [9, 18], rumour: 'The same four signs, turned round', after: [['protest:joined', 'protest:phoned'], 4] },
  advice: { at: ['green', 'garden', 'verge'], hours: [9, 18], from: 3, chapter: 1, rumour: 'A queue for free advice' },
  advised: { at: ['green', 'garden', 'verge'], hours: [9, 18], rumour: 'The adviser has no queue today', after: [['advice:money', 'advice:work', 'advice:heart'], 4] },
  sleeper: { at: ['station'], hours: [21.5, 24], from: 2, rumour: 'The last train is in four minutes, and he is not', weight: 4 },
  awake: { at: ['station', 'verge', 'footpath'], hours: [18, 24], rumour: 'A man is holding two cups', after: [['sleeper:woken'], 2] },
  chess: { at: ['garden', 'green'], hours: [10, 19], from: 2, rumour: 'One board, one chair empty' },
  rematch: { at: ['garden', 'green'], hours: [10, 19], rumour: 'The chess man has brought somebody', after: [['chess:solved', 'chess:missed'], 3] },
  horse: { at: ['footpath'], hours: [16, 21], from: 3, seasons: ['smog', 'winter', 'spring'], rumour: 'A horse without a wedding' },
  auction: { at: ['verge', 'green'], hours: [5.5, 9], rumour: 'A great deal of shouting about tomatoes', weight: 3 },
  goal: { at: ['pitch'], hours: [15, 19], rumour: 'They need somebody tall', weight: 2 },
  final: { at: ['pitch'], hours: [15, 19], rumour: 'The same goal, and a bigger crowd', after: [['goal:saved', 'goal:beaten', 'goal:cheered'], 3], weight: 2 },
  pigeons: { at: ['green', 'verge'], hours: [6, 18.5], from: 2, rumour: 'Sixty wings and one whistle' },
  double: { at: ['footpath', 'food'], hours: [10, 21], from: 6, chapter: 2, rumour: 'You are already there' },
  twin: { at: ['footpath', 'food', 'station'], hours: [10, 21], rumour: 'You are there again', after: [['double:met', 'double:swapped'], 4] },
  pothole: { at: ['hole'], hours: [9, 18], from: 3, rumour: 'A hole with its own committee', weight: 2 },
  blood: { at: ['verge', 'green'], hours: [10, 17], from: 4, chapter: 1, rumour: 'A white tent and free biscuits' },
  portrait: { at: ['garden', 'food', 'verge'], hours: [10, 18], from: 2, rumour: 'A camera older than the road' },
  cold: { at: ['verge', 'green'], hours: [11, 17], seasons: ['summer'], rumour: 'Cold water, and a long queue for it', weight: 3 },
  fogBus: { at: ['footpath'], hours: [5.5, 10], sky: 'fog', rumour: 'A bus is shouting for help', weight: 6 },
  awning: { at: ['footpath', 'verge'], hours: [8, 22], sky: 'wet', rumour: 'One tarpaulin, five strangers', weight: 3 },
  repaid: { at: ['footpath', 'verge', 'station', 'food'], hours: [8, 21], from: 4, needs: 'broke', rumour: 'A face from the first week', weight: 6 },
  nap: { at: ['footpath', 'verge', 'station'], hours: [10, 23], from: 2, needs: 'tired', rumour: 'An empty back seat', weight: 6 },
} as const satisfies Record<string, Plan>;

export type EncounterId = keyof typeof plans;
export const PLANS: Readonly<Record<EncounterId, Plan>> = plans;
export const ENCOUNTER_IDS = Object.keys(plans) as EncounterId[];

// --- What has happened ---

const happened = (state: SimState): Record<string, number> => state.life.outings.encounters;
/** The day on which something was last met, or ended as `id:ending`. 0 for never. */
export const dayOf = (state: SimState, event: string): number => happened(state)[event] ?? 0;

/** The last time any of these happened. */
const lastOf = (state: SimState, events: readonly string[]): number => Math.max(...events.map(event => dayOf(state, event)));

const note = (state: SimState, event: string): SimState =>
  patchLife(state, 'outings', { encounters: { ...happened(state), [event]: state.day } });

export const metToday = (state: SimState): number => ENCOUNTER_IDS.filter(id => dayOf(state, id) === state.day).length;

/** He has come close enough for it to count, whatever he does next. */
export const meet = (state: SimState, id: EncounterId): SimState =>
  patchLife(note(state, id), 'outings', { lastEncounter: absoluteMinute(state) });

// --- When ---

const FIRST: EncounterId = 'balloon';
/** Minutes between two of them, and how much longer it may be. */
const PAUSE = { least: 95, more: 85 } as const;
/** Days before the same thing may happen again. By then he has forgotten the wording. */
const FORGOTTEN = 18;
const BROKE = 150;
const DUE_SOON = 45;

/** How many there are in a day: two to four, and fewer when the city already has plans. */
export function quota(day: number): number {
  if (day === 1 || isSunday(day)) return 2;
  return 2 + Math.floor(dayRoll(day, 901) * 3);
}

/** Somebody's dinner is getting cold. */
export const delivering = ({ life: { gig } }: SimState): boolean => gig.bag.length > 0;
const hurried = (state: SimState): boolean => state.life.gig.bag.some(({ due }) => due - absoluteMinute(state) < DUE_SOON);

export function ready(state: SimState): boolean {
  const count = metToday(state);
  if (count >= quota(state.day) || hurried(state)) return false;
  const { lastEncounter } = state.life.outings;
  return !lastEncounter || absoluteMinute(state) - lastEncounter >= PAUSE.least + PAUSE.more * dayRoll(state.day, 910 + count);
}

const SKIES: Record<Sky, (state: SimState) => boolean> = {
  any: () => true,
  dry: ({ day, minuteOfDay }) => skyAt(day, minuteOfDay).rain < 0.1,
  wet: ({ day, minuteOfDay }) => skyAt(day, minuteOfDay).rain > 0.2,
  fog: ({ day, minuteOfDay }) => skyAt(day, minuteOfDay).fog > 0.35,
  cut: ({ day, minuteOfDay }) => powerCut(day, minuteOfDay) && skyAt(day, minuteOfDay).rain < 0.1,
};
const NEEDS: Record<Need, (state: SimState) => boolean> = {
  groceries: ({ groceries }) => groceries > 0,
  broke: ({ balanceInr }) => balanceInr < BROKE,
  tired,
};

/** The first act has ended the right way, long enough ago, and nothing has come of it yet. */
function followsUp(state: SimState, id: EncounterId, [endings, days]: NonNullable<Plan['after']>): boolean {
  const ended = lastOf(state, endings);
  return ended > 0 && state.day - ended >= days && dayOf(state, id) < ended;
}

export function possible(state: SimState, id: EncounterId): boolean {
  const { hours: [from, to], from: day = 1, chapter = Infinity, days, seasons, sky = 'dry', needs, after, passing } = PLANS[id];
  const hour = state.minuteOfDay / 60;
  if (hour < from || hour >= to || (state.day < day && state.life.quests.chapter < chapter)) return false;
  if (days && (days === 'sunday') !== isSunday(state.day)) return false;
  if (seasons && !seasons.includes(seasonOf(state.day).id)) return false;
  if (delivering(state) && !passing) return false;
  if (after ? !followsUp(state, id, after) : dayOf(state, id) > 0 && state.day - dayOf(state, id) < FORGOTTEN) return false;
  return SKIES[sky](state) && (!needs || NEEDS[needs](state));
}

export interface Pick { id: EncounterId; site: Site }

/** What happens next, given the ground around him with the nearest first. The same hour of the same day always gives the same answer. */
export function choose(state: SimState, near: readonly Site[]): Pick | null {
  if (!near.length || !ready(state)) return null;
  const suits = (id: EncounterId): Site[] => near.filter(({ ground, taken }) => !taken?.(state.day) && ground.some(one => PLANS[id].at.includes(one)));
  const all = ENCOUNTER_IDS.filter(id => possible(state, id) && suits(id).length);
  const due = all.filter(id => PLANS[id].after);
  // Somebody new meets her first, on whichever day he gets that far.
  const opening = !dayOf(state, FIRST) && (state.day === 1 || (questsOf(state).newcomer && !due.length && all.includes(FIRST)));
  const from = opening ? all.filter(id => id === FIRST) : due.length ? due : all;
  if (!from.length) return null;
  const count = metToday(state);
  const id = weighted(from, dayRoll(state.day, 930 + count * 7 + Math.floor(state.minuteOfDay / 60)));
  return { id, site: suits(id)[0] };
}

function weighted(ids: readonly EncounterId[], roll: number): EncounterId {
  const weight = (id: EncounterId): number => PLANS[id].weight ?? 1;
  let left = roll * ids.reduce((sum, id) => sum + weight(id), 0);
  return ids.find(id => (left -= weight(id)) < 0) ?? ids[ids.length - 1];
}

// --- How it ends ---

/** One way for it to end. With a label it is something he can choose. */
export interface Ending {
  label?: string;
  icon?: IconId;
  minutes?: number;
  /** Stands on the button. */
  cost?: Effects;
  /** Only comes out afterwards. */
  brings?: Effects;
}

const signed = (amount: number): string => (amount > 0 ? '+' : '−') + Math.abs(amount);

/** Everything he can know in advance stands in the option itself. */
export function labelOf({ label = '', cost = {}, minutes }: Ending): string {
  const { cash = 0, hp, energy, groceries } = cost;
  return [
    label, cash && (cash > 0 ? '+' : '') + rupees(Math.abs(cash)), minutes && `${minutes} min`, hp && `${signed(hp)} HP`,
    energy && `${signed(energy)} energy`, groceries && `${signed(groceries)} groceries`,
  ].filter(Boolean).join(' · ');
}

export const canChoose = (state: SimState, { cost = {} }: Ending): boolean =>
  affords(state, cost) && state.groceries + (cost.groceries ?? 0) >= 0;

/** Remembers how it went and applies what came of it. Nothing out here can take money he does not have. */
export function end(state: SimState, id: EncounterId, ending: string, { minutes = 0, cost = {}, brings = {} }: Ending): SimState {
  let next = minutes ? advanceMinutes(state, minutes) : state;
  for (const effects of [cost, brings]) next = applyEffects(next, { ...effects, cash: Math.max(-Math.max(0, next.balanceInr), effects.cash ?? 0) });
  return track(note(next, `${id}:${ending}`), 'encounters');
}

// --- What stays ---

/** Things that are different in the street for a while, and the endings that made them so. */
export const MARKS = {
  chalk: { after: ['balloon:caught', 'balloon:flew'], from: 1, days: 9 },
  mended: { after: ['pothole:mended'], from: 0, days: 14 },
  helpline: { after: ['helpline:held', 'helpline:signed'], from: 0, days: 21 },
  notice: { after: ['noticeBack:sat', 'noticeBack:wrote'], from: 0, days: 14 },
  portraits: { after: ['portrait:still', 'portrait:moved'], from: 1, days: 14 },
  poster: { after: ['film:perfect', 'film:kept'], from: 3, days: 21 },
  hump: { after: ['protest:joined', 'protest:phoned'], from: 4, days: 28 },
  thanks: { after: ['owner:tea', 'papers:all', 'elder:walked', 'sleeper:woken', 'lost:found'], from: 1, days: 3 },
} as const satisfies Record<string, { after: readonly string[]; from: number; days: number }>;
export type MarkId = keyof typeof MARKS;

export function marked(state: SimState, id: MarkId): boolean {
  const { after, from, days } = MARKS[id];
  const ended = lastOf(state, after);
  const age = state.day - ended;
  return ended > 0 && age >= from && age < from + days && dayOf(state, id) <= ended;
}

/** The box somebody left at the mouth of the lane. */
export const openThanks = (state: SimState): SimState =>
  note(applyEffects(state, { hp: 6, fun: 8, energy: 4 }), 'thanks');

interface Letter { after: readonly string[]; days: number; from: string; text: string }

/** News of people he may never see again. */
export const LETTERS: Readonly<Record<string, Letter>> = {
  blood: { after: ['blood:gave'], days: 1, from: 'City Blood Bank', text: 'Your donation was used today, for a woman aged 34 and later the same day a boy aged 9. Both are doing well. Thank you.' },
  poster: { after: ['film:perfect', 'film:kept'], days: 3, from: 'Assistant director', text: 'Good news, your elbow survived the edit. It is on the poster. Your elbow has a fan.' },
  volcano: { after: ['flooded:dry'], days: 2, from: 'Tara, class six', text: 'My volcano got first prize. The judge asked how I kept it dry. I said logistics.' },
  wetVolcano: { after: ['flooded:damp'], days: 2, from: 'Tara, class six', text: 'The volcano was wet so I entered it as an island. Second prize.' },
  bus: { after: ['fogBus:led'], days: 1, from: 'Driver Mahesh, route 47A', text: 'Forty-one people reached work because of you. Thirty-eight were not happy about it, but that is work.' },
  pigeon: { after: ['pigeons:home'], days: 2, from: 'Rafiq, pigeons', text: 'The white one with one brown foot has your name now. She is the one that never goes straight home.' },
  groom: { after: ['procession:danced'], days: 2, from: 'Kunal, groom', text: 'We are watching the wedding film. You are in it for eleven minutes. My mother asks whose side you are.' },
  arrest: { after: ['arrest:hungUp', 'arrest:teased', 'arrest:walked'], days: 1, from: 'Mrs Fernandes', text: 'I reported it to the fraud helpline. They said 212 people got the same call today. I have started telling my whole building.' },
};

/** Sends whatever has become due. */
export function deliverLetters(state: SimState): SimState {
  return Object.entries(LETTERS).reduce((next, [id, { after, days, from, text }]) => {
    const ended = lastOf(next, after);
    const due = ended > 0 && next.day - ended >= days && dayOf(next, 'letter:' + id) < ended;
    return due ? note(message(next, from, text), 'letter:' + id) : next;
  }, state);
}
