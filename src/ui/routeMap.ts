import type { GameBridge } from '../game/bridge.ts';
import type { GateView } from '../game/life/outings/gate.ts';
import type { LineId, TripId } from '../game/life/outings/places.ts';
import { el, icon, resumeIfClear, rupees } from './dom.ts';

type Place = GateView['places'][number];
type Ticket = 'token' | 'card';

const SVG = 'http://www.w3.org/2000/svg';
const HOME = [66, 150] as const;
/** Where the stations are painted, on a board of 560 by 440. The blue line crosses the yellow one at Connaught Place, as it does under the ground. */
const STATIONS: Readonly<Record<TripId, { at: readonly [number, number]; way: string }>> = {
  chandni: { at: [300, 54], way: 'M66 150H300V54' },
  cp: { at: [300, 150], way: 'M66 150H300' },
  indiagate: { at: [300, 224], way: 'M66 150H300V224' },
  dillihaat: { at: [300, 298], way: 'M66 150H300V298' },
  hauzkhas: { at: [300, 376], way: 'M66 150H118V350Q118 376 144 376H300' },
};
const ORDER: readonly TripId[] = ['chandni', 'cp', 'indiagate', 'dillihaat', 'hauzkhas'];
const LINES: readonly { line: LineId; d: string }[] = [
  { line: 'magenta', d: 'M118 150V350Q118 376 144 376H520' }, { line: 'yellow', d: 'M300 14V426' }, { line: 'blue', d: 'M20 150H540' },
];
/** Stops that nobody gets off at. */
const TICKS = [[92, 150], [160, 150], [202, 150], [244, 150], [266, 150], [420, 150], [470, 150], [300, 96], [300, 262], [300, 336], [118, 214], [118, 280], [200, 376], [270, 376], [440, 376]] as const;

function shape(tag: 'path' | 'circle', attributes: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

/** The enamel map in the ticket hall, and the machine beside it. */
export class RouteMap {
  private readonly dialog = el('dialog', 'enamel pointer-events-auto');
  private view: GateView | null = null;
  private place: TripId = 'cp';
  private friend = '';
  private ticket: Ticket = 'token';

  constructor(container: HTMLElement, private readonly bridge: GameBridge) {
    this.dialog.tabIndex = -1;
    this.dialog.setAttribute('aria-label', 'Metro map');
    this.dialog.addEventListener('keydown', this.onKey);
    this.dialog.addEventListener('keyup', event => event.stopPropagation());
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.run('leave');
    });
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(view: GateView | null): void {
    if (!view) {
      this.dialog.close();
      return resumeIfClear(this.bridge);
    }
    const fresh = !this.dialog.open;
    this.view = view;
    if (fresh) this.friend = '';
    if (fresh || !this.payable(this.ticket)) this.ticket = this.payable('card') ? 'card' : 'token';
    this.render();
    if (!fresh) return;
    this.dialog.showModal();
    this.dialog.focus();
  }

  private run(verb: string, arg?: string): void {
    this.bridge.getCommands()?.run('metro:' + verb, arg);
  }

  private get chosen(): Place {
    return this.view!.places.find(({ id }) => id === this.place)!;
  }

  private payable(ticket: Ticket): boolean {
    const { balance, card } = this.view!;
    return ticket === 'token' ? balance >= this.chosen.token : card !== null && card >= this.chosen.card;
  }

  private go(how: 'ride' | 'doze'): void {
    if (this.view!.running && this.payable(this.ticket)) this.run('go', [this.place, this.ticket, this.friend, how].join());
  }

  private choose(place: TripId): void {
    this.place = place;
    if (!this.payable(this.ticket)) this.ticket = this.payable('card') ? 'card' : 'token';
    this.render();
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (!this.view || event.metaKey || event.ctrlKey) return;
    const step = ({ ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 } as Record<string, number>)[event.code];
    if (step) this.choose(ORDER[(ORDER.indexOf(this.place) + step + ORDER.length) % ORDER.length]);
    else if ((event.key === 'Enter' || event.code === 'KeyE') && !event.repeat && (event.target === this.dialog || (event.target as HTMLElement).dataset.station)) this.go('ride');
    else return;
    event.preventDefault();
  };

  private render(): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    this.dialog.replaceChildren(this.board(), this.machine());
    if (this.dialog.open) ((focused && this.dialog.querySelector<HTMLElement>(`[data-key="${focused}"]:not(:disabled)`)) || this.dialog).focus();
  }

  // --- The board on the wall ---

  private board(): HTMLElement {
    const map = document.createElementNS(SVG, 'svg');
    map.setAttribute('viewBox', '0 0 560 440');
    map.setAttribute('aria-hidden', 'true');
    for (const { line, d } of LINES) map.append(shape('path', { d, class: 'enamel-line is-' + line }));
    for (const [cx, cy] of TICKS) map.append(shape('circle', { cx: String(cx), cy: String(cy), r: '3.5', class: 'enamel-tick' }));
    map.append(shape('path', { d: STATIONS[this.place].way, class: 'enamel-way', pathLength: '100' }));
    return el('section', 'enamel-board',
      el('h2', 'enamel-title', 'Where to?'),
      el('div', 'enamel-map', map as unknown as HTMLElement, this.home(), ...ORDER.map(id => this.station(id))));
  }

  private put(node: HTMLElement, [x, y]: readonly [number, number]): HTMLElement {
    node.style.left = `${x / 5.6}%`;
    node.style.top = `${y / 4.4}%`;
    return node;
  }

  private home(): HTMLElement {
    return this.put(el('div', 'enamel-home', el('i', ''), el('span', '', 'You are here')), HOME);
  }

  private station(id: TripId): HTMLElement {
    const { name, visited } = this.view!.places.find(place => place.id === id)!;
    const button = el('button', 'enamel-station', el('i', ''), el('span', '', name, visited && el('small', '', 'been there')));
    button.type = 'button';
    button.dataset.key = button.dataset.station = 'station-' + id;
    button.setAttribute('aria-pressed', String(id === this.place));
    button.addEventListener('click', () => this.choose(id));
    return this.put(button, STATIONS[id].at);
  }

  // --- The machine beside it ---

  private machine(): HTMLElement {
    const { running, friends, known } = this.view!;
    const place = this.chosen;
    const ready = running && this.payable(this.ticket);
    return el('section', 'enamel-machine',
      el('div', 'enamel-screen', el('b', '', place.name), el('span', '', running ? `${place.minutes} minutes` : 'First train 5:30'), el('p', '', running ? place.now : 'The shutter is down until morning.')),
      el('p', 'enamel-known', place.known),
      this.tickets(place),
      friends.length > 0 && this.company(),
      el('div', 'enamel-go',
        this.button('ride', 'Go', () => this.go('ride'), { disabled: !ready, strong: true, hint: !running ? '' : ready ? this.crowd() : 'Not enough money for this ticket' }),
        known && this.button('doze', 'Go, and sleep on the way', () => this.go('doze'), { disabled: !ready }),
        this.button('leave', 'Stay in the neighbourhood', () => this.run('leave'))));
  }

  private crowd(): string {
    const { crush } = this.view!;
    return crush > 0.75 ? 'Everybody is on this train' : crush > 0.45 ? 'Standing room' : 'A seat, if you are quick';
  }

  private tickets({ token, card }: Place): HTMLElement {
    const { card: loaded, topUps, balance, deposit } = this.view!;
    const pay = (id: Ticket, picture: string, name: string, note: string): HTMLElement => {
      const button = el('button', 'enamel-ticket', icon(picture, 'size-8'), el('span', '', name, el('small', '', note)));
      button.type = 'button';
      button.dataset.key = 'ticket-' + id;
      button.disabled = !this.payable(id);
      button.setAttribute('aria-pressed', String(this.ticket === id));
      button.addEventListener('click', () => {
        this.ticket = id;
        this.render();
      });
      return button;
    };
    return el('div', 'enamel-tickets',
      pay('token', 'token', `Single ticket, ${rupees(token)}`, `${rupees(balance)} in your account`),
      pay('card', 'metro-card', `Smart card, ${rupees(card)}`, loaded === null ? `You do not have one. It costs ${rupees(deposit)}, once` : `${rupees(loaded)} on it`),
      el('div', 'enamel-topup', el('span', '', loaded === null ? 'Buy a card with' : 'Load'), ...topUps.map(({ amount, cost }) => this.button('topup-' + amount, rupees(amount), () => this.run('topup', String(amount)), { disabled: balance < cost }))));
  }

  private company(): HTMLElement {
    const { friends } = this.view!;
    const option = (id: string, name: string, excuse: string | null): HTMLElement => {
      const button = this.button('friend-' + (id || 'alone'), name, () => {
        this.friend = id;
        this.render();
      }, { disabled: !!excuse, hint: excuse ?? '' });
      button.setAttribute('aria-pressed', String(this.friend === id));
      return button;
    };
    return el('div', 'enamel-friends', el('h3', '', 'Who is coming?'), el('div', '', option('', 'Just me', null), ...friends.map(({ id, name, excuse }) => option(id, name, excuse))));
  }

  private button(key: string, label: string, run: () => void, { disabled = false, strong = false, hint = '' } = {}): HTMLButtonElement {
    const button = el('button', `enamel-button ${strong ? 'is-strong' : ''}`, el('span', '', label), hint && el('small', '', hint));
    button.type = 'button';
    button.dataset.key = key;
    button.disabled = disabled;
    button.addEventListener('click', run);
    return button;
  }
}
