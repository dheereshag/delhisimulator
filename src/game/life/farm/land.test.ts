import assert from 'node:assert/strict';
import test from 'node:test';
import { ACRE_IDS, PLACES, stripsOf, type AcreId } from '../../art/country/acres.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { rainOn } from '../../weather.ts';
import { CROP_IDS, farmOf, farmSchema, fieldsOf, holds, patchFarm, patchPart, SAMPLES, stripOf, THROWS, workable, type CropId } from '../farm.ts';
import { patchLoans } from '../loans.ts';
import { acreAsset } from '../farm.ts';
import { buyField, deedStep, FIELD_IDS, FOR_SALE, forSale, markLine, payClerk, QUEUE, queueUp, seePapers, sitWithClerk } from './acres.ts';
import { canSow, CROPS, fairPrice, harvest, phaseOf, plenty, plough, sell, sow, watered } from './crops.ts';
import { buyGear, canalTurn, flood, gearOf, GOALS, nextTurn, pumpOf, round, runDiesel, runElectric, setGear, turnDial, wares } from './gear.ts';
import { blamed, BURNT, expected, FINE, hang, hooked, learnHook, missed, papersInOrder, payOfficer, payPenalty, penalty, showPapers, takeDown, visitChance, visitor } from './hook.ts';
import { overnight } from './night.ts';
import { applyForLine, dark, hurryLine, LINE, live, owing, patchPower, payFarmBill, powerOf, supplyOf, TARIFF } from './power.ts';
import { addWater, comfort, drain, feel, missing, moisture, soilAt, thirsty } from './soil.ts';

const flat = Array<number>(SAMPLES).fill(0);
const full = Array<number>(THROWS).fill(1);
const start = (day = 1, balanceInr = 200_000): SimState => ({ ...createInitialState(), day, balanceInr, minuteOfDay: 600 });
const tenant = (state: SimState): SimState => patchPart(state, 'plot', { step: 1, leasedUntil: 500 });
const deed = { step: 5, stepOn: 1, readyOn: 0, owned: true };
const landed = (state: SimState): SimState => patchFarm(patchPart(state, 'plot', { step: 7, owned: true }), { scarecrow: true, land: { ribbon: deed, long: deed, corner: deed } });
const planted = (state: SimState, i: number, crop: CropId): SimState => sow(plough(plough(state, i, flat), i, flat), i, crop, full);
const tomorrow = (state: SimState): SimState => overnight({ ...state, day: state.day + 1 });
const after = (state: SimState, days: number): SimState => Array.from({ length: days }).reduce<SimState>(tomorrow, overnight(state));

test('two old strips come back as they were, without damage, and nothing else is his', () => {
  const old = { furrows: [flat, flat], crop: 'wheat', seeds: full, sownOn: 3, drinks: 1, drankOn: 3, lost: 0, pickings: 0, pickedOn: 0 };
  const farm = farmSchema.parse({ strips: [old, {}] });
  assert.equal(farm.strips.length, 2);
  assert.equal(farm.strips[0].crop, 'wheat');
  assert.equal(watered(farm.strips[0]), 1);
  const state = tenant({ ...start(6), life: { ...start().life, farm } });
  assert.deepEqual(workable(state), [0, 1]);
  assert.equal(stripOf(state, 9).crop, null);
});

test('every strip lies in its own field, and a gap in the list does not matter', () => {
  assert.equal(PLACES.length, 15);
  for (const id of ACRE_IDS) for (const i of stripsOf(id)) assert.equal(PLACES[i].acre, id);
  const state = plough(landed(start()), 14, flat);
  assert.equal(farmOf(state).strips.length, 15);
  assert.equal(stripOf(state, 14).furrows.length, 1);
  assert.doesNotThrow(() => farmSchema.parse(farmOf(state)));
});

// --- Buying land ---

test('land is only offered to somebody who has rented, and goes seller, papers, register, money', () => {
  for (const id of FIELD_IDS) {
    assert.ok(!forSale(start(), id));
    const seen = seePapers(tenant(start()), id);
    assert.equal(deedStep(markLine(seen, id, 'Nothing'), id), 'papers');
    const marked = markLine(seen, id, FOR_SALE[id].clash[0]);
    const [paid, sat, queued] = [payClerk(marked, id), sitWithClerk(marked, id), queueUp(marked, id)];
    assert.deepEqual([paid, sat, queued].map(state => deedStep(state, id)), ['pay', 'pay', 'queue']);
    assert.equal(deedStep({ ...queued, day: queued.day + QUEUE }, id), 'pay');
    const poor = { ...sat, balanceInr: FOR_SALE[id].price - 1 };
    assert.equal(buyField(poor, id), poor);
    const mine = buyField(sat, id);
    assert.ok(holds(mine, id) && fieldsOf(mine).includes(id));
    const auctioned = patchLoans(mine, { lost: [acreAsset(id)] });
    assert.ok(!holds(auctioned, id));
    assert.ok(holds(buyField(auctioned, id), id), 'what the bank sold can be bought again');
  }
});

test('exactly one line of every set of papers disagrees', () => {
  for (const { papers, clash } of Object.values(FOR_SALE)) for (const [i, [label]] of papers[0].lines.entries()) {
    assert.equal(new Set(papers.map(({ lines }) => lines[i][1])).size > 1, label === clash[0], label);
  }
});

// --- Water in the ground ---

test('rain fills the ground, sun empties it, and big plants drink more than bare earth', () => {
  const wet = Array.from({ length: 56 }, (_, i) => i + 1).find(day => rainOn(day).some(({ from }) => from > 300))!;
  const at = (minuteOfDay: number): number => moisture({ ...landed(start(wet)), minuteOfDay }, 0);
  assert.ok(Math.max(...[600, 900, 1200, 1439].map(at)) > at(200));
  const dry = landed(start(26));
  assert.ok(moisture(after(planted(dry, 0, 'okra'), 1), 0) < moisture(after(dry, 1), 0));
});

test('too little and too much both cost, and neither kills', () => {
  const thirst = after(planted(landed(start(24)), 0, 'sugarcane'), 20);
  assert.equal(feel(thirst, 0), 'dry');
  assert.ok(watered(stripOf(thirst, 0)) < 0.8 && watered(stripOf(thirst, 0)) >= 0.35);
  let pond = planted(landed(start(30)), 0, 'cotton');
  for (let i = 0; i < 8; i++) pond = tomorrow(addWater(pond, 0, 400));
  assert.ok(watered(stripOf(pond, 0)) < 0.9);
  assert.equal(feel(addWater(pond, 0, 400), 0), 'soaked');
  assert.notEqual(feel(drain(addWater(pond, 0, 400), 0), 0), 'soaked');
});

test('it asks for water before it suffers, and what it asks for is enough for a day', () => {
  let state = planted(landed(start(1)), 0, 'wheat');
  while (phaseOf(stripOf(state, 0), state.day) === 'growing') {
    if (thirsty(state, 0)) state = addWater(state, 0, missing(state, 0, comfort(0, state)));
    state = tomorrow(state);
  }
  assert.ok(watered(stripOf(state, 0)) > 0.93);
});

test('ten crops, and no two of them drink and ripen alike', () => {
  assert.equal(CROP_IDS.length, 10);
  assert.equal(new Set(CROP_IDS.map(id => `${CROPS[id].litres}/${CROPS[id].days}`)).size, 10);
});

// --- Ways to bring it ---

test('everybody gets a turn at the canal within a week, and it never drowns what it waters', () => {
  for (const id of ACRE_IDS) for (let day = 1; day <= 7; day++) assert.ok(canalTurn(day + nextTurn(day, id), id));
  for (const crop of CROP_IDS) assert.notEqual(feel(flood(planted(landed(start(CROPS[crop].sow[0])), 0, crop), 0), 0), 'soaked', crop);
});

const wired = (day = 1): SimState => patchPower(landed(start(day)), { joinedOn: 1, billedOn: day });

test('gear is bought in an order that makes sense, and never on credit', () => {
  assert.deepEqual(wares(landed(start()), 'corner'), ['diesel', 'electric']);
  const poor = { ...landed(start()), balanceInr: 100 };
  assert.equal(buyGear(poor, 'corner', 'diesel'), poor);
  assert.deepEqual(wares(tenant(start()), 'plot'), [], 'a tenant has a spade');
  const electric = buyGear(landed(start()), 'corner', 'electric');
  assert.ok(wares(electric, 'corner').includes('timer') && !wares(electric, 'corner').includes('diesel'));
});

test('diesel is paid before it burns, drip needs less, and the meter counts what the motor drew', () => {
  const field = planted(patchFarm(wired(26), { gear: {} }), 0, 'okra');
  const diesel = setGear(field, 'plot', { pump: 'diesel' });
  assert.equal(runDiesel(diesel, 'plot').balanceInr, diesel.balanceInr - round(diesel, 'plot').diesel);
  assert.equal(runDiesel({ ...diesel, balanceInr: 1 }, 'plot').balanceInr, 1);
  const electric = setGear(field, 'plot', { pump: 'electric', stabiliser: true });
  const drip = setGear(electric, 'plot', { spread: 'drip' });
  assert.ok(round(drip, 'plot').drawn < round(electric, 'plot').drawn * 0.7);
  assert.ok(Math.abs(powerOf(runElectric(electric, 'plot')).units - round(electric, 'plot').units) < 1e-6);
  assert.equal(powerOf(runElectric(patchPower(electric, { hookedOn: 1 }), 'plot')).units, 0);
  assert.equal(pumpOf(electric, 'plot'), 'electric');
});

test('the box with the dial keeps the ground wet while he is in the city', () => {
  const field = planted(setGear(wired(26), 'plot', { pump: 'electric', stabiliser: true, timer: true }), 0, 'okra');
  assert.equal(gearOf(turnDial(field, 'plot', 33), 'plot').goal, 0, 'only the marks on the dial');
  assert.ok(GOALS.includes(60));
  const [cared, left] = [after(turnDial(field, 'plot', 60), 6), after(field, 6)];
  assert.ok(watered(stripOf(cared, 0)) > 0.97 && watered(stripOf(left, 0)) < watered(stripOf(cared, 0)));
});

// --- The meter ---

test('a line takes days, or tea', () => {
  const asked = applyForLine(landed(start()));
  assert.equal(supplyOf(asked), 'none');
  assert.equal(supplyOf({ ...asked, day: asked.day + LINE.days }), 'meter');
  assert.equal(powerOf(hurryLine(landed(start()))).joinedOn, 2);
});

test('farms get their power at night', () => {
  const at = (minuteOfDay: number): boolean => live({ ...wired(3), minuteOfDay });
  assert.ok(!at(900) && !at(20 * 60));
  assert.ok(Array.from({ length: 8 }, (_, i) => at(i * 45)).some(Boolean));
});

test('a bill comes every fortnight, grows when it is late, cuts the line, and paying brings it back', () => {
  const billed = after(patchPower(wired(1), { units: 20 }), TARIFF.every);
  const { bill } = powerOf(billed);
  assert.equal(bill!.amount, TARIFF.fixed + 20 * TARIFF.unit);
  assert.equal(powerOf(payFarmBill(billed)).paid, 1);
  const late = after(billed, TARIFF.due + 1);
  assert.ok(powerOf(late).bill!.amount > bill!.amount && !powerOf(late).cut);
  const cut = after(late, TARIFF.grace + 1);
  assert.equal(supplyOf(cut), 'none');
  assert.equal(owing(cut), powerOf(cut).bill!.amount + TARIFF.reconnect);
  assert.equal(supplyOf(payFarmBill(cut)), 'meter');
  const poor = { ...cut, balanceInr: 10 };
  assert.equal(payFarmBill(poor), poor);
});

// --- The hook ---

const onHook = (day = 1): SimState => hang(learnHook(setGear(wired(day), 'plot', { pump: 'electric' })));

test('nobody hangs up a hook who has not been shown one, and the odds grow with the nights', () => {
  assert.ok(!hooked(hang(wired())));
  const state = onHook();
  assert.ok(visitChance({ ...state, day: 15 }) > visitChance({ ...state, day: 3 }));
  assert.ok(visitChance(state) > visitChance(takeDown(state)) && visitChance(takeDown(state)) > 0, 'even the honest are visited');
});

test('sooner or later the transformer burns, for everybody, and they remember', () => {
  let state = onHook();
  while (!dark(state) && state.day < 200) state = tomorrow(patchPower(state, { visit: null }));
  assert.ok(dark(state) && blamed(state) && !hooked(state));
  assert.ok(!dark({ ...state, day: state.day + BURNT.days }) && blamed({ ...state, day: state.day + BURNT.days }));
});

const visited = (state: SimState): SimState => patchPower(state, { visit: { day: state.day, minute: 660, notice: false, penalty: 0 } });

test('papers send an honest farmer’s visitor home; without them it is a small fine', () => {
  const honest = visited(wired(5));
  assert.ok(expected(honest) && papersInOrder(honest));
  assert.equal(showPapers(honest).balanceInr, honest.balanceInr);
  assert.equal(visitor(showPapers(honest)), null);
  assert.equal(penalty(honest), FINE.untidy);
  const caught = visited(onHook(5));
  assert.equal(showPapers(caught), caught, 'there is no paper for a hook');
  assert.ok(penalty(caught) > FINE.untidy);
});

test('penalties go on the bill when the pocket is empty, tea does not, and both get dearer', () => {
  const caught = visited(onHook(5));
  const broke = payPenalty({ ...caught, balanceInr: 20 });
  assert.equal(broke.balanceInr, 20);
  assert.equal(powerOf(broke).bill!.amount, penalty(caught));
  assert.equal(payOfficer({ ...caught, balanceInr: 20 }).balanceInr, 20);
  const [first, second] = [payOfficer(caught), payOfficer(visited(hang(payOfficer(caught))))];
  assert.ok(first.balanceInr - second.balanceInr > caught.balanceInr - first.balanceInr);
  assert.ok(penalty(visited(hang(payPenalty(caught)))) > penalty(caught));
});

test('tea costs less than the receipt, however often he has been here', () => {
  let state = onHook(5);
  for (let visits = 0; visits < 6; visits++) {
    const caught = visited(hang({ ...state, balanceInr: 50_000 }));
    state = payOfficer(caught);
    assert.ok(caught.balanceInr - state.balanceInr < penalty(caught));
  }
});

test('a notice can be talked about over tea, at the price of a hook even when the hook is already down', () => {
  const noticed = takeDown(missed(visited(onHook(5))));
  const paid = payOfficer(noticed);
  assert.equal(visitor(paid), null);
  assert.ok(noticed.balanceInr - paid.balanceInr > FINE.untidy, 'more than for a tidy meter');
  assert.equal(powerOf(paid).caught, 1);
});

test('a visit that nobody was there for leaves a notice, and after a week a bill', () => {
  const noticed = missed(visited(onHook(5)));
  assert.ok(visitor(noticed)!.notice);
  const { penalty: asked } = visitor(noticed)!;
  const forgotten = after(takeDown(noticed), 9);
  assert.equal(visitor(forgotten)?.notice ?? false, false);
  assert.ok(powerOf(forgotten).bill!.amount >= asked);
  assert.equal(visitor(missed(visited(wired(5)))), null);
});

// --- A year of it ---

type Water = 'canal' | 'meter' | 'hook';
/** Sows whatever pays best, waters it one way, sells it all a week later. Fifty-six days from the first of the year `year`. */
function year(state: SimState, water: Water, first: number): { profit: number; litres: number } {
  let now = overnight({ ...state, day: first });
  const before = now.balanceInr;
  let litres = 0;
  for (let n = 0; n < 56; n++) {
    for (const i of workable(now)) {
      const strip = stripOf(now, i);
      const phase = phaseOf(strip, now.day);
      if (phase === 'ripe' || phase === 'over') now = harvest(now, i, 0.9);
      if (!stripOf(now, i).crop) now = seeded(now, i);
      if (water === 'canal' && thirsty(now, i) && canalTurn(now.day, PLACES[i].acre)) now = flood(now, i, 0.1);
      if (feel(now, i) === 'soaked') now = drain(now, i);
      litres += water === 'canal' ? 0 : missing(now, i, 0.6) / 10;
    }
    if (now.day % 7 === 3) for (const id of CROP_IDS) now = sell(now, id, fairPrice(now.day, id) * plenty(farmOf(now).store[id] ?? 0));
    if (water === 'hook') now = onTheWire(now);
    now = tomorrow(payFarmBill(now));
  }
  return { profit: Math.round(now.balanceInr - before - (powerOf(now).units - powerOf(now).billed) * TARIFF.unit), litres };
}

function seeded(state: SimState, i: number): SimState {
  const worth = (id: CropId): number => (CROPS[id].sacks * CROPS[id].pickings * CROPS[id].price - CROPS[id].seed) / (CROPS[id].days + (CROPS[id].pickings - 1) * CROPS[id].between + 2);
  const [best] = CROP_IDS.filter(id => canSow(state.day, id)).sort((a, b) => worth(b) * (1 + (i * 7 + b.length) % 5 / 9) - worth(a) * (1 + (i * 7 + a.length) % 5 / 9));
  return { ...planted(state, i, best), balanceInr: state.balanceInr - CROPS[best].seed };
}

/** Pays whoever comes the penalty, says sorry for the transformer, and hangs it up again the next day. */
function onTheWire(state: SimState): SimState {
  let now = state;
  if (expected(now) || visitor(now)?.notice) now = payPenalty(now);
  if (blamed(now) && dark(now)) now = { ...patchPower(now, { blamedUntil: 0 }), balanceInr: now.balanceInr - BURNT.share };
  return hang(learnHook(now));
}

const equipped = (state: SimState): SimState => ACRE_IDS.reduce((next, id: AcreId) => setGear(next, id, { pump: 'electric', spread: 'drip', timer: true, stabiliser: true, goal: 60 }), patchPower(state, { joinedOn: 1, billedOn: state.day }));
const average = (state: SimState, water: Water): number => {
  const years = Array.from({ length: 8 }, (_, i) => year(state, water, 57 + 56 * i).profit);
  return Math.round(years.reduce((sum, each) => sum + each, 0) / years.length);
};

test('a year on the land feeds a household and never prints money', () => {
  const [rented, all, honest, stolen] = [average(tenant(start()), 'canal'), average(landed(start()), 'canal'), average(equipped(landed(start())), 'meter'), average(equipped(landed(start())), 'hook')];
  if (process.env.SHOW_YEAR) {
    const only = (id: AcreId): SimState => patchFarm(start(), { scarecrow: true, land: { [id]: deed } });
    console.log({ rented, all, honest, stolen }, Object.fromEntries(FIELD_IDS.map(id => [id, [average(only(id), 'canal'), average(equipped(only(id)), 'meter')]])));
  }
  assert.ok(rented > 1200 && rented < 5000, `two rented strips: ${rented}`);
  assert.ok(all > rented * 3);
  assert.ok(honest < 56 * 400, `every strip there is, watered by itself: ${honest}`);
  assert.ok(honest > stolen, `honest ${honest} against ${stolen} on the hook`);
});
