import { promote, promotionProblem } from '../../career.ts';
import { roleName, type Path } from '../../careerState.ts';
import { companyFor } from '../../companies.ts';
import { rupees } from '../../format.ts';
import { dressedUp } from '../../life/enclave/wardrobe.ts';
import { befriend } from '../../life/social.ts';
import { sunnyLine, quietWord } from '../../life/office/lines.ts';
import { askProblem, chance, dayOff, KINDS, leaveBalance, odds, REASONS, reasonFits, requestLeave, workdays, type LeaveAsk, type ReasonId } from '../../life/office/leave.ts';
import { bossMood, bossOf, MOOD_SIGNS } from '../../life/office/mood.ts';
import { MANNERS, type Manner } from '../../life/office/people.ts';
import { dayPay } from '../../life/office/attendance.ts';
import { points } from '../../life/office/standing.ts';
import { happened, remember, restedSince, tick, type LeaveKind } from '../../life/office/state.ts';
import { formatClock, isSunday } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import type { Point, World } from '../world.ts';

const RAISE_EVERY = 28;
const RAISE = 4;
const SPLIT_RANK = 2;

/** What each manner sounds like when there is nothing to talk about. */
const SMALL_TALK: Record<Manner, string> = {
  honest: 'It was a hard week. We managed', exact: 'Two percent better than last month', bold: 'Give me the next big one', funny: 'The printer sends its regards', smooth: 'Your calendar is a work of art',
};

export const dayName = (state: SimState, day: number): string => day === state.day ? 'today' : day === state.day + 1 ? 'tomorrow' : `day ${day}`;

/** Everything that is said standing in front of the big desk. */
export class BossTalk {
  private readonly world: World;
  readonly at: () => Point;
  private readonly quit: () => void;

  constructor(world: World, at: () => Point, quit: () => void) {
    this.world = world;
    this.at = at;
    this.quit = quit;
  }

  say(words: string, ms = 3600): void {
    this.world.shout(words, this.at(), bossOf(this.world.state).name, ms);
  }

  private ask(title: string, options: MenuOption[], onChoose: (id: string) => void, back?: () => void): void {
    this.world.menu({ title, options }, onChoose, { cancel: back ? 'Back' : 'Never mind', onCancel: back, from: { at: this.at(), speaker: bossOf(this.world.state).name } });
  }

  talk(): void {
    const { state } = this.world;
    if (!dressedUp(state) && companyFor(state).id === 'northgate' && !happened(state, 'collar')) {
      this.world.apply((now) => tick(now, 'collar'));
      return this.say('We wear a shirt here. With a collar. Attached.');
    }
    const next = promotionProblem(state);
    const problem = this.raiseProblem();
    this.ask(`${MOOD_SIGNS[bossMood(state)]}. What is it?`, [
      { id: 'chat', label: happened(state, 'boss') ? 'Nothing. Good to see you' : 'Small talk' },
      { id: 'role', label: next ? `The next role · ${next}` : `Ask to become ${roleName(state.career.rank + 1, state.career.path).toLowerCase()}`, disabled: !!next },
      { id: 'raise', label: problem ? `More money · ${problem}` : `Ask for ${RAISE}% more`, disabled: !!problem },
      { id: 'leave', label: 'Ask for leave' },
      { id: 'quit', label: 'I am leaving' },
    ], (id) => this.choose(id));
  }

  private choose(id: string): void {
    if (id === 'leave') return this.leave();
    if (id === 'chat') return this.chat();
    if (id === 'role') return this.role();
    if (id === 'raise') return this.raise();
    this.resign();
  }

  private chat(): void {
    if (happened(this.world.state, 'boss')) return this.say('Good to see you too. At your desk.');
    const { taste } = bossOf(this.world.state);
    this.ask('Yes?', (Object.keys(MANNERS) as Manner[]).map((id) => ({ id, label: SMALL_TALK[id] })), (id) => {
      const worth = taste[id as Manner] ?? 0;
      this.world.apply((state) => tick(befriend(state, 'boss', 10 + worth * 12), 'boss'));
      const { state } = this.world;
      this.say(worth > 0 ? sunnyLine(companyFor(state).id, dayRoll(state.day, 41)) : worth < 0 ? 'Hm. Was there anything else?' : 'I see. Good. Yes.');
      this.world.float(worth > 0 ? 'Liked that' : worth < 0 ? 'Wrong tone' : 'Polite', worth < 0 ? 'bad' : 'good');
    }, () => this.talk());
  }

  private raiseProblem(): string | null {
    const { state } = this.world;
    if (state.career.shifts < 12) return `after ${12 - state.career.shifts} more ${state.career.shifts === 11 ? 'shift' : 'shifts'}`;
    if (!restedSince(state, 'raise', RAISE_EVERY)) return 'asked not long ago';
    return points(state) >= 25 ? 'not with that file' : null;
  }

  private raise(): void {
    const { state } = this.world;
    const mood = { sunny: 0.3, flat: 0, sour: -0.3 }[bossMood(state)];
    const yes = dayRoll(state.day, 43) < 0.5 + mood + (state.life.office.credits.some(({ kind }) => kind === 'crisis') ? 0.25 : 0);
    this.world.apply((now) => {
      const asked = remember(now, 'raise');
      return yes ? { ...asked, career: { ...asked.career, raise: asked.career.raise + RAISE } } : asked;
    });
    if (!yes) return this.say('Not this quarter. Come back when I have forgotten that I said this.');
    this.world.audio.cue('coin');
    this.say(`Four percent. That is ${rupees(dayPay(this.world.state))} for a day of you. Do not tell the others.`);
  }

  private role(): void {
    const { career } = this.world.state;
    if (career.rank !== SPLIT_RANK) return this.promoted(career.path);
    this.ask('There are two chairs. One comes with people. The other comes with a door that closes.', [
      { id: 'lead', label: `${roleName(career.rank + 1, 'lead')} · A team, their Fridays and their feelings` },
      { id: 'expert', label: `${roleName(career.rank + 1, 'expert')} · Questions nobody else can answer` },
    ], (id) => this.promoted(id as Path), () => this.talk());
  }

  private promoted(path: Path): void {
    this.world.apply((state) => promote(state, path));
    const { career } = this.world.state;
    this.world.audio.cue('level-up');
    this.world.hud({ type: 'card', card: {
      kicker: 'Promoted', title: roleName(career.rank, career.path), tone: 'gold', icon: 'job',
      lines: [`A normal day now brings ${rupees(dayPay(this.world.state))}.`, this.change(career.rank, path)],
    } });
  }

  /** What the new title means, in one line. */
  private change(rank: number, path: Path): string {
    if (rank <= SPLIT_RANK) return 'The same desk, a longer title, and the questions are harder.';
    return path === 'lead' ? 'Somebody will stand at your desk every day and want a decision.' : 'The hard ones come to you. They come one at a time and they do not knock.';
  }

  private resign(): void {
    const { career } = this.world.state;
    if (career.next) return this.say('I know. We have ordered a cake. Act surprised.');
    this.ask('Leaving. For where?', [
      { id: 'go', label: 'Nowhere yet. I am going today · No severance, the next firm will hear' },
      { id: 'stay', label: 'I said living. I love living' },
    ], (id) => id === 'go' ? this.quit() : this.say('So do I. Close the door.'));
  }

  // --- Leave, face to face ---

  leave(): void {
    const { state } = this.world;
    const balance = leaveBalance(state);
    const kinds = (Object.keys(KINDS) as LeaveKind[]).filter((kind) => kind === 'unpaid' || balance[kind] >= 1);
    this.ask('Leave. Which kind?', kinds.map((id) => ({
      id, label: KINDS[id].label + (id === 'unpaid' ? ' · No pay, no mark' : ` · ${Math.floor(balance[id])} left`),
    })), (kind) => this.when(kind as LeaveKind), () => this.talk());
  }

  private when(kind: LeaveKind): void {
    const { day } = this.world.state;
    const starts = [1, 2, 3, 5, 8].map((ahead) => day + ahead).filter((from) => !isSunday(from)).slice(0, 4);
    const spans = starts.map((from) => ({ id: String(from), label: `${dayName(this.world.state, from).replace(/^./, (c) => c.toUpperCase())}, one day` }));
    const long = starts.at(-1)!;
    const two = { id: `${long}+3`, label: `Day ${long} to ${long + 2}, three days` };
    this.ask('When?', [...spans, two], (id) => {
      const [from, days = 1] = id.split('+').map(Number);
      this.why({ kind, from, days: days as number, inPerson: true });
    }, () => this.leave());
  }

  private why(ask: Omit<LeaveAsk, 'reason' | 'tone'>): void {
    const { state } = this.world;
    const reasons = (Object.keys(REASONS) as ReasonId[]).filter((id) => reasonFits(state, id, ask.kind, ask.from)).slice(0, 7);
    this.ask(`${workdays(ask.from, ask.days) === 1 ? 'A day' : `${workdays(ask.from, ask.days)} days`}. Because?`, reasons.map((id) => ({ id, label: REASONS[id].label })),
      (reason) => this.how({ ...ask, reason: reason as ReasonId }), () => this.when(ask.kind));
  }

  private how(ask: Omit<LeaveAsk, 'tone'>): void {
    const { state } = this.world;
    const tones = Object.keys(MANNERS) as Manner[];
    this.ask('And how do you say it?', tones.map((tone) => ({ id: tone, label: `${MANNERS[tone]} · ${odds(chance(state, { ...ask, tone }))}` })), (tone) => {
      const full = { ...ask, tone: tone as Manner };
      const problem = askProblem(state, full);
      if (problem) return this.world.speak(problem + '.', 3400);
      this.world.apply((now) => requestLeave(now, full, Math.random()));
      const [request] = this.world.state.life.office.requests;
      this.say(request.words, 4400);
      this.world.float(request.answer === 'approved' ? 'Approved' : request.answer === 'half' ? 'Half of it' : 'Not yet', request.answer === 'approved' ? 'good' : 'bad');
    }, () => this.why(ask));
  }

  /** The quiet word by the water cooler. */
  word(): string {
    return quietWord(companyFor(this.world.state).id);
  }

  closed(): void {
    const { state } = this.world;
    const { startMinute, endMinute, name } = companyFor(state);
    this.world.speak(dayOff(state) ? `${name} is closed on Sundays. It needs the rest.` : `${name} · ${formatClock(startMinute)} to ${formatClock(endMinute)}`, 3200);
  }
}
