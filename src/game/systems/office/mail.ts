import { active, interviewNow, recruiterCall, stageOf } from '../../career.ts';
import { roleName } from '../../careerState.ts';
import { addressOf, buildingOf, companyFor, COMPANIES, employed, jobOn } from '../../companies.ts';
import { canCall, dueBy, dueSoon } from '../../life/office/attendance.ts';
import { BUBBLE_SIGNS, bubbleSign, signFor } from '../../life/office/cuts.ts';
import { answered, dayOff, leaveOn, onLeave } from '../../life/office/leave.ts';
import { lateLine } from '../../life/office/lines.ts';
import { bossOf } from '../../life/office/mood.ts';
import { now } from '../../life/office/day.ts';
import { answerPart, partDue, safetyNet } from '../../life/office/spell.ts';
import { labelOf, mark, openMarks, PLAN, planTargets } from '../../life/office/standing.ts';
import { happened, patchOffice, remember, restedSince, tick, todayOf } from '../../life/office/state.ts';
import { applyEffects } from '../../life/effects.ts';
import { onTrip } from '../../life/journey.ts';
import { message } from '../../life/social.ts';
import { mastery } from '../../life/skills.ts';
import { formatClock, isWorkTime } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { othersBusy } from '../missions/busy.ts';
import type { World } from '../world.ts';
import type { BossTalk } from './boss.ts';
import { CAREER_CENTRE, planOf, throughTheDoor } from './plan.ts';

const crossed = (before: SimState, state: SimState, minute: number): boolean => state.minuteOfDay >= minute && (before.day !== state.day || before.minuteOfDay < minute);

const CALLS = {
  desk: { title: 'Your desk', detail: 'Stand-up, and what is waiting', icon: 'screen' },
  meeting: { title: 'Meeting', detail: 'At the long table', icon: 'notes' },
  lunch: { title: 'Lunch', detail: 'Ask anybody', icon: 'tea' },
} as const;

/** Where the others think he should be right now. */
function callOf(state: SimState): keyof typeof CALLS | null {
  const part = now(state);
  if (part === 'lunch' || part === 'meeting') return part;
  return happened(state, 'standup') ? null : 'desk';
}

/** Nobody calls him, and the day is not over. */
function restOf(state: SimState): { title: string; detail: string; icon: 'screen' } {
  const { promised, tickets } = todayOf(state);
  const left = promised - tickets;
  return {
    title: `At work until ${formatClock(companyFor(state).endMinute)}`, icon: 'screen',
    detail: left > 0 ? `${left} more ${left === 1 ? 'ticket' : 'tickets'}, as promised` : 'Tickets are done. At the desk the hours go faster',
  };
}

/** Everything about work that reaches him while he is somewhere else, and what the screen reminds him of. */
export class Mail {
  private readonly world: World;
  private readonly boss: BossTalk;

  constructor(world: World, boss: BossTalk) {
    this.world = world;
    this.boss = boss;
  }

  time(before: SimState): void {
    this.answers();
    this.calls(before);
    if (this.world.state.day !== before.day) this.morning();
    this.remind();
  }

  /** The boss has read it. */
  private answers(): void {
    const { state } = this.world;
    const open = state.life.office.requests.filter((one) => !one.seen && answered(state, one));
    if (!open.length) return;
    this.world.apply((now) => open.reduce((next, { words }) => message(next, bossOf(now).name, words),
      patchOffice(now, { requests: now.life.office.requests.map((one) => open.some(({ id }) => id === one.id) ? { ...one, seen: true } : one) })));
    const [{ answer, words }] = open;
    this.world.audio.cue('message');
    this.world.toast(answer === 'approved' ? 'Leave approved' : answer === 'half' ? 'Half the leave' : answer === 'lost' ? 'The request got lost' : 'About that leave', {
      text: `${words} ${answer === 'approved' ? '' : 'More can be done in the Work app.'}`.trim(), tone: answer === 'approved' ? 'good' : 'bad', icon: 'mail',
    });
  }

  private calls(before: SimState): void {
    const { state } = this.world;
    if (state.brokenPhone || onTrip(state) || !crossed(before, state, 690)) return;
    const next = recruiterCall(state);
    if (!next) return;
    const [{ company, rank, day, minute }] = next.career.applications;
    this.world.apply(() => message(next, 'A recruiter', `${COMPANIES[company].name} needs a ${roleName(rank, next.career.path).toLowerCase()}. I said you are free on day ${day} at ${formatClock(minute)}. You are, now.`));
    this.world.audio.cue('phone');
    this.world.toast('A recruiter rang', { text: `Interview at ${COMPANIES[company].name}, day ${day}, ${formatClock(minute)}.`, tone: 'gold', icon: 'job' });
  }

  private morning(): void {
    const { state } = this.world;
    const net = safetyNet(state);
    if (net) this.world.apply(() => net);
    for (const one of active(state).filter(({ day }) => day === state.day)) {
      const stage = stageOf(state, one);
      if (stage === 'silence' || stage === 'rejected') {
        this.world.toast(COMPANIES[one.company].name, { text: stage === 'silence' ? 'No answer. A second letter sometimes helps.' : 'They have “gone in another direction”.', icon: 'mail' });
      }
    }
  }

  // --- The list at the edge of the screen ---

  remind(): void {
    const { state } = this.world;
    this.remindShift(state);
    this.remindInterview(state);
    this.remindPart(state);
    const { plan } = state.life.office;
    const targets = plan ? planTargets(plan) : [];
    this.world.track('office-plan', plan && {
      title: `Plan until day ${plan.until}`, detail: `On time ${plan.onTime}/${PLAN.onTime} · Tickets ${plan.tickets}/${PLAN.tickets}`, progress: targets.filter(({ done }) => done).length / 3, tone: 'bad', icon: 'notes', order: 5, standing: true,
    });
  }

  private remindShift(state: SimState): void {
    const { company } = jobOn(state);
    const due = dueBy(state);
    const left = due - state.minuteOfDay;
    const first = company && jobOn(state).startDay === state.day && state.day > 1;
    this.world.track('office-shift', company && dueSoon(state) ? {
      title: left >= 0 ? `Work by ${formatClock(due)}` : `Late · it was ${formatClock(due)}`,
      detail: `${left >= 0 ? `${left} min left` : canCall(state) ? 'The Work app rings ahead' : 'Half a day is better than none'}${first ? ` · ${addressOf(company)}` : ''}`, tone: left < 25 ? 'bad' : 'info', icon: 'job', order: 1, target: throughTheDoor(buildingOf(company)),
    } : null);
  }

  /** What the others are standing up for, while he is in the room. */
  private remindPart(state: SimState): void {
    // A meeting that is running keeps its own score in this place.
    if (!this.world.free) return;
    const { company } = jobOn(state);
    const { startMinute } = companyFor(state);
    if (company && state.zone === 'office' && !onLeave(state) && state.minuteOfDay < startMinute) {
      return this.world.track('office-part', { title: `Early. The desk opens at ${formatClock(startMinute)}`, detail: 'Say hello to somebody first', icon: 'screen', tone: 'info', order: 2, target: planOf(company).seat });
    }
    if (!company || state.zone !== 'office' || !isWorkTime(state)) return this.world.track('office-part', null);
    const call = callOf(state);
    const { seat, table } = planOf(company);
    this.world.track('office-part', call ? { ...CALLS[call], tone: 'info', order: 2, target: call === 'desk' ? seat : table } : { ...restOf(state), tone: 'info', order: 6, target: seat });
  }

  private remindInterview(state: SimState): void {
    if (state.life.office.room === 'interview') return;
    const today = interviewNow(state) ?? active(state).find((one) => one.result === 'invite' && one.day === state.day);
    this.world.track('office-interview', today ? {
      title: `Interview at ${formatClock(today.minute)}`, detail: `${COMPANIES[today.company].name} · Career Centre`, tone: 'gold', icon: 'job', order: 0, target: CAREER_CENTRE,
    } : null);
  }

  // --- Whatever wants an answer from him ---

  /** One thing at a time, and only while he has his hands free. On a journey the office rings in abroad/office.ts. */
  update(): void {
    const { state } = this.world;
    if (!this.world.free || state.riding || state.pushing || state.speech || state.zone === 'office' || onTrip(state) || othersBusy(this.world, 'office')) return;
    if (this.chapter(state) || !employed(state)) return;
    this.bossRings(state);
    this.seenOutside(state);
  }

  private chapter(state: SimState): boolean {
    const part = state.brokenPhone ? null : partDue(state);
    if (!part || state.minuteOfDay < 420 || state.minuteOfDay > 1380) return false;
    this.world.audio.cue('phone');
    this.world.menu({ title: `${part.from} · “${part.text(state)}”`, options: part.answers.map(({ label }, i) => ({ id: String(i), label })) }, (id) => {
      this.world.apply((now) => answerPart(now, part, Number(id)));
      this.world.toast(part.from, { text: part.answers[Number(id)].says, icon: 'screen' });
    }, { cancel: null });
    return true;
  }

  /** On a beach, in a queue, at a wedding. Bosses have a sense for it. */
  private bossRings(state: SimState): void {
    const { startMinute, endMinute } = companyFor(state);
    const away = onLeave(state) && !dayOff(state) && leaveOn(state) !== null;
    if (!away || state.brokenPhone || happened(state, 'rang') || dayRoll(state.day, 77) > 0.45) return;
    if (state.minuteOfDay < startMinute + 100 || state.minuteOfDay > endMinute) return;
    this.world.apply((now) => tick(now, 'rang'));
    this.world.audio.cue('phone');
    this.world.menu({ title: `${bossOf(state).name} is calling · “I know you are on leave. I will be quick. Where is the file with the thing?”`, options: [
      { id: 'help', label: 'Talk them through it · −Fun, and a day owed' }, { id: 'tunnel', label: 'I am going into a tunn' }, { id: 'folder', label: 'It is in the folder called “thing”' },
    ] }, (id) => this.answerBoss(id), { cancel: null });
  }

  private answerBoss(id: string): void {
    if (id === 'help') {
      this.world.apply((state) => {
        const { leave } = state.life.office;
        return patchOffice(applyEffects(state, { fun: -10, friends: { boss: 25 } }), { leave: { ...leave, owed: leave.owed + 1 } });
      });
      return this.world.speak('Fifty minutes about one file. I am owed a day.', 3600);
    }
    this.world.speak(id === 'tunnel' ? 'There is no tunnel. We both know there is no tunnel.' : 'It really was. Nobody ever looks in there.', 3600);
  }

  /** The one with the fever, buying momos. */
  private seenOutside(state: SimState): void {
    if (leaveOn(state)?.kind !== 'sick' || !onLeave(state) || state.zone !== 'street' || state.health < 55 || happened(state, 'spotted')) return;
    if (state.minuteOfDay < 660 || dayRoll(state.day, 78) > 0.5) return;
    this.world.apply((now) => tick(now, 'spotted'));
    this.world.menu({ title: 'Somebody from accounts, across the road, waving. You are ill today.', options: [
      { id: 'cough', label: 'Cough · Charm decides' }, { id: 'wave', label: 'Wave back. Honest, healthy, caught · A mark in the file' }, { id: 'pole', label: 'Stand behind the pole · Half of you fits' },
    ] }, (id) => {
      const away = Math.random() < (id === 'cough' ? 0.4 + mastery(state, 'charm') * 0.5 : id === 'pole' ? 0.45 : 0);
      if (!away) this.world.apply((now) => mark(now, 'lie'));
      this.world.speak(away ? 'She mimes “get well”. I mime “thank you”. Everybody deserves a prize.' : 'She is already typing.', 3600);
    }, { cancel: null });
  }

  // --- Coming in ---

  /** The first step through the door. */
  arrive(): void {
    const { state } = this.world;
    const company = companyFor(state);
    const late = (state.arrivedAt ?? 0) - dueBy(state);
    const { stage } = state.life.office;
    if (jobOn(state).startDay === state.day && state.day > 1) return this.firstDay(state);
    if (stage > 0 && stage < 4 && restedSince(state, 'stage' + stage, 7)) return this.letter(stage);
    if (late > 0) return this.world.speak(lateLine(company.id, dayRoll(state.day, 12)), 3600);
    const news = bubbleSign(state) && BUBBLE_SIGNS.some(({ after }) => state.day - state.career.startDay === after) ? bubbleSign(state) : signFor(state)?.sign;
    if (news && restedSince(state, 'sign', 2)) {
      this.world.apply((now) => remember(now, 'sign'));
      return this.world.speak(news.replace(/\.?$/, '.'), 4200);
    }
    this.world.speak(company.culture, 3300);
  }

  private firstDay(state: SimState): void {
    const { name, duty, perk, smallPrint, startMinute, endMinute } = companyFor(state);
    this.world.hud({ type: 'card', card: {
      kicker: 'First day', title: name, tone: 'gold', icon: 'job',
      lines: [`${duty}. ${formatClock(startMinute)} to ${formatClock(endMinute)}.`, `${perk}.`, `Page eleven of the contract: ${smallPrint}`],
    } });
  }

  /** It never comes as a surprise: a word, a letter, a plan. */
  private letter(stage: number): void {
    this.world.apply((now) => remember(now, 'stage' + stage));
    if (stage === 1) return this.boss.say(this.boss.word(), 5200);
    const { state } = this.world;
    const { plan } = state.life.office;
    const noticed = [...new Set(openMarks(state).map(labelOf))].slice(0, 3).map((label) => label.toLowerCase()).join('; ');
    this.world.audio.cue('stamp');
    this.world.hud({ type: 'card', card: {
      kicker: 'From human resources', title: stage === 2 ? 'A letter, with a stamp' : 'An improvement plan', tone: 'bad', icon: 'mail',
      lines: stage === 2 ? [`“We have noticed: ${noticed}.” The spelling is excellent.`, 'Good days take points off again. The file is in the Work app.']
        : [...(plan ? planTargets(plan).map(({ label }) => label) : []), 'One week. All three closes the plan. Two buys another week, once.'],
    } });
  }
}
