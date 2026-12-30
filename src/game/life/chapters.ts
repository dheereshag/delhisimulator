import { PLACES } from '../places.ts';
import type { SimState } from '../types.ts';
import { applyEffects, type Effects } from './effects.ts';
import { farmOf } from './farm.ts';
import { missionsDone } from './missions.ts';
import { patchQuests, questsOf } from './quests.ts';
import { CREASE, DESK, TEA } from './quests/firstDays.ts';
import {
  closest, closeTo, counts, festivalsSeen, inLove, kilometres, landedAgain, lifts, livesElsewhere, NEW_PEOPLE, ownsHome, parties, peopleMet, reached, thingsFor, wheels, when, wholeDays, type Goal,
} from './quests/goal.ts';
import { storyOver } from './stories/story.ts';
import { TIERS } from './lane.ts';
import { roomStage } from './flat.ts';

/** A letter, a page of his diary, or what is written on the back of a photograph. */
export interface Page { kind: 'letter' | 'diary' | 'photo' | 'numbers'; lines: readonly string[]; from?: string }

export interface Chapter {
  id: string;
  title: string;
  /** What the chapter is about, on one line. */
  about: string;
  goals: readonly Goal[];
  /** How many of them are enough, and the ones that have to be among them. */
  needs: number;
  must?: readonly string[];
  open: Page;
  close: Page;
  reward: { text: string; effects: Effects };
}

const { permit, station, family, wheels: shop, colony } = PLACES;
const signed = (state: SimState, stages: readonly string[]): boolean => stages.includes(state.life.papers.stage);
const APPLIED = ['paid', 'booked', 'granted', 'reported', 'printing', 'posted', 'issued'] as const;

/** Later than this nobody is sent to the office any more. */
const TO_WORK = [420, 780] as const;

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'lane', title: 'Lane No. 9', about: 'A room, a key, and a lane full of people who want to know who you are', needs: 5,
    goals: [
      { id: 'orders', text: 'Deliver three orders', how: 'Zaldi, on the street. O goes online', icon: 'gig-app', of: 3, have: counts('deliveries', 'rides') },
      { id: 'faces', text: 'Get to know three people', how: 'The passage, the shops, the tea stall. E says hello', icon: 'contacts', of: 3, have: peopleMet, target: TEA },
      { id: 'food', text: 'Eat something hot, three times', how: 'The burner at home, the tea stall, Food Street', icon: 'noodles', of: 3, have: counts('meals', 'streetFood', 'chaiDrunk') },
      { id: 'shift', text: 'Work a whole day at the office', how: 'Skyline Tower, Monday to Saturday, in by 9:30', icon: 'job', have: wholeDays, target: DESK, hours: TO_WORK },
      { id: 'thing', text: 'Own one thing that did not come in the trunk', how: 'The Furniture app. A lamp counts', icon: 'furniture', have: thingsFor('room') },
      { id: 'play', text: 'Play something, badly if need be', how: 'Cricket after four, water puffs on Food Street, a kite', icon: 'bat', have: counts('cricketMatches', 'kiteWins', 'golgappas', 'kitesCut'), target: CREASE },
      { id: 'wages', text: 'Earn your first ₹2,000', how: 'Orders, errands and what Saturday brings', icon: 'cash', of: 2000, have: counts('earned') },
    ],
    open: { kind: 'diary', lines: [
      'One tin trunk. One key. ₹6,000, counted twice on the train and once more in the toilet of the train.',
      'The room is eleven steps long if I take small steps. One half of the window opens. The other half is a picture of a window.',
      'Yesterday morning nobody in this city knew my name. I am keeping a list of everybody who does now. I have left room for two.',
    ] },
    close: { kind: 'letter', from: 'Mum', lines: [
      'You write that the room is fine. You write it four times on one page, so your father is sending the blanket.',
      'Sushma has telephoned. She says you greet people and you carry your own bucket. I said yes. That is him.',
      'There is something in the envelope. It is not from me. It is from the tin behind the rice, and I know nothing about any tin.',
    ] },
    reward: { text: '₹500 from the tin behind the rice', effects: { cash: 500, fun: 12 } },
  },
  {
    id: 'way', title: 'Paying your way', about: 'The city sends its bills. This time you send something back', needs: 5,
    goals: [
      { id: 'shifts', text: 'Work five whole days', how: 'Skyline Tower. The chair turns', icon: 'job', of: 5, have: wholeDays, target: DESK, hours: TO_WORK },
      { id: 'orders', text: 'Deliver fifteen orders', how: 'Evenings are busy, and so is rain', icon: 'gig-bag', of: 15, have: counts('deliveries', 'rides') },
      { id: 'home', text: 'Send ₹1,000 home', how: 'Contacts, then Mum. She will say it is too much', icon: 'cash', of: 1000, have: counts('sentHome') },
      { id: 'saved', text: 'Have ₹12,000 all at once', how: 'Double what came with you on the train', icon: 'bank', of: 12_000, have: s => Math.max(0, s.balanceInr) },
      { id: 'lessons', text: 'Finish three lessons', how: 'The laptop at home, or the library', icon: 'study', of: 3, have: counts('lessons') },
      { id: 'name', text: `Be called “${TIERS[1].name}” in the lane`, how: 'Carry a bucket. Move a cow. Be useful before nine', icon: 'key', of: TIERS[1].at, have: s => s.life.gali.respect },
      { id: 'calls', text: 'Help two people who ring', how: 'They say what it is and what it pays. Later is an answer, too', icon: 'calls', of: 2, have: missionsDone },
      { id: 'room', text: 'Own four things for the room', how: 'The Furniture app, one parcel at a time', icon: 'furniture', of: 4, have: thingsFor('room') },
    ],
    open: { kind: 'diary', lines: [
      'I have made a list of what this city costs. Rent, petrol, milk, and one samosa that I did not plan.',
      'At the bottom I have written what I have. It is a short column. It has good handwriting.',
      'At home nobody ever told me what things cost. They only said, eat.',
    ] },
    close: { kind: 'letter', from: 'Mum', lines: [
      'Your sister came running from the bank with her shoes in her hand. Your father read the slip, and then he read it again with his glasses.',
      'He has not spent it. He has put it into the good cup and the good cup on the high shelf. When people come, he looks at the shelf until they ask.',
      'You were always a boy who paid for the bus himself, and stood so that others could sit. I only wanted to have said it once.',
    ] },
    reward: { text: '₹600, and three people at work learn your name', effects: { cash: 600, fun: 12, xp: { smarts: 40, riding: 40 } } },
  },
  {
    id: 'people', title: 'People', about: 'It is a city of thirty million. You need about four', needs: 5,
    goals: [
      { id: 'friend', text: 'Reach four hearts with somebody', how: 'Talk every day. Bring small things. Remember what they said', icon: 'heart', of: 4, have: closest },
      { id: 'circle', text: 'Get to know eight people', how: 'The office, the lane, the market. Rohit knows the rest', icon: 'contacts', of: 8, have: peopleMet },
      { id: 'story', text: 'Be there for three evenings that matter to somebody', how: 'When a friend writes, go. The heart on the map shows where', icon: 'soc-letter', of: 3, have: counts('storyScenes') },
      { id: 'gifts', text: 'Give five presents', how: 'The shelf at the general store. People have opinions', icon: 'gift', of: 5, have: counts('gifts') },
      { id: 'win', text: 'Win a match', how: 'The cricket ground after four. They keep score in chalk', icon: 'trophy', have: counts('cricketWins'), target: CREASE },
      { id: 'dog', text: 'Give the dog a name', how: 'The brown one, near your gate. She likes biscuits and patience', icon: 'paw', have: when(s => s.life.social.petName !== null) },
      { id: 'mum', text: 'Ring Mum twice', how: 'Contacts, then Mum. Have a chair ready', icon: 'soc-phone', of: 2, have: s => s.life.social.episode },
      { id: 'festival', text: 'Be there for a festival', how: 'Every Sunday that is on the calendar', icon: 'festival-lamp', have: festivalsSeen },
    ],
    open: { kind: 'diary', lines: [
      'Raghu gave me my tea today before I had asked for it. Half sugar, in the glass without the crack.',
      'I stood there and drank it, and could not say anything for a while. He thought it was too hot.',
      'It is the first thing in this city that has been the way I like it because somebody noticed.',
    ] },
    close: { kind: 'photo', from: 'On the back, in Kavya’s handwriting', lines: [
      'Left to right: people who said they would only stay five minutes.',
      'Rohit has his eyes closed. Rohit always has his eyes closed. It took nine tries, and we have kept this one because you are laughing in it.',
      'You asked what you owe for the print. Sit down, please.',
    ] },
    reward: { text: 'The photograph, ₹700 won on whether you would laugh, and some charm', effects: { cash: 700, fun: 18, xp: { charm: 80 }, friends: { kavya: 20, rohit: 20, chai_tapri: 20 } } },
  },
  {
    id: 'papers', title: 'Papers', about: 'A small blue book that says who you are, to people who have never asked', needs: 5, must: ['passport'],
    goals: [
      { id: 'apply', text: 'Apply for a passport', how: 'The Papers app. Mum has been asking', icon: 'papers-pencil', have: when(s => signed(s, APPLIED)) },
      { id: 'folder', text: 'Keep a stamp from every counter', how: 'The Permit House, 10 to 5. Token, counter, lunch, counter', icon: 'papers-stamp', have: when(s => signed(s, APPLIED.slice(2))), target: permit.door },
      { id: 'passport', text: 'Hold your own passport', how: 'The postman needs a signature. Somebody has to be at the gate', icon: 'papers-passport', have: when(s => s.life.papers.stage === 'issued') },
      { id: 'honest', text: 'Say no to somebody who wants a little extra', how: 'You will be asked. It costs time instead of money', icon: 'papers-eye', have: counts('refusals') },
      { id: 'reserve', text: 'Show ₹25,000 in the bank', how: 'The kind of figure that opens doors, mostly glass ones', icon: 'bank', of: 25_000, have: s => Math.max(0, s.balanceInr) },
      { id: 'outings', text: 'See three places at the end of the metro', how: 'The station, before half past nine at night', icon: 'metro-card', of: 3, have: s => s.life.outings.visited.length, target: station.door },
      { id: 'rank', text: 'Get a better title', how: 'Lessons, shifts, then the openings in the Work app', icon: 'job', have: s => s.career.rank },
    ],
    open: { kind: 'letter', from: 'Mum', lines: [
      'I found your grandfather’s passport in the blanket box. Every page of it is empty.',
      'He applied for it in 1971, for one conference about bridges. Then your father was born, and there was the roof. He renewed it every ten years until he was eighty-one.',
      'I asked him once what for. He said, a door is also good when nobody goes through it.',
    ] },
    close: { kind: 'diary', lines: [
      'It came at ten to twelve. I signed for it on the postman’s knee, because he has the only flat surface in the lane.',
      'Thirty-six pages, and I look like a man who has just been told something. I have put it next to my grandfather’s, in the trunk. They fit.',
      'His is still empty. I told it: not much longer.',
    ] },
    reward: { text: '₹800 that your father had put aside for a rainy form', effects: { cash: 800, fun: 14, xp: { smarts: 60 } } },
  },
  {
    id: 'wheels', title: 'Wheels', about: 'How far a person can get when it starts at the first kick', needs: 4,
    goals: [
      { id: 'own', text: 'Drive something you chose yourself', how: 'Ritu Two-Wheelers, Second Love Motors, or somebody’s cousin', icon: 'key', have: s => wheels(s).length, target: shop.door },
      { id: 'far', text: 'Ride a hundred and fifty kilometres in all', how: 'Every order counts. So does the long way home', icon: 'helmet', of: 150, have: s => Math.floor(kilometres(s)) },
      { id: 'parts', text: 'Fit three new parts to the old scooter', how: 'The Furniture app has a shelf for it', icon: 'spanner', of: 3, have: thingsFor('scooter') },
      { id: 'drift', text: 'Slide round thirty corners', how: 'Brake and turn at speed. The ring road is wide and forgiving', icon: 'wheel', of: 30, have: counts('drifts') },
      { id: 'lifts', text: 'Give somebody a lift, three times', how: 'It takes a car, or a passenger from Zaldi', icon: 'seat', of: 3, have: s => lifts(s) + counts('rides')(s), target: family.door },
      { id: 'country', text: 'Follow the market road to its end', how: 'East, past the last sign, until it smells of mustard', icon: 'farm', have: when(s => farmOf(s).cameOn > 0) },
      { id: 'cones', text: 'Take a row of cones without touching one', how: 'Where the road is being mended. It is always being mended', icon: 'q-cone', have: when(s => s.life.records.slalomBest > 0) },
    ],
    open: { kind: 'diary', lines: [
      'It started at the first kick this morning. I was so surprised that I stood next to it and said thank you.',
      'The whole lane had stopped to watch. Qadir took off his glasses. Then it went out again, and everybody went back to work, relieved.',
      'My father had one like this. He taught me to listen to it before I ever rode it.',
    ] },
    close: { kind: 'letter', from: 'Dad', lines: [
      'Your mother says I should write something myself. The weather is good.',
      'You were four, and you stood in front, between my arms, and held the mirror. You thought that you were steering. For a whole summer I drove wherever you leaned.',
      'Check the tyres when it is cold. — Your father',
    ] },
    reward: { text: '₹1,000 “for tyres”, twice underlined', effects: { cash: 1000, fun: 14, xp: { riding: 120 } } },
  },
  {
    id: 'up', title: 'The long way up', about: 'By the stairs, by the lift, or by selling tea to everybody who takes them', needs: 4,
    goals: [
      { id: 'lead', text: 'Become operations lead', how: 'Lessons, shifts, and somebody who reads your letter', icon: 'job', of: 2, have: s => s.career.rank },
      { id: 'again', text: 'Start again somewhere after a job is over', how: 'Offices close, people are let go. The Career Centre stays open', icon: 'next', have: when(landedAgain) },
      { id: 'stall', text: 'Open a stall of your own', how: 'Help Raghu three times first. Then ₹12,000 and a name', icon: 'stall-cart', have: when(s => s.life.stall.owned), target: TEA },
      { id: 'cups', text: 'Sell three hundred cups', how: 'Behind your own counter, or your helper behind it', icon: 'stall-tea', of: 300, have: counts('cupsSold') },
      { id: 'rider', text: 'Deliver sixty orders', how: 'Zaldi has jackets for people like you', icon: 'gig-jacket', of: 60, have: counts('deliveries', 'rides') },
      { id: 'days', text: 'Work thirty whole days', how: 'The plant on your desk is plastic. You have watered it anyway', icon: 'screen', of: 30, have: wholeDays, target: DESK, hours: TO_WORK },
      { id: 'made', text: 'Earn ₹80,000 altogether', how: 'It never lies about in one place at the same time', icon: 'cash', of: 80_000, have: counts('earned') },
    ],
    open: { kind: 'diary', lines: [
      'There is a photograph in the lobby of the man who started the company. He has one chair, one lamp and a very large moustache.',
      'I look at it while the lift does not come. I have a chair and a lamp now. I am told the moustache takes longer.',
      'Neha says that everybody up there is guessing too. They only have a better view while they do it.',
    ] },
    close: { kind: 'diary', lines: [
      'Today somebody new asked me where the good cups are, and whether the boss is always like this.',
      'I showed him. I told him which chair turns, and that he should eat before the meeting, and that nobody knows on the first day.',
      'He wrote it down. He wrote it all down. I had to go and look at the printer for a while.',
    ] },
    reward: { text: '₹1,400 and a good word that goes round without you', effects: { cash: 1400, fun: 14, xp: { smarts: 100, charm: 60 } } },
  },
  {
    id: 'walls', title: 'Four walls', about: 'A door that you may paint in any colour you like', needs: 4, must: ['own'],
    goals: [
      { id: 'look', text: 'Look at three homes', how: 'The Homes app. Knock on the walls. Bittu will cough', icon: 'homes', of: 3, have: s => Object.keys(s.life.property.viewed).length, target: colony.door },
      { id: 'out', text: 'Sleep somewhere that is not Room 11', how: 'Rent counts. So does the farmhouse', icon: 'crates', have: when(livesElsewhere) },
      { id: 'down', text: 'Pay the first part, all at once', how: 'A home on instalments, or a plot at Yellowfield', icon: 'cash', have: when(s => s.life.quests.flatPaid > 0 || ownsHome(s) || farmOf(s).plot.owned) },
      { id: 'own', text: 'Own the walls', how: 'Sign for a flat at the Permit House, or build the farmhouse to its roof', icon: 'key', have: when(ownsHome), target: permit.door },
      { id: 'cosy', text: 'Make it look as if somebody lives there', how: 'Rugs, lamps, one plant. Mum is waiting for the picture', icon: 'furniture', of: 2, have: roomStage },
      { id: 'things', text: 'Own ten things for the home', how: 'The trunk may stay. As a table', icon: 'parcel', of: 10, have: thingsFor('room') },
    ],
    open: { kind: 'letter', from: 'Mum', lines: [
      'We lived in eleven houses, your father and I. Railway people. I can still pack a kitchen in forty minutes.',
      'In every one of them I asked your father to put one nail in the wall. Only one, for the calendar. And every time we left, he took it out again and filled the hole with soap.',
      'I am not saying anything. I am telling you about a nail.',
    ] },
    close: { kind: 'diary', lines: [
      'I put a nail in the wall today. I hit my thumb, and then I hit the nail.',
      'It is not straight. I have looked at it from the door, from the window and from the floor, where I was sitting because there is no chair yet.',
      'Nobody is ever going to fill it with soap.',
    ] },
    reward: { text: '₹2,000, and a calendar from Mum, by registered post', effects: { cash: 2000, fun: 20 } },
  },
  {
    id: 'dinner', title: 'Who comes to dinner', about: 'You have a door now. Leave it open', needs: 4, must: ['table'],
    goals: [
      { id: 'table', text: 'Have everybody round', how: 'Your own home, an evening, and more rice than seems right', icon: 'plate', have: s => Math.max(parties(s), Number(s.life.dating.married !== null)) },
      { id: 'four', text: 'Have four people who would come anyway', how: 'Four hearts each. It has never been about the food', icon: 'heart', of: 4, have: closeTo(4) },
      { id: 'cook', text: 'Cook thirty meals', how: 'Somebody has to know when the lentils are done', icon: 'q-cooker', of: 30, have: counts('meals') },
      { id: 'feast', text: 'Be there for four different festivals', how: 'One Sunday at a time', icon: 'fest-photo', of: 4, have: festivalsSeen },
      { id: 'love', text: 'Have somebody who asks how it was', how: 'Two Cups, a bookshop, a rainy bus stop. It cannot be hurried', icon: 'dt-cups', have: when(inLove) },
      { id: 'pages', text: 'Read one friend’s story to the last page', how: 'Keep turning up', icon: 'soc-letter', have: when(s => NEW_PEOPLE.some(id => storyOver(s, id))) },
    ],
    open: { kind: 'diary', lines: [
      'I own six plates. I counted the people I would like to have here, and then I went out and bought plates.',
      'Sushma has asked what time. Raghu has asked whether he should bring his own tea. He will bring it whatever I say.',
      'The trunk is under the window with a cloth on it. It makes a good table.',
    ] },
    close: { kind: 'diary', lines: [] },
    reward: { text: '₹3,500 in an envelope that everybody denies', effects: { cash: 3500, fun: 30, mood: 'happy' } },
  },
];

export const LAST = CHAPTERS.length;
export const chapterOf = (state: SimState): Chapter | null => CHAPTERS[questsOf(state).chapter] ?? null;
export const isDone = (state: SimState, id: string): boolean => questsOf(state).done.includes(id);

/** Writes down what has been reached. Once reached it stays, even when the money is spent again. */
export function progress(state: SimState): { state: SimState; now: Goal[] } {
  const now = (chapterOf(state)?.goals ?? []).filter(goal => !isDone(state, goal.id) && reached(state, goal));
  return { now, state: now.length ? patchQuests(state, { done: [...questsOf(state).done, ...now.map(({ id }) => id)] }) : state };
}

export function complete(state: SimState): boolean {
  const chapter = chapterOf(state);
  if (!chapter) return false;
  const { done } = questsOf(state);
  return done.length >= chapter.needs && (chapter.must ?? []).every(id => done.includes(id));
}

/** One chapter a day, so that somebody who has done everything already still gets to read it. */
export const mayTurn = (state: SimState): boolean => complete(state) && questsOf(state).closedOn < state.day;

/** Ends the chapter, pays for it and begins the next one. */
export function turnPage(state: SimState): SimState {
  const chapter = chapterOf(state);
  if (!chapter || !mayTurn(state)) return state;
  const next = questsOf(state).chapter + 1;
  const paid = applyEffects(state, chapter.reward.effects);
  return patchQuests(paid, { chapter: next, done: [], pinned: null, closedOn: state.day, ...next === LAST && { finished: true, finishedOn: state.day } });
}

/** The goal in front of him: the one he chose, or else the first that is open and has to be done, or could be. */
export function following(state: SimState): Goal | null {
  const chapter = chapterOf(state);
  if (!chapter) return null;
  const open = chapter.goals.filter(({ id }) => !isDone(state, id));
  return open.find(({ id }) => id === questsOf(state).pinned) ?? open.find(({ id }) => id !== 'saved' && id !== 'wages') ?? open[0] ?? null;
}

export const pin = (state: SimState, id: string): SimState => patchQuests(state, { pinned: questsOf(state).pinned === id ? null : id });
