import { festivalOn } from '../../calendar.ts';
import { isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import type { Shot } from '../outings.ts';
import { track } from '../stats.ts';
import { PICTURES } from '../abroad/pictures.ts';
import { isLand, type Land } from '../abroad/places.ts';
import { patchOutings, type TripId } from './places.ts';

type Hours = readonly [from: number, to: number];
/** From the top left corner of the stage, or of the city. */
type Box = readonly [x: number, y: number, w: number, h: number];
type Air = 'rain' | 'fog' | 'clear' | 'festival';

export interface Subject {
  id: string;
  name: string;
  /** Where and when, for the page of the album that is still empty. */
  hint: string;
  /** Which page it belongs on. */
  page: 'home' | TripId | Land;
  /** Something that stands still, near by or on the slow layer behind it, */
  box?: Box;
  far?: boolean;
  /** or whatever is drawn with one of these pictures, written as texture/frame. */
  look?: RegExp;
  /** The hours in which it looks its best. Without them, the first and the last light. */
  best?: readonly Hours[];
  air?: Air;
  /** It only exists in these hours, on Sundays, or in one season. */
  only?: readonly Hours[];
  sunday?: boolean;
  /** Pictures of it that are better than others: a face turned this way, wings up, feet off the ground. */
  moment?: RegExp;
}

const DAWN: Hours = [5.5, 7.75];
const DUSK: Hours = [16.75, 18.5];
const GOLD: readonly Hours[] = [DAWN, DUSK];
const LIT: readonly Hours[] = [[18.25, 24], [0, 5]];
const PEOPLE_OUT: readonly Hours[] = [[8, 20]];

/** In the order of the album. */
export const SUBJECTS: readonly Subject[] = [
  { id: 'bull', name: 'The bull', page: 'home', look: /^bull\//, hint: 'He is in the market, usually in the way. From the front, if you trust him.', moment: /\/0$/ },
  { id: 'dog', name: 'A street dog', page: 'home', look: /^(dog(-gate|-his)?\/|.*\/dog-)/, hint: 'Any corner, any hour. They are professionals.', best: [DAWN, [15, 18.5]], moment: /[/:](0|6|13|14)$/ },
  { id: 'cat', name: 'The cat', page: 'home', look: /\/cat:/, hint: 'Somewhere high, warm and none of your business.' },
  { id: 'cow', name: 'A cow, thinking', page: 'home', look: /(^cow\/|\/cow-)/, hint: 'On the avenue, chewing over the news.' },
  { id: 'pigeons', name: 'Pigeons', page: 'home', look: /\/pigeon:/, hint: 'On a wire or a wall. Better in the air.', moment: /:[1-9]$/ },
  { id: 'train', name: 'The train at sunset', page: 'home', look: /(^city\/coach|^terrace-train)/, best: [DUSK], hint: 'The line over the main road, when the sun is as low as the train.' },
  { id: 'station', name: 'The metro station', page: 'home', box: [830, 470, 200, 110], best: LIT, hint: 'After dark, when the ticket hall is the brightest room in the neighbourhood.' },
  { id: 'tea', name: 'The tea stall', page: 'home', look: /^(chai|tea-stall)\//, best: [DAWN, [18.5, 23]], hint: 'Raghu’s kettle in the first light, or by its own lamp.' },
  { id: 'tomb', name: 'The old pavilion', page: 'home', look: /^city\/tomb/, hint: 'Pavilion Garden has had good light since 1490.' },
  { id: 'temple', name: 'The Sikh temple by night', page: 'home', look: /^city\/gurudwara-hall/, best: LIT, hint: 'In the south, white and gold, when everything around it is dark.' },
  { id: 'wrestlers', name: 'Wrestlers', page: 'home', look: /^street-life\/wrestler/, only: [[5.5, 9], [16.5, 19.5]], hint: 'At the pit before nine, or at the end of the afternoon.' },
  { id: 'foodstreet', name: 'Food Street, lit up', page: 'home', box: [830, 1200, 200, 120], best: [[18.5, 23.5]], hint: 'Under the bulbs, before half past eleven.' },
  { id: 'bazaar', name: 'The Sunday bazaar', page: 'home', box: [1172, 725, 140, 90], best: [[8, 18]], sunday: true, hint: 'On Sundays only. On any other day it is a parking dispute.' },
  { id: 'cricket', name: 'Cricket', page: 'home', box: [540, 1270, 210, 80], best: [[6, 9], [16, 18.5]], hint: 'The ground, when there is a match on and the shadows are long.' },
  { id: 'swings', name: 'Swings', page: 'home', box: [910, 715, 45, 45], best: [[15.5, 18.75]], hint: 'After school, at the children’s park.' },
  { id: 'auto', name: 'An auto rickshaw', page: 'home', look: /^(vehicle-)?auto/, hint: 'Yellow, green and in a hurry.' },
  { id: 'umbrella', name: 'The city in the rain', page: 'home', look: /(\/umbrella|^weather-atlas\/)/, air: 'rain', best: PEOPLE_OUT, hint: 'When it pours, and everybody is suddenly the same shape.' },
  { id: 'fog', name: 'A lamp in the fog', page: 'home', look: /^street-light\//, air: 'fog', best: [[0, 9], [18, 24]], hint: 'A winter morning on which the road is only a rumour.' },
  { id: 'festival', name: 'Festival lights', page: 'home', box: [0, 160, 2240, 160], air: 'festival', best: LIT, hint: 'The market street after dark, on one of the nights that have a name.' },
  { id: 'friend', name: 'Somebody I know', page: 'home', look: /^person-(out-)?(priya|rohit|neha|imran|kavya|uncle|aunty)\//, best: [DAWN, [15, 19]], hint: 'A friend, looking at something else.', moment: /\/(12|13)$/ },

  { id: 'wires', name: 'Wires', page: 'chandni', box: [440, 44, 66, 44], best: [[7, 18.5]], hint: 'Above the blue door. Nobody knows which one is the telephone.' },
  { id: 'griddle', name: 'The griddles', page: 'chandni', box: [262, 116, 76, 38], best: [[11, 14.5], [18, 23]], hint: 'Stuffed Bread Lane, when the fire is going.' },
  { id: 'spice', name: 'The spice arch', page: 'chandni', box: [762, 66, 58, 88], best: [[8, 11], [15, 18]], hint: 'Hold your breath, and then the camera.' },
  { id: 'rickshaw', name: 'A cycle rickshaw', page: 'chandni', look: /^trips-chandni\/(rickshaw|puller)/, best: [DAWN, [15, 18.5]], hint: 'Red hood, brass flowers. Old Delhi has a few thousand of them.' },
  { id: 'fort', name: 'The red fort', page: 'chandni', box: [905, 60, 130, 76], best: [DUSK], hint: 'From the low wall at the far end, when it is as red as it says.' },

  { id: 'gate', name: 'The arch', page: 'indiagate', box: [338, 22, 124, 128], far: true, best: [[18, 23]], hint: 'You will find it. After sunset, with the lights on it.' },
  { id: 'balloons', name: 'Balloons', page: 'indiagate', look: /\/balloons:/, best: [[15, 18.5]], hint: 'Captain Harpal, and forty small reasons to look up.' },
  { id: 'swans', name: 'Pedal swans', page: 'indiagate', look: /^trips-indiagate\/boat/, hint: 'On the canal. They never look at each other.' },
  { id: 'kites', name: 'Kites over the lawn', page: 'indiagate', look: /\/paper-kite:/, only: [[14, 18.75]], best: [[15.5, 18.5]], hint: 'In the afternoon, above the grass.' },

  { id: 'columns', name: 'Columns', page: 'cp', box: [380, 92, 84, 62], best: [[7, 10], [16, 18.5]], hint: 'The empty end of the arcade, with the sun coming in from the side.' },
  { id: 'cinema', name: 'The Royal', page: 'cp', box: [594, 78, 116, 60], best: LIT, hint: 'An old cinema, wearing all its bulbs.' },
  { id: 'busker', name: 'The busker', page: 'cp', look: /^trips-cp\/busker/, only: [[11, 21.5]], best: [[16, 21.5]], hint: 'By the amplifier, eyes shut, in the second verse.', moment: /:1[34]$/ },
  { id: 'books', name: 'Books on a bedsheet', page: 'cp', look: /^trips-cp\/bookstall/, best: [[9, 18.5]], hint: 'Eleven metres of them, on the pavement.' },

  { id: 'deer', name: 'A deer, close', page: 'hauzkhas', look: /^trips-hauzkhas\/deer/, best: [DAWN, DUSK], hint: 'Stand still on the lawn at the lake fort. Then stand stiller.', moment: /:0$/ },
  { id: 'fortlake', name: 'The lake fort at five o’clock', page: 'hauzkhas', box: [600, 48, 186, 112], best: [DUSK], hint: 'Fourteenth century, west light, no filter.' },
  { id: 'boats', name: 'Boats at the jetty', page: 'hauzkhas', look: /^trips-hauzkhas\/boat/, hint: 'Two that go out, and one that does not.' },
  { id: 'well', name: 'The step well', page: 'hauzkhas', look: /^trips-hauzkhas\/well/, best: [[10, 15]], hint: 'Behind something green. Listen for it.' },

  { id: 'dancers', name: 'Dancers', page: 'dillihaat', look: /^trips-dillihaat\/dancer/, only: [[12, 21]], best: [[16.5, 21]], hint: 'The craft market, any afternoon. Wait for the arms to go up.', moment: /:13$/ },
  { id: 'potter', name: 'Hands and clay', page: 'dillihaat', look: /^trips-dillihaat\/wheel/, best: [[10, 13], [16, 21]], hint: 'At the wheel, by the clay stall.' },
  { id: 'toys', name: 'Forty painted toys', page: 'dillihaat', box: [798, 112, 62, 38], best: [[11, 21]], hint: 'A shelf at the craft market where everyone is smiling.' },
  { id: 'puppets', name: 'Two kings', page: 'dillihaat', look: /^trips-dillihaat\/puppets/, best: [[17, 21]], hint: 'In a box with a curtain, under the banyan.' },

  { id: 'letter', name: 'Two people and a blue balloon', page: 'indiagate', look: /^trips-indiagate\/meera/, best: [[16, 23]], hint: 'You will know it when you have earned it.' },

  ...PICTURES,
];

export const subjectOf = (id: string): Subject | undefined => SUBJECTS.find(subject => subject.id === id);

const within = (hours: readonly Hours[], hour: number): boolean => hours.some(([from, to]) => hour >= from && hour < to);
const away = (hours: readonly Hours[], hour: number): number => Math.min(...hours.map(([from, to]) => hour < from ? from - hour : hour > to ? hour - to : 0));

type When = Pick<SimState, 'day' | 'minuteOfDay'>;

/** Is there anything to photograph now? */
export function outNow({ only, sunday, air }: Subject, { day, minuteOfDay }: When): boolean {
  if (sunday && !isSunday(day)) return false;
  if (only && !within(only, minuteOfDay / 60)) return false;
  return !air || inAir(air, { day, minuteOfDay });
}

function inAir(air: Air, { day, minuteOfDay }: When): boolean {
  const sky = skyAt(day, minuteOfDay);
  if (air === 'festival') return !!festivalOn(day);
  if (air === 'clear') return sky.overcast < 0.4 && sky.smog < 0.3;
  return sky[air] > 0.15;
}

/** How the subject sits in the frame. Everything is measured in widths and heights of the frame, from its middle. */
export interface Framing {
  dx: number;
  dy: number;
  /** How much of the subject is inside, and how much of the frame it fills. */
  inside: number;
  fills: number;
  /** How steady the hands were, 0 to 1. */
  steady: number;
  /** Was it one of the good moments? Undefined for things that have none. */
  moment?: boolean;
}

export interface Verdict { stars: number; frame: number; light: number; moment: number; remark: string }

/** The middle, and the four points where the thirds cross. */
const ANCHORS = [[0, 0], [-1 / 6, -1 / 6], [1 / 6, -1 / 6], [-1 / 6, 1 / 6], [1 / 6, 1 / 6], [-1 / 6, 0], [1 / 6, 0]] as const;

export function composition({ dx, dy, inside, fills }: Framing): number {
  const off = Math.min(...ANCHORS.map(([x, y]) => Math.hypot(dx - x, dy - y)));
  const place = Math.max(0, 1 - off / 0.3);
  const size = fills < 0.12 ? 0.25 + fills * 5 : fills > 0.95 ? 0.6 : 1;
  return Math.max(0, Math.min(1, place * size * (inside < 0.98 ? inside * 0.85 : 1)));
}

/** Low sun is kind to everything. Noon is kind to nobody. */
export function lightFor({ best = GOLD, page }: Pick<Subject, 'best' | 'page'>, { day, minuteOfDay }: When): number {
  const sky = skyAt(day, minuteOfDay);
  const late = away(best, minuteOfDay / 60);
  // Delhi's air stays in Delhi
  const dull = isLand(page) ? 0 : Math.max(sky.smog, sky.dust) * 0.25;
  return Math.max(0.15, 1 - late * 0.32 - dull);
}

const REMARKS = {
  frame: ['Half of it is in the picture. The other half is in my memory.', 'It is in there. You have to be told where.', 'Very sharp, and slightly somewhere else.'],
  light: ['Midday. Everything looks like its own passport.', 'The light had gone home before me.', 'Right place. Wrong hour.'],
  moment: ['A second later it was perfect. I have the second before.', 'It blinked. Or I did.', 'My hand had its own opinion.'],
  good: ['That one can go on the wall.', 'I would stop for this if somebody else had taken it.', 'Nothing in it is an accident, except me.'],
  great: ['I looked at it for so long that I missed what happened next.', 'Oh. So that is what it looks like.', 'I am not going to say anything. I am going to look at it.'],
} as const;

const pick = (lines: readonly string[], seed: number): string => lines[Math.abs(Math.round(seed)) % lines.length];

/** Framing, light and the moment, in that order of importance. */
export function judge(subject: Subject, framing: Framing, when: When): Verdict {
  const frame = composition(framing);
  const light = lightFor(subject, when);
  const moment = framing.moment === undefined ? framing.steady : framing.steady * 0.5 + (framing.moment ? 0.5 : 0.1);
  const total = frame * 0.42 + light * 0.33 + moment * 0.25;
  const stars = [0.36, 0.54, 0.71, 0.87].filter(limit => total >= limit).length + 1;
  const weakest = Object.entries({ frame, light, moment }).sort(([, a], [, b]) => a - b)[0][0] as 'frame' | 'light' | 'moment';
  const lines = stars === 5 ? REMARKS.great : stars === 4 ? REMARKS.good : REMARKS[weakest];
  return { stars, frame, light, moment, remark: pick(lines, when.minuteOfDay + when.day) };
}

export interface Taken { state: SimState; first: boolean; better: boolean }

/** Puts a picture into the album if it beats the one that is there. Pays only for what is new. */
export function keep(state: SimState, id: string, stars: number): Taken {
  const { album } = state.life.outings;
  const before = album[id] as Shot | undefined;
  const next = track(state, 'photos');
  if (before && before.stars >= stars) return { state: next, first: false, better: false };
  const shot = { stars, day: state.day, minute: Math.round(state.minuteOfDay) };
  return { state: patchOutings(next, { album: { ...album, [id]: shot } }), first: !before, better: true };
}

export const starsIn = ({ life }: SimState): number => Object.values(life.outings.album).reduce((sum, { stars }) => sum + stars, 0);
