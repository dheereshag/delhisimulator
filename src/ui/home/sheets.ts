import './home.css';
import type { GameBridge, HomeView } from '../../game/bridge.ts';
import type { SimState } from '../../game/types.ts';
import { el, resumeIfClear } from '../dom.ts';
import { almanac } from './almanac.ts';
import { books } from './books.ts';
import { guitar } from './guitar.ts';
import { photos } from './photos.ts';
import type { Build, Sheet } from './sheet.ts';
import { television } from './television.ts';
import { typing } from './typing.ts';

const VIEWS: Record<HomeView, Build> = { guitar, typing, tv: television, books, photos, almanac };

/** Opens whatever he has sat down to. The street waits until he gets up again. */
export class HomeSheets {
  private readonly dialog = el('dialog', 'home-sheet pointer-events-auto');
  private readonly bridge: GameBridge;
  private sheet: Sheet | null = null;
  private state: SimState | null = null;
  private last = 0;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.tabIndex = -1;
    this.dialog.addEventListener('close', () => this.closed());
    this.dialog.addEventListener('keydown', this.onKey);
    this.dialog.addEventListener('keyup', event => event.stopPropagation());
    bridge.subscribe(({ state }) => {
      const before = this.state;
      this.state = state;
      if (this.sheet && before?.life !== state.life) this.draw();
    });
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(view: HomeView): void {
    if (this.open || !this.state) return;
    this.sheet = VIEWS[view]({
      state: () => this.state!, run: (action, arg) => this.bridge.getCommands()?.run(action, arg), refresh: () => this.draw(), close: () => this.dialog.close(),
    });
    this.dialog.className = `home-sheet pointer-events-auto is-${this.sheet.look}`;
    this.dialog.setAttribute('aria-label', this.sheet.label);
    this.bridge.getCommands()?.setPaused(true);
    this.dialog.showModal();
    this.draw();
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    if (!this.sheet) return;
    this.sheet.frame?.(Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    requestAnimationFrame(this.tick);
  };

  private draw(): void {
    if (!this.sheet) return;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    this.dialog.replaceChildren(...this.sheet.render().filter(node => !!node), this.wayOut());
    const again = key ? this.dialog.querySelector<HTMLButtonElement>(`[data-key="${key}"]:not(:disabled)`) : null;
    (again ?? this.dialog).focus({ preventScroll: true });
  }

  private wayOut(): HTMLElement {
    const button = el('button', 'home-out', `${this.sheet?.out ?? 'Get up'} (Esc)`);
    button.type = 'button';
    button.addEventListener('click', () => this.dialog.close());
    return button;
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === 'Escape' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (this.sheet?.key?.(event) || this.walk(event)) event.preventDefault();
  };

  /** Arrows go from button to button, and E presses the one he is on, as everywhere else. */
  private walk({ key, code, repeat }: KeyboardEvent): boolean {
    const focused = document.activeElement as HTMLElement;
    if (code === 'KeyE') {
      if (!repeat && focused !== this.dialog) focused.click();
      return true;
    }
    const step = Number(key === 'ArrowDown' || key === 'ArrowRight') - Number(key === 'ArrowUp' || key === 'ArrowLeft');
    if (!step) return false;
    const all = [...this.dialog.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const from = all.indexOf(focused);
    all[from < 0 ? (step > 0 ? 0 : all.length - 1) : (from + step + all.length) % all.length]?.focus();
    return true;
  }

  private closed(): void {
    const { sheet } = this;
    this.sheet = null;
    sheet?.closed?.();
    resumeIfClear(this.bridge);
  }
}
