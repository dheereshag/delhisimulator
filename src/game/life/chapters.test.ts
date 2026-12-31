import assert from 'node:assert/strict';
import { test } from 'node:test';
import { icons } from '../art/icons.ts';
import { JOB } from '../config.ts';
import { advanceMinutes, createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { ACHIEVEMENTS, award, nearest } from './achievements.ts';
import { chapterOf, CHAPTERS, complete, following, LAST, mayTurn, pin, progress, turnPage } from './chapters.ts';
import { patchQuests, questsOf, questsSchema } from './quests.ts';
import { dinner, grant, numbers, WISHES } from './quests/ending.ts';
import { wanted, wholeDays } from './quests/goal.ts';
import { readAgain, turning } from './quests/pages.ts';
import { levelUps, SKILL_IDS, towards, worthOf } from './quests/skills.ts';
import { xpForLevel } from './skills.ts';
import { track } from './stats.ts';
import { mishaps, wages } from '../systems/quests/ledger.ts';

const at = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), phase: 'exploring', alarmRinging: false, day: 5, ...change });
const inChapter = (chapter: number, done: string[] = []): SimState => patchQuests(at(), { chapter, done });
const enough = (index: number): string[] => {
  const { goals, needs, must = [] } = CHAPTERS[index];
  return [...must, ...goals.map(({ id }) => id).filter(id => !must.includes(id))].slice(0, needs);
};

test('every chapter offers a choice, and what it insists on is among its goals', () => {
  assert.equal(CHAPTERS.length, 8);
  for (const { id, goals, needs, must = [] } of CHAPTERS) {
    const ids = goals.map(goal => goal.id);
    assert.equal(new Set(ids).size, ids.length, id);
    assert.ok(goals.length >= 5 && goals.length <= 8 && needs < goals.length, id);
    assert.ok(must.every(one => ids.includes(one)), id);
    assert.ok(goals.every(goal => goal.icon in icons), `${id}: ${goals.find(goal => !(goal.icon in icons))?.icon}`);
  }
});

test('nothing in the story is finished before it has begun', () => {
  const fresh = createInitialState();
  for (const { id, goals } of CHAPTERS) for (const goal of goals) assert.ok(goal.have(fresh) < wanted(goal), `${id}: ${goal.id}`);
  for (const each of ACHIEVEMENTS) assert.ok(each.have(fresh) < wanted(each), each.id);
});

test('a goal stays done, and what he did long ago counts at once', () => {
  const rider = track(at(), 'deliveries', 4);
  const first = progress(rider);
  assert.deepEqual(first.now.map(({ id }) => id), ['orders']);
  assert.equal(progress(first.state).now.length, 0);
  const rich = progress(patchQuests({ ...at(), balanceInr: 20_000 }, { chapter: 1 }));
  assert.ok(questsOf({ ...rich.state, balanceInr: 10 }).done.includes('saved'));
});

test('a chapter needs enough goals and the ones it insists on', () => {
  const papers = CHAPTERS.findIndex(({ id }) => id === 'papers');
  const others = CHAPTERS[papers].goals.map(({ id }) => id).filter(id => id !== 'passport');
  assert.equal(complete(inChapter(papers, others)), false);
  assert.equal(complete(inChapter(papers, enough(papers))), true);
});

test('one chapter a day, each paid for once', () => {
  const ready = inChapter(0, enough(0));
  const next = turnPage(ready);
  assert.equal(questsOf(next).chapter, 1);
  assert.ok(next.balanceInr > ready.balanceInr);
  const again = patchQuests(next, { done: enough(1) });
  assert.equal(mayTurn(again), false);
  assert.equal(turnPage(again), again);
  assert.equal(mayTurn({ ...again, day: again.day + 1 }), true);
});

test('the last page ends the story and opens the wishes', () => {
  const last = turnPage(inChapter(LAST - 1, enough(LAST - 1)));
  assert.equal(questsOf(last).finished, true);
  assert.equal(chapterOf(last), null);
  assert.equal(following(last), null);
  const top = { ...last, career: { ...last.career, rank: 5 } };
  assert.equal(grant(top).now[0].id, 'top');
  assert.equal(grant(grant(top).state).now.length, 0);
  assert.equal(grant({ ...inChapter(2), career: top.career }).now.length, 0);
  assert.ok(WISHES.every(({ icon }) => icon in icons));
});

test('who comes to dinner depends on who his friends are', () => {
  const befriended = at();
  const friends = { ...befriended.life.social.friends, rohit: { ...befriended.life.social.friends.rohit, points: 900 } };
  const page = dinner({ ...befriended, life: { ...befriended.life, social: { ...befriended.life.social, friends } } } as SimState);
  assert.equal(page.lines.length, dinner(befriended).lines.length + 1);
  assert.ok(numbers(befriended).length < numbers(track(befriended, 'cricketMatches', 3)).length);
});

test('there is something to read at the end of every chapter', () => {
  CHAPTERS.forEach((_, i) => {
    const leaves = turning(at(), i);
    assert.equal(leaves.length, 2);
    assert.ok(leaves.every(({ lines }) => lines.length > 0));
    assert.equal(readAgain(inChapter(i), i).length, 1);
    assert.ok(readAgain(inChapter(i + 1), i).length >= 2);
  });
});

test('he can choose which goal to follow', () => {
  assert.equal(following(pin(inChapter(0), 'food'))!.id, 'food');
  assert.notEqual(following(pin(pin(inChapter(0), 'food'), 'food'))!.id, 'food');
  assert.notEqual(following(patchQuests(pin(inChapter(0), 'food'), { done: ['food'] }))!.id, 'food');
});

test('medals are many, distinct and given once', () => {
  assert.ok(ACHIEVEMENTS.length >= 45);
  assert.equal(new Set(ACHIEVEMENTS.map(({ id }) => id)).size, ACHIEVEMENTS.length);
  assert.ok(ACHIEVEMENTS.every(({ icon }) => icon in icons), ACHIEVEMENTS.find(({ icon }) => !(icon in icons))?.icon);
  const first = award(track(at(), 'deliveries', 1));
  assert.deepEqual(first.now.map(({ id }) => id), ['first-order']);
  assert.equal(award(first.state).now.length, 0);
  assert.equal(nearest(track(at(), 'deliveries', 40))!.each.id, 'orders-50');
});

test('a new level is news, and what he could already do is not', () => {
  const known = levelUps({ ...at(), life: { ...at().life, skills: { ...at().life.skills, riding: 400 } } });
  assert.deepEqual(known.now, []);
  const better = { ...known.state, life: { ...known.state.life, skills: { ...known.state.life.skills, charm: xpForLevel(2) } } };
  assert.deepEqual(levelUps(better).now, ['charm']);
  assert.deepEqual(levelUps(levelUps(better).state).now, []);
  assert.ok(SKILL_IDS.every(id => worthOf(id, 10) !== worthOf(id, 2)));
  assert.equal(towards(better, 'charm').share, 0);
});

test('a salary is counted once, on the midnight it arrives', () => {
  const saturday = at({ day: 6, salarySlips: [4000] });
  const sunday = { ...saturday, day: 7, salarySlips: [5000, 4000] };
  assert.equal(wages(saturday, sunday), 5000);
  assert.equal(wages(sunday, { ...sunday, day: 8 }), 0);
  assert.deepEqual(mishaps(at({ health: 0 }), at({ health: 30 })), ['collapses']);
});

test('an older save is nobody’s newcomer and reads without a hitch', () => {
  assert.equal(questsSchema.parse({ chapter: 2, flatPaid: 500 }).newcomer, false);
  assert.equal(questsOf(createInitialState()).newcomer, true);
});

test('a day at the office counts the moment it has been worked, and once', () => {
  const evening = at({ minuteOfDay: 1435, workedToday: JOB.shiftMinutes, arrivedAt: 560 });
  assert.equal(wholeDays({ ...evening, workedToday: JOB.shiftMinutes - 1 }), 0);
  assert.equal(wholeDays(evening), 1);
  const morning = advanceMinutes(evening, 10);
  assert.equal(morning.day, evening.day + 1);
  assert.equal(wholeDays(morning), 1);
});

test('looking in on the first day leaves nothing in the file', () => {
  const looked = at({ day: 1, minuteOfDay: 1435, arrivedAt: 775, workedToday: 200 });
  const { credits, marks } = advanceMinutes(looked, 10).life.office;
  assert.deepEqual([credits, marks], [[], []]);
});
