import { FESTIVALS } from '../../calendar.ts';
import { roleName, TOP_RANK } from '../../careerState.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import type { Page } from '../chapters.ts';
import { champion } from '../cricket.ts';
import { datingOf, nameOf, partnerOf } from '../dating.ts';
import { applyEffects } from '../effects.ts';
import { has } from '../farm/house.ts';
import { COUNTRIES } from '../papers/state.ts';
import { homeOf } from '../property.ts';
import { patchQuests, questsOf } from '../quests.ts';
import { hearts, type FriendId } from '../social.ts';
import { stat } from '../stats.ts';
import { closeTo, countriesSeen, festivalsSeen, kilometres, NEW_PEOPLE, plain, reached, wheels, when, type Goal } from './goal.ts';

// --- The dinner ---

/** What each of them brings, says or does. Only those who are close enough come at all. */
const AT_TABLE: Partial<Record<FriendId, string>> = {
  aunty: 'Sushma aunty inspects the kitchen, says nothing, and moves the salt to where it should have been.',
  chai_tapri: 'Raghu has brought his own tea, his own pot and his own cups. He pours for everybody and calls it checking.',
  general_store: 'Mr. Gupta gives you the bill for the rice. Then he tears it in half and gives you the other half.',
  mobile_shop: 'Raju fixes the television, which was not broken.',
  uncle: 'Mishra uncle explains to the whole table how a wall should be built. He is leaning on yours while he does it.',
  priya: 'Priya has made a list of who eats what. She has also written down who is kind to whom.',
  rohit: 'Rohit drops a plate. You had bought seven.',
  neha: 'Neha looks out of your window for a long time. “This one is better than mine,” she says, and means it.',
  imran: 'Imran has cooked for forty. There are fewer of you. He sees no problem in that.',
  kavya: 'Kavya takes one photograph. Only one. She says that this time nobody moved.',
  boss: 'The boss has come without a tie. For a moment nobody knows him, and then everybody likes him.',
};
const MOST = 5;
const CLOSE = 4;

/** Who comes, the closest first. */
export const guestsAt = (state: SimState): FriendId[] =>
  NEW_PEOPLE.filter(id => hearts(state, id) >= CLOSE).sort((a, b) => hearts(state, b) - hearts(state, a));

export function dinner(state: SimState): Page {
  const love = datingOf(state).married?.who ?? partnerOf(state);
  const lines = [
    'Everybody said seven, so everybody came at half past eight, at the same time, up the same stairs.',
    ...guestsAt(state).slice(0, MOST).map(id => AT_TABLE[id]!),
    love && `${nameOf(love)} is laughing in the kitchen with somebody who came to help and is only eating.`,
    'Mum is on the telephone, leaning against the water jug, so that she can hear it. “Do not talk to me,” she says. “Talk to them. I am listening.”',
    'Late, when the plates are stacked and nobody is going home, I sit down on the tin trunk. I came with one trunk and one key. I count the people again. I had forgotten to count the ones on the floor.',
  ];
  return { kind: 'diary', lines: lines.filter((line): line is string => !!line) };
}

// --- The page of numbers ---

/** What the time in Delhi adds up to. Whatever never happened is left out. */
export function numbers(state: SimState): ReadonlyArray<readonly [label: string, value: string]> {
  const { career, salarySlips } = state;
  const count = (id: Parameters<typeof stat>[1]): number => stat(state, id);
  const rows: ReadonlyArray<readonly [string, number, string?]> = [
    ['Days in Delhi', state.day],
    ['Orders and passengers', count('deliveries') + count('rides')],
    ['Kilometres on the road', kilometres(state)],
    ['Whole days at the office', count('shifts')],
    ['Earned', count('earned'), rupees(Math.round(count('earned')))],
    ['Sent home', count('sentHome'), rupees(Math.round(count('sentHome')))],
    ['Teas', count('chaiDrunk')],
    ['Meals cooked', count('meals')],
    ['Matches played', count('cricketMatches')],
    ['Kites cut', count('kitesCut')],
    ['Festivals', festivalsSeen(state)],
    ['Presents given', count('gifts')],
    ['Animals petted', count('petted')],
    ['Bribes refused', count('refusals')],
    ['People with four hearts or more', closeTo(CLOSE)(state)],
  ];
  return [
    ...rows.filter(([, value], i) => i === 0 || value >= 1).map(([label, value, text]) => [label, text ?? plain(value)] as const),
    ['Title', career.company ? roleName(career.rank, career.path) : salarySlips.length ? 'Between two of them' : 'Your own'],
    ['Address', homeOf(state).name],
  ];
}

// --- Afterwards ---

/** For whoever stays on. Nobody has to. */
export const WISHES: readonly Goal[] = [
  { id: 'world', text: 'Every stamp in the passport', how: 'Five countries. The one conference about bridges was in Switzerland', icon: 'fly-plane', of: COUNTRIES.length, have: countriesSeen },
  { id: 'year', text: 'Every festival on the calendar', how: 'All eight, in any year', icon: 'festival-lamp', of: Object.keys(FESTIVALS).length, have: festivalsSeen },
  { id: 'comet', text: 'The car that nobody in the lane believes in', how: 'The marble showroom. It has a name and no boot', icon: 'key', have: s => wheels(s).filter(({ model }) => model === 'comet').length },
  { id: 'garden', text: 'A garden behind your own farmhouse', how: 'Yellowfield, six stages, and then rain at the right time', icon: 'farm', have: when(s => has(s, 'garden')) },
  { id: 'top', text: 'The top of the stairs', how: roleName(TOP_RANK), icon: 'job', of: TOP_RANK, have: s => s.career.rank },
  { id: 'champion', text: 'Beat every team on the ladder', how: 'Eight of them. The last one owns shoes', icon: 'trophy', have: when(champion) },
  { id: 'family', text: 'Ten hearts with three people', how: 'It takes as long as it takes', icon: 'heart', of: 3, have: closeTo(10) },
  { id: 'villa', text: 'A house in Orchid Enclave', how: 'Plot 8. Bring your own noise', icon: 'orchid', have: when(s => s.life.property.held.some(({ home, how }) => home === 'villa' && how === 'own')) },
];
export const WISH_PAYS = 5000;

/** Wishes only start to come true once the story is over, so that they are something to stay for. */
export function grant(state: SimState): { state: SimState; now: Goal[] } {
  const { finished, wishes } = questsOf(state);
  const now = finished ? WISHES.filter(wish => !wishes.includes(wish.id) && reached(state, wish)) : [];
  if (!now.length) return { state, now };
  return { now, state: applyEffects(patchQuests(state, { wishes: [...wishes, ...now.map(({ id }) => id)] }), { cash: WISH_PAYS * now.length, fun: 20 }) };
}
