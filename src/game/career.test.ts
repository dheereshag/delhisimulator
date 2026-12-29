import assert from 'node:assert/strict';
import test from 'node:test';
import { careerChoice, careerMenu, careerPayMultiplier, careerSummary, initialCareer, interviewReminder } from './career.ts';
import { initialHygiene } from './hygiene.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { applyWork, createInitialState } from './simulation.ts';
import type { SimState } from './types.ts';

function start(): SimState {
  return {
    ...createInitialState(), phase: 'exploring', alarmRinging: false, career: initialCareer(),
    hygiene: { ...initialHygiene(), cleanUntil: 10000, breathUntil: 10000, scentUntil: 10000 },
  };
}

function study(state: SimState): SimState {
  for (const answer of ['1', '0', '2']) state = careerChoice(state, 'study', answer).state;
  return state;
}

function apply(state = study(start()), draw = 0): SimState {
  return careerChoice(state, 'home', 'portal', () => draw).state;
}

function attend(state: SimState, id = '1'): SimState {
  const visit = { ...state, day: state.career.portal!.day, minuteOfDay: 660, zone: 'street' as const };
  const page = careerChoice(visit, 'interview', 'portal').page;
  assert.equal(page, 'panel-portal');
  return careerChoice(visit, page!, id).state;
}

test('study costs time, gives hints and gates applications even without a working phone', () => {
  const novice = start();
  assert.equal(apply(novice), novice);
  const wrong = careerChoice(novice, 'study', '2');
  assert.match(wrong.message!, /SUM/);
  assert.equal(wrong.state.career.lessons, 0);
  assert.equal(wrong.state.minuteOfDay, novice.minuteOfDay + 30);
  const graduate = study({ ...novice, brokenPhone: true });
  assert.equal(graduate.career.lessons, 3);
  assert.equal(graduate.minuteOfDay, novice.minuteOfDay + 90);
  assert.equal(apply(graduate), graduate);
  assert.equal(careerChoice(graduate, 'study', '0').state, graduate);
});

test('portal and cold email can run together, a silent inbox allows one follow-up', () => {
  const pending = apply(study(start()), 0.65);
  assert.equal(apply(pending), pending);
  const draft = careerChoice(pending, 'home', 'email');
  assert.equal(draft.page, 'pitch');
  const personal = careerChoice(pending, 'pitch', 'sample', () => 0.6).state;
  const generic = careerChoice(pending, 'pitch', 'generic', () => 0.6).state;
  assert.equal(personal.career.email?.result, 'invite');
  assert.equal(generic.career.email?.result, 'ghost');
  const silence = { ...personal, day: 3 };
  assert.match(careerMenu(silence, 'home').options[1].label, /Ghosted/);
  const follow = apply(silence);
  assert.equal(follow.minuteOfDay, silence.minuteOfDay + 10);
  assert.equal(follow.career.portal?.result, 'invite');
  assert.deepEqual(follow.career.email, personal.career.email);
});

test('the phone reminds you on waking and once when the work clock crosses the hour before HR', () => {
  const sent = apply();
  assert.equal(interviewReminder(sent), null);
  const morning = { ...sent, day: sent.career.portal!.day, minuteOfDay: 597 };
  assert.match(interviewReminder(morning)!, /11 AM/);
  const working = { ...morning, minuteOfDay: 602 };
  assert.match(interviewReminder(working, morning)!, /Career Centre/);
  assert.equal(interviewReminder({ ...working, minuteOfDay: 605 }, working), null);
  assert.equal(interviewReminder({ ...working, brokenPhone: true }), null);
  assert.equal(interviewReminder({ ...working, minuteOfDay: 720 }), null);
});

test('interviews skip Sunday, respect check-in hours, hygiene and correct answers', () => {
  const pending = apply(study({ ...start(), day: 6 }));
  assert.equal(pending.career.portal?.day, 8);
  for (const minuteOfDay of [659, 720]) {
    const earlyOrLate = { ...pending, day: 8, minuteOfDay };
    assert.equal(careerChoice(earlyOrLate, 'interview', 'portal').page, null);
  }
  assert.equal(attend({ ...pending, hygiene: initialHygiene() }).career.portal?.result, 'failed');
  assert.equal(attend(apply(), '2').career.portal?.result, 'failed');
  const attended = attend(apply());
  assert.equal(attended.minuteOfDay, 705);
  assert.equal(attended.career.portal?.result, 'offer');
  const expired = { ...attended, day: 5 };
  assert.equal(careerChoice(expired, 'sign-portal', 'accept').state, expired);
});

test('two switches reach the career goal and increase future payroll only', () => {
  const offered = attend(apply());
  const sign = careerChoice(offered, 'home', 'portal');
  assert.equal(sign.page, 'sign-portal');
  const hired = careerChoice(offered, sign.page!, 'accept').state;
  assert.equal(careerPayMultiplier(hired), 1);
  assert.equal(hired.balanceInr, offered.balanceInr);
  const shift = { ...hired, day: 3, minuteOfDay: 540, zone: 'office' as const };
  assert.equal(applyWork(shift, 60).monthPay, hired.monthPay + 180);
  const second = attend(apply(study(shift)), '2');
  const lead = careerChoice(second, 'sign-portal', 'accept').state;
  assert.match(careerSummary(lead), /Goal reached/);
  assert.equal(careerPayMultiplier({ ...lead, day: 5 }), 2.5);
  assert.equal(careerChoice(lead, 'sign-portal', 'accept').state, lead);
});

test('application outcomes survive a save and existing players start at their old pay', () => {
  const point = { x: 190, y: 330 };
  const pending = apply();
  const save = toSave(pending, point, point);
  assert.deepEqual(restoreState(parseSave(save)!).career, pending.career);
  const { career, ...legacy } = save;
  assert.deepEqual(restoreState(parseSave(legacy)!).career, initialCareer());
});
