import assert from 'node:assert/strict';
import test from 'node:test';
import { companies, companyFor, COMPANY_IDS, type CompanyId } from '../../companies.ts';
import { parseSave, restoreState, toSave } from '../../save.ts';
import { advanceMinutes, applyWork, createInitialState, isSunday, isWorkTime } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { awaited, callAhead, clearDesk, dayPay, dueBy, dueSoon, holdLift, judge, LIFT } from './attendance.ts';
import { BUBBLE_SIGNS, bubbleSign, cutToday, loseJob, payoff, risk, signFor } from './cuts.ts';
import { crisisOn, gossip, nextPart, now, printerSpot, SPOTS, startOf, stickyNotes } from './day.ts';
import { caseOf, decide } from './duties.ts';
import { chance, counter, goingAnyway, halfDay, leaveBalance, movesFor, nextSunday, onLeave, requestLeave, type LeaveAsk } from './leave.ts';
import { BASE_FRIENDS, BOSSES, colleaguesAt, nextBeat, tellBeat, warm, warmth } from './people.ts';
import { partDue, answerPart, PARTS } from './spell.ts';
import { credit, mark, PLAN, points, review, STAGES, workOff } from './standing.ts';
import { patchOffice, patchToday, todayOf } from './state.ts';

/** A morning in his second week at a company. */
function at(company: CompanyId = 'base', day = 8, minute?: number): SimState {
  const state = createInitialState();
  const hired = clearDesk({ ...state, day, phase: 'exploring', balanceInr: 50_000, career: { ...state.career, company, shifts: 8 } });
  return { ...hired, minuteOfDay: minute ?? companyFor(hired).startMinute };
}

const midnight = (state: SimState): SimState => advanceMinutes({ ...state, zone: 'street', health: 100, life: { ...state.life, needs: { energy: 90, fun: 60 } } }, 1440 - state.minuteOfDay);

/** A day with nothing wrong with it. */
function goodDay(state: SimState, tickets = 3): SimState {
  const { startMinute, endMinute } = companyFor(state);
  const there = { ...state, zone: 'office' as const, health: 100, minuteOfDay: startMinute, arrivedAt: startMinute };
  return midnight(patchToday(applyWork(there, endMinute - startMinute), { tickets, promised: Math.min(3, tickets) }));
}

const lateDay = (state: SimState, minutes: number): SimState => {
  const { endMinute } = companyFor(state);
  const start = dueBy(state) + minutes;
  return midnight(applyWork({ ...state, zone: 'office', health: 100, minuteOfDay: start, arrivedAt: start }, endMinute - start));
};

test('being late, very late and absent weigh more and more, and a call before the hour halves it', () => {
  const state = at();
  assert.equal(points(lateDay(state, 10)), 4);
  assert.equal(points(lateDay(callAhead({ ...state, minuteOfDay: 540 }, 'alarm'), 10)), 2);
  assert.equal(points(lateDay(state, 70)), 7);
  assert.equal(points(midnight(state)), 14);
  assert.equal(points(goodDay(state)), 0);
  assert.equal(points(midnight(at('base', 1))), 0, 'the first days are free');
});

test('a cause that is nobody’s fault weighs less than oversleeping, and coming after the end is not coming', () => {
  const early = { ...at(), minuteOfDay: 540, petrolL: 0 };
  assert.equal(points(lateDay(callAhead(early, 'scooter'), 10)), 1);
  assert.equal(points(lateDay(callAhead(early, 'alarm'), 10)), 2);
  const { endMinute } = companyFor(early);
  assert.deepEqual(judge({ ...early, zone: 'office', minuteOfDay: endMinute + 5, arrivedAt: endMinute + 5 }), ['absent']);
});

test('a friend in the lift door is worth a few minutes, once', () => {
  const friendly = warm(at(), 'priya', 250);
  const held = holdLift({ ...friendly, minuteOfDay: 560 });
  assert.equal(dueBy(held), dueBy(friendly) + LIFT);
  assert.equal(todayOf(holdLift(held)).lift, true);
  assert.deepEqual(judge({ ...held, arrivedAt: dueBy(held), workedToday: 480 }), []);
  assert.equal(todayOf(holdLift({ ...at(), minuteOfDay: 560 })).lift, false, 'strangers let it go');
});

test('credits eat the oldest marks first and are never saved up', () => {
  let state = mark(mark(at(), 'late'), 'row');
  state = workOff(state, 5);
  assert.deepEqual(state.life.office.marks.map(({ left }) => left), [0, 3]);
  assert.equal(points(credit(state, 'crisis')), 0);
  assert.equal(points(mark(credit(at(), 'crisis'), 'late')), 4);
});

test('it takes several Saturdays of trouble to reach the last meeting, and the plan can be kept', () => {
  let state = patchOffice(at(), { marks: [{ kind: 'absent', day: 7, points: 90, left: 90 }] });
  const seen: number[] = [];
  for (let week = 0; week < 3; week++) {
    state = review({ ...state, day: state.day + 7 });
    seen.push(state.life.office.stage);
  }
  assert.deepEqual(seen, [1, 2, 3], 'never more than one step a week');
  const plan = state.life.office.plan!;
  const kept = review(patchOffice({ ...state, day: plan.until }, { plan: { ...plan, onTime: PLAN.onTime, tickets: PLAN.tickets } }));
  assert.equal(kept.life.office.stage, 0);
  assert.ok(points(kept) <= 20);
  const half = review(patchOffice({ ...state, day: plan.until }, { plan: { ...plan, onTime: PLAN.onTime } }));
  assert.ok(half.life.office.plan?.extended);
  const failed = review(patchOffice({ ...half, day: half.life.office.plan!.until }, { plan: { ...half.life.office.plan!, absent: 1 } }));
  assert.equal(failed.life.office.stage, STAGES.length - 1);
});

const ask = (from: number, more: Partial<LeaveAsk> = {}): LeaveAsk => ({ kind: 'casual', from, days: 1, reason: 'family', tone: 'smooth', ...more });

test('leave depends on notice, tone, reason and file, is drawn once and is paid', () => {
  const state = at();
  assert.ok(chance(state, ask(17)) > chance(state, ask(8)));
  assert.ok(chance(state, ask(17)) > chance(state, ask(17, { tone: 'bold' })));
  assert.ok(chance(state, ask(17)) > chance(mark(mark(state, 'absent'), 'absent'), ask(17)));
  const sent = requestLeave(state, ask(10), 0);
  assert.equal(onLeave(sent, 10), false, 'the answer takes an hour or two');
  const later = { ...sent, minuteOfDay: sent.minuteOfDay + 180 };
  assert.ok(onLeave(later, 10));
  assert.equal(leaveBalance(later).casual, 1);
  assert.ok(chance(later, ask(24)) < chance(state, ask(24)), 'the same reason twice');
  const away = midnight({ ...later, day: 10, minuteOfDay: 600 });
  assert.equal(points(away), 0);
  assert.ok(away.monthPay >= dayPay(state));
  assert.equal(isWorkTime({ ...later, day: 10, minuteOfDay: 700 }), false);
});

test('a refusal can be argued with twice, or ignored for a mark', () => {
  const refused = requestLeave(at(), ask(9, { reason: 'personal', tone: 'bold', inPerson: true }), 0.999);
  const [request] = refused.life.office.requests;
  assert.equal(request.answer, 'refused');
  const swap = movesFor(refused, request, 'Priya').find(({ id }) => id === 'swap')!;
  assert.ok(onLeave(counter(refused, request.id, swap, 0), 9));
  const stubborn = counter(refused, request.id, swap, 0.999);
  assert.ok(!movesFor(stubborn, stubborn.life.office.requests[0], 'Priya').some(({ id }) => id === 'swap'));
  const anyway = counter(refused, request.id, movesFor(refused, request, null).find(({ id }) => id === 'anyway')!, 0);
  assert.ok(goingAnyway(anyway, 9));
  assert.equal(points(midnight({ ...anyway, day: 9 })), 10);
});

test('arguing cannot win days that he has already, or does not have', () => {
  const proof = (state: SimState, id: number) => movesFor(state, state.life.office.requests.find((one) => one.id === id)!, null).find((one) => one.id === 'proof')!;
  const refused = requestLeave(at(), ask(15, { days: 2, reason: 'personal', tone: 'bold', inPerson: true }), 0.999);
  const [{ id }] = refused.life.office.requests;
  assert.equal(proof(refused, id).problem, undefined);
  const both = requestLeave(refused, ask(15, { days: 2, inPerson: true }), 0);
  assert.equal(both.life.office.requests[0].answer, 'approved');
  assert.match(proof(both, id).problem!, /already a request/);
  assert.equal(counter(both, id, proof(both, id), 0), both);
  const spent = patchOffice(refused, { leave: { ...refused.life.office.leave, casual: 1 } });
  assert.match(proof(spent, id).problem!, /Not enough/);
});

test('the days left do not tell the answer before it is there', () => {
  const [no, yes] = [0.999, 0].map((roll) => requestLeave(at(), ask(10, { reason: 'personal', tone: 'bold' }), roll));
  assert.notEqual(no.life.office.requests[0].answer, yes.life.office.requests[0].answer);
  assert.deepEqual(leaveBalance(no), leaveBalance(yes));
  const later = { ...no, minuteOfDay: no.minuteOfDay + 300 };
  assert.equal(leaveBalance(later).casual, 2, 'a refusal gives the day back');
});

test('one Sunday cannot be promised twice', () => {
  const once = patchOffice(at(), { sundays: [nextSunday(at())] });
  assert.equal(nextSunday(once), nextSunday(at()) + 7);
});

test('half a day is half a day', () => {
  let state = at();
  for (let roll = 0; roll < 1 && !halfDay(state, 9); roll += 0.01) state = requestLeave(at(), ask(9, { reason: 'personal', inPerson: true }), roll);
  assert.ok(halfDay(state, 9));
  const noon = { ...state, day: 9, zone: 'office' as const, minuteOfDay: 810, arrivedAt: 810 };
  assert.deepEqual(judge(applyWork(noon, 270)), []);
  assert.equal(leaveBalance(state).casual, 1.5);
});

test('Sundays are his, until he gives one away', () => {
  assert.ok(onLeave(at('base', 14)));
  const pledged = patchOffice(at('base', 14), { sundays: [14] });
  assert.ok(isWorkTime(pledged));
  assert.equal(leaveBalance(goodDay(pledged)).owed, 1);
  assert.equal(points(midnight(pledged)), 14);
});

test('a careful worker is never let go for his file, and a careless one is told at every step', () => {
  let state = at('kettle', 8);
  for (let day = 0; day < 70; day++) state = isSunday(state.day) ? midnight(state) : goodDay(state);
  assert.equal(state.life.office.stage, 0);
  assert.ok(state.life.office.leave.earned > 5);
  assert.ok(state.career.company);
});

test('lay-offs come with a week of signs and a die that was cast before the first of them', () => {
  let state = at('chai', 27);
  state = patchOffice(state, { health: 10 });
  while (!state.life.office.cut) state = isSunday(state.day) ? midnight(state) : goodDay(patchOffice(state, { health: 10 }));
  const { cut } = state.life.office;
  assert.equal(cut!.day % 7, 4, 'a Thursday');
  assert.ok(cut!.day - state.day >= 5);
  assert.ok(signFor(state));
  assert.equal(signFor({ ...state, day: cut!.day }), null);
  assert.ok(risk(mark(mark(state, 'absent'), 'absent')) > risk(state));
  assert.equal(cutToday({ ...patchOffice(state, { cut: { ...cut!, roll: 0 } }), day: cut!.day }), 'out');
  assert.equal(cutToday({ ...patchOffice(state, { cut: { ...cut!, roll: 0.99 } }), day: cut!.day }), 'spared');
});

test('losing the job keeps the rank, pays out and gives the landlady patience', () => {
  const state = patchOffice(at('metro', 20), { pension: 1000, leave: { casual: 1, sick: 1, earned: 2.4, owed: 0 } });
  const envelope = payoff(state, 'cut');
  assert.equal(envelope.leave, dayPay(state) * 2);
  assert.equal(envelope.pension, 750);
  const out = loseJob(state, 'cut');
  assert.equal(out.balanceInr, state.balanceInr + envelope.total);
  assert.equal(out.rentDueDay, state.rentDueDay + 7);
  assert.equal(out.career.rank, state.career.rank);
  assert.equal(companyFor(out).id, 'idle');
  assert.equal(isWorkTime(out), false);
  assert.equal(midnight({ ...out, day: 22 }).outsideMinutes, 0);
  assert.equal(loseJob(state, 'plan').career.record, 'dismissed');
  const next = { company: 'atlas' as const, rank: 1, raise: 0, startDay: 24 };
  const signed = { ...state, career: { ...state.career, next } as SimState['career'] };
  assert.deepEqual(loseJob(signed, 'cut').career.next, next, 'a contract he has signed is still a contract');
});

test('the one that is too good to be true shows signs and then a locked door', () => {
  let state = at('limitless', 8);
  state = { ...state, career: { ...state.career, startDay: 8 } };
  const signs = new Set<string | null>();
  for (let i = 0; i < 13; i++) {
    signs.add(bubbleSign(state));
    state = isSunday(state.day) ? midnight(state) : goodDay(state);
  }
  assert.equal(signs.size, BUBBLE_SIGNS.length + 1);
  assert.equal(state.career.company, null);
  assert.ok(state.life.office.spell!.claim > 0);
  assert.ok(state.life.social.messages.some(({ from }) => from === 'Dolly'));
});

test('the days without a job lead to an interview before the week is out', () => {
  let state: SimState = { ...loseJob(at('base', 15), 'cut'), minuteOfDay: 1200 };
  const played: string[] = [];
  for (let day = 0; day < 6; day++) {
    for (let part = partDue(state); part; part = partDue(state)) {
      played.push(part.id);
      state = answerPart(state, part, 0);
    }
    state = { ...midnight(state), minuteOfDay: 1200, balanceInr: 50_000 };
  }
  assert.deepEqual(played, PARTS.filter(({ id }) => id !== 'claim' && id !== 'maa').map(({ id }) => id));
  assert.ok(state.career.applications.length);
});

test('every part of the day comes once, and a skip stops at each', () => {
  let day = 8;
  while (!crisisOn(day) || day % 2 === 0) day++;
  const state = at('base', day);
  const stops: number[] = [];
  for (let next = nextPart(state); next; next = nextPart({ ...state, minuteOfDay: next })) stops.push(next);
  assert.deepEqual(stops, (['meeting', 'lunch', 'crisis', 'slump'] as const).map((part) => startOf(state, part)));
  assert.equal(now({ ...state, minuteOfDay: stops[1] }), 'lunch');
  assert.equal(now({ ...patchToday(state, { done: ['lunch'] }), minuteOfDay: stops[1] }), null);
});

test('the note on the monitor and the gossip tell the truth', () => {
  for (let day = 8; day < 40; day++) {
    const state = at('sunrise', day);
    assert.ok(stickyNotes(state)[0].includes(SPOTS[printerSpot(day)]));
    assert.ok(gossip(state).length > 10);
  }
});

test('every company has a boss with a favourite manner and three people with a story', () => {
  for (const id of COMPANY_IDS) {
    assert.ok(Object.values(BOSSES[id].taste).includes(2), id);
    if (id !== 'base') assert.equal(colleaguesAt(id).length, 3, id);
  }
  assert.equal(BASE_FRIENDS.length, 5);
  assert.ok(Object.keys(companies).length === 5);
  let state = at('chai');
  assert.equal(nextBeat(state, 'meher'), colleaguesAt('chai')[0].beats[0]);
  state = tellBeat(state, 'meher');
  assert.equal(nextBeat(state, 'meher'), null, 'not before he knows her better');
  assert.equal(nextBeat(warm(state, 'meher', 120), 'meher'), colleaguesAt('chai')[0].beats[1]);
  assert.equal(warmth(warm(state, 'meher', 120), 'meher'), 1);
});

test('from the third rung on people come to him, and remember', () => {
  const state = { ...at('metro'), career: { ...at('metro').career, rank: 3 } };
  const visit = caseOf(state);
  assert.deepEqual(visit, caseOf(state));
  assert.equal(decide(state, visit.choices[0]).life.office.spirit, 50 + visit.choices[0].spirit);
});

test('the office waits for him around the hour, and has the list to itself while he is there', () => {
  const hour = dueBy(at());
  for (const [minute, waits] of [[hour - 150, false], [hour - 100, true], [hour + 60, true], [hour + 200, false]] as const) assert.equal(dueSoon(at('base', 8, minute)), waits, String(minute));
  assert.equal(dueSoon({ ...at(), arrivedAt: hour }), false, 'he is there already');
  assert.equal(awaited({ ...at(), arrivedAt: hour, zone: 'office' }), true);
  assert.equal(dueSoon({ ...at(), career: { ...at().career, company: null } }), false);
});

test('an interview goes on where it was left, also after a reload', () => {
  const talk = { company: 'chai', day: 8, mood: 61, answered: 2 };
  const state = patchOffice(at(), { talk });
  assert.deepEqual(restoreState(parseSave(JSON.parse(JSON.stringify(toSave(state, { x: 0, y: 0 }, { x: 0, y: 0 }))))!).life.office.talk, talk);
});
