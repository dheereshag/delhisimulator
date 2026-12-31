import { finishTicket, idle, overtime, skip, waitForWork } from '../../work.ts';
import { study } from '../../career.ts';
import { companyFor, employed } from '../../companies.ts';
import { applyEffects } from '../../life/effects.ts';
import { perk } from '../../life/flat.ts';
import { crisisOn, type DayPart } from '../../life/office/day.ts';
import { caseOf, decide } from '../../life/office/duties.ts';
import { onLeave } from '../../life/office/leave.ts';
import { warm } from '../../life/office/people.ts';
import { credit, mark } from '../../life/office/standing.ts';
import { happened, patchToday, tick, todayOf } from '../../life/office/state.ts';
import { advanceMinutes, applyWork, currentAqi } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { planOf } from './plan.ts';

export const LESSON_MINUTES = 30;
const LESSON_SLIPS = 2;
const CRISIS_MINUTES = 60;
const CRISIS_SLIPS = 3;

/** Two numbers in one argument, from the computer. */
const pair = (arg = ''): [number, number] => {
  const [a = 0, b = 0] = arg.split(' ').map(Number);
  return [a, b];
};

const SLUMPS: Record<string, (state: SimState) => SimState> = {
  coffee: (state) => applyEffects(applyWork(state, 10), { energy: 8 }),
  walk: (state) => applyEffects(applyWork(state, 20), { energy: 6, fun: 8, hp: currentAqi(state) > 250 ? -2 : 1 }),
  nap: (state) => {
    const rested = applyEffects(applyWork(state, 15), { energy: 18 });
    return Math.random() < 0.3 ? mark(rested, 'asleep') : rested;
  },
  on: (state) => applyEffects(state, { fun: -8 }),
};

/** Everything the office computer sends back to the world, by command. */
export class DeskWork {
  private readonly world: World;
  private sitting = false;

  constructor(world: World) {
    this.world = world;
  }

  open(): void {
    const { state } = this.world;
    if (onLeave(state) && employed(state)) return this.world.speak('I am on leave. Even the screen saver looks surprised.', 3200);
    const { seat } = planOf(companyFor(state).id as never);
    this.sitting = true;
    this.world.occupy(true);
    this.world.teleport(seat.x, seat.y);
    this.world.player.setFrame(12);
    this.world.hud({ type: 'desk', mode: 'work' });
  }

  /** Up from the chair. Harmless when he is not in it. */
  up(): void {
    if (!this.sitting) return;
    this.sitting = false;
    this.world.occupy(false);
    if (this.world.state.phase !== 'exploring' || this.world.state.zone !== 'office') return;
    const { x, y } = this.world.player;
    this.world.teleport(x, y + 14);
  }

  /** Types slowly, by the clock. */
  sit(): void {
    this.up();
    this.world.sit(planOf(companyFor(this.world.state).id as never).seat);
  }

  ticket(arg?: string): void {
    const [mistakes, seconds, index] = (arg ?? '').split(' ').map(Number);
    this.world.apply((state) => finishTicket(state, mistakes, seconds, index)?.state ?? state);
  }

  overtime(arg?: string): void {
    this.world.apply((state) => overtime(state, ...pair(arg))?.state ?? state);
  }

  wait(): void {
    this.world.apply(waitForWork);
  }

  skip(): void {
    this.world.apply((state) => skip(state).state);
  }

  standup(arg?: string): void {
    this.world.apply((state) => happened(state, 'standup') ? state : tick(patchToday(state, { promised: Math.min(5, todayOf(state).promised + pair(arg)[0]) }), 'standup'));
  }

  /** Something the office did without him. */
  pass(part?: string): void {
    this.world.apply((state) => {
      const next = tick(state, part as DayPart);
      if (part === 'crisis') return warm(next, 'boss', -20);
      return part === 'meeting' ? warm(next, 'boss', -8) : next;
    });
  }

  slump(how = 'on'): void {
    this.world.apply((state) => happened(state, 'slump') ? state : tick(SLUMPS[how](state), 'slump'));
  }

  visitor(arg?: string): void {
    this.world.apply((state) => {
      const choice = caseOf(state).choices[pair(arg)[0]];
      return choice && !happened(state, 'case') ? tick(decide(state, choice), 'case') : state;
    });
  }

  crisis(arg?: string): void {
    const saved = pair(arg)[0] <= CRISIS_SLIPS;
    this.world.apply((state) => {
      if (!crisisOn(state.day) || happened(state, 'crisis')) return state;
      const later = tick(idle(state, CRISIS_MINUTES), 'crisis');
      return saved ? warm(credit(tick(later, 'saved'), 'crisis'), 'boss', 40) : warm(later, 'boss', 5);
    });
  }

  lesson(arg?: string): void {
    const passed = pair(arg)[0] <= LESSON_SLIPS;
    this.world.apply((state) => {
      const later = advanceMinutes(state, LESSON_MINUTES);
      if (!passed || later.health <= 0) return later;
      const taught = study(later);
      return taught === later ? later : credit(applyEffects(taught, { xp: { smarts: Math.round(8 * (1 + (state.zone === 'room' ? perk(state, 'study') : 0))) } }), 'lesson');
    });
  }
}
