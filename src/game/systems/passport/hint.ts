import type { OfficialId } from '../../art/passport/faces.ts';
import { askingPrice, payRate, refuseRate } from '../../life/rate.ts';
import { complaintFor, meetingAt, settle, summoned } from '../../life/papers/complaints.ts';
import { hear, hintOf, OFFICES, type OfficeId } from '../../life/papers/offices.ts';
import { advanceMinutes } from '../../simulation.ts';
import { rupees } from '../../format.ts';
import { pass, perform, type Line } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { ENDINGS } from './endings.ts';

/** Minutes that a pause between two adults adds to the day, and one that goes wrong. */
const PAUSE = 6;
const SLIP = 8;
const LOST = 25;

/** Somebody has something that he needs, and mentions the weather. */
export interface Deal {
  office: OfficeId;
  at: Point;
  /** What lies on the table: the ordinary way, and how long it takes. */
  proper: { label: string; minutes: number };
  /** Pushing back works best with nothing missing. */
  complete: boolean;
  /** Either somebody with a face to look at, or a few words that end it. */
  push: { label: string; who?: OfficialId; lines?: readonly Line[] };
  /** What the thing itself costs. It has a receipt, and is paid either way. */
  fee?: number;
  /** Said while nobody there asks for anything, or once there is nothing left to ask with. */
  correct: string;
  disarmed?: boolean;
  paid: () => void;
  properly: () => void;
  /** Where refusing leads somewhere else than waiting. */
  refused?: () => void;
  /** What happens where everybody is correct, if that is not the same as after a refusal. */
  correctly?: () => void;
}

/** One place for money under a table: pay, wait, or look at him until he works. */
export function deal(world: World, one: Deal): void {
  const { office, at } = one;
  const by = { at, name: OFFICES[office].name };
  if (heardOut(world, office, at)) return;
  const price = askingPrice(world.state, office, OFFICES[office].base);
  if (price === null || one.disarmed) return perform(world, [{ text: one.correct, by }], one.correctly ?? one.refused ?? one.properly);
  const total = price + (one.fee ?? 0);
  world.apply(state => hear(state, office));
  world.menu({
    title: hintOf(world.state, office),
    // The ordinary way comes first: a key pressed once too often must not pay anybody.
    options: [
      { id: 'proper', label: one.proper.label + (one.proper.minutes ? ` · ${one.proper.minutes} min` : ''), icon: 'snooze' },
      { id: 'pay', label: `Understand him · ${rupees(total)} · ${OFFICES[office].buys}`, disabled: world.state.balanceInr < total, icon: 'cash' },
      { id: 'push', label: one.push.label, icon: 'papers-eye' },
    ],
  }, id => id === 'pay' ? pay(world, one) : id === 'push' ? push(world, one) : wait(world, one), { cancel: 'Not today', from: { at, speaker: by.name } });
}

function pay(world: World, { office, paid }: Deal): void {
  world.apply(state => payRate(state, office, OFFICES[office].base));
  world.audio.play('cash');
  world.toast('A pencil makes a small mark', { text: 'On the back of your file. Everybody in this city who owns a drawer can read it.', tone: 'bad', icon: 'papers-pencil' });
  paid();
}

function wait(world: World, { proper: { minutes }, properly }: Deal): void {
  if (!minutes) return properly();
  pass(world, state => advanceMinutes(state, minutes), properly);
}

function push(world: World, one: Deal): void {
  const { push: { who, lines = [] } } = one;
  const end = (minutes: number, won: boolean): void => {
    const after = (): void => {
      if (won) refused(world, one);
      (one.refused ?? one.properly)();
    };
    if (minutes) pass(world, state => advanceMinutes(state, minutes), after);
    else after();
  };
  if (!who) return perform(world, lines, () => end(0, true));
  world.play('counter', { mode: 'face', who }, ({ finished, won, extra }) => {
    // Whoever walks off in the middle of a silence has waited the ordinary way.
    if (!finished) return wait(world, one);
    end(won ? PAUSE + (extra?.slips ?? 0) * SLIP : LOST, won);
  });
}

function refused(world: World, { office, complete, push: { who } }: Deal): void {
  world.apply(state => refuseRate(state, office, complete));
  if (complete) world.toast(who ? 'Nothing was said, and it was heard' : 'Said politely, and heard', { text: `${OFFICES[office].name} asks for less next time. Somebody honest in the same building nods.`, tone: 'good', icon: 'papers-stamp' });
}

/** The day after a file has started to move by itself. True when that is why he has come. */
export function heardOut(world: World, office: OfficeId, at: Point): boolean {
  if (!summoned(world.state, office)) return false;
  const by = { at, name: OFFICES[office].name };
  const { paid } = complaintFor(world.state, office)!;
  const lines = ENDINGS[office].filter(([, , when]) => !when || (when === 'paid') === paid > 0);
  perform(world, lines.map(([who, text]) => who === 'him' ? { text, by } : { text }), () => {
    world.apply(state => settle(state, office));
    world.audio.cue('level-up');
    if (paid) world.float(`+${rupees(paid)}`, 'good');
    world.toast('Heard', { text: `${paid ? 'The money comes back with a receipt.' : 'You had paid nothing, and you are thanked for it in writing.'} ${meetingAt(office)}: correct for four weeks.`, tone: 'gold', icon: 'papers-stamp' });
  });
  return true;
}
