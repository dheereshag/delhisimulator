import type { Card, GameBridge, HudEvent, MinigameView, Tracked } from '../game/bridge.ts';
import { briefly, listed } from '../game/life/quests/lines.ts';
import { bar, button, el, icon, inOneLine, resumeIfClear, TONES } from './dom.ts';
import { Board } from './goals/board.ts';
import { Morning } from './goals/morning.ts';
import { Pages } from './goals/pages.ts';
import { GymSheets } from './gym/sheets.ts';
import { sprite } from './home/picture.ts';
import { HomeSheets } from './home/sheets.ts';
import { pressFocused } from './press.ts';
import { Talk } from './talk.ts';
import { Toasts } from './toasts.ts';

/** The objective that is a telephone call. */
const CALL = 'call';

/** Everything on screen that comes and goes: toasts, rising numbers, objectives, cards and minigame scores. */
export class Feed {
  /** Objectives with a place, for the maps to mark. */
  readonly targets = new Map<string, { x: number; y: number }>();
  private readonly tracked = new Map<string, Tracked>();
  private readonly toasts: Toasts;
  private readonly goals = el('aside', 'hud-goals');
  private readonly told = el('section', 'told');
  private readonly game = el('section', 'pointer-events-none absolute inset-0 z-10');
  private readonly overlay = el('dialog', 'pointer-events-auto m-auto w-[min(92vw,380px)] rounded-2xl border-[3px] border-ink bg-paper p-0 text-ink backdrop:bg-black/60');
  private readonly container: HTMLElement;
  private readonly bridge: GameBridge;
  private readonly openPhone: (app?: string) => void;
  private readonly cards: Card[] = [];
  private readonly gym: GymSheets;
  private readonly home: HomeSheets;
  private readonly talk: Talk;
  private readonly pages: Pages;
  private readonly board: Board;
  private readonly morning: Morning;
  private shout = '';

  constructor(container: HTMLElement, bridge: GameBridge, openPhone: (app?: string) => void) {
    this.container = container;
    this.bridge = bridge;
    this.openPhone = openPhone;
    this.goals.setAttribute('aria-label', 'Objectives');
    this.game.hidden = true;
    this.told.setAttribute('aria-live', 'polite');
    // Under everything else, so that people still speak in front of the bars.
    container.prepend(this.told);
    container.append(this.goals, this.game, this.overlay);
    this.toasts = new Toasts(container, () => this.watching || !!container.querySelector('dialog[open]:not(.phone)'));
    this.gym = new GymSheets(container, bridge);
    this.home = new HomeSheets(container, bridge);
    this.talk = new Talk(container);
    this.pages = new Pages(container, bridge);
    this.board = new Board(container, bridge);
    this.morning = new Morning(container);
    this.overlay.addEventListener('close', () => this.onCardClosed());
    this.overlay.addEventListener('keydown', event => {
      event.stopPropagation();
      if (pressFocused(event)) event.preventDefault();
    });
  }

  /** How far down the objectives reach, unless they have stepped aside to the lower edge. */
  get bottom(): number {
    if (this.goals.classList.contains('aside')) return 0;
    return this.goals.offsetTop + this.goals.offsetHeight;
  }

  /** Somebody is ringing. */
  get ringing(): string | null {
    return this.tracked.get(CALL)?.title ?? null;
  }

  /** A minigame or a scene has the whole screen. */
  private get watching(): boolean {
    return this.container.classList.contains('playing') || this.container.classList.contains('telling');
  }

  get cardOpen(): boolean {
    return this.overlay.open || this.gym.open || this.home.open || this.pages.open || this.board.open;
  }

  handle = (event: HudEvent): void => {
    switch (event.type) {
      case 'toast': return this.toasts.add(event);
      case 'float': return this.float(event);
      case 'track': return this.track(event.id, event.item);
      case 'minigame': return this.minigame(event.view);
      case 'phone': return this.openPhone(event.app);
      case 'scene': return this.scene(event.scene);
      case 'gym': return this.gym.show(event.view, event.house);
      case 'home': return this.home.show(event.view);
      case 'page': return this.pages.show(event.leaves);
      case 'board': return this.board.show();
      case 'morning': return this.morning.show(event.card);
      case 'talk': return this.talk.show(event.view);
      case 'card': {
        this.cards.push(event.card);
        this.nextCard();
      }
    }
  };

  setHidden(hidden: boolean): void {
    this.goals.hidden = hidden;
  }

  private float({ text, x, y, tone = 'good' }: Extract<HudEvent, { type: 'float' }>): void {
    const label = el('span', 'outlined pointer-events-none absolute top-0 left-0 font-hud text-lg font-normal whitespace-nowrap', text);
    label.style.color = TONES[tone];
    this.container.append(label);
    const at = (dy: number, scale: number): string => `translate(${x}px, ${y + dy}px) translate(-50%, -100%) scale(${scale})`;
    label.animate([
      { transform: at(6, 0.4), opacity: 0 }, { transform: at(-6, 1.25), opacity: 1, offset: 0.18 },
      { transform: at(-12, 1), opacity: 1, offset: 0.6 }, { transform: at(-34, 0.95), opacity: 0 },
    ], { duration: 1150, easing: 'ease-out' }).onfinish = () => label.remove();
  }

  private track(id: string, item: Tracked | null): void {
    if (item) this.tracked.set(id, item);
    else this.tracked.delete(id);
    this.targets.clear();
    for (const [each, { target }] of this.tracked) if (target) this.targets.set(each, target);
    const shown = listed([...this.tracked.values()]);
    this.goals.replaceChildren(...shown.map(({ title, detail, progress, tone = 'gold', icon: picture }) =>
      el('div', 'flex items-center gap-1.5 px-1.5 py-0.5',
        picture && icon(picture, 'size-4'),
        el('div', 'min-w-0 flex-1',
          inOneLine(title, detail && briefly(title, detail), 'block truncate'),
          progress !== undefined && bar(progress, TONES[tone], 'mb-0.5 h-1 bg-white/20')))));
    this.goals.classList.toggle('empty', !shown.length);
    this.goals.classList.toggle('aside', shown.some(({ alone }) => alone));
  }

  /** Black bars like at the cinema. They stay in the page, so that they can also slide away. */
  private scene(scene: Extract<HudEvent, { type: 'scene' }>['scene']): void {
    this.container.classList.toggle('telling', !!scene);
    if (!scene) return;
    this.told.replaceChildren(
      el('div', 'told-bar told-title', scene.title),
      el('div', 'told-bar told-text', el('p', 'max-w-[62ch] text-balance', scene.text), !scene.asks && el('span', 'told-key', 'E · Next')));
  }

  private minigame(view: MinigameView | null): void {
    this.container.classList.toggle('playing', !!view);
    this.container.classList.toggle('spoken', !!view?.spoken);
    this.game.hidden = !view;
    if (!view) {
      this.shout = '';
      this.game.replaceChildren();
      return;
    }
    const { title, stats = [], hint, shout = '', tone = 'gold', meters = [] } = view;
    const top = el('div', 'absolute inset-x-0 top-2 flex flex-wrap items-start justify-center gap-1.5',
      el('div', 'rounded-lg bg-[#171723]/80 px-2.5 py-1 font-hud text-sm leading-tight font-normal text-amber', title),
      ...stats.map(([label, value]) => el('div', 'flex items-baseline gap-1.5 rounded-lg bg-[#171723]/80 px-2.5 py-1 leading-tight',
        el('span', 'text-[11px] text-white/75', label), el('span', 'font-hud text-sm leading-tight font-normal tabular-nums', value))));
    const gauges = el('div', 'absolute inset-x-0 bottom-12 mx-auto grid w-[min(80vw,300px)] gap-1',
      ...meters.map(({ label, value, tone: color = 'gold' }) => el('div', 'flex items-center gap-2 rounded-md bg-[#171723]/80 px-2 py-0.5 text-[11px] leading-tight',
        el('span', 'min-w-20 whitespace-nowrap', label), bar(value, TONES[color], 'h-1.5 bg-white/15'))));
    const foot = el('div', 'absolute inset-x-0 bottom-3 flex justify-center',
      hint && el('div', 'rounded-full bg-black/75 px-3 py-1 text-[11px]', hint));
    const previous = this.game.querySelector('[data-shout]');
    this.game.replaceChildren(top, gauges, foot);
    if (shout && shout === this.shout && previous) this.game.append(previous);
    else if (shout) this.game.append(this.shoutWord(shout, TONES[tone]));
    this.shout = shout;
  }

  private shoutWord(text: string, color: string): HTMLElement {
    const word = el('div', 'outlined absolute inset-x-0 top-[34%] text-center font-hud text-6xl font-normal', text);
    word.dataset.shout = '';
    word.style.color = color;
    word.animate([
      { transform: 'scale(0.3) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(2deg)', opacity: 1, offset: 0.2 },
      { transform: 'scale(1)', opacity: 1, offset: 0.7 }, { transform: 'scale(1.05)', opacity: 0 },
    ], { duration: 1300, fill: 'forwards', easing: 'ease-out' });
    return word;
  }

  /** One after another, and none in front of a game or a scene. */
  private nextCard(): void {
    if (this.overlay.open || !this.cards.length) return;
    if (this.watching) return void setTimeout(() => this.nextCard(), 300);
    this.showCard(this.cards.shift()!);
  }

  private showCard(card: Card): void {
    const { title, kicker, lines, icon: small, picture, tone = 'gold', button: label = 'Continue' } = card;
    const banner = el('div', 'grid justify-items-center gap-1 rounded-t-xl px-4 pt-4 pb-3 text-center text-ink',
      picture ? sprite(picture.name, picture.draw, 2) : small && icon(small, 'size-14'), kicker && el('div', 'text-[11px] font-bold tracking-widest uppercase opacity-70', kicker),
      el('h2', 'font-hud text-3xl leading-none font-normal', title));
    banner.style.background = TONES[tone];
    this.overlay.replaceChildren(banner, el('div', 'grid gap-2 p-4',
      ...lines.map(text => el('p', 'text-[13px] leading-snug', text)),
      button(`${label} (E)`, () => this.overlay.close(), { primary: true, className: 'mt-1 text-center' })));
    this.bridge.getCommands()?.setPaused(true);
    this.overlay.showModal();
  }

  private onCardClosed(): void {
    resumeIfClear(this.bridge);
    this.nextCard();
  }
}
