import assert from 'node:assert/strict';
import test from 'node:test';
import { festivalOn } from '../calendar.ts';
import { applyMeal, applySleep, burnPetrol, createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { belongings, benefits, cosiness, flatSchema, initialFlat, inUse, ITEM_IDS, ITEMS, itemOf, owns, perk, ROOMS, roomStage, SECTIONS, type ItemId } from './flat.ts';
import { programmes } from './flat/channels.ts';
import { NEIGHBOURS, played, share, SONGS, songsOpen, STRINGS, TIERS, tierOf, touch, untilNext } from './flat/guitar.ts';
import { PAGES } from './flat/pages.ts';
import { boilKettle, comb, dishes, drooping, dust, eatLeftovers, keepSome, plantStage, PLANT_STAGES, readPage, seen, shirtWet, sweep, washUp, watch, waterPlant } from './flat/pastimes.ts';
import { arrive, arrival, dealOf, forgetLost, order, orderOnLoan, plans, priceOf, problem, saleOn, unpack, use } from './flat/shop.ts';
import { CLIENTS, handIn, JOBS_A_DAY, jobsLeft, LINES, nextJob, RATES, wage } from './flat/typing.ts';
import { patchLife } from './index.ts';
import { patchLoans } from './loans.ts';

const rich = (day = 9, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day, minuteOfDay: 9 * 60, balanceInr: 100_000, ...change });
const having = (state: SimState, ...owned: ItemId[]): SimState => patchLife(state, 'flat', { owned: [...state.life.flat.owned, ...owned] });

/** Lets days pass until the parcel is at the door, and opens it. */
function receive(state: SimState): SimState {
  const there = arrive({ ...state, day: state.day + 5 }).state;
  return unpack(there)?.state ?? there;
}

test('the shop has something for every purse', () => {
  assert.ok(ITEM_IDS.length >= 40);
  const cheap = ITEM_IDS.filter(id => ITEMS[id].part === 'room' && ITEMS[id].price <= 300);
  assert.ok(cheap.length >= 10, 'enough to buy on the first day');
  assert.ok(ITEM_IDS.filter(id => ['body', 'sticker'].includes(itemOf(id).slot ?? '')).length >= 6);
  for (const id of ITEM_IDS) {
    assert.ok(benefits(id).length > 0, `${id} does something`);
    assert.ok(itemOf(id).reviews.length > 0 && itemOf(id).section in SECTIONS);
  }
});

test('older saves load with an untouched room', () => {
  const old = flatSchema.parse({ owned: ['fridge'], orders: [{ id: 'tv', day: 4 }] });
  assert.deepEqual(old.owned, ['fridge']);
  assert.equal(old.orders[0].slip, null);
  assert.deepEqual(old.plant, initialFlat().plant);
});

test('there is one deal a day, and sales belong to festivals', () => {
  const state = rich(9);
  const deal = dealOf(state)!;
  const { now, was, why } = priceOf(state, deal);
  assert.ok(why === 'deal' && now < was);
  assert.notEqual(dealOf(having(state, deal)), deal, 'never something he has');
  assert.equal(dealOf(order(state, deal)), null, 'one a day, or he would furnish the room at a third off');
  assert.ok(dealOf({ ...order(state, deal), day: 10 }), 'and another one tomorrow');
  const other = ITEM_IDS.find(id => id !== deal)!;
  assert.equal(dealOf(order(state, other)), deal, 'buying something else does not turn up a new one');
  assert.equal(saleOn(7)?.name, 'The Diwali sale');
  assert.equal(saleOn(8), null);
  for (let day = 1; day <= 56; day++) if (festivalOn(day)) assert.ok(saleOn(day), `day ${day}`);
});

test('coolers are cheap in winter and geysers in summer', () => {
  assert.ok(priceOf(rich(15), 'cooler').now < ITEMS.cooler.price);
  assert.ok(priceOf(rich(37), 'geyser').now < ITEMS.geyser.price);
});

test('small things come the same day and large ones in the morning', () => {
  assert.deepEqual(arrival({ day: 3, minuteOfDay: 600 }, 'poster'), { day: 3, minute: 625 });
  assert.equal(arrival({ day: 3, minuteOfDay: 1300 }, 'poster').day, 4);
  assert.equal(arrival({ day: 3, minuteOfDay: 120 }, 'poster').day, 3);
  assert.equal(arrival({ day: 3, minuteOfDay: 600 }, 'fridge').day, 5);
});

test('ordering, delivery and unpacking end with the thing in the room', () => {
  const state = rich();
  const ordered = order(state, 'rug');
  assert.equal(ordered.balanceInr, state.balanceInr - priceOf(state, 'rug').now);
  assert.equal(problem(ordered, 'rug'), 'coming');
  assert.equal(order(ordered, 'rug'), ordered, 'one is enough');
  const there = arrive({ ...ordered, day: 10, minuteOfDay: 500 });
  assert.deepEqual(there.boxes, ['rug']);
  assert.ok(!owns(there.state, 'rug'), 'not before it is unpacked');
  const opened = unpack(there.state)!;
  assert.ok(owns(opened.state, 'rug'));
  assert.equal(opened.state.life.stats.furniture, 1);
  assert.equal(problem(opened.state, 'rug'), 'yours');
  assert.equal(problem(rich(9, { balanceInr: 100 }), 'rug'), 'cash');
});

test('scooter parts are fitted without a box', () => {
  const there = arrive({ ...order(rich(), 'horn'), day: 10 });
  assert.deepEqual([there.fitted, there.boxes], [['horn'], []]);
  assert.ok(owns(there.state, 'horn'));
});

test('parts for the old scooter are no use to somebody who gave it away', () => {
  const state = patchLife(rich(), 'garage', { owned: [] });
  assert.equal(problem(state, 'tyres'), 'gone');
  assert.equal(order(state, 'tyres'), state);
  assert.equal(problem(state, 'helmet'), null);
});

test('parcels go astray rarely, kindly, and only once each', () => {
  let slips = 0;
  for (let day = 1; day <= 60; day++) for (const id of ['tv', 'fridge', 'desk'] as const) {
    const state = order(having(rich(day), 'poster', 'photos', 'mirror'), id);
    const { slip } = state.life.flat.orders[0];
    if (!slip) continue;
    slips++;
    const there = arrive({ ...state, day: day + 3, minuteOfDay: 700 });
    const after = slip === 'late' ? there.state : unpack(there.state)!.state;
    assert.ok(after.balanceInr > state.balanceInr, 'something for the trouble');
    assert.ok(!owns(after, id));
    assert.ok(owns(receive(after), id), 'and the right one the day after');
  }
  assert.ok(slips / 180 > 0.04 && slips / 180 < 0.16, `${slips} of 180`);
  assert.ok(ITEM_IDS.every(id => !order(rich(), id).life.flat.orders[0]?.slip), 'never the first');
});

test('paint and curtains take each other’s place and only the one in use counts', () => {
  let state = receive(order(rich(), 'curtains-indigo'));
  state = receive(order(state, 'curtains-mustard'));
  assert.equal(inUse(state, 'curtains'), 'curtains-mustard');
  assert.equal(perk(state, 'cosy'), 1);
  assert.equal(inUse(use(state, 'curtains-indigo'), 'curtains'), 'curtains-indigo');
  assert.equal(inUse(use(state, 'curtains-mustard'), 'curtains'), null, 'taken down again');
});

test('what the bank holds does nothing for him, and what it sold can be bought again', () => {
  const paid = rich(9, { salarySlips: [9000, 9000, 9000] });
  const [plan] = plans(paid, 'fridge');
  const signed = orderOnLoan(paid, 'fridge', plan.weeks);
  assert.equal(signed.balanceInr, 100_000 - plan.down);
  const his = receive(signed);
  assert.ok(owns(his, 'fridge'));
  const lost = patchLoans(his, { active: [], lost: ['flat:fridge'] });
  assert.ok(!owns(lost, 'fridge'));
  assert.equal(perk(lost, 'meal'), 0);
  assert.equal(problem(forgetLost(lost), 'fridge'), null);
  assert.deepEqual(plans(rich(), 'poster'), [], 'nobody finances a poster');
});

test('a full room is cosy up to a point', () => {
  const full = having(rich(), ...ITEM_IDS);
  assert.equal(belongings(full).length, ITEM_IDS.length);
  assert.ok(cosiness(full) > 8 && cosiness(full) <= 14);
  assert.ok(perk(full, 'sleep') <= 0.6 && perk(full, 'study') <= 1 && perk(full, 'meal') <= 0.5);
});

test('the room gets a better name as it fills up, and the last one takes nearly everything', () => {
  assert.equal(roomStage(rich()), 0);
  assert.equal(roomStage(having(rich(), 'photos', 'almanac', 'shade')), 1);
  const looks = { wall: 'paint-sun', curtains: 'curtains-indigo', sheet: 'sheet-check' };
  assert.equal(roomStage(patchLife(having(rich(), ...ITEM_IDS), 'flat', { look: looks })), ROOMS.length - 1);
});

test('the plant climbs over weeks, and forgives', () => {
  let state = having(rich(1), 'plant');
  for (let day = 1; day <= 30; day++) state = waterPlant(waterPlant({ ...state, day }));
  assert.equal(state.life.flat.plant.sips, 30, 'once a day');
  assert.equal(plantStage(state), PLANT_STAGES - 1);
  assert.ok(drooping({ ...state, day: 40 }) && plantStage({ ...state, day: 40 }) === PLANT_STAGES - 1);
});

test('dust settles by itself and sweeping it is worth a little', () => {
  const state = having(rich(6), 'broom');
  assert.equal(dust(state), 4);
  const clean = sweep(state);
  assert.equal(dust(clean), 0);
  assert.equal(sweep(clean), clean);
  assert.equal(dust({ ...clean, day: 8 }), 2);
});

test('the washing-up piles up to three plates', () => {
  const state = patchLife(rich(), 'stats', { meals: 9 });
  assert.equal(dishes(state), 3);
  assert.equal(dishes(washUp(state)), 0);
});

test('the fridge keeps a second plate for three days', () => {
  assert.deepEqual(keepSome(rich(), 'dal_rice').life.flat.leftovers, []);
  const state = keepSome(having(rich(9, { health: 40 }), 'fridge'), 'dal_rice');
  assert.equal(state.life.flat.leftovers.length, 1);
  assert.ok(eatLeftovers(state).health > 50);
  const old = eatLeftovers({ ...state, day: 14 });
  assert.equal(old.health, 40);
  assert.deepEqual(old.life.flat.leftovers, []);
});

test('small pleasures count once and cannot be milked', () => {
  const state = having(rich(), 'kettle', 'tv', 'bookshelf', 'mirror');
  const tea = boilKettle(state);
  assert.equal(boilKettle(tea), tea);
  const dark = { ...state, meterUnits: 9999 };
  assert.equal(boilKettle(dark), dark, 'not without power');
  assert.equal(comb(comb(state)).life.skills.charm, comb(state).life.skills.charm);
  const page = readPage(state, 'stars');
  assert.ok(page.life.skills.smarts > state.life.skills.smarts);
  assert.equal(readPage(page, 'love').life.skills.smarts, page.life.skills.smarts, 'one a day');
  const twice = watch(watch(state, 'fish'), 'fish');
  assert.ok(seen(twice, 'fish') && !seen({ ...twice, day: 10 }, 'fish'));
});

test('practice opens songs and hardens fingertips', () => {
  let state = having(rich(1), 'guitar');
  const start = state.life.skills.charm;
  for (let day = 1; day <= 14; day++) state = played({ ...state, day }, 'tap', 0.8).state;
  assert.equal(tierOf(state), TIERS.length - 1);
  assert.equal(songsOpen(state), SONGS.length);
  assert.equal(untilNext(state), null);
  assert.ok(state.life.skills.charm > start);
  assert.equal(NEIGHBOURS.length, TIERS.length);
  assert.equal(touch(0.12, 0), 'dull');
  assert.equal(touch(0.12, 3), 'clean');
  assert.equal(share(['clean', 'dull', 'missed', 'missed']), 0.375);
  assert.equal(share(['clean', 'clean'], 40), 0, 'hitting everything is not a song');
});

test('every song fits four strings and half a minute', () => {
  for (const { notes, title } of SONGS) {
    assert.ok(notes.every(({ string, hz }) => string < STRINGS && hz > 80), title);
    assert.ok(notes.at(-1)!.at < 32 && notes.length >= 12, `${title} ${notes.at(-1)!.at}`);
    assert.ok(new Set(notes.map(({ string }) => string)).size >= 3, title);
  }
});

test('typing pays a little, twice a day', () => {
  let state = having(rich(), 'pc');
  assert.equal(nextJob(state).lines.length, LINES);
  assert.equal(wage(LINES, 0, 30), LINES * RATES.line + RATES.quick);
  assert.ok(wage(LINES, 90, 300) >= LINES);
  for (let i = 0; i < 4; i++) state = handIn(state, LINES, 0, 40);
  assert.equal(jobsLeft(state), 0);
  assert.equal(state.balanceInr, 100_000 + JOBS_A_DAY * wage(LINES, 0, 40));
});

test('every line has one wrong word that can be typed', () => {
  for (const { lines, name } of CLIENTS) {
    assert.ok(lines.length >= LINES);
    for (const [text, right] of lines) {
      assert.equal(text.split('[').length, 2, `${name}: ${text}`);
      assert.match(right, /^[a-z]+$/);
    }
  }
});

test('there is a page for every evening of a fortnight, and seven channels every day', () => {
  assert.equal(PAGES.length, 12);
  for (let day = 1; day <= 56; day++) {
    const guide = programmes(rich(day));
    assert.equal(guide.length, 7);
    assert.ok(guide.every(({ lines }) => lines.length >= 3 && lines.every(line => !/undefined|NaN/.test(line))), `day ${day}`);
  }
});

test('belongings change the day they were bought for', () => {
  const evening = rich(9, { minuteOfDay: 22 * 60, zone: 'room', health: 40, groceries: 5, gasPercent: 80 });
  const furnished = having(evening, 'mattress', 'fairylights', 'cooker', 'fridge');
  const tired = (state: SimState): SimState => patchLife(state, 'needs', { energy: 10, fun: 20 });
  assert.ok(applySleep(tired(furnished)).life.needs.energy >= applySleep(tired(evening)).life.needs.energy);
  assert.ok(applySleep(tired(furnished)).life.needs.fun > applySleep(tired(evening)).life.needs.fun);
  assert.ok(applyMeal(furnished, 'dal_rice').health > applyMeal(evening, 'dal_rice').health);
  assert.equal(applyMeal(furnished, 'dal_rice').life.flat.leftovers.length, 1);
  const tuned = having(rich(9, { petrolL: 3 }), 'carburettor');
  assert.ok(burnPetrol(tuned, 9000).petrolL > burnPetrol(rich(9, { petrolL: 3 }), 9000).petrolL);
});

test('the shirt in the window dries sooner in summer than in the rain, and there is one from the first morning', () => {
  assert.equal(typeof shirtWet({ day: 1, minuteOfDay: 420 }), 'boolean');
  const hoursWet = (from: number, to: number): number => {
    let hours = 0;
    for (let day = from; day <= to; day++) for (let hour = 0; hour < 24; hour += 2) hours += Number(shirtWet({ day, minuteOfDay: hour * 60 }));
    return hours;
  };
  assert.ok(hoursWet(36, 41) < hoursWet(48, 53));
});
