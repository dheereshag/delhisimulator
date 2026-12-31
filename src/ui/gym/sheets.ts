import './gym.css';
import type { GameBridge } from '../../game/bridge.ts';
import type { GymView, HouseId } from '../../game/life/gym.ts';
import type { SimState } from '../../game/types.ts';
import { el, resumeIfClear } from '../dom.ts';
import { board } from './board.ts';
import { call } from './call.ts';
import { contract } from './contract.ts';
import { form } from './form.ts';
import { offers } from './offers.ts';
import type { Sheet, SheetContext } from './sheet.ts';
import { steel } from './steel.ts';

const DESKS: Record<HouseId, (ctx: SheetContext) => Sheet> = { popular: steel, fittown: offers, twentyfour: contract };
const VIEWS: Record<Exclude<GymView, 'desk'>, (ctx: SheetContext) => Sheet> = { board, call, form };

/** Whatever a gym puts in front of him: a steel plate, three starbursts, a contract, a telephone, a form. */
export class GymSheets {
  private readonly dialog = el('dialog', 'gym-sheet');
  private readonly bridge: GameBridge;
  private sheet: Sheet | null = null;
  private state: SimState | null = null;
  private unsubscribe: (() => void) | null = null;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.tabIndex = -1;
    this.dialog.addEventListener('close', () => this.closed());
    this.dialog.addEventListener('keydown', this.onKey);
    this.dialog.addEventListener('keyup', event => {
      event.stopPropagation();
      this.sheet?.keyUp?.(event);
    });
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(view: GymView, house: HouseId): void {
    // One sheet can lead to another. The dialog stays open, because its close event would come too late.
    this.putAway();
    const ctx: SheetContext = {
      house, state: () => this.state!, run: (action, arg) => this.bridge.getCommands()?.run(action, arg), refresh: () => this.draw(),
      close: () => this.dialog.close(), open: next => this.show(next, house),
    };
    this.unsubscribe = this.bridge.subscribe(({ state }) => {
      const before = this.state;
      this.state = state;
      if (this.sheet && (before?.life.gym !== state.life.gym || before.balanceInr !== state.balanceInr)) this.draw();
    });
    this.sheet = view === 'desk' ? DESKS[house](ctx) : VIEWS[view](ctx);
    this.dialog.className = `gym-sheet is-${this.sheet.look}`;
    this.dialog.setAttribute('aria-label', this.sheet.label);
    this.draw();
    if (!this.open) {
      this.bridge.getCommands()?.setPaused(true);
      this.dialog.showModal();
    }
    this.dialog.focus();
  }

  private draw(): void {
    if (!this.sheet) return;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const { scrollTop } = this.dialog;
    this.dialog.replaceChildren(...this.sheet.render().filter(node => !!node), this.wayOut());
    this.dialog.scrollTop = scrollTop;
    if (!this.open) return;
    const again = key && this.dialog.querySelector<HTMLButtonElement>(`[data-key="${key}"]`);
    if (again && !again.disabled) again.focus();
    else this.dialog.focus();
  }

  private wayOut(): HTMLElement {
    const button = el('button', 'gym-close', 'Close · Esc');
    button.type = 'button';
    button.addEventListener('click', () => this.dialog.close());
    return button;
  }

  private onKey = (event: KeyboardEvent): void => {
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
    const all = [...this.dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
    const from = all.indexOf(focused);
    all[from < 0 ? (step > 0 ? 0 : all.length - 1) : (from + step + all.length) % all.length]?.focus();
    return true;
  }

  private putAway(): void {
    const { sheet } = this;
    this.sheet = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    sheet?.closed?.();
  }

  private closed(): void {
    this.putAway();
    resumeIfClear(this.bridge);
  }
}
