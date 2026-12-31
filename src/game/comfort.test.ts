import assert from 'node:assert/strict';
import test from 'node:test';
import { breathed, buyGear, endure, fireside, gearPrice, gearProblem, hasCold, lostSleep, morningNotice, onSale, strain, tookMedicine, underUmbrella } from './comfort.ts';
import { comfortSchema, type Comfort } from './life/comfort.ts';
import { lifeSchema, patchLife } from './life/index.ts';
import { AIR } from './config.ts';
import { airAt, STAGES } from './places.ts';
import { advanceMinutes, buyItem, connected, createInitialState, currentAqi, buildSnapshot, hasPower } from './simulation.ts';
import type { SimState } from './types.ts';
import { powerCutOn, skyOver } from './weather.ts';

const CLOUDBURST = { day: 5, minuteOfDay: 17 * 60 + 40 };

function outside(change: Partial<SimState>, comfort: Partial<Comfort> = {}): SimState {
  return patchLife({ ...createInitialState(), phase: 'exploring', zone: 'street', rentDueDay: 99, ...change }, 'comfort', comfort);
}

const soakedAfter = (state: SimState, minutes: number): number => advanceMinutes(state, minutes).life.comfort.soaked;

test('a cloudburst drenches him in half an hour unless he has cover, an umbrella or a raincoat', () => {
  assert.ok(soakedAfter(outside(CLOUDBURST), 30) > 90);
  assert.equal(soakedAfter(outside(CLOUDBURST, { covered: true }), 30), 0);
  assert.ok(soakedAfter(outside(CLOUDBURST, { umbrella: 100 }), 30) < 20);
  assert.ok(soakedAfter(outside({ ...CLOUDBURST, riding: true }, { raincoat: true }), 30) < 12);
});

test('nobody holds an umbrella on a scooter', () => {
  const rider = outside({ ...CLOUDBURST, riding: true }, { umbrella: 100 });
  assert.equal(underUmbrella(rider), false);
  assert.ok(soakedAfter(rider, 30) > 90);
});

test('being drenched undoes the shower, and he dries faster at home under a fan', () => {
  const clean = outside(CLOUDBURST);
  clean.hygiene = { ...clean.hygiene, cleanUntil: 99999 };
  assert.ok(advanceMinutes(clean, 30).hygiene.cleanUntil < 99999);
  const home = outside({ day: 3, minuteOfDay: 600, zone: 'room' }, { soaked: 100 });
  const windy = { ...home, devices: { ...home.devices, fanOn: true } };
  assert.ok(soakedAfter(windy, 30) < soakedAfter(home, 30));
});

test('an umbrella wears out in the rain and a mask in the street', () => {
  const later = advanceMinutes(outside(CLOUDBURST, { umbrella: 100, mask: 100 }), 60).life.comfort;
  assert.ok(later.umbrella < 90 && later.umbrella > 60);
  assert.ok(later.mask < 95);
  assert.equal(advanceMinutes(outside({ day: 3 }, { mask: 100, masked: false }), 60).life.comfort.mask, 100);
});

test('a mask on his face keeps out more than half of the smog, and one in his pocket nothing', () => {
  assert.ok(breathed(outside({}, { mask: 50 }), 400) < 200);
  assert.equal(breathed(outside({}, { mask: 50, masked: false }), 400), 400);
  assert.equal(breathed({ ...outside({}, { mask: 50 }), zone: 'room' }, 400), 400);
});

test('heat tires him less in the shade, with a cap or after something cold', () => {
  const noon = { day: 34, minuteOfDay: 14 * 60 };
  const now = (noon.day - 1) * 1440 + noon.minuteOfDay;
  const plain = strain(outside(noon));
  assert.ok(plain > 0.2 && plain <= 0.9);
  for (const help of [{ covered: true }, { cap: true }, { cooledUntil: now + 60 }]) assert.ok(strain(outside(noon, help)) < plain);
  assert.equal(strain(outside({ day: 24, minuteOfDay: 14 * 60 })), 0);
});

test('a winter night costs sleep without a blanket and energy away from the fire', () => {
  const night = { day: 13, minuteOfDay: 3 * 60 };
  const asleep = outside({ ...night, zone: 'room', phase: 'sleeping' });
  assert.ok(lostSleep(asleep) > 0);
  assert.equal(lostSleep(patchLife(asleep, 'comfort', { blanket: true })), 0);
  assert.ok(strain(outside(night)) > 0);
  assert.equal(strain(outside(night, { warmed: true })), 0);
});

test('the villages breathe easier than the city on the same day', () => {
  const noon = { day: 1, minuteOfDay: 12 * 60 };
  assert.ok(currentAqi(outside(noon)) > 300);
  assert.ok(currentAqi(outside(noon, { air: airAt(STAGES.country.rect[0] + 9, STAGES.country.rect[1] + 9) })) < 200);
  assert.ok(skyOver('sky', noon.day, noon.minuteOfDay, 0.4).smog < skyOver('sky', noon.day, noon.minuteOfDay).smog / 2);
});

test('under a real roof or abroad, Delhi’s weather cannot reach him', () => {
  assert.equal(soakedAfter(outside(CLOUDBURST, { away: true }), 30), 0);
  assert.equal(strain(outside({ day: 34, minuteOfDay: 14 * 60 }, { away: true })), 0);
  const smoggy = outside({ day: 1, minuteOfDay: 12 * 60 }, { away: true });
  assert.equal(currentAqi(smoggy), AIR.officeAqi);
  assert.equal(buildSnapshot(smoggy).temperatureC, 24);
});

test('the guard’s fire cheers him up once a night, however long he stays', () => {
  const cold = patchLife(outside({ day: 13, minuteOfDay: 23 * 60 + 45 }, { soaked: 80 }), 'needs', { energy: 40, fun: 40 });
  const once = fireside(cold);
  assert.equal(once.life.comfort.soaked, 0);
  assert.ok(once.life.needs.fun > 45);
  const afterMidnight = fireside(fireside(once));
  assert.equal(afterMidnight.day, 14);
  assert.ok(afterMidnight.life.needs.fun <= once.life.needs.fun);
  assert.ok(fireside({ ...once, minuteOfDay: 22 * 60, day: 14 }).life.needs.fun > once.life.needs.fun);
});

test('a second lemonade has to wait for the first', () => {
  const noon = outside({ day: 34, minuteOfDay: 13 * 60 });
  const cooled = buyGear(noon, 'lemonade');
  assert.equal(noon.balanceInr - cooled.balanceInr, 20);
  assert.equal(buyGear(cooled, 'lemonade'), cooled);
  assert.equal(gearProblem({ ...cooled, minuteOfDay: 14 * 60 + 35 }, 'lemonade'), null);
});

test('the barrow follows the seasons', () => {
  assert.ok(onSale(13).includes('blanket') && !onSale(13).includes('cap'));
  assert.ok(onSale(34).includes('lemonade') && !onSale(34).includes('blanket'));
  assert.ok(onSale(50).includes('umbrella') && !onSale(50).includes('blanket'));
});

test('ordinary weather changes nothing', () => {
  const state = outside({ day: 24, minuteOfDay: 12 * 60 });
  assert.equal(endure(state), state);
});

test('Bablu charges more in the rain and never sells what he cannot use or afford', () => {
  assert.ok(gearPrice(outside(CLOUDBURST), 'umbrella') > gearPrice(outside({ day: 3 }), 'umbrella'));
  const owner = buyGear(outside({ day: 3 }), 'raincoat');
  assert.equal(owner.life.comfort.raincoat, true);
  assert.equal(owner.balanceInr, 6000 - 450);
  assert.equal(buyGear(owner, 'raincoat'), owner);
  assert.ok(gearProblem(outside({ balanceInr: 10 }), 'mask'));
});

test('a cold passes by itself, or at once with aunty’s brew', () => {
  const ill = outside({ day: 6, minuteOfDay: 600 }, { coldFrom: 1, coldUntil: 5 * 1440 + 700 });
  assert.equal(hasCold(ill), true);
  assert.equal(hasCold(advanceMinutes(ill, 120)), false);
  assert.equal(hasCold(buyGear(ill, 'kadha')), false);
  assert.equal(tookMedicine(ill, buyItem(ill, 'clinic', 'medicine')), true);
  assert.equal(tookMedicine(ill, advanceMinutes(ill, 60)), false);
});

test('load-shedding switches him off without the landlady, unless he has an inverter', () => {
  const { from } = powerCutOn(34)!;
  const dark = outside({ day: 34, minuteOfDay: Math.ceil(from) + 5, zone: 'room' });
  assert.equal(hasPower(dark), false);
  assert.equal(connected(dark), true);
  assert.equal(hasPower(patchLife(dark, 'flat', { owned: ['inverter'] })), true);
});

test('mornings that change nothing are not announced', () => {
  const clear = outside({ day: 26 });
  assert.equal(morningNotice({ ...clear, day: 3 }), null);
  assert.ok(morningNotice({ ...clear, day: 5 }));
  assert.ok(morningNotice({ ...clear, day: 12 }));
});

test('saves from before the weather mattered still load', () => {
  const { comfort, ...older } = createInitialState().life;
  assert.deepEqual(lifeSchema.parse(older).comfort, comfort);
  assert.equal(comfortSchema.parse({ umbrella: 40 }).umbrella, 40);
});
