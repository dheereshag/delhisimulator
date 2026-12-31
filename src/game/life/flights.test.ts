import assert from 'node:assert/strict';
import test from 'node:test';
import { applySleep, createInitialState } from '../simulation.ts';
import { LANES, minutesOf, rowAt, scoreOf } from '../minigames/runway/course.ts';
import { calmOf, handfuls, POCKETS, staysBehind, trayFor } from '../minigames/tray/rules.ts';
import type { SimState } from '../types.ts';
import { cleared, comeHome, confiscate, deliver, dutyOn, forBunty, lagBehind, lagOf, landed, moneyLoss, reportLost, rested, strays, takePurse, taken, touchDown, wakesAt } from './flights/arrival.ts';
import { patchDating } from './dating/state.ts';
import { acceptTrip, billFor, buy, checksFor, companyTrip, EXTRAS, fareFor, forget, giveBack, look, move, refundOf, saleOn, tomorrowInstead, uncovered, type Wish } from './flights/fares.ts';
import { BAGS_SHUT, board, cabTime, delayOf, gateShuts, mayEnter, missed, newGate, through, turnedAway, WAKE } from './flights/hall.ts';
import { cellsOf, closeBags, decode, encode, excessFee, fits, forgotten, misplaced, packedByHabit, paddingOf, pileFor, place, pocket, spoils, weigh, without } from './flights/packing.ts';
import { nextPlane, PLANE_IDS, spot } from './flights/sky.ts';
import { begin, begun, flightsOf, goTo, note, once, patchFlights, ticketOf, unnote, type Placed } from './flights/state.ts';
import { lifeSchema } from './index.ts';
import { arrived, carries, caseLost, homeward, journeyOf, onTrip, stow, things, tripOf } from './journey.ts';
import { patchPapers } from './papers.ts';
import { COUNTRIES } from './papers/state.ts';

const start = (change: Partial<SimState> = {}): SimState => patchPapers({ ...createInitialState(), day: 8, balanceInr: 150_000, minuteOfDay: 1000, ...change },
  { stage: 'issued', visas: { japan: { status: 'granted', day: 1, until: 60, reason: '' } } });
const wish = (change: Partial<Wish> = {}): Wish => ({ country: 'japan', from: 20, days: 4, extras: [], points: false, seat: 'middle', ...change });
const ticketed = (change: Partial<Wish> = {}): SimState => buy(start(), wish(change));
const at = (state: SimState, day: number, minuteOfDay: number): SimState => ({ ...state, day, minuteOfDay });
const lying = (id: string, x: number, y: number, bag: Placed['bag'] = 'case', turn = 0): Placed => ({ id, bag, x, y, turn });
const flown = (state: SimState): SimState => board(through(through(through(through(through(at(state, 20, 300), 'home'), 'kerb'), 'desk'), 'border'), 'trays'));

test('what has begun on a plane does not begin twice, until the next plane', () => {
  const lunched = begin(flown(ticketed()), 'lunch');
  assert.ok(begun(lunched, 'lunch') && !begun(lunched, 'sleep'));
  assert.equal(begin(lunched, 'lunch'), lunched);
  assert.ok(!begun(goTo(lunched, 'cabin'), 'lunch'));
});

// --- Fares ---

test('a fare rises while he looks at it, and forgets him on a borrowed phone', () => {
  const calm = fareFor(start(), 'japan', 20).price;
  let state = start();
  for (let i = 0; i < 20; i++) state = look(state);
  const nervous = fareFor(state, 'japan', 20).price;
  assert.ok(nervous > calm * 1.1 && nervous < calm * 1.25);
  assert.equal(fareFor(forget(state), 'japan', 20).price, calm);
  assert.equal(fareFor({ ...state, day: 9 }, 'japan', 21).price, fareFor(start({ day: 9 }), 'japan', 21).price);
});

test('the app says so when the rent falls due while he is away, and is silent when it does not', () => {
  const rent = (rentDueDay: number): number => checksFor(start({ rentDueDay }), 'japan', 20, 4).filter(({ label }) => label === 'Rent').length;
  assert.equal(rent(21), 1);
  assert.equal(rent(23), 0);
  assert.equal(rent(31), 0);
});

test('the app says so when his own wedding falls into the journey, and only then', () => {
  const engaged = (day: number): SimState => patchDating(start(), { wedding: { who: 'noor', size: 'garden', day, paid: 0, jobs: {}, part: 0, score: 0 } });
  const warned = (day: number): boolean => checksFor(engaged(day), 'japan', 20, 4).some(({ label, good }) => label === 'Your own wedding' && !good);
  assert.deepEqual([19, 20, 23, 24].map(warned), [false, true, true, false]);
});

test('early is cheaper than late, and a sale is cheapest but charges for the suitcase', () => {
  const state = start({ day: 17 });
  assert.ok(saleOn(17));
  assert.ok(fareFor(start(), 'japan', 10).price > fareFor(start(), 'japan', 22).price);
  const sale = billFor(state, wish({ from: 30, extras: ['bag'] }));
  assert.equal(sale.extras, EXTRAS.bag.price);
  assert.equal(billFor(start(), wish({ extras: ['bag'] })).extras, 0);
  assert.ok(sale.total < fareFor(start({ day: 18 }), 'japan', 31).price);
});

test('every journey costs between ₹5,000 and ₹60,000, whatever the season', () => {
  for (const country of COUNTRIES) for (let day = 1; day <= 56; day++) {
    const { price } = fareFor(start({ day }), country, day + 8);
    assert.ok(price > 5000 && price < 60_000, `${country} on day ${day}: ${price}`);
  }
});

test('nobody buys what he cannot pay, and nobody has two tickets', () => {
  const poor = start({ balanceInr: 5000 });
  assert.equal(buy(poor, wish()), poor);
  const state = ticketed();
  assert.equal(buy(state, wish({ country: 'britain' })), state);
  assert.equal(tripOf(state)?.until, 23);
  assert.equal(state.balanceInr, 150_000 - billFor(start(), wish()).total);
});

test('a ticket given back is never worth more than it cost, and moving it keeps its length', () => {
  const state = ticketed();
  const back = giveBack(state);
  assert.equal(back.balanceInr, state.balanceInr + refundOf(ticketOf(state)!));
  assert.ok(back.balanceInr < 150_000);
  assert.equal(tripOf(back), null);
  const moved = move(state, 30);
  assert.deepEqual([ticketOf(moved)?.from, ticketOf(moved)?.until, tripOf(moved)?.from], [30, 33, 30]);
  const flexible = ticketed({ extras: ['flex'] });
  assert.equal(move(flexible, 30).balanceInr, flexible.balanceInr);
});

test('points pay half of a ticket at most', () => {
  const rich = patchFlights(start(), { points: 90_000 });
  const { fare, points } = billFor(rich, wish({ points: true }));
  assert.equal(points, Math.floor(fare.price / 2));
  assert.equal(flightsOf(buy(rich, wish({ points: true }))).points, 90_000 - points);
});

test('a company trip starts on a Wednesday, costs nothing, comes with leave, and is offered once', () => {
  const base = start({ day: 30 });
  const lead = { ...base, career: { ...base.career, rank: 2 } };
  assert.equal(companyTrip(base), null);
  const offer = companyTrip(lead)!;
  assert.equal(offer.from % 7, 3);
  const state = acceptTrip(lead);
  assert.equal(state.balanceInr, lead.balanceInr);
  assert.deepEqual(uncovered(state, offer.from, offer.days), []);
  assert.equal(companyTrip(giveBack(state)), null);
  assert.equal(giveBack(state).balanceInr, lead.balanceInr);
});

// --- Packing ---

test('a thing turned four times is itself again', () => {
  for (const id of pileFor('japan', 20)) {
    const area = cellsOf(id).length;
    for (const turn of [1, 2, 3]) assert.equal(cellsOf(id, turn).length, area, id);
  }
  assert.deepEqual(cellsOf('jeans', 1), [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 2 }].sort((a, b) => a.y - b.y || a.x - b.x));
});

test('nothing lies on anything else or sticks out of a bag', () => {
  const placed = place([], lying('shirts', 0, 0));
  assert.equal(fits(placed, lying('pickle', 2, 1)), false);
  assert.equal(fits(placed, lying('pickle', 3, 0)), true);
  assert.equal(fits(placed, lying('bat', 5, 5)), false);
  assert.equal(fits([], lying('bat', 0, 0, 'cabin')), false);
  assert.equal(fits(placed, lying('shirts', 1, 0)), true, 'he can push it along');
  assert.equal(fits([], lying('cooker', 0, 0, 'worn')), false);
});

test('not everything on the floor may come along', () => {
  const all = pileFor('japan', 20).map((id, i) => lying(id, i, 0));
  assert.ok(weigh(all, 'case') > 26, String(weigh(all, 'case')));
  assert.equal(excessFee(23.4), 0);
  assert.equal(excessFee(25.2), 1800);
});

test('pickle stands between shirts, or it travels all over them', () => {
  const upright = [lying('shirts', 0, 0), lying('pickle', 3, 0), lying('jeans', 5, 0)];
  assert.equal(paddingOf(upright, 'pickle'), 2);
  assert.deepEqual(spoils(upright), {});
  assert.deepEqual(spoils(upright, 5), { pickle: 'leaked' });
  assert.deepEqual(spoils([lying('pickle', 3, 0, 'case', 1), upright[0], upright[2]]), { pickle: 'leaked' });
  assert.deepEqual(spoils([lying('cooker', 0, 0), lying('sweets', 0, 3)]), { sweets: 'squashed' });
});

test('a power bank flies in the cabin and a sparkler does not fly', () => {
  const wrong = misplaced([lying('bank', 0, 0), lying('wash', 0, 0, 'cabin'), lying('sparklers', 0, 5), lying('shirts', 3, 0)]);
  assert.deepEqual(wrong.map(({ id }) => id), ['bank', 'wash', 'sparklers']);
  assert.deepEqual(forgotten([lying('papers', 0, 0, 'cabin')]), ['shirts', 'jeans', 'wash', 'bank']);
});

test('packing by habit is legal and forgets nothing that matters', () => {
  for (const extras of [[], ['bag']] as const) {
    const state = ticketed({ extras });
    const packed = packedByHabit(state);
    for (const one of packed) assert.ok(fits(packed, one), one.id);
    assert.deepEqual(misplaced(packed), []);
    assert.ok(weigh(packed, 'cabin') <= 7);
  }
});

test('what the game hands back as numbers is what was packed', () => {
  const placed = [lying('bat', 0, 5), lying('papers', 3, 2, 'cabin', 3), lying('jeans', 0, 0, 'worn')];
  assert.deepEqual(decode({ ...encode(placed), form: 3 }), placed);
});

// --- The hall ---

test('the phone rings in time for the plane, on whichever side of midnight he lies down', () => {
  const state = ticketed();
  assert.equal(applySleep(at(state, 19, 1320)).minuteOfDay, WAKE);
  assert.equal(applySleep(at(state, 20, 30)).minuteOfDay, WAKE);
  assert.equal(applySleep(at(state, 18, 1320)).minuteOfDay, 420);
  assert.equal(applySleep(at(state, 19, 1320)).phase, 'alarm');
});

test('he can miss it at the counter for bags, at the gate and in bed', () => {
  const state = ticketed();
  assert.equal(cabTime(at(state, 20, 200)), true);
  assert.equal(missed(at(state, 20, 200)), false);
  assert.equal(missed(at(through(state, 'home'), 20, 345)), true);
  assert.equal(missed(at(state, 20, 500)), true);
  assert.equal(missed(at(state, 21, 10)), true);
  const next = tomorrowInstead(at(state, 20, 500), 4500);
  assert.deepEqual([tripOf(next)?.from, tripOf(next)?.until], [21, 23]);
  assert.equal(missed(next), false);
});

test('the first journey has a new gate and no delay', () => {
  const state = ticketed();
  assert.equal(delayOf(state), 0);
  assert.ok(newGate(state)! >= 24);
  const later = patchFlights(state, { flown: 4 });
  const delays = Array.from({ length: 200 }, (_, day) => delayOf(later, day + 1));
  assert.ok(delays.some(Boolean) && delays.filter(Boolean).length < 120);
  assert.ok(gateShuts(later) >= gateShuts(state));
});

test('without a visa he gets as far as the counter', () => {
  assert.equal(turnedAway(ticketed()), null);
  assert.equal(turnedAway(buy(start(), wish({ country: 'britain' }))), 'visa');
  assert.equal(turnedAway(patchPapers(ticketed(), { stage: 'none' })), 'passport');
});

test('steps come in order, and the door closes only at the gate', () => {
  const state = ticketed();
  assert.equal(through(state, 'desk'), state);
  assert.equal(board(state), state);
  const away = flown(state);
  assert.equal(onTrip(away), true);
  assert.equal(flightsOf(away).step, 'cabin');
});

// --- Over there and back ---

test('bags travel with their mistakes, and a lost one is empty-handed', () => {
  const packed = [lying('shirts', 0, 0), lying('pickle', 6, 2), lying('cooker', 0, 2), lying('papers', 0, 0, 'cabin')];
  const state = flown(closeBags(ticketed(), packed));
  assert.equal(things(state).find(({ id }) => id === 'pickle')?.spoilt, true);
  assert.deepEqual(forBunty(state).map(({ id }) => id), ['cooker']);
  const lost = reportLost(state);
  assert.ok(caseLost(lost) && lost.balanceInr > state.balanceInr);
  assert.equal(reportLost(lost), lost);
  assert.deepEqual(forBunty(lost), []);
  assert.equal(carries(deliver(state), 'cooker'), false);
});

test('the table at customs keeps what that country does not want, and no more', () => {
  const state = closeBags(ticketed(), [lying('sweets', 0, 0), lying('pickle', 4, 0), lying('shirts', 6, 0)]);
  assert.deepEqual(taken(state, 'japan').map(({ id }) => id), ['sweets']);
  assert.deepEqual(things(confiscate(state, 'japan')).map(({ id }) => id), ['pickle', 'shirts']);
});

test('the suitcase never strays on the first journey, and more often when it was handed over late', () => {
  const lost = (flown: number, hurried: boolean): number => Array.from({ length: 80 }, (_, day) =>
    strays(patchFlights(buy(start({ day: day + 1 }), wish({ from: day + 9 })), { flown, hurried }))).filter(Boolean).length;
  assert.equal(lost(1, true), 0);
  assert.ok(lost(6, false) > 0 && lost(6, false) < 16);
  assert.ok(lost(6, true) > 2 * lost(6, false));
});

test('jet lag shifts two nights and is gone on the third', () => {
  const state = lagBehind(at(ticketed(), 20, 900), 3.5);
  assert.ok(wakesAt(state) < 420);
  assert.ok(Math.abs(lagOf(at(state, 21, 0))) < Math.abs(lagOf(state)));
  assert.equal(lagOf(at(state, 23, 0)), 0);
  const slept = applySleep({ ...at(state, 20, 1380), minuteOfDay: 1380 });
  assert.equal(slept.phase, 'exploring');
  assert.ok(slept.minuteOfDay < 420);
  assert.equal(applySleep(slept).minuteOfDay, 420);
});

test('money abroad costs a little, and duty begins where a normal suitcase ends', () => {
  assert.equal(moneyLoss(ticketed()), 1);
  assert.equal(moneyLoss(takePurse(ticketed(), 'booth')), 1.06);
  const state = stow(ticketed(), { id: 'watch', name: 'Watch', kg: 0.2, worth: 25_000 });
  assert.equal(dutyOn(state), 3500);
  assert.equal(dutyOn(cleared(state)), 0);
  assert.equal(things(cleared(state)).length, things(state).length);
  assert.equal(dutyOn(ticketed()), 0);
});

test('coming home closes the ticket, keeps the presents and pays points', () => {
  const back = homeward(arrived(flown(ticketed())));
  const home = comeHome(stow({ ...back, day: 23 }, { id: 'fan', name: 'Paper fan', kg: 0.1, gift: 'neha' }));
  assert.equal(ticketOf(home), null);
  assert.equal(tripOf(home), null);
  assert.ok(flightsOf(home).points > 0);
  assert.deepEqual(journeyOf(home).brought.map(({ id }) => id), ['fan']);
});

// --- The fence ---

test('every plane can be seen by somebody who comes often enough', () => {
  const seen = new Set<string>();
  for (let day = 1; day <= 14; day++) for (let hour = 0; hour < 24; hour++) for (let turn = 0; turn < 4; turn++) seen.add(nextPlane(day, hour * 60, turn));
  assert.deepEqual([...seen].sort(), [...PLANE_IDS].sort());
  assert.equal(nextPlane(3, 600, 1) === 'cargo' || nextPlane(3, 600, 1) === 'old', false);
  const once = spot(start(), 'lite');
  assert.equal(spot(once, 'lite'), once);
});

test('a save from before there were flights still loads', () => {
  const { flights: _, ...older } = createInitialState().life;
  assert.equal(lifeSchema.parse(older).flights.ticket, null);
});

test('whoever sleeps on the plane is less tired by the clock', () => {
  const awake = lagOf(landed(touchDown(flown(ticketed()))));
  const slept = lagOf(landed(touchDown(rested(flown(ticketed())))));
  assert.ok(Math.abs(slept) > 0 && Math.abs(slept) < Math.abs(awake));
  assert.ok(!flightsOf(landed(touchDown(rested(flown(ticketed()))))).once.includes('rested:'));
});

test('a long flight wears him out and does not make him ill', () => {
  const before = { ...flown(ticketed()), health: 40 };
  const after = touchDown(before);
  assert.ok(after.health >= 32);
  assert.ok(after.day * 1440 + after.minuteOfDay > before.day * 1440 + before.minuteOfDay);
});

// --- On the way there ---

test('every row of a run leaves him a lane, on every day', () => {
  for (const skin of ['road', 'hall'] as const) for (let day = 1; day <= 30; day++) for (let n = 0; n < 60; n++) {
    const taken = new Set(rowAt(skin, n, day).map(({ lane }) => lane));
    assert.ok(taken.size < LANES, `${skin} day ${day} row ${n}`);
  }
});

test('a clean run is worth everything, and a bad one still arrives', () => {
  assert.equal(scoreOf('road', { seconds: 28, hits: 0, jolts: 0 }), 100);
  assert.equal(scoreOf('hall', { seconds: 90, hits: 12, jolts: 9 }), 0);
  assert.ok(minutesOf('hall', { seconds: 60, hits: 8 }) < 25);
});

test('pockets come out in another order each day, and only the bin keeps anything', () => {
  assert.notDeepEqual(handfuls([], 1), handfuls([], 2));
  assert.equal(new Set(handfuls(['camera'], 3)).size, POCKETS.length + 1);
  assert.deepEqual(staysBehind(['camera', 'pickle']), ['pickle']);
  assert.equal(trayFor('phone'), 'battery');
  assert.equal(calmOf({ wrong: 0, falls: 0, missed: 0, late: false }), 100);
});

// --- When something goes wrong ---

const packed = (state: SimState): SimState => closeBags(state, packedByHabit(state));
const chocolate = { id: 'chocolate', name: 'Gold box of chocolates', kg: 0.6, in: 'cabin', gift: 'host' } as const;

test('tomorrow’s plane takes the same bags along, with whatever he has bought meanwhile', () => {
  const state = stow(packed(at(ticketed(), 20, 390)), chocolate);
  const next = tomorrowInstead(state, 0);
  assert.deepEqual([tripOf(next)?.from, ticketOf(next)?.missed], [21, 1]);
  assert.deepEqual(things(next), things(state));
  assert.ok(carries(move(state, 30), 'chocolate'));
});

test('opening the bags again loses nothing that did not come out of his room', () => {
  const state = without(stow(packed(ticketed()), chocolate), ['wash']);
  assert.equal(carries(state, 'wash'), false);
  assert.ok(carries(state, 'chocolate') && carries(state, 'shirts'));
});

test('what comes out of the suitcase goes into his pocket once', () => {
  const list = pocket([lying('papers', 0, 0), lying('shirts', 3, 0)], 'papers');
  assert.deepEqual(list.map(({ id, bag }) => [id, bag]), [['shirts', 'case'], ['papers', 'worn']]);
});

test('the counter shuts for suitcases, and only the gate for people without one', () => {
  const light = { ...ticketed(), day: 20, minuteOfDay: BAGS_SHUT };
  assert.equal(missed(light), true);
  assert.equal(mayEnter(light), false);
  const sale = patchFlights(light, { ticket: { ...ticketOf(light)!, extras: [] } });
  assert.equal(missed(sale), false);
  assert.equal(mayEnter(sale), true);
});

test('whoever does not go for the office is back on its list, and cannot choose another day', () => {
  const base = start({ day: 30 });
  const sent = acceptTrip({ ...base, career: { ...base.career, rank: 2 } });
  const { from, until } = ticketOf(sent)!;
  assert.equal(move(sent, from + 3), sent);
  assert.equal(uncovered(giveBack(sent), from, until - from + 1).length, 3);
  const late = tomorrowInstead({ ...sent, day: from }, 0);
  assert.equal(uncovered(late, from, until - from + 1).length, 0);
  assert.equal(uncovered(giveBack(late), from, until - from + 1).length, 3);
});

test('a rough road opens a jar that a smooth one would have left alone', () => {
  const list = [lying('shirts', 0, 0), lying('pickle', 3, 0), lying('jeans', 5, 0)];
  const jar = (jolts: number) => things(closeBags(patchFlights(ticketed(), { jolts }), list)).find(({ id }) => id === 'pickle')?.spoilt;
  assert.deepEqual([jar(0), jar(4)], [false, true]);
});

test('what is crossed out leaves the other notes alone', () => {
  const state = unnote(note(note(start(), 'rode:'), 'eve:20'), 'rode:');
  assert.deepEqual([once(state, 'rode:'), once(state, 'eve:20')], [false, true]);
});
