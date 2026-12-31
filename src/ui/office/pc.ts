import './pc.css';
import type { GameBridge } from '../../game/bridge.ts';
import { interviewReminder } from '../../game/career.ts';
import { LESSONS, roleName, TOP_RANK } from '../../game/careerState.ts';
import { companyFor } from '../../game/companies.ts';
import { now, startOf, stickyNotes, type DayPart } from '../../game/life/office/day.ts';
import { caseOf, decides } from '../../game/life/office/duties.ts';
import { bubbleSign, calledIn, signFor } from '../../game/life/office/cuts.ts';
import { happened, todayOf } from '../../game/life/office/state.ts';
import { grade, GRADES, makeTicket, TICKET_KINDS, TICKETS, type Grade, type TicketKind } from '../../game/life/office/tickets.ts';
import { Patience } from '../../game/patience.ts';
import { formatClock } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { atWork, difficulty, inTray, mayStay, nextTicket, overtimePay, skipTo, ticketAt, TICKET_MINUTES } from '../../game/work.ts';
import { el, resumeIfClear, rupees } from '../dom.ts';
import { CHOOSING, pressFocused } from '../press.ts';
import { launch, type Program } from './programs/index.ts';
import { digit, step } from './programs/program.ts';

const lasting = (seconds: number): string => Math.round(seconds) === 1 ? '1 second' : `${Math.round(seconds)} seconds`;

export type DeskMode = 'work' | 'study';

interface Task {
  kind: TicketKind;
  seed: number;
  level: number;
  /** What it brings, before the shine. */
  pay: number;
  finish: (mistakes: number, seconds: number) => void;
  /** What comes after the result window. */
  then: () => void;
  /** Written before the name of the program. There is no time for a result window when this is set. */
  alarm?: string;
}

interface Choice { label: string; note?: string; run: () => void; main?: boolean }

const CRISES = [
  'The payroll has paid everybody twice. Including a man who left in 2009.',
  'The website shows every price as minus one. People are being very polite about it and ordering everything.',
  'The server room is warm. The server room is never warm. Somebody has hung up washing.',
  'A client is live on television and the number behind him is wrong.',
] as const;

const QUICK: readonly TicketKind[] = ['code', 'formula', 'triage', 'cable', 'sort', 'redact'];
/** The three that burn on a given day. */
const fires = (day: number): TicketKind[] => [0, 2, 4].map((step) => QUICK[(day + step) % QUICK.length]);
/** Next to what an ordinary person needs for the three. */
const FUSE = 1.2;
/** More mistakes than anybody forgives. */
const TOO_LATE = 99;

const PROMISES = [{ count: 2, note: 'Careful' }, { count: 3, note: 'What everybody says' }, { count: 4, note: 'Brave' }] as const;

/** What people do who are at work before the work is. */
const EARLY = [
  'Look at the screen until it gives in', 'Straighten the pens', 'Sit in the quiet for once', 'Read the fire instructions again', 'Practise a face for the meeting',
] as const;

/** The rules in full for whoever is new here, and after that only the numbers. */
const NEWCOMER = 5;
function trayWords({ day }: SimState, done: number, promised: number): string {
  const count = `${done} done, ${promised} promised.`;
  if (day > NEWCOMER) return `${count} ${TICKET_MINUTES} minutes each.`;
  return `${count} Any one you like. Each takes about ${TICKET_MINUTES} minutes of the day. After the third the boss says to leave some for tomorrow.`;
}

const SLUMP: Record<string, Omit<Choice, 'run'>> = {
  coffee: { label: 'Coffee', note: '10 min · A little energy' },
  walk: { label: 'Once around the block', note: '20 min · Fresh head, if the air agrees' },
  nap: { label: 'Close the eyes for a moment', note: '15 min · Much energy, some risk' },
  on: { label: 'Work through it', note: 'No time · Bad mood' },
};

/** The office computer: the hand-me-down of a hand-me-down. It boots, it hums, it holds the whole working day. */
export class Desk {
  private readonly dialog = el('dialog', 'pc pointer-events-auto');
  private readonly screen = el('div', 'pc-screen');
  private readonly status = el('div', 'pc-status');
  private readonly clock = el('time', 'pc-clock');
  private readonly notes = el('div', 'pc-notes');
  private readonly fuse = el('div', 'pc-crisis', el('i'));
  private burning = 0;
  private readonly plate = el('span', 'pc-plate');
  private readonly bridge: GameBridge;
  private state: SimState | null = null;
  private mode: DeskMode = 'work';
  private program: Program | null = null;
  private readonly patience = new Patience();
  private keys: ((event: KeyboardEvent) => boolean) | null = null;
  /** Mistakes by ticket. Getting up and sitting down again does not wipe the slate. */
  private readonly slips = new Map<string, number>();

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.setAttribute('aria-label', 'Office computer');
    this.dialog.tabIndex = -1;
    this.status.setAttribute('role', 'status');
    const up = el('button', 'pc-up', 'Get up · Esc');
    up.type = 'button';
    up.addEventListener('click', () => this.dialog.close());
    const bar = el('div', 'pc-taskbar', up, this.status, this.clock);
    this.dialog.append(el('div', 'pc-case', el('div', 'pc-glass', this.fuse, this.screen, bar), el('div', 'pc-chin', this.plate, el('i', 'pc-led'))), this.notes);
    this.dialog.addEventListener('close', () => this.closed());
    this.dialog.addEventListener('keydown', this.onKey);
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  update({ state }: { state: SimState }): void {
    this.state = state;
    if (!this.open) return;
    this.clock.textContent = formatClock(state.minuteOfDay);
    if (state.phase !== 'exploring' || (this.mode === 'work' && state.zone !== 'office')) this.dialog.close();
  }

  start(mode: DeskMode): void {
    const commands = this.bridge.getCommands();
    if (!commands || !this.state || this.open) return;
    this.mode = mode;
    this.dialog.classList.toggle('is-home', mode === 'study');
    commands.setPaused(true);
    this.dialog.showModal();
    this.update({ state: this.state });
    this.desktop();
  }

  private run(action: string, arg?: string): void {
    this.bridge.getCommands()?.run(action, arg);
  }

  private closed(): void {
    const fled = this.dialog.classList.contains('is-burning');
    this.quit();
    this.calm();
    resumeIfClear(this.bridge);
    // Whoever gets up while it burns has decided that it is not his fire.
    if (fled) this.run('office:pass', 'crisis');
    if (this.mode === 'work') this.run('office:up');
  }

  private quit(): void {
    this.program?.stop?.();
    this.program = null;
    this.keys = null;
  }

  private onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.repeat && event.key === 'Enter') return event.preventDefault();
    if (event.key === 'Escape' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    // Letters belong to the line that he is typing.
    if (event.target instanceof HTMLInputElement && event.key !== 'Enter') return;
    if (this.keys?.(event)) return event.preventDefault();
    if (CHOOSING.has(event.code) && !this.patience.hears(performance.now())) return event.preventDefault();
    const buttons = [...this.screen.querySelectorAll<HTMLButtonElement>('.pc-choice')];
    if (!buttons.length) {
      if (pressFocused(event)) event.preventDefault();
      return;
    }
    if (event.key === 'ArrowDown') step(buttons, 1);
    else if (event.key === 'ArrowUp') step(buttons, -1);
    else if (digit(event) >= 0 && buttons[digit(event)] && !buttons[digit(event)].disabled) buttons[digit(event)].click();
    else if (!pressFocused(event)) return;
    event.preventDefault();
  };

  private say(words: string, bad = false): void {
    this.status.textContent = words;
    this.status.classList.toggle('is-bad', bad);
    if (!bad) return;
    this.status.classList.remove('is-shaken');
    void this.status.offsetWidth;
    this.status.classList.add('is-shaken');
  }

  // --- Windows ---

  private show(title: string, className: string, ...children: (Node | string)[]): void {
    this.screen.replaceChildren(el('section', `pc-win ${className}`, el('h3', 'pc-title', title), el('div', 'pc-inner', ...children)));
  }

  /** A box with a question in it. The machine only knows one way to ask. */
  private ask(title: string, words: string, choices: readonly Choice[], className = 'is-box'): void {
    this.quit();
    this.say('');
    this.patience.ask(performance.now());
    const buttons = choices.map(({ label, note, run, main }, i) => {
      const button = el('button', `pc-choice ${main ? 'is-main' : ''}`, el('kbd', '', String(i + 1)), el('span', '', label, note && el('small', '', note)));
      button.type = 'button';
      button.addEventListener('click', run);
      return button;
    });
    this.show(title, className, el('p', 'pc-words', words), el('div', 'pc-choices', ...buttons));
    buttons[Math.max(0, choices.findIndex(({ main }) => main))]?.focus();
  }

  // --- The desktop ---

  private desktop(): void {
    this.quit();
    const state = this.state!;
    this.dialog.dataset.firm = this.mode === 'study' ? 'home' : companyFor(state).id;
    this.plate.textContent = this.mode === 'study' ? 'Second-hand, with love' : 'Property of ' + companyFor(state).name;
    this.pinNotes(state);
    this.say('');
    if (this.mode === 'study') return this.school();
    if (!atWork(state)) return this.closing();
    if (calledIn(state)) return this.knock();
    if (!happened(state, 'standup')) return this.standup();
    const part = now(state);
    if (part) return this[part]();
    if (decides(state) && !happened(state, 'case') && state.minuteOfDay > companyFor(state).startMinute + 60) return this.visitor();
    this.tray();
  }

  /** Not a window. A person. */
  private knock(): void {
    this.ask('Somebody knocks on the partition', '“Sorry. Would you get up for a moment?”', [{ label: 'Get up', main: true, run: () => this.dialog.close() }]);
  }

  private pinNotes(state: SimState): void {
    const notes = this.mode === 'study' ? ['Three lessons, then the CV', 'Do not open the games folder'] : stickyNotes(state);
    this.notes.replaceChildren(...notes.map((note) => el('p', '', note)));
  }

  /** Nobody asks for more than the hours that are left can hold. */
  private standup(): void {
    const state = this.state!;
    const room = Math.floor((companyFor(state).endMinute - state.minuteOfDay) / TICKET_MINUTES);
    const promise = (count: number): void => {
      this.run('office:standup', String(count));
      this.desktop();
    };
    if (room < 2) return promise(Math.max(0, room));
    this.ask('Stand-up. Everybody says a number', 'What gets done today? They write it down. More than promised looks good, less goes into the file.',
      PROMISES.filter(({ count }) => count <= room).map(({ count, note }) => ({ label: `${count} tickets`, note, main: count === Math.min(3, room), run: () => promise(count) })));
  }

  /** The heart of the machine: what is waiting, what it pays, and the ways out. */
  private tray(): void {
    const state = this.state!;
    const tickets = inTray(state);
    const next = nextTicket(state);
    const { promised, tickets: done } = todayOf(state);
    const lines = tickets.map((ticket, i) => {
      const line = el('button', `pc-ticket pc-choice ${i === next ? 'is-main' : ''}`,
        el('kbd', '', ticket.done ? '✓' : String(i + 1)), el('b', '', TICKETS[ticket.kind].program), el('span', '', TICKETS[ticket.kind].subject), el('em', '', ticket.done ? 'closed' : rupees(ticket.pay)));
      line.type = 'button';
      line.disabled = ticket.done || next < 0;
      line.addEventListener('click', () => this.work(i));
      return line;
    });
    const to = skipTo(state);
    const last = to === companyFor(state).endMinute;
    const skip = this.plain(`${last ? 'Look busy until the end' : 'Look busy'} · until ${formatClock(to)}`, () => this.skip());
    const sit = this.plain('Type slowly · stop any time', () => { this.dialog.close(); this.run('office:sit'); });
    const news = bubbleSign(state) ?? signFor(state)?.sign;
    this.show(`In-tray · ${companyFor(state).duty}`, 'is-tray',
      el('p', 'pc-words', trayWords(state, done, promised)),
      el('div', 'pc-list', ...lines), el('div', 'pc-foot', skip, sit), news ? el('p', 'pc-news', `Notice board: ${news}.`.replace('..', '.')) : '');
    lines[next]?.focus();
    if (next < 0) skip.focus();
  }

  private plain(label: string, onClick: () => void): HTMLButtonElement {
    const button = el('button', 'pc-button', label);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
  }

  private skip(): void {
    const before = this.state!;
    this.run('office:skip');
    if (!this.open) return;
    const after = this.state!;
    if (after === before) return this.dialog.close();
    this.screen.classList.remove('is-skipping');
    void this.screen.offsetWidth;
    this.screen.classList.add('is-skipping');
    this.desktop();
    const reminder = interviewReminder(after, before);
    this.say(reminder ?? `${after.minuteOfDay - before.minuteOfDay} minutes went by. ${rupees(after.monthPay - before.monthPay)}, and nothing to show for it`);
  }

  // --- Tickets ---

  private work(index: number): void {
    const state = this.state!;
    const { kind, pay, seed } = inTray(state)[index];
    this.openTicket({
      kind, seed, pay, level: difficulty(state), then: () => this.desktop(),
      finish: (mistakes, seconds) => this.run('office:ticket', `${mistakes} ${seconds.toFixed(1)} ${index}`),
    }, ticketAt(state, index));
  }

  private openTicket(task: Task, ticket = makeTicket(task.kind, task.seed, task.level)): void {
    this.quit();
    const { program: name, subject, how } = TICKETS[task.kind];
    const file = `${task.kind} ${task.seed}`;
    let mistakes = this.slips.get(file) ?? 0;
    const start = performance.now();
    let over = false;
    const program = launch(ticket, {
      mistake: (words) => {
        this.slips.set(file, ++mistakes);
        this.say(words, true);
      },
      note: (words) => this.say(words),
      done: () => {
        if (over) return;
        over = true;
        const seconds = (performance.now() - start) / 1000;
        // Lets the last move be seen before the window goes. Another press in that time would find nothing left to answer.
        program.body.inert = true;
        this.keys = null;
        this.dialog.focus({ preventScroll: true });
        setTimeout(() => { if (this.open && this.program === program) this.result(task, mistakes, seconds); }, 420);
      },
    });
    this.show(`${task.alarm ?? ''}${name} · ${subject}`, `is-${task.kind}`, program.body);
    this.program = program;
    this.keys = program.key ?? null;
    this.say(how);
    if (!program.body.contains(document.activeElement)) this.dialog.focus({ preventScroll: true });
  }

  private result(task: Task, mistakes: number, seconds: number): void {
    const result: Grade = grade(task.kind, mistakes, seconds);
    const { share, words } = GRADES[result];
    this.slips.delete(`${task.kind} ${task.seed}`);
    task.finish(mistakes, seconds);
    if (!this.open) return;
    if (task.alarm) return task.then();
    const slips = mistakes === 0 ? 'no mistakes' : mistakes === 1 ? 'one mistake' : `${mistakes} mistakes`;
    const pay = Math.round(task.pay * share);
    this.ask(result === 'rough' ? 'Closed, more or less' : 'Closed', words[Math.floor(seconds * 7) % words.length],
      [{ label: 'Go on', note: `${slips}, ${lasting(seconds)}${pay ? `, +${rupees(pay)}` : ''}`, main: true, run: task.then }], `is-box is-${result}`);
  }

  // --- The parts of the day ---

  private away(title: string, words: string, label: string, action: string, part: DayPart): void {
    this.ask(title, words, [
      { label, main: true, run: () => { this.dialog.close(); this.run(action); } },
      { label: 'Not today', run: () => { this.run('office:pass', part); this.desktop(); } },
    ]);
  }

  private meeting(): void {
    this.away('Meeting', `Everybody is walking to the table. It began at ${formatClock(startOf(this.state!, 'meeting'))} and will end when it is over.`, 'Go to the meeting · 45 min', 'office:meeting', 'meeting');
  }

  private lunch(): void {
    this.away('Lunch', 'Chairs move. Somebody has brought something that smells of home, though not of yours.', 'Go to lunch · 40 min', 'office:lunch', 'lunch');
  }

  private slump(): void {
    this.ask(`It is ${formatClock(this.state!.minuteOfDay)}`, 'The afternoon has stopped. The letters on the screen are moving away from each other. What helps?',
      Object.entries(SLUMP).map(([id, choice]) => ({ ...choice, run: () => { this.run('office:slump', id); if (this.open) this.desktop(); } })));
  }

  private visitor(): void {
    const { text, choices } = caseOf(this.state!);
    this.ask('Somebody is standing at your desk', `“${text}”`, choices.map((choice, i) => ({
      label: choice.label,
      run: () => {
        this.run('office:case', String(i));
        this.ask('They nod, or do not', `“${choice.says}”`, [{ label: 'Back to work', main: true, run: () => this.desktop() }]);
      },
    })));
  }

  /** Three quick ones, back to back, with everybody watching. */
  private crisis(): void {
    const { day } = this.state!;
    this.ask('Everything is red', CRISES[day % CRISES.length], [
      { label: 'I have got it', note: 'Three tickets against the clock · 60 min · Saves the afternoon', main: true, run: () => this.ignite() },
      { label: 'Study the ceiling', note: 'Somebody else will. Probably', run: () => { this.run('office:pass', 'crisis'); this.desktop(); } },
    ], 'is-box is-red');
  }

  /** The whole screen turns red, and a fuse burns down along the top. */
  private ignite(): void {
    const seconds = fires(this.state!.day).reduce((sum, kind) => sum + TICKETS[kind].par, 0) * FUSE;
    this.fuse.style.setProperty('--seconds', `${seconds}s`);
    this.dialog.classList.add('is-burning');
    this.burning = window.setTimeout(() => this.burnt(TOO_LATE), seconds * 1000);
    this.fire(0, 0);
  }

  private calm(): void {
    window.clearTimeout(this.burning);
    this.dialog.classList.remove('is-burning');
  }

  private fire(round: number, mistakes: number): void {
    const { day } = this.state!;
    const kind = fires(day)[round];
    if (!kind) return this.burnt(mistakes);
    let made = mistakes;
    this.openTicket({
      kind, seed: day * 13 + round, level: Math.max(0, difficulty(this.state!) - 1), pay: 0, alarm: `${round + 1} of 3 · `,
      finish: (more) => { made += more; }, then: () => this.fire(round + 1, made),
    });
  }

  private burnt(mistakes: number): void {
    this.calm();
    this.run('office:crisis', String(mistakes));
    if (!this.open) return;
    const saved = happened(this.state!, 'saved');
    this.ask(saved ? 'Everything is green' : 'Everything is orange',
      saved ? 'Nobody claps. Somebody puts a biscuit next to the keyboard. It is a good one.' : 'It is no longer on fire. It smells. They will talk about it kindly, in time.',
      [{ label: 'Breathe', main: true, run: () => this.desktop() }]);
  }

  private closing(): void {
    const state = this.state!;
    const { endMinute, startMinute } = companyFor(state);
    if (mayStay(state)) {
      return this.ask('The lights are half off', 'The cleaner lifts her feet over your bag. One more, for the feeling?', [
        { label: 'Go home', main: true, run: () => this.dialog.close() },
        { label: 'One more ticket', note: `${TICKET_MINUTES} min · Looks good in the file`, run: () => this.overtime() },
      ]);
    }
    if (state.zone === 'office' && state.minuteOfDay < startMinute) return this.tooEarly(startMinute);
    this.ask('Locked', state.minuteOfDay < startMinute ? `The system wakes up at ${formatClock(startMinute)}. It needs that.` : `The system went home at ${formatClock(endMinute)}.`, [{ label: 'Get up', main: true, run: () => this.dialog.close() }]);
  }

  private tooEarly(start: number): void {
    const { day } = this.state!;
    this.ask('Locked', `The system wakes up at ${formatClock(start)}. It needs that.`, [
      { label: EARLY[day % EARLY.length], note: `Until ${formatClock(start)}`, main: true, run: () => { this.run('office:wait'); if (this.open) this.desktop(); } },
      { label: 'Get up', run: () => this.dialog.close() },
    ]);
  }

  private overtime(): void {
    const state = this.state!;
    const { kind, seed } = inTray(state).find(({ done }) => !done)!;
    this.openTicket({
      kind, seed, pay: overtimePay(state), level: difficulty(state), then: () => this.dialog.close(),
      finish: (mistakes, seconds) => this.run('office:overtime', `${mistakes} ${seconds.toFixed(1)}`),
    });
  }

  // --- At home, or in the library ---

  private school(): void {
    const { rank, lessons, path } = this.state!.career;
    if (rank === TOP_RANK) return this.ask('Nothing left to learn', 'There is nothing above you but the roof, and that has its own course.', [{ label: 'Close the lid', main: true, run: () => this.dialog.close() }]);
    if (lessons >= LESSONS) {
      return this.ask('Course complete', `All ${LESSONS} lessons for ${roleName(rank + 1, path).toLowerCase()} are done. The openings are in the Work app on the phone.`, [{ label: 'Close the lid', main: true, run: () => this.dialog.close() }]);
    }
    this.ask(`Online course · Lesson ${lessons + 1} of ${LESSONS}`, `The next rung: ${roleName(rank + 1, path).toLowerCase()}. Fewer than three mistakes and the lesson counts.`, [
      { label: 'Begin', note: '30 min', main: true, run: () => this.lesson() },
      { label: 'Not now', run: () => this.dialog.close() },
    ]);
  }

  private lesson(): void {
    const { career, day, minuteOfDay } = this.state!;
    const seed = day * 31 + minuteOfDay + career.lessons * 7;
    this.openTicket({
      kind: TICKET_KINDS[(seed + career.lessons * 5) % TICKET_KINDS.length], seed, level: Math.min(5, career.rank + 1), pay: 0,
      finish: (mistakes) => this.run('office:lesson', String(mistakes)), then: () => this.desktop(),
    });
  }
}

