import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSave, restoreState, toSave } from '../save.ts';
import { createInitialState } from '../simulation.ts';
import type { OutfitId, SimState } from '../types.ts';
import { admit, ADDRESSES, didIt, dropParcel, enclaveOf, isAuctionDay, isCharityDay, isOpenDay, KNOWN, mayEnter, nextDay, PARCELS, parcelsLeft, patchEnclave, takeParcel, turnAway, verdict, type Enclave } from './enclave.ts';
import { apply, CLUB_FEE, elected, join, mayInterview, placeInQueue, QUESTIONS, REFEREES, vouch } from './enclave/club.ts';
import { A_NIGHT, buyback, LOTS, lotsOn, sellLot, winLot } from './enclave/lots.ts';
import { advance, finished, rested, STORIES } from './enclave/stories.ts';
import { assetOf, beginSuit, buyCopy, buyInParts, buyPiece, copiesWorn, copyPrice, dressedUp, fit, forSale, hasPiece, own, PIECES, PIECE_IDS, polish, SCENT_DAYS, wardrobe, type PieceId } from './enclave/wardrobe.ts';
import { presence } from './impression.ts';
import { patchLoans, quotes, settleLoans } from './loans.ts';

const clean = (state: SimState): SimState => ({ ...state, hygiene: { ...state.hygiene, cleanUntil: 1e9, breathUntil: 1e9, scentUntil: 1e9 } });
const start = (change: Partial<Enclave> = {}, more: Partial<SimState> = {}): SimState => patchEnclave({ ...clean(createInitialState()), day: 1, minuteOfDay: 720, ...more }, change);
const wearing = (outfit: OutfitId, change: Partial<Enclave> = {}): SimState => start(change, { outfit });

test('the gate reads clothes, and then the man', () => {
  assert.equal(verdict(start()), 'refused');
  assert.equal(verdict(wearing('formal')), 'book');
  assert.equal(verdict(wearing('suit')), 'waved');
  assert.equal(verdict(start({ visits: KNOWN })), 'known');
  assert.equal(verdict(start({ club: { applied: 1, vouched: [], member: true } })), 'known');
  const sweaty = { ...wearing('suit'), hygiene: { ...wearing('suit').hygiene, cleanUntil: 0, breathUntil: 0 } };
  assert.equal(verdict(sweaty), 'refused');
});

test('a pass lasts for a day, and only the first one of the day is a visit', () => {
  const inside = admit(admit(start(), 'book'), 'front');
  assert.equal(mayEnter(inside), 'book');
  assert.equal(enclaveOf(inside).visits, 1);
  assert.equal(mayEnter({ ...inside, day: 2 }), null);
  assert.ok(didIt(turnAway(start()), 'turned'));
});

test('on some days everybody may come in, and none of them fall together', () => {
  const open = nextDay(1, isOpenDay);
  assert.equal(mayEnter(start({}, { day: open, minuteOfDay: 700 })), 'open');
  assert.equal(mayEnter(start({}, { day: open, minuteOfDay: 1200 })), null);
  const charity = nextDay(1, isCharityDay);
  assert.equal(mayEnter(start({}, { day: charity, minuteOfDay: 1100 })), 'charity');
  for (let day = 1; day < 60; day++) assert.ok([isOpenDay(day), isCharityDay(day), isAuctionDay(day)].filter(Boolean).length < 2, `day ${day}`);
});

test('three parcels a day, each with its own door, and each lets him in', () => {
  let state = start();
  const doors = new Set<string>();
  for (let i = 0; i < PARCELS; i++) {
    state = takeParcel(state);
    assert.equal(mayEnter(state), 'parcel');
    const { to } = enclaveOf(state).parcels;
    assert.ok(to! in ADDRESSES);
    doors.add(to!);
    state = dropParcel(state);
  }
  assert.equal(doors.size, PARCELS);
  assert.equal(parcelsLeft(state), 0);
  assert.equal(takeParcel(state), state);
  assert.equal(parcelsLeft({ ...state, day: 2 }), PARCELS);
});

test('real things cost money, copies cost little, and a copy never replaces the real one', () => {
  assert.equal(buyPiece(start({}, { balanceInr: 100 }), 'shoes').balanceInr, 100);
  const rich = start({}, { balanceInr: 100_000 });
  const real = buyPiece(rich, 'linen');
  assert.equal(real.balanceInr, 100_000 - PIECES.linen.price);
  assert.equal(buyCopy(real, 'linen').life.enclave.owns.linen, 'real');
  assert.ok(wardrobe(real).includes('linen') && !wardrobe(rich).includes('linen'));
  assert.ok(copyPrice({ ...rich, outfit: 'suit' }, 'watch') > copyPrice(rich, 'watch'));
  for (const id of PIECE_IDS) assert.ok(PIECES[id].copy < PIECES[id].price / 15, id);
});

test('a jacket on instalments hangs in the wardrobe until the company wants it back', () => {
  const employed = start({}, { phase: 'exploring', day: 22, balanceInr: 30_000, salarySlips: [7000, 7000, 7000] });
  const { weeks } = quotes(employed, 'goods', PIECES.linen.price).find(({ refusal }) => !refusal)!;
  const signed = buyInParts(employed, 'linen', weeks);
  assert.equal(hasPiece(signed, 'linen'), 'real');
  assert.ok(signed.balanceInr > 30_000 - PIECES.linen.price);
  let late = signed;
  while (late.day < 60) late = settleLoans({ ...late, day: late.day + 1, balanceInr: 0 });
  assert.equal(hasPiece(late, 'linen'), null);
  assert.ok(!wardrobe(late).includes('linen'));
});

test('only what he has on can be recognised as a copy', () => {
  const both = own(own(start(), 'suit', 'copy'), 'watch', 'copy');
  assert.deepEqual(copiesWorn(both), ['watch']);
  assert.deepEqual(copiesWorn({ ...both, outfit: 'suit' }), ['suit', 'watch']);
});

test('small things add to a first impression, and perfume runs out', () => {
  const plain = wearing('suit');
  const scented = own(own(plain, 'shoes', 'real'), 'perfume', 'copy');
  assert.ok(dressedUp(plain) && presence(scented) >= presence(plain));
  assert.ok(polish(scented) > polish({ ...scented, day: scented.day + SCENT_DAYS + 1 }));
});

test('a suit takes three days, whoever holds the pins', () => {
  let state = beginSuit(start(), 'lane');
  for (const day of [1, 1, 2, 3]) state = fit({ ...state, day });
  assert.equal(hasPiece(state, 'suit'), 'real');
  assert.equal(enclaveOf(state).suit, null);
});

test('three thousand people wait, and three letters help', () => {
  let state = apply(start({}, { balanceInr: CLUB_FEE }));
  assert.equal(state.balanceInr, 0);
  assert.ok(placeInQueue(state)! > 3000);
  for (const who of [REFEREES[0], REFEREES[0], REFEREES[1]]) state = vouch(state, who);
  assert.ok(!mayInterview(state) && placeInQueue(state)! < 1500);
  state = vouch(state, REFEREES[2]);
  assert.ok(mayInterview(state));
  assert.equal(placeInQueue(join(state)), null);
  assert.equal(apply(start({}, { balanceInr: 10 })).balanceInr, 10);
});

test('honest answers are enough, and grand ones are not', () => {
  const best = QUESTIONS.reduce((sum, { answers }) => sum + Math.max(...answers.map(({ worth }) => worth)), 0);
  assert.ok(elected(start(), best));
  assert.ok(!elected(wearing('suit'), 0));
});

test('a sale has three lots, never one of his own, and Nina pays a little less than they are worth', () => {
  const state = start({}, { balanceInr: 5000, day: 4 });
  const [first] = lotsOn(state);
  assert.equal(lotsOn(state).length, A_NIGHT);
  assert.deepEqual(lotsOn(state), lotsOn(state));
  const mine = winLot(state, first, 300);
  assert.ok(!lotsOn(mine).includes(first));
  assert.equal(sellLot(mine, first).balanceInr, 5000 - 300 + buyback(first));
  assert.equal(sellLot(state, first), state);
  assert.equal(winLot(state, first, 6000), state);
});

test('stories need a night between their scenes, and end', () => {
  let state = advance(start(), 'orchids');
  assert.ok(!rested(state, 'orchids') && rested({ ...state, day: 2 }, 'orchids'));
  for (let i = 1; i < STORIES.orchids; i++) state = advance(state, 'orchids');
  assert.ok(finished(state, 'orchids'));
  assert.equal(advance(state, 'orchids'), state);
});

test('it all survives a save', () => {
  const state = beginSuit(winLot(own(admit(advance(start({}, { balanceInr: 9000 }), 'union'), 'jog'), 'watch', 'copy'), 'duck', 500), 'shop');
  const save = JSON.parse(JSON.stringify(toSave(state, { x: 0, y: 0 }, { x: 0, y: 0 })));
  assert.deepEqual(restoreState(parseSave(save)!).life.enclave, state.life.enclave);
});

test('nobody lives on selling things back to Nina', () => {
  for (const [id, { worth }] of Object.entries(LOTS)) assert.ok(buyback(id as keyof typeof LOTS) <= worth * 0.81, id);
});

test('what was auctioned can be bought again, and what the bank only holds cannot', () => {
  const auctioned = (id: PieceId): SimState => patchLoans(own(start({}, { balanceInr: 100_000 }), id, 'real'), { lost: [assetOf(id)] });
  assert.equal(hasPiece(auctioned('watch'), 'watch'), null);
  assert.equal(hasPiece(buyPiece(auctioned('watch'), 'watch'), 'watch'), 'real');
  let suit = beginSuit(auctioned('suit'), 'lane');
  assert.equal(hasPiece(suit, 'suit'), null, 'not before the third fitting');
  for (const day of [1, 2, 3]) suit = fit({ ...suit, day });
  assert.equal(hasPiece(suit, 'suit'), 'real');
  const employed = start({}, { phase: 'exploring', day: 22, balanceInr: 30_000, salarySlips: [7000, 7000, 7000] });
  const signed = buyInParts(employed, 'linen', quotes(employed, 'goods', PIECES.linen.price).find(({ refusal }) => !refusal)!.weeks);
  const seized = patchLoans(signed, { active: signed.life.loans.active.map(loan => ({ ...loan, auctionDay: 30 })) });
  assert.equal(buyCopy(seized, 'linen'), seized);
  assert.deepEqual([forSale(employed, 'linen'), forSale(signed, 'linen'), forSale(seized, 'linen')], [true, false, false]);
});
