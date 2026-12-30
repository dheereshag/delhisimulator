import './bargain.css';
import type { GameBridge } from '../game/bridge.ts';
import { FAULTS } from '../game/life/property/listings.ts';
import { tellOf, type Bargain, type Move, type TableView } from '../game/life/property/bargain.ts';
import { el, rupees } from './dom.ts';
import { pressFocused } from './press.ts';

const MOVES: ReadonlyArray<{ move: Move; name: string; means: string }> = [
  { move: 'silence', name: 'Say nothing', means: 'and look at the biscuits' }, { move: 'offer', name: 'Type a number of your own', means: 'further, and it costs patience' },
  { move: 'walk', name: 'Get up and go to the door', means: 'works once, unless somebody else is waiting' }, { move: 'mum', name: 'Put Mum on the loudspeaker', means: 'a last resort, for both sides' },
];

/** Everything about the person behind the calculator is written about a man, and half of them are not. */
const HERS: Record<string, string> = { He: 'She', he: 'she', His: 'Her', his: 'her' };
/** What stands between quotation marks was said by somebody, and stays as it is. */
const about = (text: string, seller: string): string => !seller.startsWith('Mrs') ? text
  : text.split(/(“[^”]*”)/).map(part => part.startsWith('“') ? part : part.replace(/\b(He|he|His|his)\b/g, word => HERS[word])).join('');

/** A plastic tablecloth, a plate of biscuits, and one pocket calculator that is pushed to and fro. */
export class BargainTable {
  private readonly dialog = el('dialog', 'haggle pointer-events-auto');
  private bargain: Bargain | null = null;

  constructor(container: HTMLElement, private readonly bridge: GameBridge) {
    this.dialog.tabIndex = -1;
    this.dialog.setAttribute('aria-label', 'Bargaining for a home');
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

  show(view: TableView | null): void {
    this.bargain = view?.bargain ?? null;
    if (!view) return this.dialog.close();
    this.render(view);
    if (this.dialog.open) return;
    this.dialog.showModal();
    this.dialog.focus();
  }

  private run(move: string): void {
    this.bridge.getCommands()?.run('homes:move', move);
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.metaKey || event.ctrlKey || !this.bargain) return;
    if (pressFocused(event)) return event.preventDefault();
    const move = this.numbered(this.bargain)[Number(event.key) - 1];
    if (!move || event.repeat || this.bargain.over !== 'none') return;
    this.run(move);
    event.preventDefault();
  };

  /** What the number keys do: four things that always work, and then whatever he found in the walls. */
  private numbered({ cards }: Bargain): string[] {
    return [...MOVES.map(({ move }) => move), ...cards.map(id => `card:${id}`)];
  }

  private render({ bargain, seller, title }: TableView): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    this.dialog.replaceChildren(this.calculator(bargain, title), this.across(bargain, seller));
    if (focused) (this.dialog.querySelector<HTMLElement>(`[data-key="${focused}"]:not(:disabled)`) ?? this.dialog).focus();
  }

  // --- The thing in the middle ---

  private calculator({ price, asked }: Bargain, title: string): HTMLElement {
    const shown = el('output', 'haggle-digits', rupees(price).slice(1));
    shown.setAttribute('aria-label', `The price is ${rupees(price)}`);
    const keys = el('div', 'haggle-keys', ...['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '00', '=', '+'].map(key => el('i', '', key)));
    keys.setAttribute('aria-hidden', 'true');
    return el('section', 'haggle-calculator', el('h2', '', title),
      el('div', 'haggle-screen', shown, el('span', '', asked === price ? 'the asking price' : `${rupees(asked - price)} less than the asking price`)), keys);
  }

  // --- The person behind it ---

  private across(bargain: Bargain, seller: string): HTMLElement {
    const { said, tell, over, rival } = bargain;
    return el('section', 'haggle-across',
      el('figure', 'haggle-said', el('blockquote', '', about(said, seller)), el('figcaption', '', seller)), this.plate(bargain),
      over === 'none' && el('p', 'haggle-tell', about(tellOf(tell), seller), rival !== 'none' && about(' His phone rings.', seller) + ' “Yes. Yes, somebody is here now. No, he is only looking.” It may even be true.'),
      over === 'none' ? this.moves(bargain) : el('div', 'haggle-moves', this.move('leave', 'Go down the stairs', 'Nothing will be sold to you now', { strong: true })));
  }

  /** One biscuit for each silence that he has left. */
  private plate({ patience, most }: Bargain): HTMLElement {
    const plate = el('div', 'haggle-plate', ...Array.from({ length: most }, (_, i) => el('i', i < patience ? '' : 'is-eaten')));
    plate.setAttribute('role', 'meter');
    plate.setAttribute('aria-label', `Patience: ${patience} of ${most} biscuits`);
    plate.setAttribute('aria-valuenow', String(patience));
    plate.setAttribute('aria-valuemax', String(most));
    return plate;
  }

  private moves({ cards, price }: Bargain): HTMLElement {
    return el('div', 'haggle-moves',
      ...MOVES.map(({ move, name, means }, i) => this.move(move, name, means, { hint: String(i + 1) })),
      ...cards.map((id, i) => this.move(`card:${id}`, `“${FAULTS[id].says}”`, 'you saw it yourself', { note: true, hint: String(MOVES.length + i + 1) })),
      this.move('shake', `Shake hands at ${rupees(price)}`, 'a price is not a price before the tea', { strong: true }), this.move('leave', 'Look around once more', 'the price stays where it is'));
  }

  private move(move: string, name: string, means: string, { hint = '', strong = false, note = false } = {}): HTMLButtonElement {
    const button = el('button', `${strong ? 'is-strong' : ''} ${note ? 'is-note' : ''}`, hint && el('kbd', '', hint), el('span', '', name, means && el('small', '', means)));
    button.type = 'button';
    button.dataset.key = move;
    button.addEventListener('click', () => this.run(move));
    return button;
  }
}
