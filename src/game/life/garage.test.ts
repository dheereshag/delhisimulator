import assert from 'node:assert/strict';
import test from 'node:test';
import { PLACES } from '../places.ts';
import { parkedNeatly } from '../riding.ts';
import { createInitialState } from '../simulation.ts';
import { roadsUnder } from '../surface.ts';
import type { SimState } from '../types.ts';
import {
  buy, certify, charge, currentOwned, dealerOffer, endTrial, fallBack, garageOf, garageSchema, giveAway, insure, lend, maySpare, missingPaper, needsCertificate, patchGarage,
  OLD_SCOOTER, ownedBy, patchOwned, repair, returned, robbed, sell, service, startTrial, stash, switchTo, tankOf, usable, weeklyCost, wheelsOf, worthOf,
} from './garage.ts';
import { MODEL_IDS, modelOf, type ModelId } from './garage/catalogue.ts';
import { ailing, FAULTS, faultOf, type FaultId } from './garage/faults.ts';
import { plugIn } from './garage/roadside.ts';
import { answer, beginClosing, call, openHaggle, point, priceOf, shares, SIPS, type Haggle } from './garage/haggle.ts';
import { onRoad, printedLines, salesSheet, split, total, TRICKS } from './garage/sheet.ts';
import { passengerOn, tripOf } from './garage/lifts.ts';
import { kerbBeside } from './garage/kerb.ts';
import { foundCut, LOOK_IDS, lookAt, lotStock, usedSheet } from './garage/used.ts';
import { beat, isYardDay, nextYardDay, openSale, raise, stillIn, yardLots } from './garage/yard.ts';
import { deferInstalment, handOver, sellSeized, settleLoans } from './loans.ts';

const HERE = { x: 100, y: 200 };
const rich: SimState = { ...createInitialState(), phase: 'exploring', day: 22, balanceInr: 400000, salarySlips: [9000, 9000, 9000], petrolL: 3, wear: 20 };
const bought = (model: ModelId, state = rich): SimState => buy(state, { model, paint: 0, price: onRoad(model), weeks: null });
const line = (id: ModelId, name: string): number => printedLines(id).find(one => one.id === name)?.amount ?? 0;

test('the price of a scooter and of an exotic car add up the way the tax office adds', () => {
  const known: Partial<Record<ModelId, number>> = { button: 11045, milkman: 10790, duffel: 13184, mosquito: 19756, colonel: 32873, foothill: 51190, hush: 7560, lunchbox: 15345,
    kettle: 20950, monsoon: 30175, sparrow: 135156, banker: 187389, tiptoe: 244744, hum: 235150, diplomat: 459290, chairman: 527380, envoy: 707360, salon: 627660, comet: 2724000 };
  for (const [id, price] of Object.entries(known) as [ModelId, number][]) assert.ok(Math.abs(onRoad(id) - price) <= price * 0.001, `${id}: ${onRoad(id)} for ${price}`);
});

test('electric ones pay five percent GST and no road tax, except the ones only a chairman buys', () => {
  assert.equal(line('kettle', 'gst'), 950);
  assert.equal(line('kettle', 'road'), 0);
  assert.match(printedLines('kettle').find(({ id }) => id === 'road')!.note!, /nil until 31 March 2030/);
  assert.ok(line('salon', 'road') > 50000);
  assert.ok(line('foothill', 'gst') / 32500 > line('colonel', 'gst') / 24500 * 2);
});

test('the bar at the foot of the page is the whole price', () => {
  for (const id of MODEL_IDS) {
    const lines = salesSheet(id, 0.4, 3);
    assert.equal(Object.values(split(lines)).reduce((sum, part) => sum + part, 0), total(lines));
    assert.equal(new Set(lines.map(one => one.id)).size, lines.length);
  }
  assert.ok(TRICKS.some(({ electric }) => electric) && !salesSheet('sparrow', 0.9, 6).some(({ id }) => id === 'cess'));
});

const reading = (): Haggle => openHaggle(salesSheet('sparrow', 0, 3), 5000, 'Good morning.');
const judge = (h: Haggle): Haggle => h.lines.reduce((next, _, i) => call(point({ ...next, cursor: 0 }, i), next.lines[i].truth), h);

test('calling every line by its name brings the price down to the honest one', () => {
  const start = reading();
  const read = judge(start);
  assert.equal(read.tea, SIPS);
  assert.ok(priceOf(read) < priceOf(start));
  assert.equal(split(read.lines).air, 0);
  assert.ok(Math.abs(priceOf(read) - onRoad('sparrow')) < onRoad('sparrow') * 0.05);
});

test('wrong calls empty the glass, and an empty glass halves the discount', () => {
  let h = reading();
  for (let i = 0; i < 6; i++) h = call(h, 'air');
  assert.equal(h.tea, 0);
  assert.equal(priceOf(h), priceOf(reading()));
  assert.equal(beginClosing(h, 0).room, 2500);
});

test('the pencil goes on by itself, and naming everything at the first try is worth money', () => {
  const start = reading();
  const once = call(start, start.lines[0].truth);
  assert.equal(once.cursor, 1);
  assert.equal(call(once, once.lines[1].truth === 'air' ? 'fixed' : 'air').cursor, 1);
  assert.ok(beginClosing(judge(start), 0).room > start.room);
  const careless = judge(call(start, 'air'));
  assert.equal(beginClosing(careless, 0).room, start.room);
});

test('the bar at the foot tells nothing that he has not found out', () => {
  const start = reading();
  assert.equal(shares(start).unread, priceOf(start));
  assert.equal(shares(start).air, 0);
  const closing = beginClosing(start, 0);
  assert.equal(shares(closing).unread, 0);
  assert.ok(shares(closing).air > 0);
});

test('reading his hands is worth more than pushing blindly, and greed at the floor costs money', () => {
  const closing = beginClosing(reading(), 0);
  assert.equal(closing.tell, 'calculator');
  assert.ok(answer(closing, 'push', 0).off > answer(closing, 'wait', 0).off * 3);
  const manager = beginClosing(reading(), 0.9);
  assert.ok(answer(manager, 'wait', 0).off > answer(manager, 'push', 0).off * 3);
  const floor = { ...closing, tell: 'silence', off: 4000, room: 100 } as const;
  assert.ok(answer(floor, 'push', 0).off < 4000);
  assert.equal(answer(floor, 'walk', 0).done, 'gone');
  assert.equal(answer(closing, 'walk', 0).done, 'final');
  assert.ok(answer(closing, 'walk', 0).off < 5000);
});

test('a purchase keeps its key, its papers and its own tank', () => {
  const state = bought('kettle');
  assert.equal(state.balanceInr, 400000 - onRoad('kettle'));
  assert.equal(ownedBy(state, 'bike:1')!.model, 'kettle');
  const riding = switchTo(state, 'bike:1', HERE);
  assert.equal(wheelsOf(riding).id, 'kettle');
  assert.ok(riding.petrolL < tankOf(riding));
  assert.deepEqual([ownedBy(riding, OLD_SCOOTER)!.fuel, ownedBy(riding, OLD_SCOOTER)!.wear, ownedBy(riding, OLD_SCOOTER)!.at], [3, 20, HERE]);
  const back = switchTo({ ...riding, petrolL: 1 }, OLD_SCOOTER, HERE);
  assert.deepEqual([back.petrolL, back.wear, ownedBy(back, 'bike:1')!.fuel], [3, 20, 1]);
  assert.equal(buy({ ...rich, balanceInr: 10 }, { model: 'kettle', paint: 0, price: 20000, weeks: null }).life.garage.owned.length, 1);
});

test('whoever leaves his only scooter in exchange goes home on the new one', () => {
  const state = buy(rich, { model: 'button', paint: 0, price: 11045, weeks: null, exchange: { key: OLD_SCOOTER, value: 1000 } });
  assert.equal(state.life.garage.current, 'bike:1');
  assert.equal(state.balanceInr, 400000 - 10045);
  assert.equal(state.petrolL, ownedBy(state, 'bike:1')!.fuel);
});

test('a service paid for during a test drive goes to his own', () => {
  const home = endTrial(service(startTrial(rich, 'comet', 0, HERE), OLD_SCOOTER));
  assert.equal(home.wear, 0);
});

test('nobody is asked for insurance on something that cannot be insured', () => {
  const later = { ...bought('hush'), day: rich.day + 100 };
  assert.equal(missingPaper(later, ownedBy(later, 'bike:1')!), null);
  const kettle = { ...bought('kettle'), day: rich.day + 100 };
  assert.equal(missingPaper(kettle, ownedBy(kettle, 'bike:1')!), 'insurance');
});

test('his mother comes on Sundays, and nobody tells the same story twice in a row', () => {
  assert.equal(passengerOn(14).who, 'mother');
  for (let day = 0; day < 7; day++) {
    const passenger = passengerOn(day);
    for (let taken = 0; taken < 9; taken++) {
      assert.notEqual(tripOf(passenger, taken), tripOf(passenger, taken + 1));
      if (taken) assert.notEqual(tripOf(passenger, taken), passenger.trips[0]);
    }
  }
});

test('a test drive leaves nothing behind but the wish', () => {
  const out = startTrial(rich, 'comet', 1, HERE);
  assert.equal(tankOf(out), modelOf('comet').tank);
  const home = endTrial({ ...out, petrolL: 2, brokenMirror: true });
  assert.deepEqual([home.petrolL, home.wear, home.brokenMirror, home.life.garage.trial], [3, 20, false, null]);
});

test('a car on instalments that is taken away puts him back on what he has left', () => {
  const state = buy({ ...rich, balanceInr: 50000 }, { model: 'sparrow18', paint: 0, price: 72000, weeks: 40 });
  const [loan] = state.life.loans.active;
  assert.equal(loan.asset, 'car:1');
  assert.ok(Math.abs(loan.emi - 1713) < 5);
  let driving = switchTo(state, 'car:1', HERE);
  while (driving.life.loans.active[0].auctionDay === null) driving = settleLoans({ ...driving, day: driving.day + 1, balanceInr: 0 });
  assert.equal(usable(driving, currentOwned(driving)), false);
  const walking = fallBack(driving);
  assert.equal(walking.life.garage.current, OLD_SCOOTER);
  assert.equal(walking.petrolL, 3);
  assert.ok(yardLots(walking).some(({ mine }) => mine === 'car:1'));
  assert.ok(nextYardDay(walking.day) < walking.life.loans.active[0].auctionDay!, 'the yard has its Saturday before the bank is done');
  assert.equal(garageOf(sellSeized(walking, 'car:1', 30000)).length, 1);
});

test('the bank listens once before payday, and honesty costs half as much credit', () => {
  const state = buy({ ...rich, balanceInr: 50000 }, { model: 'sparrow18', paint: 0, price: 72000, weeks: 40 });
  const { id, dueDay } = state.life.loans.active[0];
  const moved = deferInstalment(state, id);
  assert.equal(moved.life.loans.active[0].dueDay, dueDay + 7);
  assert.equal(deferInstalment(moved, id), moved);
  assert.equal(handOver(state, id), state);
  const late = settleLoans({ ...state, day: dueDay, balanceInr: 0 });
  assert.equal(handOver(late, id).life.loans.score, late.life.loans.score - 60);
});

test('selling pays the bank first, and nobody is left without wheels', () => {
  assert.equal(maySpare(rich, OLD_SCOOTER), false);
  assert.equal(sell(rich, OLD_SCOOTER), rich);
  const state = buy({ ...rich, balanceInr: 90000 }, { model: 'sparrow18', paint: 0, price: 72000, weeks: 40, from: 'used' });
  const sold = sell(state, 'car:1');
  assert.equal(sold.life.loans.active.length, 0);
  assert.ok(sold.balanceInr < 90000);
  const flipped = buy(rich, { model: 'button', paint: 0, price: 6000, weeks: null, from: 'yard' });
  assert.ok(dealerOffer(flipped, ownedBy(flipped, 'bike:1')!) < 6000 * 0.73);
});

test('the scooter comes back from a friend empty, and from a stranger when it is needed', () => {
  const two = switchTo(bought('button'), 'bike:1', HERE);
  const lent = lend(two, OLD_SCOOTER, 'Rohit', 2);
  assert.equal(maySpare(lent, 'bike:1'), false);
  assert.equal(returned(lent).back.length, 0);
  const home = returned({ ...lent, day: lent.day + 2 });
  assert.equal(home.back[0].key, OLD_SCOOTER);
  assert.ok(ownedBy(home.state, OLD_SCOOTER)!.fuel < 1);
  const gave = giveAway(home.state, 'Sunil');
  assert.equal(ownedBy(gave, OLD_SCOOTER), undefined);
  const stranded = { ...gave, life: { ...gave.life, loans: { ...gave.life.loans, lost: ['bike:1'] } } };
  assert.equal(fallBack(stranded).life.garage.current, OLD_SCOOTER);
});

test('papers, repairs and a night on the wire', () => {
  let state = switchTo(bought('sparrow'), 'car:1', HERE);
  state = { ...patchOwned(state, 'car:1', { scratches: 2, flat: true, faults: ['milky'] }), day: state.day + 60 };
  assert.ok(needsCertificate(state, ownedBy(state, 'car:1')!));
  assert.ok(!needsCertificate(certify(state, 'car:1'), ownedBy(certify(state, 'car:1'), 'car:1')!));
  assert.ok(insure(state, 'car:1').life.garage.owned[1].insured > state.day);
  const mended = repair(state, 'car:1');
  assert.deepEqual([mended.life.garage.owned[1].scratches, mended.life.garage.owned[1].faults], [0, []]);
  assert.ok(worthOf(mended, ownedBy(mended, 'car:1')!) > worthOf(state, ownedBy(state, 'car:1')!));
  const plugged = patchOwned(bought('lunchbox'), 'bike:1', { charging: true, fuel: 0 });
  assert.equal(ownedBy(charge(plugged, 105), 'bike:1')!.fuel.toFixed(3), (modelOf('lunchbox').tank / 2).toFixed(3));
  assert.ok(weeklyCost('kettle') < weeklyCost('button') && weeklyCost('button') < weeklyCost('sparrow'));
});

test('every fault that can be found is somewhere he can look', () => {
  for (const id of Object.keys(FAULTS) as FaultId[]) {
    const shown = LOOK_IDS.some(look => lookAt({ faults: [id] }, look).faults.includes(id));
    assert.equal(shown, !faultOf(id).hidden);
  }
  const lot = lotStock(30);
  assert.equal(lot[0].model, 'sparrow18');
  assert.deepEqual(lotStock(34), lotStock(30));
  assert.ok(foundCut(['milky', 'lender']) > 0.1);
  assert.ok(ailing({ top: 1, pull: 1, grip: 1, wet: 0 }, ['milky']).pull < 1);
});

test('the yard opens every second Saturday', () => {
  assert.ok(isYardDay(13) && isYardDay(27) && !isYardDay(20));
  for (let day = 1; day < 40; day++) assert.ok(isYardDay(nextYardDay(day)) && nextYardDay(day) >= day && nextYardDay(day) - day < 14);
});

test('a sale ends with whoever is left, and waiting for the last word is worth money', () => {
  const [lot] = yardLots(rich);
  const alone = [0, 1, 2, 3].reduce(sale => beat(sale, 0), raise(openSale(lot, () => 0.5)));
  assert.ok(alone.sold && alone.leader === 'you');
  let sale = openSale(lot, () => 0.5);
  for (let i = 0; i < 200 && !sale.sold; i++) sale = beat(sale, 0.99);
  assert.ok(sale.sold && sale.leader !== 'you' && sale.bid < lot.price * 0.95);
  assert.equal(stillIn({ ...sale, leader: null, bid: lot.price * 2 }).length, 0);
  const calm = { ...openSale(lot, () => 0.5), going: 2, leader: 'firoz' } as const;
  assert.ok(raise(calm).limits.mohinder < raise({ ...calm, going: 0 }).limits.mohinder);
});

test('a save from before the garage, or with a broken one, still opens', () => {
  assert.equal(garageSchema.parse({}).owned[0].key, OLD_SCOOTER);
  assert.equal(stash(rich, HERE).life.garage.owned.length, 1);
});

test('the one he rides charges on its wire as well, and stays on it', () => {
  const state = patchOwned(switchTo(bought('kettle'), 'bike:1', HERE), 'bike:1', { charging: true });
  const later = charge({ ...state, petrolL: 1 }, 60);
  assert.ok(Math.abs(later.petrolL - 1 - tankOf(state) * 60 / 210) < 0.001);
  assert.ok(currentOwned(later).charging);
});

test('a fault that was named comes off a used price, and one that was not stays on it', () => {
  const one = { price: 60000, faults: ['tide', 'milky'] as FaultId[] };
  const [car] = usedSheet(one, ['tide', 'filler']);
  assert.equal(car.honest, 55200);
  assert.equal(car.truth, 'theirs');
  assert.equal(usedSheet(one, [])[0].truth, 'fixed');
});

test('an unwatched car loses a mirror about one night in six', () => {
  assert.ok(robbed(rich, 0.1) && !robbed(rich, 0.3));
  assert.ok(!robbed(patchGarage(rich, { watched: rich.day }), 0.1));
});

test('everything new waits at the kerb by its shop, out of the traffic and parked the way he should park it', () => {
  for (const place of ['wheels', 'socket', 'family', 'used', 'yard'] as const) {
    const { door, curb } = PLACES[place];
    const { x, y, heading } = kerbBeside(PLACES[place]);
    assert.ok((parkedNeatly(heading, roadsUnder(x, y)) ?? 0) > 0.9, place);
    assert.ok(Math.hypot(door.x - x, door.y - y) < Math.hypot(door.x - curb.x, door.y - curb.y), place);
  }
});

test('nobody pays for charging something that he is only trying out', () => {
  const trying = { ...startTrial(rich, 'hush', 0, HERE), petrolL: 0.1 };
  assert.equal(plugIn(trying), trying);
  const mine = bought('hush');
  const his = switchTo(mine, mine.life.garage.owned.at(-1)!.key, HERE);
  assert.equal(currentOwned(plugIn({ ...his, petrolL: 0.1 })).charging, true);
});
