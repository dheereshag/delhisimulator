import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState as initialState, rentOwed } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { holding, payArrears } from './loans.ts';
import { resume, sit, play, type Bargain, type Move } from './property/bargain.ts';
import { asking, LISTINGS, listingOf, lowest, rentOf } from './property/listings.ts';
import {
  agree, askLonger, askRest, askWitness, billOf, build, callOff, clausesOf, clearTrap, deedOf, fileDeed, giveNotice, handBack, heldOf, HOLDS, homeOf, HOMES, khannaLoan, khannaWaits, leftIn, letTo, LIKED, lodgerRent, mayLet, meet, meetingAt, meetingNow, mend, MOTIONS, moveTo,
  offers, once, owedByPhone, patchHeld, patchProperty, PATIENCE, payHere, payHome, payRental, payToken, propertyOf, readAgreement, refund, remember, repay, rivals, roomForTwo, salePrice, sellHome, settleProperty, stampAt, station, STATIONS, takeFavour, takeHalf, takeHelp, takeKeys, tenancy, toOffice, trapIn, unite, vote,
} from './property.ts';
import { BED, careOf, cargo, fits, type Placed } from './property/loading.ts';
import { RENT } from '../config.ts';
import { settleMidnight } from '../finance.ts';

const rich = (cash = 400_000): SimState => ({ ...initialState(), day: 10, balanceInr: cash, salarySlips: [12_000, 12_000, 12_000] });
const FLAT = listingOf('flat-a')!;
const always = (roll: number) => (): number => roll;
const next = (state: SimState): SimState => settleMidnight({ ...state, day: state.day + 1 });

/** From a handshake to the keys, with the bank paying what he cannot. */
function bought(state: SimState, id = 'flat-a', weeks = 60): SimState {
  const listing = listingOf(id)!;
  let now = payHome(payToken(agree(state, listing, asking(listing), 'own'), true), weeks);
  now = askWitness(askWitness(readAgreement(now, trapIn(id)), 'hired:1'), 'hired:2');
  for (const each of STATIONS) now = each === 'sign' ? fileDeed(now, 'wait') : stampAt(now, each, 10);
  return takeKeys(now);
}

test('the colony flat takes ₹105,000 down, and says so where the story looks', () => {
  const start = payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true);
  const { token, now } = billOf(propertyOf(start).deal!);
  assert.equal(now + token, 105_000);
  const paid = payHome(start, 200);
  assert.equal(rich().balanceInr - paid.balanceInr, 105_000);
  assert.equal(paid.life.quests.flatPaid, 105_000);
  assert.equal(paid.life.loans.active[0].principal, 225_000);
});

test('a loan never takes more than half of what he earns, and paying never leaves less than nothing', () => {
  const poor = payToken(agree({ ...rich(), salarySlips: [3000, 3000, 3000] }, FLAT, asking(FLAT), 'own'), true);
  assert.ok(offers(poor, propertyOf(poor).deal!).every(({ emi, refusal }) => refusal || emi <= 1000));
  assert.equal(payHome(poor, 60), poor);
  const short = payToken(agree(rich(100_000), FLAT, asking(FLAT), 'own'), true);
  assert.equal(payHome(short, 200), short);
  const all = payToken(agree(rich(329_999), FLAT, asking(FLAT), 'own'), true);
  assert.equal(payHome(all, 0), all, 'one rupee short is short');
  assert.equal(payHome({ ...all, balanceInr: all.balanceInr + 1 }, 0).balanceInr, 0);
});

test('without a receipt the seller may remember another buyer; with one he never does', () => {
  const morning = (receipt: boolean, day: number): number => {
    const deal = payToken(agree({ ...rich(), day }, FLAT, 280_000, 'own'), receipt);
    return propertyOf(remember({ ...deal, day: day + 1 })).deal!.price;
  };
  const days = Array.from({ length: 40 }, (_, day) => day + 5);
  assert.ok(days.every(day => morning(true, day) === 280_000));
  const dearer = days.filter(day => morning(false, day) > 280_000).length;
  assert.ok(dearer > 8 && dearer < 32);
});

test('a purchase goes through every office once and ends with keys', () => {
  const state = bought(rich());
  assert.equal(propertyOf(state).deal, null);
  assert.deepEqual(heldOf(state, 'flat')!.open, ['society', 'power']);
  assert.equal(homeOf(state).id, 'room', 'owning is not living there');
  assert.equal(agree(state, listingOf('flat-b')!, 1, 'own'), state, 'one of each kind');
  assert.equal(station(state), null);
});

test('nobody signs without two witnesses and a read agreement', () => {
  const paid = payHome(payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true), 60);
  const one = askWitness(paid, 'hired:1');
  assert.equal(askWitness(one, 'hired:1'), one);
  assert.equal(propertyOf(askWitness(one, 'hired:2')).deal!.step, 'papers');
  assert.equal(propertyOf(toOffice(readAgreement(askWitness(one, 'hired:2'), 'price'))).deal!.step, 'registry');
});

test('every agreement hides one line, and whoever signs it lives with the thing until it is dealt with', () => {
  for (const { id } of LISTINGS) assert.equal(clausesOf(id).filter(clause => clause.id === trapIn(id)).length, 1, id);
  const paid = payHome(payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true), 60);
  let state = toOffice(askWitness(askWitness(readAgreement(paid, 'none'), 'hired:1'), 'hired:2'));
  for (const each of STATIONS) state = each === 'sign' ? fileDeed(state, 'wait') : stampAt(state, each, 10);
  state = takeKeys(state);
  assert.equal(leftIn(state, 'flat'), trapIn('flat-a'));
  assert.equal(clearTrap({ ...state, balanceInr: 10 }, 'flat', 900).balanceInr, 10);
  assert.equal(leftIn(clearTrap(state, 'flat', 900), 'flat'), null);
  assert.equal(leftIn(bought(rich()), 'flat'), null);
});

test('Bittu shows the same home once a day', () => {
  const morning = { ...rich(), minuteOfDay: 600 };
  assert.equal(meetingAt(meet(morning, FLAT)), FLAT);
  const seen = { ...morning, life: { ...morning.life, property: { ...propertyOf(morning), viewed: { 'flat-a': { on: 10, found: [], checked: [], tries: 1 } } } } };
  assert.equal(meet(seen, FLAT), seen);
  assert.equal(meetingAt(meet({ ...seen, day: 11 }, FLAT)), FLAT);
});

test('renting costs two and a half months, and the first month is already in it', () => {
  const agreed = agree(rich(), FLAT, rentOf(FLAT), 'rent');
  const paid = payRental(agreed);
  assert.equal(agreed.balanceInr - paid.balanceInr, 35_000);
  const living = moveTo(takeKeys(paid), 'flat');
  assert.deepEqual([tenancy(living).how, tenancy(living).amount, living.rentDueDay], ['rent', 14_000, 40]);
  assert.equal(tenancy(rich()).amount, 4500);
});

test('Mum’s money comes with her name, and everybody can be paid back', () => {
  const start = payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true);
  const helped = takeHelp(start, 'mom');
  assert.equal(helped.balanceInr - start.balanceInr, 20_000);
  assert.equal(billOf(propertyOf(start).deal!).now - billOf(propertyOf(helped).deal!).now, 3000);
  assert.equal(takeHelp(helped, 'mom'), helped);
  assert.equal(takeHelp(start, 'rohit'), start, 'not from somebody he hardly knows');
  assert.deepEqual(propertyOf(repay(helped, 'mom')).owes, {});
});

test('money lent for a home goes back when there is no home', () => {
  const start = payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true);
  const off = callOff(takeHelp(start, 'mom'));
  assert.equal(off.balanceInr, start.balanceInr);
  assert.deepEqual([propertyOf(off).owes, propertyOf(off).deal, once(off, 'help-mom')], [{}, null, false]);
});

test('moving to and fro does not make a month free, and two rented homes are one too many', () => {
  const owner = moveTo(bought(rich()), 'flat');
  assert.equal(owner.rentDueDay, owner.day + 30);
  assert.equal(moveTo(owner, 'room').rentDueDay, owner.day + 7);
  assert.equal(moveTo(moveTo(owner, 'room'), 'flat').rentDueDay, owner.day + 7);
  const tenant = takeKeys(payRental(agree(rich(), FLAT, rentOf(FLAT), 'rent')));
  assert.equal(heldOf(settleProperty({ ...tenant, day: 10 + HOLDS - 1 }), 'flat')?.how, 'rent');
  const gone = settleProperty({ ...tenant, day: 10 + HOLDS });
  assert.deepEqual([heldOf(gone, 'flat'), gone.balanceInr - tenant.balanceInr], [null, 14_000]);
  assert.equal(handBack(owner, 'flat'), owner, 'only what is rented can be given back');
});

test('after six unpaid weeks the bank takes the home, he is back in Room 11, and then it is sold', () => {
  let state = moveTo(bought(rich()), 'flat');
  const asset = deedOf('flat', heldOf(state, 'flat')!.since);
  let warned = false;
  while (holding(state, asset) === 'his') {
    state = next({ ...state, balanceInr: 0, rentDueDay: state.day + 30 });
    warned ||= khannaWaits(state);
    assert.ok(state.day < 80);
  }
  assert.ok(warned, 'Mr. Khanna came first');
  assert.equal(homeOf(state).id, 'room');
  assert.ok(once(state, 'turned-out') && heldOf(state, 'flat'), 'still on paper, for a week');
  const back = payArrears({ ...state, balanceInr: 100_000 }, state.life.loans.active[0].id);
  assert.equal(holding(back, asset), 'his');
  for (let i = 0; i < 8; i++) state = next({ ...state, balanceInr: 0 });
  assert.equal(heldOf(state, 'flat'), null);
  assert.equal(holding(state, asset), 'lost');
  assert.ok(state.balanceInr >= 0);
  assert.notEqual(agree({ ...rich(), life: state.life }, FLAT, 1, 'own'), state, 'he can try again');
});

test('Mr. Khanna can give three weeks once, and a longer loan once', () => {
  const state = moveTo(bought(rich()), 'flat');
  const loan = khannaLoan(state)!;
  const paused = askRest(state);
  assert.equal(khannaLoan(paused)!.dueDay, loan.dueDay + 21);
  assert.equal(askRest(paused), paused);
  const longer = askLonger(paused);
  assert.ok(khannaLoan(longer)!.emi < loan.emi);
  assert.equal(askLonger(longer), longer);
});

test('a tower comes late, sooner for people who go together, and the money can come back', () => {
  const tower = listingOf('flat-tower')!;
  const waiting = { ...rich(), life: rich().life };
  let state = payHome(payToken(agree(waiting, tower, asking(tower), 'own'), true), 60);
  state = askWitness(askWitness(readAgreement(state, trapIn('flat-tower')), 'hired:1'), 'hired:2');
  for (const each of STATIONS) state = each === 'sign' ? fileDeed(state, 'wait') : stampAt(state, each, 10);
  const { promised, readyOn } = propertyOf(state).deal!;
  assert.ok(readyOn - promised >= 21);
  assert.equal(unite(state), state, 'not before it is late');
  const late = { ...state, day: promised + 8 };
  assert.ok(propertyOf(unite(late)).deal!.readyOn < readyOn);
  assert.equal(propertyOf(build({ ...state, day: readyOn })).deal!.step, 'keys');
  const back = refund(late);
  assert.equal(propertyOf(back).deal, null);
  assert.equal(back.life.loans.active.length, 0);
  assert.equal(back.life.quests.flatPaid, 0);
});

test('a landlord waits a month and no longer', () => {
  let state = moveTo(takeKeys(payRental(agree(rich(), FLAT, rentOf(FLAT), 'rent'))), 'flat');
  while (homeOf(state).id === 'flat') state = next({ ...state, balanceInr: 100 });
  assert.equal(state.day, 40 + PATIENCE + 1);
  assert.equal(heldOf(state, 'flat'), null);
});

test('nobody is quicker for a home that is his already', () => {
  let state: SimState = { ...bought(meet({ ...rich(), minuteOfDay: 600 }, FLAT)), minuteOfDay: 600 };
  state = patchProperty(state, { viewed: { 'flat-a': { on: 10, found: [], checked: [], tries: 4 } } });
  for (let day = 12; day < 80; day++) state = rivals({ ...state, day });
  assert.deepEqual(propertyOf(state).gone, {});
});

test('a lodger who is behind can pay half, or in kind, and is even with him afterwards', () => {
  const home = moveTo(bought(rich()), 'flat');
  const behind = letTo(home, 'flat', 'poet');
  const lodger = { ...heldOf(behind, 'flat')!.lodger!, behind: 2 };
  const late = patchHeld(behind, 'flat', { lodger });
  assert.equal(takeHalf(late, 'flat').balanceInr - late.balanceInr, lodger.rent);
  assert.equal(heldOf(takeHalf(late, 'flat'), 'flat')!.lodger!.behind, 0);
  assert.equal(takeFavour(late, 'flat').balanceInr, late.balanceInr);
  assert.equal(heldOf(takeFavour(late, 'flat'), 'flat')!.lodger!.behind, 0);
  assert.equal(takeHalf(behind, 'flat'), behind, 'nothing is owed');
  const away = moveTo(late, 'room');
  assert.equal(takeFavour(away, 'flat'), away, 'a tenant across town brings no dinner');
});

test('a tenant pays for the whole home, a lodger for one room, and there is not always a room', () => {
  const owner = bought(rich());
  assert.ok(lodgerRent(owner, 'flat', 'nurse') > lodgerRent(moveTo(owner, 'flat'), 'flat', 'nurse') * 2);
  const let1 = letTo(owner, 'flat', 'banker');
  assert.equal(mayLet(let1, heldOf(let1, 'flat')!), false);
  const sunday = settleProperty({ ...let1, day: 14 });
  assert.ok(sunday.balanceInr > let1.balanceInr);
  const late = settleProperty({ ...letTo({ ...owner, day: 13 }, 'flat', 'banker'), day: 14 });
  assert.ok(late.balanceInr - owner.balanceInr < (sunday.balanceInr - let1.balanceInr) / 2, 'one day is not a week');
  const flat = moveTo(owner, 'flat');
  assert.deepEqual([roomForTwo(rich()), roomForTwo(flat), roomForTwo(letTo(flat, 'flat', 'nurse'))], [false, true, false]);
  assert.ok(roomForTwo(giveNotice(letTo(flat, 'flat', 'nurse'), 'flat')));
});

test('faults that nobody found come out one by one, and stay mended', () => {
  let state = moveTo(bought(rich()), 'flat');
  while (!Object.keys(heldOf(state, 'flat')!.broken).length) state = settleProperty({ ...state, day: state.day + 1 });
  const fixed = mend(state, 'flat', 'water', true);
  assert.ok(fixed.balanceInr < state.balanceInr);
  assert.deepEqual([heldOf(fixed, 'flat')!.broken, heldOf(fixed, 'flat')!.faults], [{}, []]);
});

test('selling pays the bank first, and nobody sells the floor under his feet', () => {
  const owner = bought(rich());
  assert.equal(sellHome(moveTo(owner, 'flat'), 'flat').balanceInr, owner.balanceInr);
  const sold = sellHome(owner, 'flat');
  assert.equal(sold.life.loans.active.length, 0);
  assert.ok(sold.balanceInr > owner.balanceInr && sold.balanceInr < owner.balanceInr + salePrice(owner, 'flat'));
});

test('one vote on a Sunday morning', () => {
  const state = { ...moveTo(bought(rich()), 'flat'), day: 14, minuteOfDay: 690 };
  assert.ok(meetingNow(state));
  assert.ok(!meetingNow(vote(state, true)));
  assert.ok(vote({ ...state, balanceInr: 50 }, true).balanceInr >= 0);
  assert.ok(vote(state, true, true).life.skills.charm > state.life.skills.charm);
  let year = state;
  for (let week = 0; week < MOTIONS.length; week++) year = vote({ ...year, day: 14 + week * 7 }, true);
  assert.equal(Object.keys(propertyOf(year).society.motions).length, MOTIONS.length, 'nothing is voted on twice before everything has been');
  assert.ok(propertyOf(year).society.standing >= LIKED && tenancy(year).amount < HOMES.flat.upkeep);
});

test('walking away before the money changes hands costs the token at most', () => {
  const agreed = agree(rich(), FLAT, 250_000, 'own');
  assert.equal(callOff(agreed).balanceInr, rich().balanceInr);
  assert.equal(callOff(payToken(agreed, true)).balanceInr, rich().balanceInr - 5000);
});

test('a bargain never goes below what the seller would take, however it is played', () => {
  const moves: Move[] = ['silence', 'offer', 'walk', 'mum', 'card:pillar', 'card:water'];
  for (const listing of LISTINGS) for (let game = 0; game < 40; game++) {
    let table: Bargain = sit(listing, listing.faults, always(game / 40));
    for (let i = 0; i < 12 && table.over === 'none'; i++) table = play(table, listing, listing.faults, moves[(game * 7 + i * 5) % moves.length], always((game * 13 + i * 29) % 40 / 40));
    assert.ok(table.price >= lowest(listing, listing.faults) && table.price <= table.asked, listing.id);
  }
});

test('whatever he finds while the seller waits is a new card, and the price stays where it was', () => {
  const table = play(sit(FLAT, ['water'], always(0.5)), FLAT, ['water'], 'card:water', always(0.5));
  const again = resume(table, FLAT, ['water'], ['water', 'pillar']);
  assert.deepEqual([again.cards, again.price, again.patience], [['pillar'], table.price, table.patience]);
});

test('faults are worth more than charm, and each rung costs more than the last', () => {
  const quiet = play(sit(FLAT, [], always(0.5)), FLAT, [], 'silence', always(0.5));
  const armed = play(sit(FLAT, FLAT.faults, always(0.5)), FLAT, FLAT.faults, 'card:pillar', always(0.5));
  assert.ok(armed.price < quiet.price);
  const prices = (['kitchenette', 'flat', 'floor', 'villa'] as const).map(id => HOMES[id].price);
  assert.deepEqual(prices, prices.toSorted((a, b) => a - b));
});

test('everything he can own fits on one tempo, and cups like to stand next to a mattress', () => {
  const state = rich();
  const all = cargo({ ...state, life: { ...state.life, flat: { ...state.life.flat, owned: ['fridge', 'cooler', 'beanbag', 'guitar', 'bookshelf', 'desk', 'tv', 'plant'] } } });
  const load = all.reduce<Placed[]>((done, piece) => {
    for (const turned of [false, true]) for (let y = 0; y < BED.h; y++) for (let x = 0; x < BED.w; x++) {
      const one = { piece, x, y, turned };
      if (fits(done, one)) return [...done, one];
    }
    return done;
  }, []);
  assert.equal(load.length, all.length);
  const [mattress, cups, trunk] = ['mattress', 'cups', 'trunk'].map(id => all.find(piece => piece.id === id)!);
  const cup = { piece: cups, x: 3, y: 0, turned: false };
  assert.equal(careOf([{ piece: mattress, x: 0, y: 0, turned: false }, cup]), 1);
  assert.ok(careOf([{ piece: trunk, x: 1, y: 0, turned: false }, cup]) < careOf([cup]));
  assert.equal(fits([cup], cup), false);
});

test('the rent for Room 11 can be sent from anywhere, for a little more', () => {
  const away = { ...rich(20_000), day: 34, minuteOfDay: 600 };
  assert.ok(rentOwed(away) > 0);
  assert.equal(owedByPhone(away), rentOwed(away) + RENT.byPhoneInr);
  const paid = payHere(away);
  assert.equal(paid.balanceInr, 20_000 - owedByPhone(away));
  assert.ok(paid.rentDueDay > away.day);
  const short = { ...away, balanceInr: owedByPhone(away) - 1 };
  assert.equal(payHere(short), short);
});

test('a long absence costs ten late days at most', () => {
  const owed = (day: number): number => rentOwed({ ...rich(), day, rentDueDay: 30 });
  assert.equal(owed(55) - owed(50), 0);
});

test('a home that the bank takes before the keys stands still, and goes on once he has paid', () => {
  let state = payHome(payToken(agree(rich(), FLAT, asking(FLAT), 'own'), true), 60);
  state = patchProperty(state, { deal: { ...propertyOf(state).deal!, step: 'keys' } });
  const asset = deedOf('flat', propertyOf(state).deal!.startedOn);
  while (holding(state, asset) === 'his') state = next({ ...state, balanceInr: 0, rentDueDay: state.day + 30 });
  assert.equal(takeKeys(state), state);
  const back = payArrears({ ...state, balanceInr: 100_000 }, state.life.loans.active[0].id);
  assert.ok(heldOf(takeKeys(back), 'flat'));
  while (holding(state, asset) !== 'lost') state = next({ ...state, balanceInr: 0 });
  assert.equal(propertyOf(state).deal, null);
});
