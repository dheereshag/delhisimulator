import type { GameBridge } from '../../game/bridge.ts';
import { rewardOf, streakNow, thisWeeks, todays, worthOf, type BigTask, type Standing, type Task } from '../../game/life/dailies.ts';
import { plain } from '../../game/life/quests/goal.ts';
import type { SimState } from '../../game/types.ts';
import { el, icon, resumeIfClear } from '../dom.ts';
import { pressFocused } from '../press.ts';

const SHEETS = [['#fbefc6', '#c0341f'], ['#dbe7f0', '#2f6f6a'], ['#f3dad5', '#c99a2a']] as const;

/** The notice board in the market, read from close by. */
export class Board {
  private readonly dialog = el('dialog', 'felt pointer-events-auto');
  private readonly bridge: GameBridge;
  private state: SimState | null = null;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.tabIndex = -1;
    this.dialog.setAttribute('aria-label', 'Notice board');
    bridge.subscribe(({ state }) => {
      const changed = this.state?.life.quests !== state.life.quests;
      this.state = state;
      if (this.open && changed) this.draw();
    });
    this.dialog.addEventListener('close', () => resumeIfClear(bridge));
    this.dialog.addEventListener('keyup', event => event.stopPropagation());
    this.dialog.addEventListener('keydown', this.onKey);
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(): void {
    if (this.open || !this.state) return;
    this.bridge.getCommands()?.setPaused(true);
    this.dialog.showModal();
    this.draw();
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (pressFocused(event)) event.preventDefault();
  };

  private draw(): void {
    const state = this.state!;
    const days = streakNow(state);
    const week = thisWeeks(state);
    const close = el('button', 'felt-close', 'Walk on (Esc)');
    close.type = 'button';
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.replaceChildren(el('div', 'felt-inner',
      el('div', 'felt-top', el('h2', '', 'Wanted in Lane No. 9 and around'), el('span', '', days > 1 ? `${days} days in a row` : '')),
      el('div', 'felt-papers', ...todays(state).map((each, i) => this.paper(each, i))),
      week && this.weekly(week), el('div', 'felt-top', el('span', 'text-[13px]', 'New papers every morning. The large one changes on Mondays.'), close)));
    (this.dialog.querySelector<HTMLElement>('.felt-paper button') ?? close).focus({ preventScroll: true });
  }

  private paper(each: Standing<Task>, i: number): HTMLElement {
    const { task, claimed } = each;
    const sheet = el('article', `felt-paper ${claimed ? 'is-paid' : ''}`, icon(task.icon, 'size-8'), el('b', '', task.text), el('span', '', rewardOf(task)), this.foot(each));
    this.pin(sheet, i);
    return sheet;
  }

  private weekly(each: Standing<BigTask>): HTMLElement {
    const { task, claimed } = each;
    const sheet = el('article', `felt-paper is-big ${claimed ? 'is-paid' : ''}`, icon(task.icon, 'size-10'),
      el('div', '', el('b', '', task.text), el('div', '', task.prize), el('div', '', worthOf(task))), this.foot(each));
    this.pin(sheet, 0);
    return sheet;
  }

  private pin(sheet: HTMLElement, i: number): void {
    const [paper, pin] = SHEETS[i % SHEETS.length];
    sheet.style.setProperty('--sheet', paper);
    sheet.style.setProperty('--pin', pin);
  }

  private foot({ task, have, done, claimed }: Standing<Task | BigTask>): HTMLElement {
    if (claimed) return el('span', 'felt-stamp', 'Paid');
    if (!done) return el('span', 'felt-count', task.of > 1 ? `${plain(have)} of ${plain(task.of)}` : 'Not yet');
    const button = el('button', '', 'Collect (E)');
    button.type = 'button';
    button.addEventListener('click', () => this.bridge.getCommands()?.run('quests:claim', task.id));
    return button;
  }
}
