import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { meet, pass } from './days.ts';
import { chat, meeting, smallTalk, verdicts } from './evening.ts';
import { atHome, athome, hisTurn, homeLine, maySpend, PASTIME_IDS, settleHome, washUp } from './home.ts';
import { patchProperty } from '../property.ts';
import { mayGoAlone } from './single.ts';
import { spotOf } from '../stories/spots.ts';
import { hygienePenalty } from '../../hygiene.ts';
import { booked, patchTrip } from '../journey.ts';
import { awayFor } from './clock.ts';
import { askOut, mayNotAsk, mayNotWrite, mayWarn, planSpot, waitingFor, warn, whenText } from './diary.ts';
import { scriptFor } from './occasions.ts';
import { womanOf } from './people.ts';
import { appoint, cannotInvite, engage, invite, plan } from './wedding.ts';
import { hear, neatness } from './settle.ts';
import { openSpecials, ringsFor } from './specials.ts';
import { SMALL } from './small.ts';
import { bondOf, datingOf, patchDating, setBond } from './state.ts';
import { cameBack, chatted, comeAlong, mayChat, metHer, STREET_WOMEN, travelsWith, walkedOut, whereIs } from './street.ts';

const at = (day: number, hour: number): SimState => ({ ...createInitialState(), phase: 'exploring', day, minuteOfDay: hour * 60 });
const living = (): SimState => setBond(meet(at(3, 19), 'noor'), 'noor', { stage: 'home', dates: 9, comfort: 60, interest: 70, trust: 60 });

test('each of the four is somewhere on the map for a while, and never all day', () => {
  for (const id of STREET_WOMEN) {
    let seen = 0;
    for (let day = 1; day <= 7; day++) for (let hour = 0; hour < 24; hour++) seen += whereIs(at(day, hour), id) ? 1 : 0;
    assert.ok(seen >= 7, `${id} is out for ${seen} hours`);
    assert.ok(seen < 90, `${id} is out for ${seen} hours`);
  }
});

test('meeting her takes a few minutes, and she can be spoken to once a day', () => {
  const state = at(1, 15);
  assert.ok(mayChat(state, 'anjali'));
  const met = metHer(state, 'anjali', meeting('anjali'), {});
  assert.equal(bondOf(met, 'anjali').stage, 'met');
  assert.equal(met.minuteOfDay, state.minuteOfDay + 12);
  assert.ok(!mayChat(met, 'anjali'));
  const next = { ...met, day: 2 };
  assert.ok(mayChat(next, 'anjali'));
  assert.ok(!mayChat(chatted(next, 'anjali', chat(next, 'anjali'), {}), 'anjali'));
});

test('getting up and leaving costs trust, and she writes about it', () => {
  const state = patchDating(living(), { plan: { who: 'noor', kind: 'tea', day: 3, minute: 1140, late: false } });
  const left = walkedOut(state, 'noor');
  assert.equal(datingOf(left).plan, null);
  assert.ok(bondOf(left, 'noor').trust < bondOf(state, 'noor').trust);
  assert.ok(bondOf(left, 'noor').quarrel);
  assert.match(datingOf(left).notes.at(-1)!.text, /got up and left/);
});

test('one thing a day together at home, whichever it is', () => {
  for (const id of PASTIME_IDS) {
    const state = living();
    assert.ok(maySpend(state));
    assert.ok(atHome(state, 'noor', id).parts.length >= 2);
    const after = settleHome(state, 'noor', id, { act: 1 });
    assert.ok(!maySpend(after));
    assert.ok(after.life.needs.fun > state.life.needs.fun);
    assert.ok(bondOf(after, 'noor').comfort > bondOf(state, 'noor').comfort);
  }
});

test('the washing up is counted, and doing it is enough', () => {
  const state = patchDating(living(), { sinks: { hers: 2, his: 1 } });
  assert.equal(hisTurn(state), 1);
  const clean = washUp(state, 'noor');
  assert.equal(hisTurn(clean), 0);
  assert.equal(washUp(clean, 'noor'), clean);
});

test('she comes along to another country when they are close, and not in a quarrel', () => {
  const state = living();
  assert.equal(travelsWith(at(1, 9)), null);
  assert.equal(travelsWith(state), 'noor');
  assert.equal(travelsWith(setBond(state, 'noor', { quarrel: 'work' })), null);
  assert.equal(bondOf(cameBack(state, 'noor', 'Japan'), 'noor').dates, 10);
});

test('whoever is travelling with him does not send him messages from Delhi', () => {
  const morning = (companion: string | null, day: number): number => {
    const before = setBond(patchDating(patchTrip(booked(living(), 'japan', 3, 40, companion), { leg: 'there' }), { day: day - 1 }), 'noor', { stage: 'together', datedOn: day - 1 });
    return datingOf(pass({ ...before, day }, before)).notes.filter(({ who }) => who === 'noor').length;
  };
  const days = Array.from({ length: 20 }, (_, i) => i + 5);
  assert.ok(days.some(day => morning(null, day) > 0));
  assert.ok(days.every(day => morning('noor', day) === 0));
});

const couple = (change: Parameters<typeof setBond>[2] = {}): SimState =>
  ({ ...setBond(living(), 'noor', { interest: 80, comfort: 80, trust: 80, marks: ['friend', 'parents', 'mum', 'families', 'home', 'talk:money', 'talk:city', 'talk:parents', 'talk:children'], ...change }), balanceInr: 100_000 });
const tell = (state: SimState, kind: 'propose' | 'end', reply: Record<string, number>): SimState =>
  hear(state, 'noor', scriptFor(state, { who: 'noor', kind }, 0), reply);

test('a yes counts even when he runs off straight afterwards, and there is a wedding to plan', () => {
  const ran = walkedOut(tell(couple(), 'propose', { 'ask:ring': 0, 'ask:words': 0 }), 'noor');
  assert.equal(bondOf(ran, 'noor').stage, 'engaged');
  assert.equal(datingOf(ran).wedding?.who, 'noor');
});

test('no cards go out for a day on which he is in another country', () => {
  const free = appoint(appoint(appoint(plan(engage(couple(), 'noor'), { day: 10 }), 'best', 'rohit'), 'food', 'aunty'), 'photos', 'kavya');
  assert.equal(cannotInvite(free), null);
  const flying = booked(free, 'japan', 8, 11);
  assert.match(cannotInvite(flying)!, /abroad/);
  assert.equal(invite(flying), flying);
  assert.equal(cannotInvite(plan(flying, { day: 12 })), null);
});

test('an ending ends the wedding as well, and walking away after it is not walking out', () => {
  const over = tell(tell(couple(), 'propose', { 'ask:ring': 0, 'ask:words': 0 }), 'end', { 'ask:end': 0 });
  assert.equal(datingOf(over).wedding, null);
  const home = walkedOut(over, 'noor');
  assert.equal(bondOf(home, 'noor').trust, bondOf(over, 'noor').trust);
  assert.deepEqual(datingOf(home).notes, datingOf(over).notes);
});

test('a ring is paid for once, and never by somebody without the money', () => {
  const poor = { ...couple(), balanceInr: 100 };
  assert.ok(ringsFor(poor, 'noor').every(([, , , flag]) => !flag));
  const silver = ringsFor(couple(), 'noor').findIndex(([, , , flag]) => flag === 'ring:900');
  const bought = tell(couple(), 'propose', { 'ask:ring': silver });
  assert.equal(bought.balanceInr, 99_100);
  assert.equal(tell(bought, 'propose', { 'ask:ring': silver }).balanceInr, 99_100);
});

test('only one of them can be thinking about an evening with him', () => {
  const known = setBond(setBond(at(2, 10), 'noor', { stage: 'met', interest: 60, comfort: 60, trust: 60 }), 'samira', { stage: 'met', interest: 60, comfort: 60, trust: 60 });
  const asked = askOut(known, 'noor', 'coffee', { day: 4, minute: 1140 });
  assert.match(mayNotAsk(asked, 'samira')!, /Noor/);
  assert.equal(askOut(asked, 'samira', 'coffee', { day: 3, minute: 1140 }), asked);
});

test('a warning is only a warning shortly before', () => {
  const plan = (day: number) => patchDating(living(), { plan: { who: 'noor' as const, kind: 'coffee', day, minute: 1200, late: false } });
  assert.ok(!mayWarn(plan(5)));
  assert.ok(!datingOf(warn(plan(5))).plan!.late);
  assert.ok(datingOf(warn(plan(3))).plan!.late);
});

test('in a quarrel nothing else is on the list, and meeting her is about that', () => {
  const cross = couple({ stage: 'together', quarrel: 'work', marks: [] });
  assert.ok(mayNotWrite(cross, 'noor'));
  assert.deepEqual(openSpecials(cross, 'noor').sort(), ['end', 'sorry']);
  assert.equal(askOut(cross, 'noor', 'coffee', { day: 4, minute: 1140 }), cross);
  const talk = chat(cross, 'noor').parts[0];
  assert.ok('talk' in talk && talk.talk.some(beat => 'replies' in beat && beat.replies.some(({ flag }) => flag === 'mended')));
});

test('soap matters to those who mind, and to nobody else', () => {
  const dirty = at(3, 19);
  const clean = { ...dirty, hygiene: { ...dirty.hygiene, cleanUntil: 99_999, breathUntil: 99_999, scentUntil: 99_999 } };
  assert.ok(hygienePenalty(dirty) > 1 && hygienePenalty(clean) === 0);
  assert.equal(Math.abs(neatness(dirty, 0).interest!), 0);
  assert.ok(neatness(dirty, 2).interest! < 0);
  assert.ok(neatness(clean, 2).comfort! >= 0);
});

test('there is always something to ask, and never the same thing two evenings running', () => {
  const asked = Object.fromEntries([...womanOf('noor').questions, ...SMALL.noor].map(({ id }) => [id, 0]));
  const state = couple({ stage: 'together', asked, told: womanOf('noor').facts.map(({ id }) => id) });
  const first = (day: number): string => {
    const part = chat({ ...state, day }, 'noor').parts[0];
    const beat = 'talk' in part ? part.talk[0] : null;
    return beat && 'id' in beat ? beat.id : '';
  };
  assert.match(first(3), /^small:/);
  assert.notEqual(first(3), first(4));
});

test('days away are days of rest, and the calendar still moves', () => {
  const back = awayFor({ ...at(3, 9), health: 60 }, 3 * 1440);
  assert.equal(back.day, 6);
  assert.equal(back.health, 60);
});

test('she takes the seat beside him when he asks, once', () => {
  const ticket = booked(living(), 'japan', 9, 14);
  const both = comeAlong(ticket, 'noor');
  assert.equal(both.life.journey.trip!.companion, 'noor');
  assert.equal(comeAlong(both, 'noor'), both);
  assert.equal(comeAlong(living(), 'noor').life.journey.trip, null);
});

test('a stranger is only met where the story of their meeting takes place', () => {
  for (const id of STREET_WOMEN) for (let day = 1; day <= 14; day++) for (let hour = 0; hour < 24; hour++) {
    const place = whereIs(at(day, hour), id);
    assert.ok(!place || womanOf(id).meet.at.includes(place), `${id} at ${place}`);
  }
});

test('two evenings in a row do not have the same words', () => {
  const noor = womanOf('noor');
  const bond = bondOf(living(), 'noor');
  const next = { ...bond, dates: bond.dates + 1 };
  assert.notEqual(verdicts(noor, bond).well, verdicts(noor, next).well);
  const first = smallTalk(noor, bond, 0);
  const second = smallTalk(noor, { ...bond, asked: { ...bond.asked, [first.id]: 0 } }, 0);
  assert.notEqual(first.id, second.id);
});

test('she waits from a little before the time until it has become silly', () => {
  const state = patchDating(living(), { plan: { who: 'noor', kind: 'coffee', day: 3, minute: 1140, late: false } });
  assert.equal(waitingFor({ ...state, minuteOfDay: 1100 }), null);
  assert.equal(waitingFor({ ...state, minuteOfDay: 1120 })?.who, 'noor');
  assert.equal(waitingFor({ ...state, minuteOfDay: 1186 }), null);
});

test('an answer that begins with the time begins with a capital', () => {
  for (let day = 1; day < 60; day++) {
    const state = setBond(meet(at(day, 9), 'noor'), 'noor', { stage: 'seeing', interest: 50, comfort: 50, trust: 50 });
    const slot = { day: day + 1, minute: 1140 };
    const [answer] = datingOf(askOut(state, 'noor', 'coffee', slot)).answers;
    assert.doesNotMatch(answer.text, new RegExp(`(^|[.!?] )${whenText(day, slot)}`));
  }
});

test('an evening at his place is at the door behind which he lives', () => {
  const lane = living();
  const flat = patchProperty(lane, { home: 'flat' });
  assert.deepEqual(planSpot(lane, { kind: 'movein' }), spotOf('lane'));
  assert.notDeepEqual(planSpot(flat, { kind: 'movein' }), spotOf('lane'));
  assert.deepEqual(planSpot(flat, { kind: 'propose' }), spotOf('pond'));
});

test('she is at home in the evening, unless she is waiting for him somewhere', () => {
  const evening = { ...living(), minuteOfDay: 21 * 60 };
  assert.equal(athome(evening, 'noor'), true);
  assert.equal(athome({ ...evening, minuteOfDay: 13 * 60 }, 'noor'), false);
  assert.equal(athome(patchDating(evening, { plan: { who: 'noor', kind: 'coffee', day: 3, minute: 21 * 60, late: false } }), 'noor'), false);
});

test('at home she has something else to say every evening of the week, and once more when they sit down', () => {
  for (const id of ['anjali', 'samira', 'ishita', 'noor', 'priya', 'kavya'] as const) {
    const week = Array.from({ length: 7 }, (_, day) => at(day + 1, 20));
    assert.equal(new Set(week.map(state => homeLine(state, id))).size, 7);
    assert.ok(week.every(state => homeLine(state, id) !== homeLine(state, id, true)));
  }
});

test('an evening by himself is in Delhi, and so must he be', () => {
  const state = { ...at(9, 17), balanceInr: 100_000 };
  assert.equal(mayGoAlone(state, 'coffee'), null);
  assert.match(mayGoAlone(patchTrip(booked(state, 'japan', 8, 11), { leg: 'there' }), 'coffee')!, /another country/);
});

test('an evening in Delhi is forgotten while she is away with him, and not while he is away alone', () => {
  const planned = patchDating(living(), { plan: { who: 'noor', kind: 'coffee', day: 5, minute: 1140, late: false } });
  const away = (companion: string | null): SimState => {
    const before = patchTrip(booked(planned, 'japan', 4, 8, companion), { leg: 'there' });
    return pass({ ...before, day: 6 }, before);
  };
  assert.deepEqual([datingOf(away('noor')).plan, bondOf(away('noor'), 'noor').quarrel], [null, null]);
  assert.equal(bondOf(away(null), 'noor').quarrel, 'late');
});
