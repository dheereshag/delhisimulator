import assert from 'node:assert/strict';
import test from 'node:test';
import {
  active, agencyOffer, apply, applicationAt, careerPayMultiplier, careerSchema, careerSummary, ceiling, counterOffer, finishInterview, firstImpression, followUp,
  hourly, initialCareer, interviewNow, interviewReminder, offers, openingProblem, openings, PASS, promote, promotionProblem, referrer, settlePay, sign, stageOf, study,
  type Opening,
} from './career.ts';
import { QUESTIONS } from './careerQuiz.ts';
import { payAt } from './careerState.ts';
import { COMPANIES, companyFor, COMPANY_IDS, jobOn } from './companies.ts';
import { initialHygiene } from './hygiene.ts';
import { loseJob } from './life/office/cuts.ts';
import { points, mark } from './life/office/standing.ts';
import { warm } from './life/office/people.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, createInitialState } from './simulation.ts';
import type { SimState } from './types.ts';

function start(change: Partial<SimState['career']> = {}): SimState {
  return {
    ...createInitialState(), phase: 'exploring', alarmRinging: false, balanceInr: 90_000, career: { ...initialCareer(), shifts: 6, lessons: 3, ...change },
    hygiene: { ...initialHygiene(), cleanUntil: 90000, breathUntil: 90000, scentUntil: 90000 },
  };
}

const CHAI: Opening = { company: 'chai', rank: 1 };
const nextDay = (state: SimState): SimState => ({ ...advanceMinutes({ ...state, health: 100, zone: 'street' }, 1440 - state.minuteOfDay), minuteOfDay: 660 });

/** Sent, invited, talked to, offered. */
function offered(state = start(), opening = CHAI, mood = 80): SimState {
  const sent = apply(state, opening, 'referral', 0);
  const one = applicationAt(sent, opening.company)!;
  return finishInterview({ ...sent, day: one.day, minuteOfDay: one.minute }, opening.company, mood);
}

test('the next rung wants lessons and shifts, a sideways step wants neither', () => {
  assert.match(openingProblem(start({ lessons: 1 }), CHAI)!, /2 more lessons/);
  assert.match(openingProblem(start({ shifts: 5 }), CHAI)!, /1 more shift of/);
  assert.equal(openingProblem(start(), CHAI), null);
  assert.equal(openingProblem(start({ lessons: 0, shifts: 0 }), { company: 'kettle', rank: 0 }), null);
  let novice = start({ lessons: 0 });
  for (let i = 0; i < 5; i++) novice = study(novice);
  assert.equal(novice.career.lessons, 3);
});

test('there is always something in the paper, on every rung, with and without a job', () => {
  for (let rank = 0; rank <= 5; rank++) {
    for (let day = 1; day < 120; day += 7) {
      const state = { ...start({ rank, shifts: 30 }), day };
      const list = openings(state);
      assert.ok(list.length >= 3, `rank ${rank}`);
      assert.ok(rank === 5 || list.some((one) => one.rank === rank + 1), `a step up from ${rank}`);
      assert.ok(list.every((one) => one.company !== 'base'));
      const jobless = openings({ ...state, career: { ...state.career, company: null, shifts: 0, lessons: 0 } });
      assert.ok(jobless.some((one) => one.rank <= rank), 'somewhere he can start tomorrow');
    }
  }
});

test('an application is drawn once, silence can be asked again, and the third try always works', () => {
  const silent = apply(start(), CHAI, 'portal', 0.75);
  assert.equal(applicationAt(silent, 'chai')!.result, 'ghost');
  assert.equal(stageOf(silent, applicationAt(silent, 'chai')!), 'waiting');
  assert.equal(apply(silent, CHAI, 'portal', 0), silent);
  assert.equal(followUp(silent, 'chai', 0), silent, 'not on the same day');
  const asked = followUp({ ...silent, day: 3 }, 'chai', 0.1);
  assert.equal(applicationAt(asked, 'chai')!.result, 'invite');
  const forgotten = { ...silent, day: applicationAt(silent, 'chai')!.day + 7 };
  assert.equal(openingProblem(forgotten, CHAI), null, 'a week of silence is no reason to be barred for ever');
  let state = silent;
  state = apply(state, { company: 'metro', rank: 1 }, 'portal', 0.75);
  state = apply(state, { company: 'sector', rank: 1 }, 'portal', 0.75);
  assert.equal(applicationAt(state, 'sector')!.result, 'invite');
});

test('two interviews never fall on the same hour, and none on a Sunday', () => {
  let state = { ...start(), day: 6 };
  for (const company of ['chai', 'metro', 'sector'] as const) state = apply(state, { company, rank: 1 }, 'referral', 0);
  const times = active(state).map(({ day, minute }) => `${day} ${minute}`);
  assert.equal(new Set(times).size, 3);
  assert.ok(active(state).every(({ day }) => day >= 8 && day % 7 !== 0));
});

test('the phone reminds you on waking and once when the clock crosses the hour before', () => {
  const sent = apply(start(), CHAI, 'referral', 0);
  assert.equal(interviewReminder(sent), null);
  const morning = { ...sent, day: 2, minuteOfDay: 597 };
  assert.match(interviewReminder(morning)!, /ChaiCart, 11:00 AM/);
  const working = { ...morning, minuteOfDay: 602 };
  assert.match(interviewReminder(working, morning)!, /Career Centre/);
  assert.equal(interviewReminder({ ...working, minuteOfDay: 605 }, working), null);
  assert.equal(interviewReminder({ ...working, brokenPhone: true }), null);
  assert.equal(interviewReminder({ ...working, minuteOfDay: 720 }), null);
  assert.equal(interviewNow({ ...working, minuteOfDay: 630 }), undefined);
  assert.equal(interviewNow({ ...working, minuteOfDay: 650 })?.company, 'chai');
  assert.equal(interviewNow({ ...working, minuteOfDay: 721 }), undefined);
});

test('soap, a pressed shirt and a friend are worth something before the first word', () => {
  const one = applicationAt(apply(start(), CHAI, 'portal', 0), 'chai')!;
  const plain = firstImpression(start(), one).mood;
  assert.ok(firstImpression({ ...start(), outfit: 'formal' }, one).mood > plain);
  assert.ok(firstImpression(start(), { ...one, route: 'referral' }).mood > plain);
  assert.ok(firstImpression({ ...start(), hygiene: initialHygiene(), day: 9 }, one).mood < plain);
});

test('a good talk makes an offer, the raise has a ceiling that does not move', () => {
  assert.equal(applicationAt(offered(start(), CHAI, PASS - 1), 'chai'), undefined, 'over, and out of the list');
  const state = offered();
  assert.equal(ceiling(state, 'chai', 80), ceiling(state, 'chai', 80));
  assert.ok(ceiling(state, 'chai', 95) > ceiling(state, 'chai', 65));
  const [offer] = offers(settlePay(state, 'chai', 12));
  assert.equal(offer.perHour, hourly('chai', 1, 12));
  assert.equal(offers({ ...state, day: state.day + 4 }).length, 0, 'offers go stale');
});

test('with notice he starts later and clean, without it tomorrow and rough', () => {
  const state = offered();
  const polite = sign(state, 'chai', 'notice');
  assert.equal(polite.career.record, 'clean');
  assert.ok(polite.career.next!.startDay >= state.day + 4);
  assert.equal(careerPayMultiplier(polite), 1, 'hours worked today keep their price');
  const rude = sign(state, 'chai', 'now');
  assert.equal(rude.career.record, 'rough');
  const started = nextDay(rude);
  assert.equal(companyFor(started).id, 'chai');
  assert.equal(started.career.rank, 1);
  assert.equal(started.career.lessons, 0);
  assert.deepEqual(started.career.past, ['base']);
  const shift = { ...started, monthPay: 0, minuteOfDay: 540, zone: 'office' as const, mood: 'okay' as const, life: { ...started.life, needs: { energy: 80, fun: 55 } } };
  assert.equal(applyWork(shift, 60).monthPay, hourly('chai', 1));
});

test('a firm that has just met him wants a rest, and a signed contract ends the search', () => {
  const state = offered(start(), CHAI, 20);
  assert.match(openingProblem(state, CHAI) ?? '', /They have met you/);
  assert.equal(openingProblem({ ...state, day: state.day + 7 }, CHAI), null);
  const signed = sign(offered(), 'chai', 'notice');
  assert.equal(openingProblem(signed, { company: 'metro', rank: 1 }), 'You have just signed somewhere else');
});

test('a boss who would miss him makes an offer of his own', () => {
  const state = offered();
  assert.ok(counterOffer(state, 'chai') > 0);
  assert.equal(counterOffer({ ...state, career: { ...state.career, shifts: 2 } }, 'chai'), 0);
  let marked = { ...state, day: 5 };
  while (points(marked) < 25) marked = mark(marked, 'absent');
  assert.equal(counterOffer(marked, 'chai'), 0);
});

test('friends open doors, and a bad goodbye closes some', () => {
  const state = start();
  assert.equal(referrer(state, 'chai'), null);
  assert.equal(referrer(warm(state, 'priya', 320), 'chai'), 'priya');
  const out = loseJob(state, 'plan');
  const fired = offered({ ...out, career: { ...out.career, lessons: 3, shifts: 6 } });
  const clean = offered(start({ company: null }));
  assert.ok(ceiling(fired, 'chai', 80) < ceiling(clean, 'chai', 80));
});

test('three rungs above operations lead, as a boss or as an expert, up to where the firm ends', () => {
  const lead = start({ rank: 2, company: 'metro', shifts: 18 });
  const manager = promote(lead);
  assert.equal(manager.career.rank, 3);
  assert.match(careerSummary(manager), /Operations manager/);
  assert.match(careerSummary(promote(lead, 'expert')), /Senior specialist/);
  assert.match(promotionProblem(manager)!, /lessons/);
  const top = { ...manager, career: { ...manager.career, rank: 4, lessons: 3, shifts: 40 } };
  assert.match(promotionProblem(top)!, /nothing above/);
  const steps = [2, 3, 4, 5].map((rank) => careerPayMultiplier(start({ rank, company: 'metro' })));
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] / steps[i - 1] >= 1.3 && steps[i] / steps[i - 1] <= 1.5);
});

test('nobody stays outside for ever', () => {
  const out = loseJob(start(), 'cut');
  assert.equal(agencyOffer(out), null);
  const saved = agencyOffer({ ...out, day: out.day + 9 })!;
  assert.equal(offers(saved).length, 1);
  assert.ok(COMPANIES[offers(saved)[0].company].ranks[0] <= saved.career.rank);
  const hired = nextDay(sign(saved, offers(saved)[0].company, 'notice'));
  assert.ok(hired.career.company);
  assert.equal(hired.life.office.spell, null);
});

test('saves from the three-rung days still load, on the right rung and in the right building', () => {
  const point = { x: 190, y: 330 };
  const base = toSave(createInitialState(), point, point);
  const old = (career: object) => restoreState(parseSave({ ...base, day: 9, career })!);
  const novice = old({ rank: 0, employer: null, startDay: 1, lessons: 2, shifts: 4 });
  assert.deepEqual([jobOn(novice).company, jobOn(novice).rank, novice.career.lessons], ['base', 0, 2]);
  const analyst = old({ rank: 1, employer: 'email', startDay: 5, lessons: 1, shifts: 7, portal: null, email: null });
  assert.equal(companyFor(analyst).id, 'metro');
  assert.equal(careerPayMultiplier(analyst), payAt('metro', 1, 0));
  assert.deepEqual([nextDay(analyst).career.lessons, nextDay(analyst).career.shifts], [1, 7]);
  const lead = old({ rank: 2, employer: 'portal', previousEmployer: 'email', startDay: 10 });
  assert.equal(companyFor(lead).id, 'metro', 'the old job until the first morning');
  assert.equal(companyFor({ ...lead, day: 10 }).id, 'sector');
  assert.equal(careerPayMultiplier({ ...lead, day: 10 }), payAt('sector', 2, 0));
});

test('applications survive a save, and the schema forgives a career it has never seen', () => {
  const point = { x: 190, y: 330 };
  const pending = apply(start(), CHAI, 'portal', 0);
  const save = toSave(pending, point, point);
  assert.deepEqual(restoreState(parseSave(save)!).career, pending.career);
  const { career, ...legacy } = save;
  assert.ok(career);
  assert.deepEqual(restoreState(parseSave(legacy)!).career, initialCareer());
  assert.equal(careerSchema.parse({ rank: 1 }).company, 'base');
});

test('sixty questions and more on every level, each with a real choice', () => {
  for (const { talk, skill } of Object.values(QUESTIONS)) {
    assert.ok(talk.length + skill.length >= 60);
    assert.equal(new Set([...talk, ...skill].map(({ text }) => text)).size, talk.length + skill.length);
    for (const { answers } of talk) assert.equal(new Set(answers.map(({ manner }) => manner)).size, 3);
    for (const { answers, correct } of skill) assert.ok(new Set(answers).size === 3 && answers[correct]);
  }
  assert.ok(COMPANY_IDS.length >= 12);
});
