import { signature } from '../art/hero.ts';
import { keepLooks, buildOf, figureOf, loose, popButton, tight, type BuildId } from '../life/body.ts';
import { ENOUGH, reminder, settlePlan, startPlan, stopPlan } from '../life/health.ts';
import { drawHero } from '../textures.ts';
import type { SimState } from '../types.ts';
import { familyTalk } from './body/family.ts';
import { CHANGED, LOOSE, MOTHER, PLAN_OVER, POPPED, TIGHT } from './body/lines.ts';
import { Reflection } from './body/mirror.ts';
import { createStyling } from './body/styling.ts';
import type { System, World } from './world.ts';

/** How long after the alarm he notices, and how long until his mother has heard. */
const NOTICE_AFTER = 2.5;
const CALL_AFTER = 14;
/** When the family group wakes up, and how long each of them needs to type. */
const FAMILY_TIME = 8 * 60;
const READING = 5.5;
/** Minutes at a desk before the first button gives up. */
const PATIENCE = 90;

type Job = { in: number; run: () => void };

/** His own body in the world: how he is drawn, what he notices, and the places that change how he looks. */
export function createBody(world: World): System {
  const { scene } = world;
  const styling = createStyling(world);
  let reflection: Reflection;
  let drawn = '';
  /** Things to do on his next free moment, in seconds of walking about. */
  let jobs: Job[] = [];
  let closing = false;

  function redraw(): void {
    const figure = figureOf(world.state);
    const seen = signature(figure);
    if (seen === drawn) return;
    drawn = seen;
    drawHero(scene, figure);
  }

  function noticeBuild(build: BuildId, day: number): void {
    const lines = CHANGED[build];
    jobs.push({ in: NOTICE_AFTER, run: () => world.speak(lines[day % lines.length], 4200) });
    jobs.push({ in: CALL_AFTER, run: () => message('Mum', MOTHER[day % MOTHER.length]) });
  }

  function message(from: string, text: string): void {
    if (world.state.brokenPhone) return;
    world.toast(from, { text, icon: 'message' });
    world.audio.cue('message');
  }

  /** The family group, where somebody always has an opinion about him and somebody else has a better one. */
  function hearFamily(): void {
    familyTalk(world.state)?.forEach(([from, text], i) => jobs.push({ in: 1 + i * READING, run: () => message(from, text) }));
  }

  function noticeClothes(before: SimState): void {
    const { state } = world;
    const news = tight(state) && !tight(before) ? TIGHT : loose(state) && !loose(before) ? LOOSE : null;
    if (news) jobs.push({ in: NOTICE_AFTER + 5, run: () => world.toast(news.title, { text: news.text, icon: 'needle' }) });
  }

  function closePlan(): void {
    closing = false;
    const { state, kept } = settlePlan(world.state);
    if (kept === null) return;
    world.apply(() => state);
    const won = kept >= ENOUGH;
    const { title, text } = won ? PLAN_OVER.kept : PLAN_OVER.missed;
    world.toast(`${title} · ${kept} of 7 days`, { text, tone: won ? 'gold' : 'info', icon: 'health' });
    world.audio.cue(won ? 'quest' : 'message');
  }

  function pop(): void {
    world.apply(popButton);
    world.audio.cue('pop');
    world.toast(POPPED.title, { text: POPPED.text, tone: 'bad', icon: 'needle' });
  }

  function newMorning(before: SimState): void {
    const { state } = world;
    if (buildOf(before) !== buildOf(state) && !state.life.body.fixed) noticeBuild(buildOf(state), state.day);
    noticeClothes(before);
  }

  /** Once he is up and about. Nothing that changes the state may run while time is still passing. */
  function endPlan(): void {
    if (closing || settlePlan(world.state).kept === null) return;
    closing = true;
    jobs.push({ in: 0.5, run: closePlan });
  }

  function trackPlan(): void {
    const task = reminder(world.state);
    world.track('rest-plan', task && {
      title: task.title, detail: task.done ? 'Done for today' : task.detail, tone: task.done ? 'good' : 'info', icon: 'health', order: 30,
    });
  }

  function work(dt: number): void {
    if (!world.free || world.state.speech || !jobs.length) return;
    for (const job of jobs) job.in -= dt;
    const due = jobs.find(job => job.in <= 0);
    if (!due) return;
    jobs = jobs.filter(job => job !== due);
    due.run();
  }

  return {
    create() {
      redraw();
      reflection = new Reflection(world);
      styling.create();
      trackPlan();
    },
    update(dt) {
      redraw();
      reflection.update();
      styling.update();
      work(dt);
      if (strained(world.state)) pop();
    },
    time(before) {
      const { state } = world;
      if (state.day !== before.day) newMorning(before);
      if (state.life.body.plan) {
        trackPlan();
        endPlan();
      }
      if (since(before, FAMILY_TIME, state)) hearFamily();
      styling.time(before);
    },
    command(action) {
      if (action === 'body:keep') world.apply(state => keepLooks(state, !state.life.body.fixed));
      else if (action === 'body:plan') world.apply(state => state.life.body.plan ? stopPlan(state) : startPlan(state));
      else return false;
      trackPlan();
      return true;
    },
  };
}

/** Whether today's `minute` went by between two moments. */
const since = (before: SimState, minute: number, state: SimState): boolean =>
  state.minuteOfDay >= minute && (before.day < state.day || before.minuteOfDay < minute);

/** Long enough at a desk in a shirt that was sewn for somebody smaller. */
const strained = (state: SimState): boolean =>
  state.phase === 'working' && state.workedToday >= PATIENCE && !state.life.body.popped && tight(state);
