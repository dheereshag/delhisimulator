import assert from 'node:assert/strict';
import test from 'node:test';
import { ACT_IDS } from '../minigames/outing/act.ts';
import { STAGES } from '../places.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import {
  ARRIVES, bedPrice, budgetFor, budgetUsed, buyCard, buyWare, canPay, CONTENT, cost, deliverMail, didHere, doDeed, eatDish, feedFree, FLUENT, hasWare, hearChapter, hearWord, inMomos, isFriend, isOpen, knows,
  LAND_IDS, LANDS, landsOf, learnManner, manner, MOMENTS, nextChapter, onTheHouse, openStay, patchStay, planDone, planFor, possible, priceOf, rewardPlan, sayWord, scaled, sitThere, sleepThere, stayOf, uses, wordFor,
} from './abroad.ts';
import { callNow, closeStay, delhiMinute, hasHabit, officeRings, practise, presents, rentAway, ringHome, sendRent, unpack } from './abroad/home.ts';
import { PICTURES } from './abroad/pictures.ts';
import { companionOf, eveningFor, remarked, remarkOn, spendEvening } from './abroad/company.ts';
import { dayThereIs, falling, seasonThere, skyAround, skyThere, warmthThere } from './abroad/sky.ts';
import { bondOf, WOMAN_IDS } from './dating/state.ts';
import { lifeSchema } from './index.ts';
import { arrived, booked, CLOCKS, departed, dueHome, ended, HEAD_START, homeward, patchTrip, type Country } from './journey.ts';
import { changeNeeds } from './needs.ts';
import { COUNTRIES, patchPapers } from './papers.ts';

const there = (country: Country, day = 10): SimState =>
  openStay({ ...arrived(departed(booked({ ...patchPapers(createInitialState(), { stage: 'issued' }), day, balanceInr: 300000 }, country, day, day + 3))), phase: 'exploring' });
const at = (state: SimState, day: number, hour: number): SimState => openStay({ ...state, day, minuteOfDay: hour * 60 });
const deeds = (country: Country) => landsOf(country).flatMap(land => CONTENT[land].deeds.map(deed => ({ land, deed })));
const locals = (country: Country) => landsOf(country).flatMap(land => CONTENT[land].people.map(who => ({ land, who })));

test('every country has enough to do, people with stories, and somebody\'s uncle', () => {
  for (const country of COUNTRIES) {
    const acts = deeds(country).flatMap(({ deed }) => deed.act ?? []);
    assert.ok(deeds(country).length >= 6, country);
    assert.ok(new Set(acts).size >= 2 && acts.every(act => ACT_IDS.includes(act)), country);
    assert.ok(locals(country).filter(({ who }) => who.chapters.length >= 2).length >= 3, country);
    assert.ok(locals(country).some(({ who }) => who.uncle), country);
    assert.ok(landsOf(country).some(land => CONTENT[land].quiet.length), country);
  }
});

test('everything stands on its picture, and every reference leads somewhere', () => {
  for (const land of LAND_IDS) {
    const { counters, people, manners, quiet, shop, card, bed, wares } = CONTENT[land];
    const [, , w, h] = STAGES[land].rect;
    const points = [...counters, ...CONTENT[land].deeds, ...people, ...quiet, shop, card, bed, LANDS[land]].map(one => one.at);
    for (const [x, y] of points) assert.ok(x > 0 && x < w && y > 100 && y < h, `${land} ${x},${y}`);
    const known = new Set(['bed', ...CONTENT[land].deeds.map(({ id }) => id), ...counters.flatMap(({ dishes }) => dishes.map(({ id }) => 'food:' + id)), ...landsOf(LANDS[land].country).flatMap(id => CONTENT[id].quiet.map(one => 'quiet:' + one.id))]);
    for (const { id, chapters } of people) for (const { after, hint } of chapters) assert.ok(!after || (known.has(after) && hint), `${land} ${id} ${after}`);
    for (const { manner: id } of [...counters, ...CONTENT[land].deeds]) assert.ok(!id || manners.some(one => one.id === id), `${land} ${id}`);
    assert.ok(wares.length >= 3 && wares.every(({ kg }) => kg > 0));
  }
  const ids = LAND_IDS.flatMap(land => CONTENT[land].people.map(({ id }) => id));
  assert.equal(new Set(ids).size, ids.length);
});

test('photographs are of things on the picture, or of things that move', () => {
  for (const { id, box, look, page } of PICTURES) assert.ok(look || (box && box[0] + box[2] <= STAGES[page].rect[2] && box[1] >= 0), id);
  for (const land of LAND_IDS) assert.ok(PICTURES.filter(({ page }) => page === land).length >= 3, land);
});

test('a price is paid in rupees, counted in momos and held against the promise of the day', () => {
  const start = there('japan');
  const dish = CONTENT.tokyo.counters[0].dishes[0];
  const fed = eatDish(start, 'tokyo', dish, dish.price);
  assert.equal(start.balanceInr - fed.balanceInr, cost(start, 'japan', dish.price));
  assert.equal(stayOf(fed).spent, cost(start, 'japan', dish.price));
  assert.ok(inMomos(cost(start, 'japan', dish.price)) >= 1);
  assert.equal(priceOf(dish, 20, 20 * 60), dish.price / 2);
  assert.equal(canPay({ ...start, balanceInr: 0 }, 'japan', dish.price), false);
  const promised = patchStay(fed, { budget: 1000, spent: 500 });
  assert.equal(budgetUsed(promised), 0.5);
  assert.equal(stayOf(at(fed, 11, 9)).spentToday, 0);
  assert.equal(stayOf(at(fed, 11, 9)).spent, stayOf(fed).spent);
});

test('things have their hours, their weather and their season', () => {
  const start = there('japan');
  assert.ok(isOpen([18, 26], { ...start, minuteOfDay: 60 }));
  assert.ok(!isOpen([18, 26], { ...start, minuteOfDay: 180 }));
  assert.ok(!possible(start, 'tokyo', { seasons: ['rainy'] }) && possible(start, 'tokyo', { seasons: [seasonThere(10)] }));
  const wet = Array.from({ length: 56 * 24 }, (_, i) => ({ ...start, day: 1 + Math.floor(i / 24), minuteOfDay: i % 24 * 60 })).find(({ day, minuteOfDay }) => skyThere('london', day, minuteOfDay).rain > 0.05)!;
  assert.ok(possible(wet, 'london', { sky: 'wet' }) && !possible(wet, 'london', { sky: 'dry' }));
});

test('a year has blossoms, rain, leaves and snow, and Delhi keeps its own sky', () => {
  const days = Array.from({ length: 56 }, (_, i) => i + 1);
  assert.equal(new Set(days.map(seasonThere)).size, 5);
  assert.ok(days.some(day => dayThereIs('tokyo', day) === 'snow') && days.some(day => dayThereIs('alps', day) === 'snow'));
  assert.ok(days.every(day => dayThereIs('singapore', day) !== 'snow' && warmthThere('singapore', day, 840) > 24));
  for (const day of days) for (const land of LAND_IDS) assert.ok(falling(land, day, 700) >= 0 && falling(land, day, 700) <= 1);
  assert.notDeepEqual(skyAround('tokyo', 'elsewhere', 48, 900), skyAround(null, null as never, 48, 900));
});

test('a word is heard, used and in the end comes by itself', () => {
  let state = there('japan');
  assert.equal(knows(state, 'tokyo', 'thanks'), false);
  state = hearWord(state, 'tokyo', 'thanks');
  assert.ok(knows(state, 'kyoto', 'thanks'), 'the language goes with him to the next town');
  for (let i = 0; i < FLUENT; i++) state = sayWord(state, 'tokyo', 'thanks');
  assert.equal(uses(state, 'kyoto', 'thanks'), FLUENT);
  assert.equal(MOMENTS.length, 4);
});

test('each word is asked once a day, so nobody learns a language at one counter', () => {
  const moments = ['hello', 'thanks'] as const;
  let state = there('japan');
  const first = wordFor(state, 'tokyo', moments)!;
  state = sayWord(state, 'tokyo', first, true);
  const second = wordFor(state, 'tokyo', moments)!;
  assert.notEqual(first, second);
  state = sayWord(state, 'tokyo', second, true);
  assert.equal(wordFor(state, 'tokyo', moments), null);
  assert.ok(wordFor(at(state, state.day + 1, 11), 'tokyo', moments));
});

test('an empty wallet finds one meal and a chair, and no debts', () => {
  const poor = { ...changeNeeds(at(there('japan'), 10, 21), { energy: -60 }), balanceInr: 0 };
  const counter = LAND_IDS.filter(land => LANDS[land].country === 'japan').flatMap(land => CONTENT[land].counters.map(one => ({ land, one }))).find(({ land, one }) => onTheHouse(poor, land, one));
  assert.ok(counter);
  const fed = feedFree(poor, counter.land, counter.one);
  assert.equal(fed.balanceInr, 0);
  assert.ok(!onTheHouse(fed, counter.land, counter.one));
  assert.ok(!onTheHouse({ ...poor, balanceInr: 50000 }, counter.land, counter.one));
  const morning = sitThere(poor);
  assert.equal(morning.balanceInr, 0);
  assert.equal(morning.day, 11);
  const energy = (state: SimState): number => state.life.needs.energy;
  assert.ok(energy(morning) > energy(poor) && energy(morning) < energy(sleepThere({ ...poor, balanceInr: 50000 }, 'tokyo')));
});

test('a bed is paid by the night, also by whoever wakes too early', () => {
  const evening = at(there('japan'), 10, 22);
  assert.ok(bedPrice(evening, 'tokyo') > 0);
  const early = sleepThere(evening, 'tokyo');
  const back = { ...early, minuteOfDay: 4 * 60 };
  assert.equal(bedPrice(back, 'tokyo'), 0);
  assert.ok(sleepThere(back, 'tokyo').minuteOfDay >= 6 * 60);
  assert.ok(bedPrice(at(early, early.day, 22), 'tokyo') > 0);
});

test('manners are wrong once, and then his', () => {
  const [{ id }] = CONTENT.tokyo.manners;
  const wrong = learnManner(there('japan'), id, 1);
  assert.equal(manner(wrong, id), 1);
  assert.equal(manner(learnManner(wrong, id, 2), id), 2);
});

test('a story goes on after a pause and after what it asks for, and ends in letters', () => {
  for (const land of LAND_IDS) for (const who of CONTENT[land].people) {
    let state = there(LANDS[land].country);
    for (const { after } of who.chapters) {
      let next = nextChapter(state, land, who);
      if (after) {
        assert.ok(next && 'hint' in next, who.id);
        const [kind, id] = after.includes(':') ? after.split(':') : ['deed', after];
        state = kind === 'quiet' ? { ...state, life: { ...state.life, abroad: { ...state.life.abroad, found: [...state.life.abroad.found, id] } } }
          : { ...state, life: { ...state.life, outings: { ...state.life.outings, doneOn: { ...state.life.outings.doneOn, [`abroad:${land}:${after}`]: state.day } } } };
        next = nextChapter(state, land, who);
      }
      assert.ok(next && 'chapter' in next, `${who.id} after ${after}`);
      state = { ...hearChapter(state, who, next.chapter), day: state.day + 1 };
    }
    assert.ok(isFriend(state, who) && nextChapter(state, land, who) === null);
    const later = deliverMail({ ...state, day: 60 });
    assert.equal(later.life.social.messages.filter(({ from }) => from === who.name).length > 0, !!who.letters?.length, who.id);
    assert.deepEqual(later.life.abroad.mail, []);
  }
});

test('the plan holds three things of today, and pays once', () => {
  for (const country of COUNTRIES) for (let day = 10; day < 14; day++) {
    const state = at(there(country), day, 9);
    const plan = planFor(state);
    assert.equal(new Set(plan.map(({ id }) => id)).size, 3, country);
    const done = plan.reduce((next, { land, id }) => doDeed(next, land, { ...CONTENT[land].deeds.find(one => one.id === id)!, minutes: 0 }), state);
    assert.ok(planDone(done), `${country} ${day}`);
    assert.equal(planDone(rewardPlan(done)), false);
  }
});

test('a bad go is worth little, and never costs the pleasure of having tried', () => {
  assert.deepEqual(scaled({ fun: 20, energy: -8, xp: { charm: 10 } }, 0), { cash: 0, fun: 3, energy: -8, xp: { charm: 0 } });
  assert.equal(scaled({ fun: 20 }, 1).fun, 20);
});

test('nobody sleeps through his plane', () => {
  for (const country of COUNTRIES) for (const land of landsOf(country)) {
    const evening = changeNeeds(at(there(country), 12, 23.5), { energy: -80 });
    const woken = sleepThere(evening, land);
    assert.equal(woken.day, 13, land);
    assert.ok(woken.minuteOfDay < CLOCKS[country].home - HEAD_START && !dueHome(woken), `${land} ${woken.minuteOfDay}`);
    assert.ok(woken.life.needs.energy > 40, `${land} ${woken.life.needs.energy}`);
    assert.ok(stayOf(woken).spent > 0 && stayOf(woken).nights === 1);
    assert.ok(didHere(woken, `abroad:${land}:bed`));
  }
});

test('the hours in Delhi are different ones, for Mum and for the office', () => {
  const state = { ...there('japan'), minuteOfDay: 12 * 60 };
  assert.equal(delhiMinute(state, 'japan'), 8.5 * 60);
  assert.equal(callNow({ ...state, minuteOfDay: 6 * 60 }, 'japan').beats[0], 'WHO HAS DIED?');
  assert.equal(stayOf(ringHome(state, 'japan')).called, state.day);
  assert.equal(officeRings(state, 'japan'), false);
  assert.equal(officeRings({ ...state, day: 11, minuteOfDay: 16 * 60 }, 'japan'), true);
  assert.equal(officeRings({ ...state, day: 14, minuteOfDay: 16 * 60 }, 'japan'), false);
});

test('he comes home with presents, a habit and a promise that he has kept', () => {
  let state = patchStay(there('japan'), { budget: budgetFor('japan', 0.75) });
  const ware = CONTENT.tokyo.wares.find(one => one.for)!;
  state = buyCard(buyWare(state, 'tokyo', ware), 'tokyo');
  assert.ok(hasWare(state, ware));
  for (const { land, deed } of deeds('japan').slice(0, 6)) state = doDeed(state, land, { ...deed, price: 0, minutes: 0 });
  const closed = closeStay({ ...state, day: 13 }, 'japan');
  assert.ok(closed.kept && closed.habit && hasHabit(closed.state, 'japan'));
  const home = ended(homeward(closed.state));
  assert.equal(presents(home).length, 1);
  const unpacked = unpack(home);
  assert.equal(presents(unpacked).length, 0);
  assert.ok(unpacked.life.social.messages.length > home.life.social.messages.length);
  const card = deliverMail({ ...unpacked, day: 14 });
  assert.equal(card.life.social.messages.at(-1)!.from, 'Mum');
  assert.ok(practise(card) && practise(practise(card)!.state) === null);
});

test('rent that falls due while he is away can be sent, once, and only with money', () => {
  const state = { ...there('japan'), rentDueDay: 12 };
  assert.equal(rentAway({ ...state, rentDueDay: 14 }), null);
  const owed = rentAway(state)!;
  const paid = sendRent(state);
  assert.equal(paid.balanceInr, state.balanceInr - owed);
  assert.equal(sendRent(paid), paid);
  const broke = { ...state, balanceInr: owed - 1 };
  assert.equal(sendRent(broke), broke);
  assert.ok(rentAway({ ...state, day: 13 })! > owed);
});

test('a save keeps it, and an older one learns it', () => {
  const state = sayWord(there('britain'), ARRIVES.britain, 'hello');
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(state.life))).abroad, state.life.abroad);
  const { abroad: _, ...older } = createInitialState().life;
  assert.deepEqual(lifeSchema.parse(older).abroad.stay.done, []);
});

test('whoever comes along has a thought for every place, each of them once, and one evening', () => {
  for (const who of WOMAN_IDS) {
    const together = patchTrip(at(there('japan'), 10, 12), { companion: who });
    assert.equal(companionOf(together), who);
    for (const place of ['desk', 'gate', 'cabin', 'belt', ...LAND_IDS]) {
      assert.ok(remarkOn(together, place), `${who} ${place}`);
      assert.equal(remarkOn(remarked(together, place), place), null);
    }
    assert.equal(eveningFor(together), null);
    const night = { ...together, minuteOfDay: 19 * 60 };
    const later = spendEvening(night);
    assert.equal(later.minuteOfDay, 21 * 60);
    assert.ok(bondOf(later, who).trust > bondOf(night, who).trust);
    assert.equal(eveningFor(later), null);
    assert.equal(spendEvening(later), later);
  }
  assert.equal(remarkOn(at(there('japan'), 10, 12), 'tokyo'), null);
});

test('the next journey with the same woman has another evening', () => {
  for (const who of WOMAN_IDS) {
    let state = at(there('japan'), 10, 19);
    const titles: string[] = [];
    for (let journey = 0; journey < 4; journey++) {
      state = patchTrip(state, { companion: who, said: [] });
      titles.push(eveningFor({ ...state, minuteOfDay: 19 * 60 })!.title);
      state = spendEvening({ ...state, minuteOfDay: 19 * 60 });
    }
    assert.equal(new Set(titles.slice(0, 3)).size, 3, who);
    assert.equal(titles[3], titles[0], who);
  }
});
