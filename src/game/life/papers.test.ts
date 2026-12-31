import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { lifeSchema } from './index.ts';
import { addStamp, dampen, doneToday, FILE_NUMBER, hasPassport, hasVisa, holds, markToday, papersOf, patchPapers, receive, shuffle, visaStatus } from './papers.ts';
import { answersTo, askInWriting, choicesFor, complain, complaintFor, FACTS, nextMorning, reformed, reopen, reportable, settle } from './papers/complaints.ts';
import { askBank, askMaa, askRecords, clash, complete, deliver, linesOf, misspelt, missing, outdatedCopies, photocopy, photograph } from './papers/folder.ts';
import { book, FEE, fieldsFor, openings, sendForm, thrownOut, windowOpen } from './papers/form.ts';
import { hear, OFFICES, OFFICE_IDS } from './papers/offices.ts';
import { atGate, comeLater, doJob, expect, handOver, missPost, notFound, overnight, postMissed, presence, released, reported, talking, tidy, withLandlady } from './papers/police.ts';
import { applyFor, applyProblem, countNight, interview, passed, planProblem, refuse, requirements, setNight, steady, visasReady, VISAS } from './papers/visas.ts';
import { call, callAgain, complaintsOf, enter, forward, granted, lunchBreak, lunchDue, photographed, sendHome, slotGone, welcome, workday } from './papers/visit.ts';

const DAY = 2;
const rich = (): SimState => ({ ...createInitialState(), day: DAY, minuteOfDay: 600, balanceInr: 200_000 });
const at = (state: SimState, day: number, minuteOfDay = 420): SimState => ({ ...state, day, minuteOfDay });
const ready = (): SimState => photocopy(photograph(receive(receive(receive(sendForm(rich()), 'card'), 'certificate', 'stain'), 'agreement')));
const booked = (): SimState => at(book(ready(), DAY + 1, 600), DAY + 1, 590);

test('an old save knows nothing of passports, and a new one survives being written down', () => {
  const { papers: _, ...old } = createInitialState().life;
  assert.equal(lifeSchema.parse(old).papers.stage, 'none');
  const state = enter(booked(), 30);
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(state.life))).papers, papersOf(state));
});

test('the form costs its fee once, and every page has exactly one answer', () => {
  const sent = sendForm(rich());
  assert.equal(sent.balanceInr, 200_000 - FEE);
  assert.equal(sendForm(sent), sent);
  assert.equal(papersOf(sendForm({ ...rich(), balanceInr: 100 })).stage, 'none');
  for (let attempt = 0; attempt < 6; attempt++) for (const { options, right } of fieldsFor(attempt, 'Riya')) {
    assert.ok(options[right]);
    assert.equal(new Set(options).size, options.length);
  }
  assert.notEqual(fieldsFor(0, 'Riya')[1].right, fieldsFor(1, 'Riya')[1].right);
  const [{ beside, options, right }] = fieldsFor(0, 'Riya');
  assert.deepEqual([beside[1], options[right]], ['Name: Riya', 'Riya']);
  const late = thrownOut(thrownOut(rich()));
  assert.equal(papersOf(late).thrown, 2);
  assert.equal(late.balanceInr, 200_000);
});

test('what he gets once a day comes back tomorrow, and the list stays short', () => {
  let state = markToday(markToday(rich(), 'water'), 'sunny');
  assert.ok(doneToday(state, 'water') && doneToday(state, 'sunny') && !doneToday(state, 'biscuit'));
  for (let day = DAY + 1; day < 40; day++) {
    state = at(state, day);
    assert.ok(!doneToday(state, 'water'));
    state = markToday(state, 'water');
  }
  assert.equal(papersOf(state).once.length, 2);
});

test('appointments fall out of the machine at six, on working days in the future', () => {
  assert.ok(windowOpen(1080) && !windowOpen(1140) && !windowOpen(600));
  for (let day = 1; day < 30; day++) for (const opening of openings(at(rich(), day, 1085))) {
    assert.ok(opening.day > day && opening.day % 7 !== 0);
    assert.ok(opening.minute >= 570 && opening.minute <= 930);
  }
});

test('a folder answers every question once', () => {
  assert.deepEqual(missing(rich()), ['identity', 'born', 'address', 'photos', 'copies']);
  assert.ok(complete(ready()));
  const { state, arrived } = deliver(at(askMaa(rich()), DAY + 2));
  assert.deepEqual(arrived, ['certificate']);
  assert.ok(holds(state, 'certificate'));
  assert.equal(askMaa(askMaa(rich())).balanceInr, 200_000 - 60);
  assert.ok(holds(deliver(at(askRecords(rich()), DAY + 1)).state, 'birth'));
});

test('the bank cannot spell, and corrects it when asked', () => {
  const first = deliver(at(askBank(receive(rich(), 'card')), DAY + 1)).state;
  assert.equal(clash(first), 'passbook');
  assert.equal(misspelt('Aman'), 'Amaan');
  assert.notEqual(misspelt('Raj'), 'Raj');
  assert.ok(linesOf(first, 'passbook')[0].includes('Amaan'));
  assert.equal(clash(receive(first, 'agreement')), null);
  assert.equal(clash(deliver(at(askBank(first), DAY + 2)).state), null);
});

test('copies are of what there was that day', () => {
  const early = photocopy(receive(rich(), 'card'));
  const later = receive(at(early, DAY + 1), 'agreement');
  assert.ok(outdatedCopies(later));
  assert.ok(!outdatedCopies(photocopy(later)));
});

test('rain eats photocopies and nothing else, unless there is plastic', () => {
  const wet = dampen(dampen(dampen(ready())));
  assert.ok(!holds(wet, 'copies') && holds(wet, 'card'));
  const dry = patchPapers(ready(), { folder: true });
  assert.equal(dampen(dry), dry);
});

test('sleeves can be moved but not out of the folder', () => {
  const state = ready();
  assert.equal(shuffle(state, 'card', -1), state);
  assert.equal(papersOf(shuffle(state, 'card', 1)).order[1], 'card');
});

test('the guard knows the day, the hour and the difference', () => {
  assert.equal(welcome(at(ready(), DAY)), 'closed');
  assert.equal(welcome(at(ready(), DAY, 600)), 'noslot');
  assert.equal(welcome(booked()), 'yes');
  assert.equal(welcome(at(booked(), DAY + 1, 541 - 2)), 'closed');
  assert.equal(welcome(at(booked(), DAY + 1, 900)), 'late');
  assert.ok(slotGone(at(booked(), DAY + 1, 1255)) && !slotGone(booked()));
  assert.equal(welcome(at(booked(), DAY + 2, 600)), 'otherday');
  assert.equal(welcome(enter(booked(), 20)), 'back');
});

test('three counters, one lunch, and a number that comes round again', () => {
  let state = enter(booked(), 20);
  assert.equal(call(state), 'waiting');
  state = at(state, state.day, papersOf(state).visit!.callAt + 1);
  assert.equal(call(state), 'called');
  assert.equal(call(at(state, state.day, state.minuteOfDay + 30)), 'missed');
  assert.equal(call(callAgain(state)), 'waiting');
  state = photographed(state, 'blink');
  assert.equal(papersOf(state).visit!.step, 'B');
  state = at(state, state.day, papersOf(state).visit!.callAt);
  assert.ok(lunchDue(state));
  state = lunchBreak(state);
  assert.equal(call(state), 'lunch');
  assert.ok(!lunchDue(at(state, state.day, papersOf(state).visit!.callAt)));
  state = granted(forward(state));
  assert.equal(papersOf(state).stage, 'granted');
  assert.equal(papersOf(state).face, 'blink');
});

test('a visit cut short goes on at the same counter after a new appointment', () => {
  const second = photographed(enter(booked(), 10), 'blink');
  const again = book(second, DAY + 3, 600);
  assert.equal(papersOf(enter(at(again, DAY + 3, 590), 10)).visit!.step, 'B');
});

test('a slip names what is missing, and the fee stays paid', () => {
  const gap = enter(at(book(receive(sendForm(rich()), 'card'), DAY + 1, 600), DAY + 1, 600), 10);
  assert.equal(complaintsOf(gap).length, 4);
  const home = sendHome(gap);
  assert.equal(papersOf(home).stage, 'paid');
  assert.equal(home.balanceInr, gap.balanceInr);
  assert.equal(papersOf(home).slip.length, 4);
});

test('the constable rings once, waits an hour, and comes back in two days', () => {
  const visit = expect(at(granted(enter(booked(), 10)), DAY + 2));
  const { from, until } = papersOf(visit).guest!;
  assert.equal(presence(visit), 'coming');
  assert.equal(presence(at(visit, visit.day, from)), 'here');
  assert.equal(presence(at(visit, visit.day, until + 1)), 'gone');
  assert.equal(presence(at(comeLater(visit), visit.day, 1120)), 'here');
  assert.ok(tidy(doJob(doJob(visit, 'tea'), 'nameplate')) && !tidy(doJob(doJob(visit, 'tea'), 'tea')));
  const missed = notFound(visit);
  assert.equal(papersOf(missed).due, visit.day + 2);
  assert.equal(papersOf(expect(missed)).guest, null);
  assert.ok(papersOf(expect(at(missed, visit.day + 2))).guest);
});

test('a constable who has begun to talk stays until he has finished', () => {
  const visit = expect(at(granted(enter(booked(), 10)), DAY + 2));
  const { until } = papersOf(visit).guest!;
  const talk = talking(at(visit, visit.day, until - 1));
  assert.equal(presence(at(talk, visit.day, until + 60)), 'here');
  assert.equal(presence(at(talk, visit.day + 1)), 'gone');
});

test('nobody from the state works on a Sunday', () => {
  assert.deepEqual([5, 6, 7, 8].map(workday), [5, 6, 8, 8]);
  for (let day = 1; day < 15; day++) assert.notEqual(papersOf(notFound(at(rich(), day))).due % 7, 0);
});

/** From a signed report to the postman, in a week when nobody works on the seventh day. */
const posted = (): SimState => {
  let state = released(reported(at(booked(), DAY + 2)));
  while (papersOf(state).stage !== 'posted') state = overnight(at(state, state.day + 1));
  return state;
};

test('a file that nobody wakes still wakes in the end', () => {
  let state = reported(at(booked(), DAY + 2));
  for (let i = 0; i < 9; i++) state = overnight(at(state, state.day + 1));
  assert.equal(papersOf(state).stage, 'posted');
});

test('the postman comes between eleven and one, and the landlady signs for the rest', () => {
  const state = posted();
  const { due } = papersOf(state);
  assert.ok(atGate(at(state, due, 700)) && !atGate(at(state, due, 800)));
  assert.ok(postMissed(at(state, due, 700), at(state, due, 790)));
  assert.ok(!postMissed(at(state, due, 790), at(state, due, 800)));
  assert.ok(withLandlady(missPost(missPost(state))));
  const mine = handOver(at(state, due, 700));
  assert.ok(hasPassport(mine));
  assert.match(papersOf(mine).number, /^Z\d{7}$/);
  assert.equal(handOver(mine), mine);
});

const traveller = (): SimState => handOver(posted());

test('stamps need a page to land on', () => {
  assert.equal(papersOf(addStamp(rich(), 'japan')).stamps.length, 0);
  assert.equal(papersOf(addStamp(addStamp(traveller(), 'japan'), 'japan', 'out')).stamps.length, 2);
});

test('money has to sleep in the bank for three nights', () => {
  let state = traveller();
  assert.equal(steady(state), null);
  for (const balance of [90_000, 30_000, 80_000]) state = countNight({ ...state, balanceInr: balance });
  assert.equal(steady(state), 30_000);
});

test('a plan without empty nights, long jumps or a single bed', () => {
  let state = traveller();
  assert.match(planProblem(state, 'japan')!, /Night 1/);
  const put = (plan: number[]): string | null => planProblem(plan.reduce((next, stop, night) => setNight(next, 'japan', night, stop), state), 'japan');
  assert.match(put([0, 4, 3, 1, 0])!, /Tokyo to Osaka/);
  assert.match(put([0, 0, 0, 0, 0])!, /One bed/);
  assert.match(put([0, 1, 2, 3, 4])!, /plane home/);
  assert.equal(put([0, 1, 2, 1, 0]), null);
  for (const { stops, nights } of Object.values(VISAS)) assert.ok(stops.length > 0 && nights > 0);
});

test('one visa at a time, and the passport is away meanwhile', () => {
  let state = photograph(traveller());
  for (let i = 0; i < 3; i++) state = countNight(state);
  assert.ok(requirements(state, 'emirates').every(({ met }) => met));
  state = applyFor(state, 'emirates');
  assert.equal(visaStatus(state, 'emirates'), 'waiting');
  assert.ok(!hasPassport(state));
  assert.match(applyProblem(state, 'singapore')!, /The Emirates/);
  state = visasReady(at(state, state.day + 1)).state;
  assert.ok(hasVisa(state, 'emirates') && hasPassport(state));
  assert.equal(visaStatus(at(state, state.day + 57), 'emirates'), 'expired');
  const refused = refuse(state, 'britain', 'Page 61');
  assert.match(applyProblem(refused, 'britain')!, /Again from day/);
});

test('every question at an interview has an honest answer among the others', () => {
  const plan = [0, 1, 2, 1, 0].reduce((next, stop, night) => setNight(next, 'switzerland', night, stop), traveller());
  for (let day = 20; day < 40; day++) for (const { options, right } of interview(at(plan, day), 'switzerland')) {
    assert.ok(right.length > 0 && right.length < options.length);
    assert.ok(right.every(i => options[i]));
    assert.equal(new Set(options).size, options.length);
  }
  assert.ok(passed(1) && !passed(2));
});

const troubled = (): SimState => hear(at(booked(), DAY + 1, 700), 'permit:b');

test('a complaint takes four facts, a night, one short question and two more days', () => {
  const state = troubled();
  assert.deepEqual(reportable(state), ['permit:b']);
  const truth = answersTo(state, 'permit:b');
  for (const office of OFFICE_IDS) for (const fact of FACTS) assert.ok(choicesFor(office, fact).includes(answersTo(hear(state, office), office)[fact]), `${office} ${fact}`);
  assert.equal(truth.file, FILE_NUMBER);
  const weak = nextMorning(at(complain(state, 'permit:b', { name: truth.name }), DAY + 2)).state;
  assert.equal(complaintFor(weak, 'permit:b')!.step, 'returned');
  let strong = nextMorning(at(complain(state, 'permit:b', { ...truth, time: 'After three' }), DAY + 2)).state;
  assert.equal(complaintFor(strong, 'permit:b')!.step, 'resolved');
  strong = reopen(strong, 'permit:b');
  assert.equal(complaintFor(askInWriting(strong, 'permit:b', 'angry'), 'permit:b')!.step, 'reopened');
  strong = nextMorning(at(askInWriting(strong, 'permit:b', 'short'), DAY + 4)).state;
  assert.equal(complaintFor(strong, 'permit:b')!.step, 'moved');
  strong = settle(strong, 'permit:b');
  assert.ok(reformed(strong));
  assert.equal(strong.life.rate.offices['permit:b'].quietUntil > strong.day, true);
});

test('there are seven hands, and each of them has a name, a place and three ways of saying nothing', () => {
  assert.equal(OFFICE_IDS.length, 7);
  for (const { name, counter, base, words } of Object.values(OFFICES)) {
    assert.ok(name && counter && base >= 100);
    assert.equal(new Set(Object.values(words)).size, 3);
    for (const line of Object.values(words)) assert.ok(!/bribe|₹/i.test(line));
  }
});

test('an interview he walked out of keeps its questions and his mistakes', () => {
  const state = patchPapers(rich(), { sitting: { country: 'emirates', day: DAY, at: 2, wrong: 1 } });
  assert.deepEqual(papersOf({ ...state, life: lifeSchema.parse(JSON.parse(JSON.stringify(state.life))) }).sitting, papersOf(state).sitting);
});
