import type { GameBridge } from '../game/bridge.ts';
import { unlocked } from '../game/life/quests/arrivals.ts';
import type { SimSnapshot, SimState } from '../game/types.ts';
import { phoneApps } from './apps/index.ts';
import type { AppContext, PhoneApp } from './apps/app.ts';
import { el, icon, resumeIfClear } from './dom.ts';
import { pressFocused } from './press.ts';

/** Somebody new gets the city a piece at a time, and his phone with it. */
const installed = (state: SimState): PhoneApp[] => phoneApps.filter(({ id }) => unlocked(state, id));

/** Aman's phone. The street pauses while it is open. */
export class Phone {
  private readonly dialog = el('dialog', 'phone pointer-events-auto');
  private readonly title = el('h2', 'flex-1 truncate text-sm font-bold');
  private readonly status = el('span', 'tabular-nums');
  private readonly screen = el('div', 'phone-screen');
  private readonly back = el('button', 'cursor-pointer rounded-md px-2 py-0.5 text-sm hover:bg-black/10', '‹');
  private readonly bridge: GameBridge;
  private snapshot: SimSnapshot | null = null;
  private app: PhoneApp | null = null;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.setAttribute('aria-label', 'Phone');
    this.dialog.tabIndex = -1;
    this.back.type = 'button';
    this.back.setAttribute('aria-label', 'Home screen');
    this.back.addEventListener('click', () => this.show(null));
    const close = el('button', 'cursor-pointer rounded-md px-2 py-0.5 text-xs hover:bg-black/10', 'Close · P');
    close.type = 'button';
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.append(
      el('div', 'flex justify-between px-4 pt-1.5 text-[10px] text-white/85', this.status, el('span', '', '▂▄▆ 14%')),
      el('div', 'phone-body', el('header', 'flex items-center gap-1 border-b border-ink/15 px-1.5 py-1', this.back, this.title, close), this.screen));
    this.dialog.addEventListener('close', () => {
      this.app = null;
      resumeIfClear(this.bridge);
    });
    this.dialog.addEventListener('keydown', (event) => {
      if (event.code === 'KeyP' && !event.repeat) this.dialog.close();
      else if (pressFocused(event)) event.preventDefault();
      event.stopPropagation();
    });
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  /** Everything that waits for an answer or can be lost, for the button on the HUD. */
  badges(snapshot: SimSnapshot): number {
    return installed(snapshot.state).reduce((sum, app) => sum + (app.badge?.(snapshot.state) ?? 0), 0);
  }

  /** Nothing is waiting for him, but there is something new to read. */
  news({ state }: SimSnapshot): boolean {
    return installed(state).some(app => app.news?.(state));
  }

  update(snapshot: SimSnapshot): void {
    this.snapshot = snapshot;
    this.status.textContent = snapshot.clockText;
    if (this.dialog.open) this.render();
  }

  toggle(app?: string): void {
    const commands = this.bridge.getCommands();
    if (!commands || !this.snapshot) return;
    if (this.dialog.open) return this.dialog.close();
    commands.setPaused(true);
    this.dialog.showModal();
    this.show(phoneApps.find(({ id }) => id === app) ?? null);
  }

  private show(app: PhoneApp | null): void {
    this.app = app;
    this.screen.scrollTop = 0;
    this.render();
  }

  private render(): void {
    const { app } = this;
    const { state } = this.snapshot!;
    this.back.hidden = !app;
    this.title.textContent = app?.name ?? 'Good ' + (state.minuteOfDay < 720 ? 'morning' : state.minuteOfDay < 1020 ? 'afternoon' : 'evening') + ', ' + state.life.body.name;
    const scroll = this.screen.scrollTop;
    if (app) this.screen.replaceChildren(app.render(this.context()));
    else this.screen.replaceChildren(this.home());
    this.screen.scrollTop = scroll;
    // Redrawing may remove the button that had the focus, and keys only reach the phone through it.
    if (!this.dialog.contains(document.activeElement)) this.dialog.focus({ preventScroll: true });
  }

  private context(): AppContext {
    return {
      snapshot: this.snapshot!,
      state: this.snapshot!.state,
      run: (action, arg) => this.bridge.getCommands()?.run(action, arg),
      refresh: () => this.render(),
      close: () => this.dialog.close(),
    };
  }

  private home(): HTMLElement {
    return el('div', 'grid grid-cols-3 gap-x-2 gap-y-3 p-3', ...installed(this.snapshot!.state).map((app) => {
      const count = app.badge?.(this.snapshot!.state) ?? 0;
      const tile = el('span', 'relative grid size-14 place-items-center rounded-2xl border-2 border-ink/80 shadow-[0_2px_0_#0004]', icon(app.icon, 'size-9'),
        count > 0 && el('b', 'absolute -top-2 -right-2 grid min-w-5 place-items-center rounded-full border-2 border-paper bg-[#d4524a] px-1 text-[10px] text-white', String(count)),
        !count && app.news?.(this.snapshot!.state) && el('i', 'news-dot'));
      tile.style.background = app.color;
      const launcher = el('button', 'grid cursor-pointer justify-items-center gap-1 rounded-xl p-1 text-[11px] font-bold hover:bg-amber/25', tile, app.name);
      launcher.type = 'button';
      launcher.addEventListener('click', () => this.show(app));
      return launcher;
    }));
  }
}
