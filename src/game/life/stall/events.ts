import type { CastId } from '../../art/gig/cast.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, raining, rainOn } from '../../weather.ts';
import { rupees } from '../../format.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { level } from '../skills.ts';
import type { Stall } from '../stall.ts';
import { has, helperOf } from './gear.ts';
import { patchStall, sell, stallOf } from './trade.ts';

export interface Outcome { says: string; effects?: Effects; stall?: (stall: Stall, state: SimState) => Partial<Stall> }

export interface Choice {
  id: string;
  label: (state: SimState) => string;
  /** Minutes it takes. */
  minutes?: number;
  /** Cash he must have on him, or anything else that has to be true. */
  can?: (state: SimState) => boolean;
  act: (state: SimState, stars: number) => Outcome;
  /** He pours it himself, and how well he does decides the rest. */
  rush?: boolean;
}

export interface StallEvent {
  /** Who they are drawn as, and what they are called. */
  look: CastId;
  speaker: string;
  /** One line for the phone and the marker. */
  news: string;
  says: string;
  /** Whether it can happen on that day at all. */
  when?: (state: SimState) => boolean;
  /** The part of the day in which it is really going on, where it is not all of it. */
  during?: (state: SimState) => boolean;
  choices: readonly Choice[];
  /** What comes of nobody answering all day. */
  lapse?: (state: SimState) => Outcome;
}

const rep = (stall: Stall, by: number): Partial<Stall> => ({ reputation: Math.max(0, Math.min(100, stall.reputation + by)) });
const boost = (state: SimState, factor: number, days: number, why: string): Partial<Stall> => ({ boost: { factor, until: state.day + days, why } });
const cash = (amount: number) => (state: SimState): boolean => state.balanceInr >= amount;
const roll = (state: SimState): number => dayRoll(state.day, 790);

export const FINE = 250;
const PAPERS = 450;
/** Every envelope is remembered by the next hand that is held out. */
export const envelope = ({ life: { stall } }: SimState): number => 150 * (stall.envelopes + 1);

const inspector: StallEvent = {
  look: 'clerk', speaker: 'Inspector', news: 'A food inspector is looking at your stall.',
  says: 'Food licence? No? That is a fine of ₹250. Or we can both have a short morning.',
  when: ({ life: { stall } }) => !stall.licence,
  choices: [
    { id: 'pay', label: state => `Give him what he means · ₹${envelope(state)}`, can: state => state.balanceInr >= envelope(state),
      act: state => ({ says: 'He puts it in a book about hygiene and leaves without opening the book.', effects: { cash: -envelope(state) }, stall: stall => ({ envelopes: stall.envelopes + 1 }) }) },
    { id: 'papers', label: () => `Get the licence today · ₹${PAPERS} · 1 h 30 min`, minutes: 90, can: cash(PAPERS),
      act: () => ({ says: 'Three counters, two photographs, one stamp. It hangs over the stove now, and nobody will ask again.', effects: { cash: -PAPERS, xp: { smarts: 8 } }, stall: () => ({ licence: true }) }) },
    { id: 'receipt', label: () => 'Ask him to write the fine, with a receipt',
      act: state => stallOf(state).reputation + level(state, 'charm') * 6 > 45 || stallOf(state).envelopes === 0 && roll(state) < 0.5
        ? { says: 'Four customers turn round to watch him write. He finds that his pen is empty. Get the papers done, he says, and he means it.', stall: stall => rep(stall, 2), effects: { xp: { charm: 6 } } }
        : { says: 'He writes it. It is a real receipt with a real stamp, and the money goes where the city keeps its money.', effects: { cash: -Math.min(FINE, Math.max(0, state.balanceInr)) } } },
  ],
  lapse: state => ({ says: 'The inspector left a fine for ₹250 under a glass.', effects: { cash: -Math.min(FINE, Math.max(0, state.balanceInr)) }, stall: stall => rep(stall, -2) }),
};

const visit: StallEvent = {
  look: 'ritu', speaker: 'Mrs. Kamble', news: 'The food inspector is back, and this one drinks chai.',
  says: 'Licence is up. Good. Clean cloth. Good. I will have a half cup, and I will pay for it like everybody else.',
  when: ({ life: { stall } }) => stall.licence,
  choices: [
    { id: 'serve', label: () => 'Make it a good one', act: () => ({ says: 'She writes “clean” in a book with very few entries. People saw her write it.', stall: stall => ({ ...rep(stall, 5) }), effects: { cash: 10, xp: { cooking: 4 } } }) },
    { id: 'ask', label: () => 'Ask her what the others miss', act: () => ({ says: 'The lid of the water drum. Always the lid. You buy a lid.', effects: { cash: 10, xp: { smarts: 8 } }, stall: stall => rep(stall, 3) }) },
  ],
};

const sour: StallEvent = {
  look: 'bhim', speaker: 'Milkman', news: 'This morning’s milk smells wrong.',
  says: 'It was fine when it left me. It is a warm road.',
  when: state => stallOf(state).milk >= 30,
  choices: [
    { id: 'pour', label: () => 'Pour half of it away', act: () => ({ says: 'Down the drain it goes, in front of everybody. An old man nods at you as if you had passed something.', stall: stall => ({ milk: Math.floor(stall.milk / 2), ...rep(stall, 3) }) }) },
    { id: 'cheese', label: () => 'Boil it into cheese and sell that · 40 min', minutes: 40,
      act: state => level(state, 'cooking') >= 2 ? { says: 'Your mother’s trick, a lemon and a cloth. The sweet shop takes all of it.', effects: { cash: 90, xp: { cooking: 10 } }, stall: stall => ({ milk: Math.floor(stall.milk / 2) }) }
        : { says: 'It becomes something. It is not cheese. Cooking level 2 might have helped.', effects: { xp: { cooking: 12 } }, stall: stall => ({ milk: Math.floor(stall.milk / 2) }) } },
    { id: 'serve', label: () => 'Extra ginger, and say nothing', act: state => roll(state) < 0.35 ? { says: 'Nobody notices. You notice, all day.', effects: { fun: -8 } }
      : { says: 'By noon three people have noticed, and one of them has a very loud voice.', stall: stall => rep(stall, -11), effects: { fun: -6 } } },
  ],
  lapse: () => ({ says: 'Nobody poured the sour milk away. It was sold, and people said so.', stall: stall => rep(stall, -8) }),
};

const blogger: StallEvent = {
  look: 'zoya', speaker: 'Tisha', news: 'Somebody with a ring light wants to write about your stall.',
  says: 'Hi. I do street food. Forty thousand people, mostly awake. Can I film the pouring?',
  choices: [
    { id: 'queue', label: () => 'Sure. The queue starts behind the gentleman', act: state => stallOf(state).reputation > 38
      ? { says: 'She waits, films the waiting, and posts it as “a place that does not care who you are”. It was meant kindly.', stall: () => boost(state, 1.3, 3, 'Tisha’s video') }
      : { says: 'She waits for six minutes and films a pigeon instead. The pigeon does very well.', stall: stall => rep(stall, 1) } },
    { id: 'feast', label: () => 'One of everything, on the house · ₹70', can: cash(70), act: state => ({ says: 'She films all of it. The comments ask who paid for the biscuits. People come anyway.', effects: { cash: -70 }, stall: () => boost(state, 1.22, 3, 'Tisha’s video') }) },
    { id: 'teach', label: () => 'Give her the kettle', act: state => level(state, 'charm') >= 2 || roll(state) < 0.4
      ? { says: 'She pours it over her own shoe, live, and laughs until the phone falls in the sugar. The city loves it.', stall: () => boost(state, 1.38, 3, 'Tisha’s shoe'), effects: { xp: { charm: 8 }, fun: 10 } }
      : { says: 'She is very good at it. The video is about her wrists.', stall: () => boost(state, 1.1, 2, 'Tisha’s wrists') } },
  ],
};

const rival: StallEvent = {
  look: 'vikram', speaker: 'Lalit', news: 'Somebody has opened across the road with an electric kettle.',
  says: 'Tea bags, brother. Eight rupees, eleven seconds, no smoke. This is the future. Do you have a socket?',
  choices: [
    { id: 'price', label: () => 'Sell at ₹9 until he gets tired', act: state => ({ says: 'He gets tired after three days. So does your tin. But people now know exactly where you stand.', stall: stall => ({ ...rep(stall, 5), boost: { factor: 1.05, until: state.day + 2, why: 'The price war', price: 9 } }) }) },
    { id: 'wait', label: () => 'Boil more ginger and let the wind do it', act: state => ({ says: 'For three days some people try the future. It tastes of kettle.', stall: () => boost(state, 0.84, 3, 'Lalit’s kettle') }) },
    { id: 'share', label: () => 'Lend him the socket if he sells coffee instead', act: state => level(state, 'charm') >= 3 || stallOf(state).reputation > 50
      ? { says: 'He thinks about it for eleven seconds. Now there are two reasons to cross the road.', stall: () => boost(state, 1.14, 7, 'Lalit’s coffee next door'), effects: { xp: { charm: 10 } } }
      : { says: 'He takes the socket and keeps the tea. Then the fuse goes, and with it the future.', stall: () => boost(state, 0.92, 2, 'Lalit’s kettle') } },
  ],
  lapse: state => ({ says: 'Nobody answered the man with the electric kettle. For a few days some people will try him.', stall: () => boost(state, 0.84, 3, 'Lalit’s kettle') }),
};

/** What the family pays, by stars. Even a disaster covers the milk. */
export const WEDDING = { cups: [40, 140, 200, 200], pays: [1100, 1450, 1800, 2000], costs: 1100, half: 400 } as const;
const SERVED = [
  'Two hundred people, and most of them saw a cup go by. The groom pays for the milk and for your bus.',
  'The bride’s side had chai and the groom’s side had opinions. Everybody got something.',
  'Two hundred cups. You stop hearing the band at ninety. The groom’s mother counts the money into your hand and then adds a sweet.',
  'Two hundred cups and not one complaint, at a wedding. An uncle wants to know if you are married, and to which stove.',
] as const;
const wedding: StallEvent = {
  look: 'sahil', speaker: 'Nervous groom', news: 'A wedding needs 200 cups of chai tonight.',
  says: 'The caterer has gone to the other wedding. Same name, same street. Two hundred cups, tonight. Please. My uncle is already sitting down.',
  choices: [
    { id: 'all', label: () => `Pour all 200 yourself · ${rupees(WEDDING.costs)} for milk, up to ${rupees(WEDDING.pays[3])} back · 2 h 30 min`, minutes: 150, rush: true, can: state => state.balanceInr >= WEDDING.costs && state.minuteOfDay < 19 * 60 && state.life.needs.energy > 25,
      act: (_, stars) => ({ says: SERVED[stars], effects: { cash: WEDDING.pays[stars] - WEDDING.costs, energy: -22, fun: stars * 3, xp: { cooking: 10 + stars * 5 }, stats: { cupsSold: WEDDING.cups[stars] } }, stall: stall => rep(stall, stars * 2 - 1) }) },
    { id: 'raghu', label: () => `Share it with Raghu · ${rupees(WEDDING.half)} clear · 1 h 15 min`, minutes: 75, can: state => state.balanceInr >= WEDDING.costs / 2 && state.minuteOfDay < 20 * 60,
      act: () => ({ says: 'Two kettles, one wedding. Raghu dances with an aunt. He will deny it.', effects: { cash: WEDDING.half, energy: -10, fun: 14, xp: { cooking: 12 }, friends: { chai_tapri: 20 }, stats: { cupsSold: 100 } }, stall: stall => rep(stall, 2) }) },
    { id: 'luck', label: () => 'Wish him luck', act: () => ({ says: 'He runs on, holding his turban with one hand.' }) },
  ],
};

const cricket: StallEvent = {
  look: 'lad', speaker: 'Vicky', news: 'The cricket team is at your stall without money.',
  says: 'Eleven half cups. We can pay in runs. Fifty on Sunday, and I tell the whole ground where we drink.',
  when: state => stallOf(state).milk >= 20 && stallOf(state).tea >= 20,
  choices: [
    { id: 'runs', label: () => 'Runs are fine · 11 cups', act: state => ({ says: 'They shake on it, eleven times. On Sunday the scoreboard has your name on it, spelled almost right.', effects: { fun: 10, friends: { rohit: 8 } }, stall: stall => ({ milk: Math.max(0, stall.milk - 11), tea: Math.max(0, stall.tea - 11), ...rep(stall, 3), ...boost(state, 1.12, 4, 'The cricket team’s promise') }) }) },
    { id: 'work', label: () => 'Eleven cups for eleven washed trays', act: () => ({ says: 'They wash everything, including a glass that was already clean. The wicketkeeper is very good.', effects: { fun: 8, xp: { charm: 5 } }, stall: stall => ({ milk: Math.max(0, stall.milk - 11), tea: Math.max(0, stall.tea - 11), ...rep(stall, 2) }) }) },
    { id: 'cash', label: () => 'Cash, like everybody else', act: () => ({ says: 'They turn out their pockets and find ₹74, a button and a bus ticket. You take the ₹74.', effects: { cash: 74 } }) },
  ],
};

const exam: StallEvent = {
  look: 'tara', speaker: 'Girl with books', news: 'A student has been sitting at your stall since morning.',
  says: 'Sorry. I bought one cup at eight. The library is closed, and my house has one room and four televisions. The exam is on Monday.',
  choices: [
    { id: 'stay', label: () => 'Put a second cup next to the first', act: () => ({ says: 'She does not look up. On Tuesday she comes back with a sweet, and puts it down without a word.', effects: { fun: 14, mood: 'happy' }, stall: stall => rep(stall, 3) }) },
    { id: 'quiz', label: () => 'Ask her the questions · 30 min', minutes: 30, act: () => ({ says: 'You did not know most of it either. Now you both do.', effects: { fun: 10, xp: { smarts: 12 } }, stall: stall => rep(stall, 2) }) },
    { id: 'move', label: () => 'Ask her to give up the seat', act: () => ({ says: 'She says of course, and thanks you for the chai. It is a long afternoon after that.', effects: { fun: -10 } }) },
  ],
};

const rainy: StallEvent = {
  look: 'meher', speaker: 'Wet courier', news: 'Half the street is hiding from the rain under your roof.',
  says: 'There are eleven of us under here and four are dry. Is it all right if we stay until it stops?',
  when: state => has(stallOf(state), 'awning') && rainOn(state.day).some(({ from, length }) => from < 20 * 60 && from + length > 9 * 60),
  during: ({ day, minuteOfDay }) => raining(day, minuteOfDay),
  choices: [
    { id: 'chai', label: () => 'Pass a tray round, pay what you like · 12 cups', act: state => ({ says: 'They like about ₹8 each. Somebody starts a song that everybody knows the first line of.', effects: { cash: Math.floor(Math.min(12, stallOf(state).milk)) * 8, fun: 12 }, stall: stall => ({ milk: Math.max(0, stall.milk - 12), tea: Math.max(0, stall.tea - 12), ...rep(stall, 4) }) }) },
    { id: 'sell', label: () => 'Chai at the usual price', act: () => ({ says: 'Eleven people, fourteen cups. The rain is a good salesman.', stall: stall => sell(stall, 14) }) },
  ],
};

const helperAsks: StallEvent = {
  look: 'sonu', speaker: 'Your helper', news: 'Your helper wants a word.',
  says: 'It is nothing. It is only that I have not sat down since the festival.',
  when: state => (stallOf(state).staff?.mood ?? 100) < 48,
  choices: [
    { id: 'rest', label: state => `Go home today, with pay · ${rupees(stallOf(state).staff?.wage ?? 0)}`, can: state => state.balanceInr >= (stallOf(state).staff?.wage ?? 0),
      act: state => ({ says: 'Gone before you have finished the sentence. Back tomorrow with a haircut and a better opinion of you.', effects: { cash: -stallOf(state).staff!.wage }, stall: stall => ({ till: { ...stall.till, wages: 0 }, staff: { ...stall.staff!, off: state.day, mood: Math.min(100, stall.staff!.mood + 30) } }) }) },
    { id: 'raise', label: () => '₹20 more a day, from today', act: () => ({ says: 'A long look at the pan, and then a nod. The whistling starts again at four.', stall: stall => ({ staff: { ...stall.staff!, wage: stall.staff!.wage + 20, mood: Math.min(100, stall.staff!.mood + 24) } }) }) },
    { id: 'sit', label: () => 'Sit down together · 20 min', minutes: 20, act: () => ({ says: 'You drink your own chai for once and agree that it is good. It costs nothing, and you should have done it sooner.', effects: { fun: 8 }, stall: stall => ({ staff: { ...stall.staff!, mood: Math.min(100, stall.staff!.mood + 14) } }) }) },
  ],
  lapse: () => ({ says: 'Your helper waited for a word with you all day, and went home without one.', stall: ({ staff }) => ({ staff: staff && { ...staff, mood: Math.max(0, staff.mood - 8) } }) }),
};

export const EVENTS = { inspector, visit, sour, blogger, rival, wedding, cricket, exam, rainy, helperAsks } as const satisfies Record<string, StallEvent>;
export type EventId = keyof typeof EVENTS;

const CHANCE = 0.42;
/** Days without anything at the start, so that he can learn to run the place first. */
const QUIET = 2;
const REMEMBERED = 4;

/** What happens at the stall today, if anything. The same answer however often it is asked. */
function rollFor(state: SimState): EventId | null {
  const stall = stallOf(state);
  if (state.day < stall.since + QUIET) return null;
  if (EVENTS.helperAsks.when!(state) && !stall.past.slice(0, 2).includes('helperAsks')) return 'helperAsks';
  if (dayRoll(state.day, 780) > CHANCE) return null;
  const list = (Object.keys(EVENTS) as EventId[]).filter(id => id !== 'helperAsks' && !stall.past.includes(id) && ((EVENTS[id] as StallEvent).when?.(state) ?? true));
  return list.length ? list[Math.floor(dayRoll(state.day, 781) * list.length)] : null;
}

function carryOut(state: SimState, { effects, stall }: Outcome): SimState {
  const next = effects ? applyEffects(state, effects) : state;
  return stall ? patchStall(next, stall(stallOf(next), next)) : next;
}

const remember = (state: SimState, id: string): SimState =>
  patchStall(state, { event: null, past: [id, ...stallOf(state).past].slice(0, REMEMBERED) });

export function eventNow(state: SimState): { id: EventId; event: StallEvent } | null {
  const { event, owned } = stallOf(state);
  if (!owned || event?.day !== state.day || !(event.id in EVENTS)) return null;
  const id = event.id as EventId;
  const found: StallEvent = EVENTS[id];
  return found.during?.(state) ?? true ? { id, event: found } : null;
}

/** Brings the day’s news to the stall once a day. Says what came of yesterday’s, when nobody answered it. */
export function stirUp(state: SimState): { state: SimState; lapsed: string | null } {
  const { event, owned, till } = stallOf(state);
  if (!owned || till.day === 0) return { state, lapsed: null };
  let next = state;
  let lapsed: string | null = null;
  if (event && event.day < state.day) {
    const outcome = (EVENTS[event.id as EventId] as StallEvent | undefined)?.lapse?.(state);
    if (outcome) next = carryOut(next, outcome);
    lapsed = outcome?.says ?? null;
    next = remember(next, event.id);
  }
  const { event: open, stirredOn } = stallOf(next);
  if (open || stirredOn >= state.day) return { state: next, lapsed };
  const id = rollFor(next);
  return { state: patchStall(next, { stirredOn: state.day, event: id && { id, day: state.day } }), lapsed };
}

/** Answers it. Returns null when he cannot. `stars` is how the rush went, where there was one. */
export function answer(state: SimState, choice: string, stars = 2): { state: SimState; says: string } | null {
  const now = eventNow(state);
  const chosen = now?.event.choices.find(({ id }) => id === choice);
  if (!now || !chosen || !(chosen.can?.(state) ?? true)) return null;
  const outcome = chosen.act(state, stars);
  return { state: remember(carryOut(state, outcome), now.id), says: outcome.says };
}

/** Who has come about it. A helper asks for himself. */
export const visitorLook = (state: SimState, event: StallEvent): CastId => event === EVENTS.helperAsks ? helperOf(stallOf(state))?.look ?? event.look : event.look;
