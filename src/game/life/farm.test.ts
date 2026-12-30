import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { rainOn } from '../weather.ts';
import { did, FARM_ASSET, farmOf, farmSchema, initialFarm, mine, patchPart, SAMPLES, THROWS, type CropId } from './farm.ts';
import { bid, openLot } from './farm/bidding.ts';
import { CROPS, canSow, condition, drink, harvest, phaseOf, plough, ripeOn, sacksFrom, sell, sow, thirsty } from './farm/crops.ts';
import { buildOvernight, canHelp, help, HOUSE_STAGES, MOST_HELP, order } from './farm/house.ts';
import { overnight } from './farm/night.ts';
import { accountantAt, askForCopy, auctioned, bringWitness, buyBack, buyBackPrice, buyPlot, lease, mark, payAccountant, PLOT_PRICE, plotStep, readyForOffer, settleLine, takePapers, useCopy } from './farm/plot.ts';
import { patchLoans } from './loans.ts';
import { askingPrice } from './rate.ts';
import { bookAnswered, collectBook, COUNCIL, findBoard, handIn, layTar, measure, mended, openRegister, openRoad, photograph, requestBook, roadStep, roll, sign, spoilTar, takeSweets, VOTES } from './farm/road.ts';
import { HOLES } from '../art/country/plan.ts';

const rich = (day = 1, balanceInr = 200_000): SimState => ({ ...createInitialState(), day, balanceInr });
const on = (state: SimState, day: number): SimState => ({ ...state, day });
const straight = Array<number>(SAMPLES).fill(0);
const crooked = Array<number>(SAMPLES).fill(9);
const full = Array<number>(THROWS).fill(1);
const grown = (day: number, crop: CropId, furrow = straight, seeds = full): SimState => sow(plough(plough(rich(day), 0, furrow), 0, furrow), 0, crop, seeds);

test('an old save without a farm, or with a broken one, still loads', () => {
  assert.deepEqual(farmSchema.parse({}), initialFarm());
  assert.deepEqual(farmSchema.default(initialFarm).catch(initialFarm).parse({ strips: 'mud' }), initialFarm());
});

test('something can be sown on every day of the year, and every crop has its season', () => {
  const ids = Object.keys(CROPS) as CropId[];
  for (let day = 1; day <= 56; day++) assert.ok(ids.some(id => canSow(day, id)), `nothing to sow on day ${day}`);
  assert.ok(!canSow(40, 'wheat'));
});

test('a crop is ripe when it says so, and forgives a week of absence', () => {
  const state = grown(1, 'mustard');
  const strip = farmOf(state).strips[0];
  assert.equal(phaseOf(strip, 5), 'growing');
  assert.equal(phaseOf(strip, ripeOn(strip)), 'ripe');
  const late = ripeOn(strip) + CROPS.mustard.waits + 7;
  assert.equal(phaseOf(strip, late), 'over');
  assert.ok(condition(strip, late) >= 0.74 * condition(strip, ripeOn(strip)));
});

test('straight furrows, full rows and water all show in the harvest', () => {
  const day = 14;
  const sacks = (state: SimState): number => sacksFrom(farmOf(state).strips[0], day);
  const best = drink(grown(1, 'mustard'), 0);
  assert.equal(sacks(best), CROPS.mustard.sacks);
  assert.ok(sacks(drink(grown(1, 'mustard', crooked), 0)) < sacks(best));
  assert.ok(sacks(drink(grown(1, 'mustard', straight, full.map((_, i) => i % 3 ? 0 : 1)), 0)) < sacks(best));
  assert.ok(sacks(grown(1, 'mustard', crooked, [])) >= 1, 'even the worst farmer takes something home');
});

test('okra is picked three times and then the strip is empty', () => {
  let state = drink(grown(30, 'okra'), 0);
  for (let i = 0; i < 3; i++) {
    state = harvest(on(state, ripeOn(farmOf(state).strips[0])), 0, 1);
    assert.equal(harvest(state, 0, 1), state, 'not twice on one day');
  }
  assert.equal(farmOf(state).strips[0].crop, null);
  assert.ok(farmOf(state).store.okra! >= 7);
});

test('it is thirsty after sowing unless it has rained', () => {
  const day = 3;
  const state = grown(day, 'wheat');
  const strip = farmOf(state).strips[0];
  const rained = [day + 1, day + 2].some(date => rainOn(date).length);
  assert.equal(thirsty(strip, day), true);
  assert.equal(thirsty(farmOf(drink(state, 0)).strips[0], day + 1), false);
  assert.ok(rained || thirsty(strip, day + 2));
});

/** A strip takes about seven minutes of play in three visits, rides included. Deliveries done well make ₹90 a minute. */
test('no crop pays better than carrying dinner', () => {
  for (const [id, crop] of Object.entries(CROPS)) {
    const best = crop.sacks * crop.pickings * crop.price * 1.22 * (id === 'marigold' ? 1.35 : 1) - crop.seed;
    assert.ok(best < 7 * 90, `${id} makes ${best}`);
  }
});

test('selling empties the shed once', () => {
  const state = harvest(on(drink(grown(1, 'mustard'), 0), 14), 0, 1);
  const sold = sell(state, 'mustard', 70);
  assert.equal(sold.balanceInr, state.balanceInr + 6 * 70);
  assert.equal(sell(sold, 'mustard', 70), sold);
});

test('waiting in the ring pays until it does not', () => {
  for (let seed = 1; seed < 60; seed++) {
    let lot = openLot(100, seed);
    let best = lot.price;
    for (let i = 0; i < 20; i++) best = Math.max(best, (lot = bid(lot)).price);
    assert.ok(best <= 122 && lot.over && lot.price < best, `seed ${seed} went to ${best}`);
  }
});

const paperwork = (): SimState => mark(mark(takePapers(lease(rich(3))), 'Owner'), 'Strips');

test('Dharampal has something to say to a tenant whose field is growing, and to one who has just cut it', () => {
  const tenant = lease(rich(4));
  const sown = sow(plough(plough(tenant, 0, straight), 0, straight), 0, 'mustard', full);
  assert.equal(readyForOffer(on(tenant, 9)), false);
  assert.equal(readyForOffer(on(sown, 6)), false);
  assert.equal(readyForOffer(on(sown, 9)), true);
  assert.equal(readyForOffer(on(did(tenant, 'harvest'), 9)), true);
});

test('only the lines that disagree count', () => {
  assert.equal(plotStep(mark(takePapers(lease(rich())), 'Water')), 'papers');
  assert.equal(plotStep(paperwork()), 'accountant');
});

test('the accountant can be paid, bypassed or embarrassed, and only paying makes him dearer', () => {
  const before = askingPrice(paperwork(), 'land:yellowfield')!;
  const paid = payAccountant(paperwork());
  const copied = useCopy(on(askForCopy(paperwork()), 4));
  const watched = bringWitness(paperwork());
  for (const state of [paid, copied, watched]) assert.equal(plotStep(state), 'stone');
  assert.equal(plotStep(useCopy(askForCopy(paperwork()))), 'accountant', 'the copy takes until tomorrow');
  assert.ok(askingPrice(paid, 'land:yellowfield')! > before);
  assert.ok(askingPrice(watched, 'land:yellowfield')! < before);
});

test('the accountant can be found somewhere in every week', () => {
  const found = Array.from({ length: 7 }, (_, day) => accountantAt({ day: day + 1, minuteOfDay: 720 }));
  assert.equal(found.filter(Boolean).length, 3);
});

const owner = (): SimState => buyPlot(settleLine(bringWitness(paperwork()), 'tree'));

test('the land costs what it costs and nobody goes below zero for it', () => {
  assert.equal(plotStep(buyPlot({ ...settleLine(bringWitness(paperwork()), 'left'), balanceInr: PLOT_PRICE - 1 })), 'register');
  assert.ok(mine(owner()));
});

test('what the bank has sold can be bought back, house and all', () => {
  const sold = patchLoans(owner(), { lost: [FARM_ASSET] });
  assert.ok(auctioned(sold) && !mine(sold));
  const built = patchPart({ ...sold, balanceInr: 100_000 }, 'house', { built: 2 });
  assert.equal(buyBackPrice(built), PLOT_PRICE + 13_000);
  assert.ok(mine(buyBack(built)) && !auctioned(buyBack(built)));
  const poor = { ...built, balanceInr: PLOT_PRICE };
  assert.equal(buyBack(poor), poor);
});

test('the house goes up in order, late with bricks and later with rain', () => {
  let state = owner();
  for (const [i, stage] of HOUSE_STAGES.entries()) {
    const ordered = order({ ...state, balanceInr: 50_000 });
    assert.equal(ordered.balanceInr, 50_000 - stage.price);
    assert.equal(order(ordered), ordered, 'one thing at a time');
    const { readyOn } = farmOf(ordered).house.work!;
    assert.equal(readyOn, state.day + stage.days + Number(!!stage.bricks));
    state = overnight(on(overnight(ordered), readyOn + 8));
    assert.equal(farmOf(state).house.built, i + 1);
  }
  assert.equal(order(state), state);
});

test('rain costs a day without the sheet, and helping saves two at most', () => {
  const wet = Array.from({ length: 56 }, (_, i) => i + 1).find(day => rainOn(day).length)!;
  const site = (tarpaulin: boolean): SimState => patchPart(rich(wet + 1), 'house', { tarpaulin, work: { stage: 1, readyOn: wet + 5, helped: 0, helpedOn: 0, late: false } });
  assert.equal(farmOf(buildOvernight(site(false))).house.work!.readyOn, wet + 6);
  assert.equal(farmOf(buildOvernight(site(true))).house.work!.readyOn, wet + 5);
  let state = site(true);
  for (let i = 0; i < 4; i++) state = help(on(state, state.day + Number(!canHelp(state))));
  assert.equal(farmOf(state).house.work!.helped, MOST_HELP);
});

const campaign = (): SimState => findBoard(HOLES.reduce((state, { id }) => photograph(state, id), openRegister(rich(2))));

test('the road takes weeks, eight photographs and five signatures', () => {
  let state = campaign();
  assert.equal(roadStep(state), 'book');
  state = requestBook(state);
  assert.ok(!bookAnswered(state));
  state = collectBook(on(state, 5));
  for (const who of COUNCIL.slice(0, VOTES - 1)) state = sign(state, who);
  assert.equal(handIn(state), state, 'four are not five');
  state = handIn(sign(state, COUNCIL[VOTES - 1]));
  assert.equal(layTar(state), state, 'the visit is not today');
  state = overnight(on(overnight(state), 8));
  assert.equal(roadStep(state), 'tar');
  state = measure(spoilTar(state, 0.8));
  state = overnight(on(state, 12));
  assert.equal(roadStep(state), 'roller');
  state = roll(state, 0.9);
  assert.ok(mended(state));
  assert.equal(roadStep(openRoad(on(state, 13))), 'open');
});

test('a box of sweets makes the case go quiet for a week, and no longer', () => {
  let state = campaign();
  state = requestBook(state);
  state = COUNCIL.reduce<SimState>((next, who) => sign(next, who), collectBook(on(state, 5)));
  state = overnight(takeSweets(handIn(state)));
  assert.equal(roadStep(state = overnight(on(state, 9))), 'wait');
  assert.equal(roadStep(overnight(on(state, 13))), 'tar');
});
