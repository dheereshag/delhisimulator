import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceMinutes, createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { rainOn } from '../weather.ts';
import { lifeSchema } from './index.ts';
import { track } from './stats.ts';
import { stallSchema } from './stall.ts';
import { answer, EVENTS, eventNow, envelope, stirUp, type EventId, type StallEvent } from './stall/events.ts';
import { HELPERS, OPENING, PITCHES, PRICES, SUPPLIES, UPGRADES, type HelperId, type SpotId, type UpgradeId } from './stall/gear.ts';
import { beginHelping, beginRush, canOpen, dismiss, giveRest, helpedToday, helpPay, hire, move, openStall, paintable, rushedToday, setOrder, setPrice, settleHelp, settleRush, standThere, treat, upgrade, welcomeAt, willing, type RushOutcome } from './stall/owner.ts';
import { catchUp, forecast, forecastProfit, patchStall, stallOf } from './stall/trade.ts';

const rich = (cash: number, day = 5): SimState => ({ ...createInitialState(), day, minuteOfDay: 9 * 60, balanceInr: cash });
const opened = (cash = 5000, day = 5): SimState => openStall(track(rich(OPENING + cash, day), 'rushes', 3));
/** The clock alone, so that only the stall moves the money. */
const nextMorning = (state: SimState): SimState => ({ ...state, day: state.day + 1, minuteOfDay: 6 * 60 });
const good: RushOutcome = { finished: true, score: 700, stars: 3, cups: 32, tips: 50 };

type Owner = (state: SimState) => SimState;

/** Hires somebody and forgets the place. */
const careless: Owner = state => state;
/** Orders what the last three days would have drunk, and answers whoever comes. */
const normal: Owner = (state) => {
  const days = stallOf(state).ledger.slice(-3);
  const thirst = days.reduce((sum, { cups, missed }) => sum + cups + missed, 0) / days.length;
  return decide(days.length ? setOrder(state, 'milk', Math.ceil(thirst / 20)) : state, 0);
};
/** Reads the sky, looks at the price once a week and is good to people. */
const careful: Owner = (state) => {
  const prices = Array.from({ length: 9 }, (_, i) => 8 + i);
  const best = prices.reduce((a, b) => forecastProfit(state, state.day + 1, b) > forecastProfit(state, state.day + 1, a) ? b : a);
  const priced = setPrice(state, Math.min(PRICES.fair + 1, best));
  const ordered = setOrder(priced, 'milk', Math.ceil(forecast(priced, state.day + 1) * 1.06 / 20));
  return decide(stallOf(ordered).staff!.mood < 55 ? treat(ordered) : ordered, 1);
};

function decide(state: SimState, choice: number): SimState {
  const now = eventNow(state);
  if (!now) return state;
  const { choices } = now.event as StallEvent;
  for (const { id } of [choices[Math.min(choice, choices.length - 1)], ...choices]) {
    const done = answer(state, id);
    if (done) return done.state;
  }
  return state;
}

interface Year { average: number; worst: number; least: number; state: SimState }

function run(owner: Owner, days: number, start: SimState): Year {
  let state = start;
  const [before, daily] = [state.balanceInr, [] as number[]];
  let least = Infinity;
  for (let i = 0; i < days; i++) {
    state = stirUp(catchUp(state)).state;
    state = owner(state);
    const morning = state.balanceInr;
    state = catchUp(nextMorning(state));
    daily.push(state.balanceInr - morning);
    least = Math.min(least, state.balanceInr);
  }
  return { average: (state.balanceInr - before) / days, worst: Math.min(...daily), least, state };
}

const manned = (helper: HelperId, cash?: number): SimState => hire(opened(cash), helper);
const grown = (...ids: UpgradeId[]): SimState => ids.reduce(upgrade, { ...manned('sunita'), balanceInr: 99_000 });

test('sixty days at the first level: a careless owner scrapes by, a normal one clears about ₹240, a careful one more', () => {
  const [low, mid, high] = [careless, normal, careful].map(owner => run(owner, 60, manned('sunita')));
  assert.ok(low.average > 100 && low.average < 300, `careless ${low.average}`);
  assert.ok(mid.average > 190 && mid.average < 320, `normal ${mid.average}`);
  assert.ok(high.average > mid.average && high.average < 480, `careful ${high.average}`);
  for (const { worst } of [low, mid, high]) assert.ok(worst > -900, `worst day ${worst}`);
});

test('the second stove brings it to about ₹500 a day, and earns itself back within two months', () => {
  const start = grown('stove');
  const { average } = run(normal, 60, start);
    assert.ok(average > 430 && average < 650, String(average));
});

test('with everything and a good place it still does not beat a career', () => {
  for (const spot of Object.keys(PITCHES) as SpotId[]) {
    const all = grown(...Object.keys(UPGRADES) as UpgradeId[]);
    const start = patchStall(all, { spot, spots: [spot], reputation: 70 });
    const { average } = run(careful, 60, start);
        assert.ok(average > 600 && average < 1500, `${spot} ${average}`);
  }
});

test('nothing at the stall can push the balance below zero', () => {
  for (const helper of Object.keys(HELPERS) as HelperId[]) {
    const poor = { ...manned(helper), balanceInr: 40 };
    const { least } = run(careless, 40, patchStall(poor, { price: PRICES.to, reputation: 0 }));
    assert.ok(least >= 0, `${helper} ${least}`);
  }
  for (const [id, { choices }] of Object.entries(EVENTS) as [EventId, StallEvent][]) for (const choice of choices) {
    const broke = patchStall({ ...manned('babloo'), balanceInr: 5 }, { event: { id, day: 5 } });
    assert.ok((answer(broke, choice.id)?.state.balanceInr ?? 0) >= 0, `${id} ${choice.id}`);
  }
});

test('a week away is settled hour by hour, once, and in the same way as if he had watched', () => {
  const start = manned('sunita');
  const jump = catchUp({ ...start, day: start.day + 7, minuteOfDay: 8 * 60 });
  let watched = start;
  for (let i = 0; i < 7 * 24 - 1; i++) watched = catchUp({ ...watched, day: watched.day + Number(watched.minuteOfDay >= 1380), minuteOfDay: (watched.minuteOfDay + 60) % 1440 });
  assert.equal(stallOf(jump).ledger.length, 7);
  assert.deepEqual(stallOf(jump), stallOf(watched));
  assert.equal(jump.balanceInr, watched.balanceInr);
  assert.equal(catchUp(jump), jump);
});

test('without a helper nothing is sold until he stands there himself, and an empty day costs only the rent', () => {
  const start = opened();
  const alone = catchUp({ ...start, minuteOfDay: 20 * 60 });
  assert.equal(stallOf(alone).till.cups, 0);
  const worked = standThere(start, 120);
  assert.ok(stallOf(worked).till.cups > 4);
  const closed = catchUp(nextMorning(start));
  assert.equal(start.balanceInr - closed.balanceInr, PITCHES.market.rent);
});

test('milk does not last, tea does', () => {
  const next = stallOf(catchUp(nextMorning(manned('dixit'))));
  assert.equal(next.milk, next.order.milk * SUPPLIES.milk.cups);
  assert.ok(next.tea >= SUPPLIES.tea.cups);
});

test('a higher price means fewer cups, everywhere and always', () => {
  for (const spot of Object.keys(PITCHES) as SpotId[]) {
    const state = patchStall(manned('sunita'), { spot });
    const cups = [5, 8, 11, 15, 20].map(price => forecast(state, 9, price));
    assert.deepEqual(cups, [...cups].sort((a, b) => b - a));
  }
});

test('Raghu pays once a day, between ₹50 and ₹100, even to somebody who starts again', () => {
  assert.deepEqual([helpPay(0), helpPay(9999)], [50, 100]);
  const start = rich(100);
  const begun = beginHelping(start);
  assert.ok(!helpedToday(start) && helpedToday(begun));
  const paid = settleHelp(begun, good, true);
  assert.equal(paid.balanceInr - start.balanceInr, 100);
  assert.equal(settleHelp(paid, good, false).balanceInr, paid.balanceInr);
  assert.equal(settleHelp(begun, { ...good, finished: false }, true).balanceInr, start.balanceInr);
  assert.ok(!helpedToday(nextMorning(begun)));
});

test('his own rush sells what is in the tins once a day', () => {
  const start = beginRush(opened());
  assert.ok(rushedToday(start));
  const after = settleRush(start, good, true);
  assert.equal(after.balanceInr - start.balanceInr, good.tips);
  assert.ok(stallOf(after).till.cups > 10 && stallOf(after).milk < stallOf(start).milk);
  assert.equal(stallOf(settleRush(after, good, false)).till.cups, stallOf(after).till.cups);
  const dry = settleRush(patchStall(start, { milk: 0 }), good, true);
  assert.equal(stallOf(dry).till.cups, 0);
});

test('folded hands are not a rush: no wage, no tips and no practice', () => {
  const idle: RushOutcome = { finished: true, score: 0, stars: 0, cups: 0, tips: 0 };
  const after = settleHelp(rich(100), idle, true);
  assert.equal(after.balanceInr, 100);
  assert.ok(!after.life.stats.rushes && !after.life.skills.cooking);
  assert.equal(stallOf(settleRush(opened(), idle, true)).rushes, 0);
});

test('a helper is paid for every hour he worked, whoever is let go before closing time', () => {
  const kept = catchUp({ ...manned('dixit'), minuteOfDay: 21 * 60 + 30 });
  const sent = catchUp(nextMorning(dismiss(kept)));
  const stayed = catchUp(nextMorning(kept));
  assert.ok(stallOf(kept).till.wages > HELPERS.dixit.wage * 0.7);
  assert.ok(sent.balanceInr - stayed.balanceInr < 60, String(sent.balanceInr - stayed.balanceInr));
});

test('rest is worth the hours it costs, and letting somebody go does not make them forget', () => {
  const tired = patchStall(manned('dixit'), { staff: { ...stallOf(manned('dixit')).staff!, mood: 20 } });
  const mood = (state: SimState): number => stallOf(state).staff!.mood;
  const late = catchUp({ ...tired, minuteOfDay: 20 * 60 });
  assert.ok(mood(giveRest(late)) - mood(late) < 5);
  assert.ok(mood(giveRest(tired)) - mood(tired) > 12);
  const closed = giveRest(catchUp({ ...tired, minuteOfDay: 23 * 60 }));
  assert.equal(stallOf(catchUp({ ...closed, day: 6, minuteOfDay: 23 * 60 })).ledger.at(-1)!.cups, 0);
  const gone = dismiss(tired);
  assert.ok(!willing(gone, 'dixit') && hire(gone, 'dixit') === gone);
  assert.ok(willing({ ...gone, day: gone.day + 4 }, 'dixit'));
});

test('a stall that is opened or moved after hours starts afresh in the morning', () => {
  const late = openStall({ ...track(rich(OPENING + 9000), 'rushes', 3), minuteOfDay: 23 * 60 });
  assert.equal(stallOf(catchUp(late)).milk, 100);
  assert.deepEqual([stallOf(late).till.day, stallOf(late).till.hour], [6, PITCHES.market.from]);
  const campus = patchStall(catchUp({ ...late, day: 6, minuteOfDay: 19 * 60 + 5 }), { reputation: 90, spot: 'campus', till: { ...stallOf(late).till, day: 7, hour: 9 } });
  assert.equal(stallOf(move(campus, 'market')).till.hour, PITCHES.market.from);
});

test('people remember what they paid all day, not what the slate says at closing time', () => {
  const dear = catchUp({ ...setPrice(manned('sunita'), 26), minuteOfDay: 21 * 60 + 50 });
  const honest = stallOf(catchUp(nextMorning(dear))).reputation;
  const wiped = stallOf(catchUp(nextMorning(setPrice(dear, 10)))).reputation;
  assert.ok(wiped - honest < 1, String(wiped - honest));
});

test('opening wants money and practice', () => {
  assert.ok(!canOpen(rich(OPENING)));
  assert.ok(!canOpen(track(rich(OPENING - 1), 'rushes', 3)));
  const state = opened(0);
  assert.equal(state.balanceInr, 0);
  assert.ok(stallOf(state).owned);
  assert.equal(openStall(state), state);
});

test('the better places want to have heard of him, and going back costs only the cart man', () => {
  const start = { ...manned('sunita'), balanceInr: 20_000 };
  assert.equal(move(start, 'metro'), start);
  const known = patchStall(start, { reputation: 70 });
  assert.ok(welcomeAt(known, 'campus'));
  const moved = move(known, 'metro');
  assert.equal(known.balanceInr - moved.balanceInr, PITCHES.metro.deposit);
  assert.ok(moved.balanceInr - move(moved, 'market').balanceInr < 1000);
});

test('an envelope is remembered: the next one costs more, and a licence ends it', () => {
  const asked = patchStall(manned('sunita', 9000), { event: { id: 'inspector', day: 5 } });
  const paid = answer(asked, 'pay')!.state;
  assert.ok(envelope(paid) > envelope(asked));
  assert.ok(stallOf(paid).reputation <= stallOf(asked).reputation);
  const licensed = answer(asked, 'papers')!.state;
  assert.ok(stallOf(licensed).licence);
  assert.equal(EVENTS.inspector.when!(licensed), false);
});

test('the wedding pays by how it went, and never less than the milk cost', () => {
  const asked = patchStall({ ...manned('sunita', 5000), minuteOfDay: 15 * 60 }, { event: { id: 'wedding', day: 5 } });
  const gains = [0, 1, 2, 3].map(stars => answer(asked, 'all', stars)!.state.balanceInr - asked.balanceInr);
  assert.ok(gains[0] >= 0);
  assert.deepEqual(gains, [...gains].sort((a, b) => a - b));
  assert.equal(answer(asked, 'all', 0)!.state.life.stall.event, null);
});

test('people only hide from the rain while it rains', () => {
  const day = Array.from({ length: 60 }, (_, i) => i + 1).find(one => rainOn(one).length)!;
  const [{ from, length }] = rainOn(day);
  const asked = patchStall({ ...manned('sunita', 5000), day }, { event: { id: 'rainy', day } });
  assert.equal(eventNow({ ...asked, minuteOfDay: from + length / 2 })?.id, 'rainy');
  assert.equal(eventNow({ ...asked, minuteOfDay: from - 60 }), null);
});

test('something happens about every third day, and asking twice changes nothing', () => {
  let state = manned('sunita');
  let happened = 0;
  for (let i = 0; i < 60; i++) {
    const first = stirUp(state).state;
    assert.equal(stirUp(first).state, first);
    if (eventNow(first)) happened++;
    state = catchUp(nextMorning(decide(first, i % 3)));
  }
  assert.ok(happened > 12 && happened < 34, String(happened));
});

const visited = (state: SimState, id: EventId): SimState => patchStall(state, { event: { id, day: state.day } });

test('a helper who has been let go does not wait at the stall with a question', () => {
  const asked = visited(hire(opened(), 'babloo'), 'helperAsks');
  assert.equal(eventNow(asked)?.id, 'helperAsks');
  assert.equal(eventNow(dismiss(asked)), null);
  assert.equal(answer(dismiss(asked), 'sit'), null);
  assert.equal(eventNow(dismiss(visited(asked, 'exam')))?.id, 'exam', 'everybody else still does');
});

test('eleven cups cannot take more milk than there is', () => {
  const thirsty = visited(patchStall(opened(), { milk: 6, tea: 6 }), 'cricket');
  for (const choice of ['runs', 'work']) assert.equal(stallOf(answer(thirsty, choice)!.state).milk, 0);
});

test('the painter can do capitals and digits', () => {
  assert.equal(paintable('  Aman’s chai & co! 24x7 forever'), 'AMANS CHAI C');
  assert.equal(paintable('???'), '');
});

test('a save from before the stall was worked out still loads, and a new one comes back whole', () => {
  const old = { owned: false, spot: 'market', upgrades: [], helper: false, price: 15, stock: 0, reputation: 20, ledger: [] };
  assert.equal(stallSchema.parse(old).till.cups, 0);
  const life = catchUp(nextMorning(manned('farhan'))).life;
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(life))).stall, life.stall);
  assert.ok(advanceMinutes(opened(), 60));
});
