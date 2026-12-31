import type { GameBridge } from '../game/bridge.ts';
import type { SheetView, Slip } from '../game/life/garage/desk.ts';
import { allNamed, priceOf, shares, SIPS, tellOf, type Haggle, type Move } from '../game/life/garage/haggle.ts';
import type { Line, Mark, Share } from '../game/life/garage/sheet.ts';
import { BANK } from '../game/life/loans.ts';
import { el, rupees } from './dom.ts';
import { pressFocused } from './press.ts';

const MARKS: readonly { mark: Mark; name: string; means: string }[] = [
  { mark: 'fixed', name: 'Fixed', means: 'nobody can change it' }, { mark: 'theirs', name: 'Theirs', means: 'the shop can lower it' }, { mark: 'air', name: 'Air', means: 'it does not exist' },
];
const MOVES: readonly { move: Move; name: string; means: string }[] = [
  { move: 'push', name: 'Push', means: 'ask for more, now' }, { move: 'wait', name: 'Wait', means: 'say nothing, and look back' }, { move: 'walk', name: 'Walk', means: 'get up and go to the door' },
];
const PARTS: readonly { share: Share | 'unread'; name: string }[] = [{ share: 'vehicle', name: 'Vehicle' }, { share: 'tax', name: 'Tax' }, { share: 'dealer', name: 'Dealer' }, { share: 'air', name: 'Air' }, { share: 'unread', name: 'Not named' }];

/** The clipboard on the bonnet: continuous paper, his ballpoint, your pencil, and a glass of tea that runs out. */
export class PriceSheet {
  private readonly dialog = el('dialog', 'bill pointer-events-auto');
  private readonly bridge: GameBridge;
  private view: SheetView | null = null;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.tabIndex = -1;
    this.dialog.setAttribute('aria-label', 'Price sheet');
    this.dialog.addEventListener('keydown', this.onKey);
    this.dialog.addEventListener('keyup', event => event.stopPropagation());
    this.dialog.addEventListener('cancel', event => {
      event.preventDefault();
      this.run('leave');
    });
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(view: SheetView | null): void {
    if (!view) return this.dialog.close();
    this.view = view;
    this.render(view);
    if (this.dialog.open) return;
    this.dialog.showModal();
    this.dialog.focus();
  }

  private run(action: string, arg?: string): void {
    this.bridge.getCommands()?.run('price:' + action, arg);
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    const { view } = this;
    if (!view || event.metaKey || event.ctrlKey || event.target instanceof HTMLInputElement) return;
    const step = ({ ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 } as Record<string, number>)[event.code];
    const digit = Number(event.key);
    if (step && view.stage === 'reading') this.run('point', String(step));
    else if (digit >= 1 && digit <= 3 && view.stage === 'reading') this.run('mark', MARKS[digit - 1].mark);
    else if (digit >= 1 && digit <= 3 && view.stage === 'closing') this.run('move', MOVES[digit - 1].move);
    else if (!pressFocused(event)) return;
    event.preventDefault();
  };

  private render(view: SheetView): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    this.dialog.style.setProperty('--bonnet', view.color);
    this.dialog.dataset.stage = view.stage;
    this.dialog.replaceChildren(this.board(view), this.beside(view));
    if (focused) (this.dialog.querySelector<HTMLElement>(`[data-key="${focused}"]:not(:disabled)`) ?? this.dialog).focus();
    this.dialog.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  // --- The clipboard ---

  private board({ title, haggle, stage }: SheetView): HTMLElement {
    return el('section', 'bill-board',
      el('div', 'bill-clip'),
      el('div', 'bill-paper',
        el('h2', 'bill-title', title),
        el('ol', 'bill-lines', ...haggle.lines.map((line, i) => this.line(line, i, haggle, stage === 'reading'))),
        haggle.off > 0 && el('div', 'bill-row bill-pencil', el('span', 'bill-mark'), el('span', '', 'and because you asked'), el('span', 'bill-sum', rupees(-haggle.off))),
        el('div', 'bill-row bill-total', el('span', 'bill-mark'), el('span', '', 'On the road'), el('output', 'bill-sum', rupees(priceOf(haggle)))),
        this.foot(haggle)));
  }

  private line({ id, label, note, amount, was, inked }: Line, index: number, { marks, cursor }: Haggle, reading: boolean): HTMLElement {
    const mark = marks[id];
    const here = reading && index === cursor;
    const row = el('button', `bill-row ${inked ? 'bill-ink' : ''}`,
      el('span', `bill-mark ${mark ? 'is-' + mark : ''}`, here && !mark ? el('i', 'bill-point') : mark ? { fixed: '✓', theirs: '◯', air: '✕' }[mark] : ''),
      el('span', 'min-w-0', el('span', was !== undefined && !amount ? 'bill-struck' : '', label), note && el('small', '', note)),
      el('span', 'bill-sum', was !== undefined && el('s', 'bill-struck', rupees(was)), was === undefined ? rupees(amount) : el('span', 'bill-pencil', amount ? rupees(amount) : 'nothing')));
    row.type = 'button';
    row.dataset.key = 'line-' + id;
    row.disabled = !reading;
    row.setAttribute('aria-current', String(here));
    row.addEventListener('click', () => this.run('line', String(index)));
    return el('li', '', row);
  }

  /** One bar as long as the price was when the sheet was handed over, and what is left of it. */
  private foot(haggle: Haggle): HTMLElement {
    const parts = shares(haggle);
    const start = haggle.lines.reduce((sum, { amount, was = amount }) => sum + was, 0);
    const bar = el('div', 'bill-bar', ...PARTS.map(({ share }) => {
      const part = el('span', 'is-' + share);
      part.style.width = `${Math.max(0, parts[share]) / start * 100}%`;
      return part;
    }));
    const names = el('dl', 'bill-parts', ...PARTS.filter(({ share }) => share !== 'unread' || parts.unread).map(({ share, name }) => el('div', 'is-' + share, el('dt', '', name), el('dd', '', rupees(parts[share])))));
    return el('div', 'bill-foot', bar, names);
  }

  // --- The person on the other side of it ---

  private beside(view: SheetView): HTMLElement {
    const { haggle, seller, stage, slip } = view;
    return el('section', 'bill-beside',
      el('figure', 'bill-said', el('blockquote', '', haggle.said), el('figcaption', '', seller)),
      stage !== 'paying' && this.tea(haggle.tea),
      slip ? this.slip(slip) : stage === 'reading' ? this.reading(haggle) : stage === 'closing' ? this.closing(haggle) : this.gone());
  }

  private tea(sips: number): HTMLElement {
    const glass = el('div', 'bill-glass', el('i', ''));
    glass.style.setProperty('--tea', String(sips / SIPS));
    glass.setAttribute('role', 'meter');
    glass.setAttribute('aria-label', `Tea left: ${sips} of ${SIPS} sips`);
    return glass;
  }

  private action(key: string, name: string, means: string, run: () => void, { hint = '', disabled = false, strong = false } = {}): HTMLButtonElement {
    const button = el('button', `bill-action ${strong ? 'is-strong' : ''}`, hint && el('kbd', '', hint), el('span', '', name, means && el('small', '', means)));
    button.type = 'button';
    button.dataset.key = key;
    button.disabled = disabled;
    button.addEventListener('click', run);
    return button;
  }

  private reading(haggle: Haggle): HTMLElement {
    const { lines, marks, cursor, tea } = haggle;
    const line = lines[cursor];
    const done = !!marks[line.id] || !tea;
    return el('div', 'bill-actions',
      el('p', 'bill-ask', !tea ? 'No more questions. What is on the paper is on the paper.' : allNamed(haggle) ? 'Every line has been called by its name.'
        : marks[line.id] ? 'You have named this one. Up and down move the pencil.'
        : el('span', '', 'What is ', el('b', '', `“${line.label}”`), '?', !cursor && tea === SIPS && el('small', '', 'Up and down move the pencil. Name every line without a wrong guess, and the last word gets kinder.'))),
      ...MARKS.map(({ mark, name, means }, i) => this.action(mark, name, means, () => this.run('mark', mark), { hint: String(i + 1), disabled: done })),
      this.action('close', 'Put the pencil down', 'and talk about the last word', () => this.run('close'), { strong: true }),
      this.action('leave', 'Get up', '', () => this.run('leave')));
  }

  private closing({ tell, done }: Haggle): HTMLElement {
    if (done === 'final') return el('div', 'bill-actions', el('p', 'bill-ask', 'That was the last word, and both of you know it.'),
      this.action('slip', 'Shake hands on it', 'then see how to pay', () => this.run('slip'), { strong: true }), this.action('leave', 'Get up', 'nothing has been signed', () => this.run('leave')));
    return el('div', 'bill-actions',
      el('p', 'bill-ask', tellOf(tell)),
      ...MOVES.map(({ move, name, means }, i) => this.action(move, name, means, () => this.run('move', move), { hint: String(i + 1) })),
      this.action('slip', 'Take this price', 'and see how to pay', () => this.run('slip'), { strong: true }));
  }

  private gone(): HTMLElement {
    return el('div', 'bill-actions', el('p', 'bill-ask', 'You are outside before you have finished walking out. By tomorrow it will be forgotten. That is what both of you hope.'),
      this.action('leave', 'Keep walking', '', () => this.run('leave'), { strong: true }));
  }

  // --- The bank’s own slip ---

  private slip({ price, offers, exchange, trading, upFront, purse, weekly }: Slip): HTMLElement {
    const least = Math.min(price, offers[0].down);
    const cash = this.action('cash', 'All of it now', `${rupees(purse)} in your account`, () => this.run('sign', 'cash'), { disabled: purse < price });
    return el('div', 'bill-slip',
      el('h3', '', el('span', '', BANK), el('span', 'font-normal', `${offers[0].rate}% a year`)),
      exchange && this.trade(exchange, trading),
      this.deposit(price, Math.min(least, purse), Math.max(upFront, least), purse),
      ...offers.map(({ weeks, emi, total, refusal }) => this.action(`weeks-${weeks}`, `${rupees(emi)} a week for ${weeks} weeks`, refusal ?? `${rupees(total)} by the end of it`, () => this.run('sign', String(weeks)), { disabled: !!refusal })),
      cash,
      el('p', 'bill-weekly', `It also eats. Fuel, service, insurance and somewhere to stand: about ${rupees(weekly)} every week, loan or no loan.`),
      this.action('leave', 'Not today', '', () => this.run('leave')));
  }

  private trade({ name, value, owed }: NonNullable<Slip['exchange']>, trading: boolean): HTMLElement {
    const box = el('input', '');
    box.type = 'checkbox';
    box.checked = trading;
    box.dataset.key = 'trade';
    box.addEventListener('change', () => this.run('trade'));
    return el('label', 'bill-trade', box, el('span', '', `Leave the ${name} here for ${rupees(value)}${owed ? `, less ${rupees(owed)} still owed on it` : ''}`));
  }

  private deposit(price: number, least: number, now: number, purse: number): HTMLElement {
    const range = el('input', '');
    Object.assign(range, { type: 'range', min: String(Math.floor(least)), max: String(Math.floor(Math.max(least, Math.min(price * 0.9, purse)))), step: '100', value: String(now) });
    range.dataset.key = 'upfront';
    const shown = el('output', '', rupees(now));
    range.addEventListener('input', () => { shown.textContent = rupees(Number(range.value)); });
    range.addEventListener('change', () => this.run('upfront', range.value));
    return el('label', 'bill-deposit', el('span', '', 'Paid today'), range, shown);
  }
}
