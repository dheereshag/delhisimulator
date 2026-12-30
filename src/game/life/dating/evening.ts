import { hygienePenalty } from '../../hygiene.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { dressedUp } from '../enclave/wardrobe.ts';
import { stat } from '../stats.ts';
import { TALKS, talksDone, would } from './feelings.ts';
import { kindOf, type KindId } from './kinds.ts';
import { mishapFor } from './mishaps.ts';
import { womanOf } from './people.ts';
import { ask, line, lines, type Ask, type Beat, type Line, type Part, type Script, type Told, type Verdicts } from './script.ts';
import { bondOf, datingOf, type Bond, type WomanId } from './state.ts';
import { SMALL } from './small.ts';
import type { Fact, Question, Trouble, Woman } from './types.ts';

/** Minutes he may come late before she says something, before she has ordered, and before she has gone home. */
export const LATE = { mention: 6, ordered: 25, gone: 45 } as const;
/** Every table of beats uses questions as written; the scene wants them parsed. */
export const beats = (written: readonly (string | Question)[]): Beat[] => written.map(beat => typeof beat === 'string' ? line(beat) : question(beat));
export const question = ({ id, ask: words, replies }: Question): Ask => ask(id, words, replies);
export const pick = <T>(list: readonly T[], roll: number): T => list[Math.floor(roll * list.length) % list.length];

/** A number that belongs to this evening, so that starting again does not change it. */
const rollOf = ({ day }: SimState, salt: number): number => dayRoll(day, 5200 + salt);

/** The next of her lines about something that happens on many evenings. */
const inTurn = (said: readonly string[], { dates }: Bond): string => said[dates % said.length];

function arrival(state: SimState, { says }: Woman, bond: Bond, late: number): Line[] {
  const looks = hygienePenalty(state) > 1 ? inTurn(says.dirty, bond) : dressedUp(state) ? says.dressed : null;
  return lines([late >= LATE.mention ? says.late.replace('{n}', String(Math.round(late))) : inTurn(says.early, bond), ...(looks ? [looks] : [])]);
}

/** What she makes of how he played, this time. */
export const verdicts = ({ says: { well, fine, badly } }: Woman, bond: Bond): Verdicts =>
  ({ well: inTurn(well, bond), fine: inTurn(fine, bond), badly: inTurn(badly, bond) });

/** What she has not told him yet, and what he could show that he remembers. */
export const nextFact = (woman: Woman, { told }: Bond): Fact | undefined => woman.facts.find(({ id }) => !told.includes(id));
export const nextBack = (woman: Woman, { told, used }: Bond): Fact | undefined => woman.facts.find(({ id }) => told.includes(id) && !used.includes(id));
export const nextQuestion = (woman: Woman, { asked }: Bond): Question | undefined => woman.questions.find(({ id }) => !(id in asked));

/** The honest way out is always on the list, and it is never the worst. */
export const HONEST = '“I have forgotten, and I am sorry. Tell me again”';
export function remembering(fact: Fact, roll: number): Ask {
  const right: Told = [fact.right[0], fact.right[1], { interest: 4, comfort: 4, trust: 3 }, 'used:' + fact.id];
  const wrong: Told = [fact.wrong[0], fact.wrong[1], { interest: -1 }, 'used:' + fact.id];
  const honest: Told = [HONEST, fact.honest ?? '(smile) At least you say so. All right. Once more, and this time look at me while I tell you.', { trust: 3 }, 'used:' + fact.id];
  return ask('back:' + fact.id, fact.back, roll < 0.33 ? [right, wrong, honest] : roll < 0.66 ? [wrong, right, honest] : [wrong, honest, right]);
}

/** Things she would ask about if she knew. Saying them himself is worth more than any restaurant. */
export function confession(state: SimState, woman: Woman): Ask | null {
  const { truths, lies, dates } = bondOf(state, woman.id);
  const known = (what: string): boolean => truths.includes(what) || what in lies;
  if (dates < 2) return null;
  if (stat(state, 'bribes') > 0 && !known('bribe')) return ask('confess', 'My cousin says that nobody gets a paper in this city without paying somebody. Is that true? Have you?', [
    ['“Yes. I have paid. I did not like myself much that day”', '(calm) ...Thank you. I would sooner hear that from you than wonder about it.', { trust: 7, interest: -woman.cares.bribes }, 'truth:bribe'],
    ['“No, never”', '(smile) Really? That is good to hear.', { interest: 1 }, 'lie:bribe'],
    ['“I would rather tell you another time”', '(calm) All right. Then another time. I will remember that there is one.', { trust: 1 }],
  ]);
  const owed = state.life.loans.active.length;
  if (owed > 1 && !known('debt')) return ask('confess', 'You looked at that message as though it could bite. Was it money?', [
    [`“Yes. I am paying off ${owed} loans”`, '(calm) That is a lot to carry about on a nice evening. Put it down here for a minute.', { trust: 7, interest: -Math.max(0, woman.cares.debt - 1) }, 'truth:debt'],
    ['“No, only the office”', '(smile) On a day like this? Poor you.', {}, 'lie:debt'],
    ['“It was. May I keep it to myself for now?”', '(calm) You may. You said that it was. That is enough for today.', { trust: 3 }],
  ]);
  return null;
}

/** The four things people marry without having discussed. */
export function bigTalk(woman: Woman, bond: Bond): Ask | null {
  if (!['together', 'home', 'engaged'].includes(bond.stage) || bond.trust < 40) return null;
  const next = TALKS.find(id => !bond.marks.includes('talk:' + id));
  if (!next) return null;
  const { ask: words, replies } = woman.talks[next];
  return ask('talk:' + next, words, replies);
}

/** What she has to say while she is waiting for him to put something right. */
export function upset(woman: Woman, about: string): Beat[] {
  const { text, ask: words } = woman.quarrels[about as Trouble];
  return [line('(cross) ' + text), question(words)];
}

/** When everything large has been asked, there are the small things: the new ones first, and then each in its turn. */
export const smallTalk = ({ id }: Woman, { asked }: Bond, turn: number): Ask =>
  question(SMALL[id].find(one => !(one.id in asked)) ?? SMALL[id][turn % SMALL[id].length]);

function firstTalk(state: SimState, woman: Woman, bond: Bond): Beat[] {
  if (bond.quarrel) return upset(woman, bond.quarrel);
  const big = talksDone(bond) < TALKS.length ? bigTalk(woman, bond) : null;
  if (big) return [big];
  const next = nextQuestion(woman, bond);
  return [confession(state, woman) ?? (next ? question(next) : smallTalk(woman, bond, bond.dates))];
}

/** When they are close enough, nobody says anything for a while. Letting that happen is something one can be good at. */
function silence(woman: Woman, bond: Bond): Beat[] {
  const { says } = woman;
  if (!would.hand(bond)) return [];
  return [{ quiet: 7, text: says.quiet.replace(/^\* /, '') }, ...(bond.marks.includes('hand') ? [] : [line(says.hand)])];
}

function secondTalk(state: SimState, woman: Woman, bond: Bond, kind: KindId): Beat[] {
  const roll = rollOf(state, 7);
  const back = nextBack(woman, bond);
  const fact = nextFact(woman, bond);
  const wrong = roll < 0.36 || kind === 'coffee' ? mishapFor(kind, datingOf(state).mishaps, rollOf(state, 11)) : null;
  return [
    ...(wrong ? [line(wrong.text), ask('mishap:' + wrong.id, wrong.ask, wrong.replies)] : []),
    ...(back ? [remembering(back, rollOf(state, 13))] : []),
    ...(fact ? [...lines(fact.tells)] : []),
    ...silence(woman, bond),
    ...(would.together(bond) && bond.stage === 'seeing' && !bond.marks.includes('slow:' + state.day) ? [question(woman.together)] : []),
  ];
}

/** An evening from the first word to the last. */
export function evening(state: SimState, id: WomanId, kind: KindId, late: number): Script {
  const woman = womanOf(id);
  const bond = bondOf(state, id);
  const { name, act, hint, set } = kindOf(kind);
  const middle: Part[] = act ? [{ act, hint, after: verdicts(woman, bond) }] : [];
  return {
    title: `${name} with ${woman.name}`, place: set,
    parts: [{ talk: [...(bond.quarrel ? [] : arrival(state, woman, bond, late)), ...firstTalk(state, woman, bond)] }, ...middle, { talk: secondTalk(state, woman, bond, kind) }],
  };
}

/** Five minutes on the street. Something she has not said yet, or a question, or only the news. */
export function chat(state: SimState, id: WomanId): Script {
  const woman = womanOf(id);
  const bond = bondOf(state, id);
  if (bond.quarrel) return { title: woman.name, place: STREET[id], parts: [{ talk: upset(woman, bond.quarrel) }] };
  const { dates, told, asked } = bond;
  const answered = woman.questions.filter(({ id: name }) => name in asked).length;
  const fact = told.length <= dates ? nextFact(woman, bond) : undefined;
  const next = answered <= dates + 1 ? nextQuestion(woman, bond) : undefined;
  const talk: Beat[] = next && dates % 2 === told.length % 2 ? [question(next)] : fact ? lines(fact.tells) : [next ? question(next) : smallTalk(woman, bond, state.day)];
  return { title: woman.name, place: STREET[id], parts: [{ talk }] };
}
const STREET = { anjali: 'station', samira: 'clinic', ishita: 'road', noor: 'screen', priya: 'garden', kavya: 'street' } as const;

/** How they met. It is told once. */
export const meeting = (id: WomanId): Script => {
  const { name, meet } = womanOf(id);
  return { title: name, place: meet.set, parts: [{ talk: beats(meet.beats) }] };
};

/** The same evenings on his own, which are as good for him as the others. */
export const SOLO = ['coffee', 'ride', 'books', 'garden', 'film', 'walk'] as const satisfies readonly KindId[];
export type SoloId = typeof SOLO[number];

const ALONE: Readonly<Record<SoloId, readonly (readonly string[])[]>> = {
  coffee: [
    ['* A table for one. The man asks if anybody else is coming.', '> No. This is everybody.', '* He nods, and gives you the good seat.'],
    ['* You put the second cup on the other side of the bench, out of habit. An old man sits down behind it and says thank you.', '* You talk about drains for an hour. He used to build them.', '> I had no idea how much I wanted to know about drains.'],
  ],
  ride: [
    ['* The second paper cup hangs from the mirror. It is yours as well.', '> Nobody holds on to me. Nobody tells me to slow down. I slow down anyway.'],
    ['* You have the whole evening, and nobody to be on time for.', '> We could turn left here. We have never turned left here.', '* The scooter has no objection.'],
  ],
  books: [
    ['* The bookseller asks what you are looking for. You say that you will know it when you see it.', '* He nods. He has been selling on that basis since 1981.'],
    ['* There is a book here that you had as a child. Somebody has torn page nineteen out of this one too.', '> So it was not only me.'],
  ],
  garden: [
    ['* On the next bench two people are being very quiet with each other. You choose the bench after that.', '> I would like it to be known that I am also being quiet. With nobody. It is going well.'],
    ['* A duck looks at you, then beside you, then at you again.', '> Only me. I have brought bread for both of us.'],
  ],
  film: [
    ['* You lie down in the middle of the blanket. All of it is the middle.', '* An uncle in front turns round and offers you half of his, because you look as if you needed a second one.'],
    ['* It is one that you have seen. You say the best line a second before he does. A child in the next row stares at you with deep respect.'],
  ],
  walk: [
    ['* A couple is quarrelling quietly about a map. You show them the way, and go in the other direction.', '> It is quite nice out here.'],
    ['* You have forty photographs of other people in front of this arch. They always ask you, because you have such steady hands.', '> Today the arch gets me.'],
  ],
};
const ALONE_AFTER = ['* You walk home the long way. You do not have to explain it to anybody.', '* It was a good evening. It did not need a second opinion.', '* You catch yourself humming. You let it happen.'];

export function alone(state: SimState, kind: SoloId): Script {
  const { name, act, hint, set } = kindOf(kind);
  return {
    title: `${name}, on your own`, place: set,
    parts: [{ talk: lines(pick(ALONE[kind], rollOf(state, 19))) }, ...(act ? [{ act, hint } as Part] : []), { talk: [{ quiet: 6, text: 'Nobody is waiting for you to say something.' }, line(pick(ALONE_AFTER, rollOf(state, 23)))] }],
  };
}
