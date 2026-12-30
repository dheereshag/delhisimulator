import { catFound, PERCHES } from '../city/cat.ts';
import { LOOKS_IN_ALL, noticed } from '../city/looks.ts';
import type { SimState } from '../types.ts';
import { daysLate } from '../simulation.ts';
import { champion } from './cricket.ts';
import { missionsDone } from './missions.ts';
import { patchQuests, questsOf } from './quests.ts';
import { cars, closeTo, closest, countriesSeen, counts, festivalsSeen, inLove, kilometres, landedAgain, ownsHome, parties, thingsFor, wheels, when, type Goal } from './quests/goal.ts';
import { MAX_LEVEL, levelOf } from './skills.ts';
import { FIGURE_IDS } from './stars.ts';
import { TRIPS } from './outings/places.ts';

export const GROUPS = {
  road: 'The road', money: 'Work and money', people: 'People', food: 'Food and the stall', play: 'Games', home: 'Home', far: 'The city and beyond', odd: 'Nobody asked for these',
} as const;
export type GroupId = keyof typeof GROUPS;

/** `how` is what it says once he has it. Until then `text` says what to do, unless it is a secret. */
export interface Achievement extends Goal { group: GroupId; name: string; secret?: boolean }

type Row = readonly [id: string, icon: string, name: string, text: string, how: string, have: (state: SimState) => number, of?: number];
const table = (group: GroupId, rows: readonly Row[], secret = false): Achievement[] =>
  rows.map(([id, icon, name, text, how, have, of = 1]) => ({ group, id, icon, name, text, how, have, of, secret }));

const best = (id: keyof SimState['life']['records']) => (state: SimState): number => Number(state.life.records[id]);
const topSkill = (state: SimState): number => Math.max(...Object.values(state.life.skills).map(levelOf));
const lowestSkill = (state: SimState): number => Math.min(...Object.values(state.life.skills).map(levelOf));

export const ACHIEVEMENTS: readonly Achievement[] = [
  ...table('road', [
    ['first-order', 'gig-app', 'Still warm', 'Deliver your first order', 'Joseph announced it over the station loudspeaker', counts('deliveries')],
    ['orders-50', 'gig-bag', 'Third floor, no lift', 'Deliver fifty orders', 'You know every staircase in the west of the city, and most of its dogs', counts('deliveries'), 50],
    ['orders-250', 'gig-jacket', 'Knows a shortcut', 'Deliver 250 orders', 'The shortcut is longer. It has better trees', counts('deliveries'), 250],
    ['perfect-25', 'gig-star', 'Not a crumb out of place', 'Deliver twenty-five orders in perfect condition', 'One customer took a photograph of the soup before she ate it', counts('perfectDeliveries'), 25],
    ['streak-15', 'gig-grin', 'Five stars, or four', 'Please fifteen customers in a row', 'The sixteenth wanted to know why there was food in his food', s => s.life.gig.best.streak, 15],
    ['km-200', 'helmet', 'As far as the sea', 'Ride 1,400 kilometres', 'Without seeing the sea. It was all between the tea stall and the bridge', s => Math.floor(kilometres(s)), 1400],
    ['drift-100', 'wheel', 'Sideways', 'Slide round a hundred corners', 'The tyres have asked to be remembered as they were', counts('drifts'), 100],
    ['cones', 'q-cone', 'Between the cones', 'Finish a clean row in under twelve seconds', 'The road crew held up numbers. One of them was a nine', when(s => best('slalomBest')(s) > 0 && best('slalomBest')(s) < 12)],
    ['own-wheels', 'key', 'Starts with a key', 'Own something newer than the scooter', 'You still kick it a little. Out of respect', s => wheels(s).length],
    ['car', 'seat', 'A roof on wheels', 'Own a car', 'The whole lane came out to tell you it will not fit', cars],
  ]),
  ...table('money', [
    ['wages', 'cash', 'Saturday, midnight', 'Get your first salary', 'You stayed awake to watch a number change', when(s => s.lastCredit !== null)],
    ['earn-100k', 'bank', 'Six figures, slowly', 'Earn ₹100,000 altogether', 'Most of it said hello and left again', counts('earned'), 100_000],
    ['shifts-50', 'job', 'The chair remembers', 'Work fifty whole days', 'It has a shape now. It is yours', counts('shifts'), 50],
    ['tickets-200', 'screen', 'Have you tried turning it off', 'Close two hundred tickets', 'A hundred and forty of them were the same printer', counts('tickets'), 200],
    ['promoted', 'gig-card', 'A longer title', 'Get promoted', 'Your mother has learned it by heart, with the pauses', counts('promotions')],
    ['director', 'trophy', 'The view from up here', 'Become branch director', 'You can see your own old desk. Somebody has watered the plastic plant', s => s.career.rank, 5],
    ['again', 'next', 'And then a Monday', 'Find work again after a job is over', 'You wore the same shirt. It was luckier the second time', when(landedAgain)],
    ['sent', 'soc-letter', 'The good cup', 'Send ₹10,000 home', 'There is a second good cup now', counts('sentHome'), 10_000],
  ]),
  ...table('people', [
    ['friend', 'heart', 'Half sugar', 'Reach four hearts with somebody', 'They know how you take your tea, and you did not tell them', closest, 4],
    ['six', 'contacts', 'A table for seven', 'Have six people at four hearts', 'You used to eat standing up', closeTo(4), 6],
    ['ten', 'birthday', 'Family, by other means', 'Reach ten hearts with somebody', 'They have stopped knocking', closest, 10],
    ['gifts-25', 'gift', 'You should not have', 'Give twenty-five presents', 'They all said it. Not one of them gave it back', counts('gifts'), 25],
    ['calls', 'calls', 'He picks up', 'Help eight people who ring', 'Your number is written on a wall somewhere. It is a good wall', missionsDone, 8],
    ['dog', 'paw', 'Comes when called', 'Give the dog a name', 'She had picked you weeks ago. It was only paperwork', when(s => s.life.social.petName !== null)],
    ['love', 'dt-cups', 'Two cups', 'Find somebody who stays', 'You both said that you were not cold', when(inLove)],
    ['wed', 'dt-ring', 'Everybody is crying, it is the onions', 'Get married', 'It was not the onions', when(s => s.life.dating.married !== null)],
    ['lane', 'fest-chalk', 'Family, unfortunately', 'Reach 75 respect in Lane No. 9', 'Everybody comes when you call. Everybody also comes when you do not', s => s.life.gali.respect, 75],
  ]),
  ...table('food', [
    ['meals-50', 'q-cooker', 'Three whistles', 'Cook fifty meals', 'You no longer count them. Your wrist does', counts('meals'), 50],
    ['tea-100', 'tea', 'Made mostly of tea', 'Drink a hundred teas', 'Raghu has offered to sew a handle on you', counts('chaiDrunk'), 100],
    ['dishes', 'food-momo', 'One of each, please', 'Taste twenty different dishes', 'You have been asked to settle an argument about dumplings', s => s.life.treats.tried.length, 20],
    ['stall', 'stall-cart', 'Under new management', 'Open your own stall', 'It is four wheels, a flame and your name. The painter asked twice how it is spelled', when(s => s.life.stall.owned)],
    ['cups-1000', 'stall-tea', 'A thousand cups', 'Sell a thousand cups of tea', 'Laid end to end they would be in the way', counts('cupsSold'), 1000],
  ]),
  ...table('play', [
    ['win', 'bat', 'They were one short', 'Win a cricket match', 'You are still not sure of the rules, and it no longer seems the moment to ask', counts('cricketWins')],
    ['sixes-50', 'tr-ball', 'Mind the window', 'Hit fifty sixes', 'Eleven of them are on the same balcony', counts('sixes'), 50],
    ['champion', 'fest-cup', 'Captain of nothing in particular', 'Beat every team on the ladder', 'The trophy goes round. This month it holds your onions', when(champion)],
    ['kites-50', 'kite', 'He cut it! He cut it!', 'Cut fifty kites', 'There is a boy three roofs away who says your name carefully', counts('kitesCut'), 50],
    ['reps', 'gym', 'Again', 'Do a thousand clean repetitions', 'The stairs have become shorter', counts('gymReps'), 1000],
    ['mace', 'tr-club', 'Earth in both ears', 'Win the wrestling tournament', 'The goat has forgiven you. She writes sometimes', s => s.life.treats.pit.titles.length],
    ['master', 'study', 'Ask him, he knows', `Reach level ${MAX_LEVEL} in any skill`, 'You were asked for advice and gave it, and it was right', topSkill, MAX_LEVEL],
    ['round', 'park', 'A bit of everything', 'Reach level 5 in every skill', 'Not the best at anything. The person people ring first', lowestSkill, 5],
  ]),
  ...table('home', [
    ['things-10', 'furniture', 'It echoes less', 'Own ten things for the room', 'You said “excuse me” to the wardrobe and it felt right', thingsFor('room'), 10],
    ['terrace', 'terrace', 'The key on the nail', 'Be given the key to the roof', 'Four floors up, the horns sound like birds that are bad at it', when(s => s.life.terrace.open)],
    ['walls', 'homes', 'A nail in the wall', 'Own a home', 'It is crooked, and it is staying', when(ownsHome)],
    ['party', 'plate', 'Shoes at the door', 'Have everybody round', 'Nineteen shoes. Nobody has explained it yet', parties],
    ['songs', 'guitar', 'The neighbours know this one', 'Play thirty songs', 'Next door they have started to clap. In the right places', counts('songs'), 30],
  ]),
  ...table('far', [
    ['festivals', 'festival-lamp', 'A Sunday person', 'Be there for all eight festivals', 'You have a drawer now that is only for paper lamps, threads and peanuts', festivalsSeen, 8],
    ['trips', 'metro-card', 'Mind the gap', 'Visit every place at the end of the metro', 'You give people directions. Some of them arrive', s => s.life.outings.visited.length, Object.keys(TRIPS).length],
    ['passport', 'papers-passport', 'Ears visible', 'Hold your own passport', 'It took five counters and one very good pen', when(s => s.life.papers.stage === 'issued')],
    ['abroad', 'fly-plane', 'The aisle seat', 'Come back from another country', 'You told it four times on the first evening. It got longer', countriesSeen],
    ['world', 'gift-globe', 'Somebody else’s Monday', 'See all five countries', 'Everywhere they told you that the tea was better there. You were polite', countriesSeen, 5],
    ['country', 'farm', 'Past the last sign', 'Find where the market road ends', 'It does not end. It begins to smell of mustard', when(s => s.life.farm.cameOn > 0)],
    ['stars', 'stars', 'Between the power cuts', 'Find every figure over the roof', 'You showed them to Mishra uncle. He says that they were better in 1974', s => s.life.terrace.stars.length, FIGURE_IDS.length],
    ['album', 'snapshot', 'Nobody has their eyes closed', 'Keep fifteen photographs', 'Except Rohit', s => Object.keys(s.life.outings.album).length, 15],
  ]),
  ...table('odd', [
    ['refuse', 'papers-eye', 'I have time', 'Say no to a bribe, five times', 'They have started to send you to the front, to be rid of you', counts('refusals'), 5],
    ['potholes', 'boot', 'Local knowledge', 'Hit a hundred potholes', 'You have named two of them. One is on the map now', counts('potholes'), 100],
    ['cones-hit', 'q-cone', 'It was like that when I came', 'Knock over fifty cones', 'The road crew has painted a cone with your face on it', counts('conesHit'), 50],
    ['cat', 'cat', 'The other office', 'Find the cat in every one of its offices', 'She looked up. You have been seen, and it has been noted', catFound, PERCHES.length],
    ['looks', 'eye', 'Looks up a lot', 'Notice everything there is to notice', 'Most people walk past it. Most days, so did you', noticed, LOOKS_IN_ALL],
    ['petted', 'biscuit', 'Hands smell of dog', 'Pet a hundred animals', 'The bull was a misunderstanding, and then it was not', counts('petted'), 100],
    ['red', 'wristwatch', 'The colour is a suggestion', 'Jump twenty red lights', 'The camera has sent you its favourite one of you', counts('redLights'), 20],
    ['fainted', 'medicine', 'Lentils, he whispered', 'Wake up in the clinic', 'The doctor drew a picture of a vegetable for you', counts('collapses')],
    ['late-rent', 'notice', 'Walking very quietly', 'Be five days late with the rent', 'She heard you. She has always heard you', daysLate, 5],
    ['jail', 'hooter', 'Government accommodation', 'Spend a night in the lockup', 'The tea was better than you had been told', counts('jailDays')],
    ['broke', 'cash', 'Exact change', 'Have less than ten rupees', 'You bought nothing, looked at everything, and slept well', when(s => s.balanceInr >= 0 && s.balanceInr < 10)],
  ], true),
];

/** Writes down what is new. Cheap enough to ask whenever something has changed. */
export function award(state: SimState): { state: SimState; now: Achievement[] } {
  const { achievements, fresh } = questsOf(state);
  const known = new Set(achievements);
  const now = ACHIEVEMENTS.filter(each => !known.has(each.id) && each.have(state) >= each.of!);
  if (!now.length) return { state, now };
  const ids = now.map(({ id }) => id);
  return { now, state: patchQuests(state, { achievements: [...achievements, ...ids], fresh: [...fresh, ...ids] }) };
}

export const hasEarned = (state: SimState, id: string): boolean => questsOf(state).achievements.includes(id);

/** The closest one that he has begun and not finished: for the morning card. */
export function nearest(state: SimState): { each: Achievement; share: number } | null {
  const open = ACHIEVEMENTS.filter(({ id, secret, of }) => !secret && of! > 1 && !hasEarned(state, id))
    .map(each => ({ each, share: Math.min(1, each.have(state) / each.of!) })).filter(({ share }) => share >= 0.3);
  return open.sort((a, b) => b.share - a.share)[0] ?? null;
}
