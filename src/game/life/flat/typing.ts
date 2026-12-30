import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { owns } from '../flat.ts';
import { patchLife } from '../index.ts';
import { track } from '../stats.ts';

/** One line of a client's text: the wrong word in brackets, and what it should have been. */
type Line = readonly [text: string, right: string];

interface Client { name: string; what: string; note: string; lines: readonly Line[] }

/** Each of these was written on a telephone that thought it knew better. */
export const CLIENTS: readonly Client[] = [
  { name: 'Harbans Roadside Diner', what: 'New menu, final, final 2', note: 'Printer comes at five. Please only fix, do not improve.', lines: [
    ['Butter chicken, [severed] with hot bread', 'served'], ['Egg [friend] rice', 'fried'], ['Tomato [soap] of the day', 'soup'], ['[Children] wings, six pieces', 'chicken'],
    ['Today’s [desert]: rice pudding', 'dessert'], ['Made with only fresh [ingrates]', 'ingredients'], ['No outside [feud] allowed', 'food'], ['Iced [tee] with lemon', 'tea'],
    ['Lentils, cooked very [slimly]', 'slowly'], ['Please pay at the [counted]', 'counter'], ['Extra [chess] ₹20', 'cheese'], ['All dishes can be made less [spiky]', 'spicy']] },
  { name: 'The Malhotra family', what: 'Wedding card, 400 copies', note: 'My phone corrected it. Nobody can know.', lines: [
    ['Together with their [parrots]', 'parents'], ['request the [treasure] of your company', 'pleasure'], ['at the [welding] of their children', 'wedding'], ['their beloved [sun] Rakesh', 'son'],
    ['The groom arrives on a white [house]', 'horse'], ['[Diner] from eight o’clock', 'dinner'], ['Kindly no boxed [gits]', 'gifts'], ['Followed by music and [dentist]', 'dancing'],
    ['Dress [cold]: festive', 'code'], ['Bring the whole [famine]', 'family'], ['Parking [bahind] the tent', 'behind'], ['With [loaf] from both sides', 'love']] },
  { name: 'Gupta Properties', what: 'Advertisement for one flat', note: 'It is a very nice flat. The words are the problem.', lines: [
    ['Two minutes [wok] from the station', 'walk'], ['Fully [punished] living room', 'furnished'], ['Balcony with garden [vices]', 'views'], ['A very [quite] lane', 'quiet'],
    ['[Whether] comes twice a day', 'water'], ['No [bats] or dogs', 'cats'], ['The lift works most [dies]', 'days'], ['Suitable for a small [famine]', 'family'],
    ['The landlord can be [raisined] with', 'reasoned'], ['Rent is payable in [advice]', 'advance'], ['New [pain] on every wall', 'paint'], ['[Son] all afternoon', 'sun']] },
  { name: 'Bright Future School', what: 'Letter to all parents', note: 'It must go home in the bags today. The last one also went home.', lines: [
    ['Sports [dye] is on Friday', 'day'], ['Please send clean white [shoos]', 'shoes'], ['and a bottle of [waiter]', 'water'], ['The bus leaves at six [shark]', 'sharp'],
    ['All parents may come and [cheese]', 'cheer'], ['The [principle] will speak for two hours', 'principal'], ['There is a prize for best [handwaving]', 'handwriting'], ['Homework is for the [chilled] to do', 'child'],
    ['not the [farther]', 'father'], ['Lost [teeth] can be collected at the office', 'items'], ['Kindly [singe] and return', 'sign'], ['The [cool] is closed on Monday', 'school']] },
  { name: 'Ritu, 22', what: 'My curriculum, version 9', note: 'The interview is at four. What time is it?', lines: [
    ['I am a hard [walking] graduate', 'working'], ['I pay attention to [derail]', 'detail'], ['I stay calm under [pleasure]', 'pressure'], ['I once led a large [tram]', 'team'],
    ['Experience in [male] handling', 'mail'], ['A natural team [prayer]', 'player'], ['Strong [commination] skills', 'communication'], ['References on [bequest]', 'request'],
    ['I can start [immoderately]', 'immediately'], ['My hobbies are reading and [cookies]', 'cooking'], ['Yours [sincerity]', 'sincerely'], ['I am a quick [leaner]', 'learner']] },
  { name: 'Residents of Lane No. 9', what: 'Letter to the water board', note: 'Eleven people wrote this. Two of them are not speaking.', lines: [
    ['Respected Sir or [Madman]', 'madam'], ['We have had no water since last [weak]', 'week'], ['The tap only makes a [nose]', 'noise'], ['Please send a [plumper]', 'plumber'],
    ['The last one left his [spinner] here', 'spanner'], ['and took our [backet]', 'bucket'], ['Our [pants] on the roof are dying', 'plants'], ['We have written [flour] times already', 'four'],
    ['You replied with a [brochette]', 'brochure'], ['It was a very [mice] brochure', 'nice'], ['We remain thirsty and [hopeless]', 'hopeful'], ['Signed, all nine [horses]', 'houses']] },
  { name: 'Slow Travels', what: 'Bus tour to the hills', note: 'It goes up on the wall tonight. The bus is already full, somehow.', lines: [
    ['See the [sunrice] over the valley', 'sunrise'], ['Seats that [decline] fully', 'recline'], ['Enjoy the fresh mountain [hair]', 'air'], ['Hot [meats] for everybody', 'meals'],
    ['Our [diver] has never had an accident', 'driver'], ['Bring warm [cloths]', 'clothes'], ['Two nights in a real [tense]', 'tent'], ['Stop at a [hunted] fort', 'haunted'],
    ['A guide will [bore] you at the gate', 'board'], ['[Bares] may be seen at night', 'bears'], ['Do not [feet] the monkeys', 'feed'], ['The [prize] includes breakfast', 'price']] },
  { name: 'Dr Sethi, dentist', what: 'Sign for the waiting room', note: 'A patient corrected it with a pen. I would like that to stop.', lines: [
    ['Please take a [sheet] and wait', 'seat'], ['Your [truth] is in good hands', 'tooth'], ['The first visit is [flea]', 'free'], ['Brush [twins] a day', 'twice'],
    ['It will only hurt a [title]', 'little'], ['Do not eat [seats] before bed', 'sweets'], ['Kindly switch off your [bone]', 'phone'], ['The doctor is out for [launch]', 'lunch'],
    ['We also repair [crowds]', 'crowns'], ['Children get a [balloony]', 'balloon'], ['Pay [cast] or card', 'cash'], ['Thank you for your [patients]', 'patience']] },
];

export const LINES = 8;
export const JOBS_A_DAY = 2;
/** What a line is worth, what a wrong key costs, and what is on top for being done within a minute. */
export const RATES = { line: 4, slip: 1, quick: 8, within: 60 } as const;

export interface Fix { before: string; wrong: string; after: string; right: string }
export interface Job { client: string; what: string; note: string; lines: Fix[] }

function fix([text, right]: Line): Fix {
  const [before, wrong, after] = text.split(/[[\]]/);
  return { before, wrong, after, right };
}

const doneToday = ({ day, life: { flat: { typing } } }: SimState): number => typing.day === day ? typing.done : 0;
export const jobsLeft = (state: SimState): number => owns(state, 'pc') ? JOBS_A_DAY - doneToday(state) : 0;

/** Somebody's emergency. The same one until it is done, and a different one after that. */
export function nextJob(state: SimState): Job {
  const n = state.day * JOBS_A_DAY + doneToday(state);
  const { name, what, note, lines } = CLIENTS[n % CLIENTS.length];
  const shuffled = lines.map((line, i) => ({ line, at: dayRoll(n, 90 + i) })).sort((a, b) => a.at - b.at);
  return { client: name, what, note, lines: shuffled.slice(0, LINES).map(({ line }) => fix(line)) };
}

export const wage = (mended: number, slips: number, seconds: number): number =>
  Math.max(mended, mended * RATES.line - slips * RATES.slip) + (mended === LINES && seconds <= RATES.within ? RATES.quick : 0);

export function handIn(state: SimState, mended: number, slips: number, seconds: number): SimState {
  if (jobsLeft(state) <= 0 || mended <= 0) return state;
  const pay = wage(mended, slips, seconds);
  const { typing } = state.life.flat;
  const done = patchLife(advanceMinutes(state, 25), 'flat', { typing: { day: state.day, done: doneToday(state) + 1, best: Math.max(typing.best, pay) } });
  return track(applyEffects(done, { cash: pay, energy: -4, xp: { smarts: 3 + mended } }), 'freelance');
}
