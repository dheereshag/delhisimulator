import { GameBridge } from '../game/bridge.ts';
import { SCOOTER } from '../game/config.ts';
import type { Anchors, Menu, Mood, SimSnapshot } from '../game/types.ts';

function statColor(value: number): string {
  if (value >= 65) return '#6db878';
  if (value >= 38) return '#e0b94a';
  return '#d4524a';
}

const MOODS: Record<Mood, string> = { happy: '😊 Happy', okay: '🙂 Okay', annoyed: '😤 Annoyed' };

const BAR = 'h-1.5 w-20 border border-black bg-black/60';
const BUTTON = 'cursor-pointer rounded-lg border-2 border-ink px-3 py-1.5 hover:bg-amber focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const KEY = 'rounded border border-ink/40 bg-white px-1.5 py-0.5';

const HUD_HTML = `
  <section class="outlined absolute top-1.5 left-1.5 rounded-lg bg-black/35 px-2 py-1 leading-tight" data-hud="air" aria-label="Air quality">
    <div class="flex items-center gap-1.5">
      <span class="font-hud text-2xl leading-none font-normal" data-hud="aqi"></span>
      <span class="text-[10px]">AQI<br /><span data-hud="aqi-label"></span></span>
    </div>
    <div class="text-[10px]" data-hud="place"></div>
    <div class="text-[10px] text-[#ff9b6a]" data-hud="exposure">Smog is hurting you</div>
  </section>

  <section class="outlined absolute top-1.5 right-1.5 rounded-lg bg-black/35 px-2 py-1 flex flex-col items-end gap-0.5 leading-tight" data-hud="status" aria-label="Character status">
    <div class="flex items-center gap-2">
      <span class="font-hud text-lg leading-none font-normal" data-hud="clock"></span>
      <button type="button" class="pointer-events-auto cursor-pointer hover:text-amber focus-visible:text-amber" data-cmd="settings" aria-label="Settings">
        <svg viewBox="0 0 24 24" class="size-5 drop-shadow-[0_1px_1px_#000]" fill="currentColor" stroke="#000" stroke-width="1" fill-rule="evenodd"><path d="M10 2h4l.6 2.7 1.9.8 2.4-1.5 2.8 2.8-1.5 2.4.8 1.9 2.7.6v4l-2.7.6-.8 1.9 1.5 2.4-2.8 2.8-2.4-1.5-1.9.8L14 23h-4l-.6-2.7-1.9-.8-2.4 1.5-2.8-2.8 1.5-2.4-.8-1.9L.3 14V10l2.700-.6.8-1.900L2.300 5.100 5.100 2.300l2.400 1.500 1.900-.8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /></svg>
      </button>
    </div>
    <div class="font-hud text-xl leading-none font-normal" data-hud="money"></div>
    <div class="text-[10px]" data-hud="rent"></div>
    <div class="flex items-center gap-1.5 text-[10px]">
      HP <div class="${BAR}" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="100" data-hud="health"><div class="h-full"></div></div>
    </div>
    <div class="flex items-center gap-1.5 text-[10px]" data-hud="petrol">
      <span data-hud="petrol-text"></span> <div class="${BAR}"><div class="h-full" data-hud="petrol-fill"></div></div>
    </div>
    <div class="text-[10px]" data-hud="mood"></div>
  </section>

  <div class="absolute top-0 left-0 rounded-full bg-black/70 px-2.5 py-1 text-[11px] whitespace-nowrap" data-hud="prompt"></div>

  <section class="absolute top-0 left-0" data-hud="popup" aria-live="polite">
    <div class="relative max-w-72 rounded-2xl border-[3px] border-ink bg-paper px-3.5 py-2.5 text-[13px] leading-snug text-ink shadow-[0_3px_0_#0005]" data-hud="bubble">
      <span class="absolute -top-3 left-3 rounded-full border-2 border-ink bg-amber px-2 text-[10px]" data-hud="speaker"></span>
      <div data-hud="speech"></div>
      <div class="mt-2 grid gap-0.5" data-hud="options"></div>
      <i class="absolute size-3 rotate-45 border-ink bg-paper" data-hud="tail"></i>
    </div>
  </section>

  <dialog class="pointer-events-auto m-auto w-72 rounded-2xl border-[3px] border-ink bg-paper p-5 text-[13px] text-ink backdrop:bg-black/50" data-hud="settings" aria-label="Settings">
    <div class="grid gap-3">
      <h2 class="text-base">Settings</h2>
      <button type="button" class="${BUTTON}" data-cmd="mute" data-hud="mute"></button>
      <button type="button" class="${BUTTON}" data-cmd="new-game" data-hud="new-game"></button>
      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-[11px]">
        <dt><kbd class="${KEY}">WASD</kbd></dt><dd>Walk or ride (or arrow keys)</dd>
        <dt><kbd class="${KEY}">E</kbd></dt><dd>Interact, choose (or Space)</dd>
        <dt><kbd class="${KEY}">Esc</kbd></dt><dd>Never mind</dd>
      </dl>
      <button type="button" class="${BUTTON} bg-amber" data-cmd="close-settings">Back to the game</button>
    </div>
  </dialog>
`;

export function mountHud(container: HTMLElement, bridge: GameBridge): () => void {
  container.innerHTML = HUD_HTML;
  container.hidden = true; // until the game has something to show
  const el = (name: string): HTMLElement => container.querySelector<HTMLElement>(`[data-hud="${name}"]`)!;
  const settings = el('settings') as HTMLDialogElement;
  let shown: Menu | string | null = null;
  let sureAboutNewGame = false;

  const renderOptions = (menu: Menu | null): void => {
    el('options').hidden = !menu;
    el('options').replaceChildren(
      ...(menu?.options ?? []).map(({ id, label, disabled, swatch }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className =
          "pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left before:w-2.5 before:text-[9px] hover:bg-amber/30 disabled:cursor-default disabled:opacity-45 data-[on=true]:bg-amber/60 data-[on=true]:before:content-['▶'] before:content-['']";
        button.dataset.option = id;
        button.disabled = disabled ?? false;
        for (const color of swatch ?? []) {
          const chip = document.createElement('span');
          chip.className = 'size-3 rounded-sm border border-ink';
          chip.style.background = color;
          button.append(chip);
        }
        button.append(label);
        return button;
      })
    );
  };

  const renderSettings = (muted: boolean): void => {
    el('mute').textContent = `Sound: ${muted ? 'off' : 'on'}`;
    el('new-game').textContent = sureAboutNewGame ? 'Delete my progress and start over' : 'New game';
  };

  const render = ({ state, clockText, zoneLabel, aqiMeta, aqi, temperatureC, rentNote }: SimSnapshot): void => {
    container.hidden = false;
    el('aqi').textContent = String(aqi);
    el('aqi').style.color = el('aqi-label').style.color = aqiMeta.color;
    el('aqi-label').textContent = aqiMeta.label;
    el('place').textContent = `${temperatureC} °C · ${zoneLabel}`;
    el('exposure').hidden = aqi <= 200;

    el('clock').textContent = clockText;
    el('money').textContent = `${state.balanceInr < 0 ? '-' : ''}₹${Math.floor(Math.abs(state.balanceInr)).toLocaleString('en-IN')}`;
    el('money').style.color = state.balanceInr < 0 ? '#ff7a6e' : '#96e08b';
    el('rent').textContent = rentNote;
    el('mood').textContent = MOODS[state.mood];
    const hp = Math.round(state.health);
    el('health').setAttribute('aria-valuenow', String(hp));
    const fill = el('health').firstElementChild as HTMLElement;
    fill.style.width = `${hp}%`;
    fill.style.background = statColor(hp);
    el('petrol').hidden = !state.riding;
    el('petrol-text').textContent = `Petrol ${state.petrolL.toFixed(1)} L`;
    el('petrol-fill').style.width = `${(state.petrolL / SCOOTER.tankL) * 100}%`;
    el('petrol-fill').style.background = statColor((state.petrolL / SCOOTER.tankL) * 200);
    renderSettings(state.muted);

    el('prompt').textContent = state.prompt?.replace(/^\[E\] /, 'E · ') ?? '';
    el('prompt').hidden = !state.prompt || !['exploring', 'working'].includes(state.phase) || state.menu !== null;

    const content = state.menu ?? state.speech;
    el('popup').hidden = !content;
    if (content && content !== shown) {
      el('speech').textContent = state.menu?.title ?? state.speech;
      el('speaker').textContent = state.speaker;
      el('speaker').hidden = !state.speaker;
      renderOptions(state.menu);
      el('bubble').animate([{ transform: 'scale(0.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], 180);
    }
    shown = content;
    [...el('options').children].forEach((option, i) => ((option as HTMLElement).dataset.on = String(i === state.menuIndex)));
  };

  /** Hangs the popup over the speaker's head, or under the feet when there is no room above. */
  const place = ({ x, headY, feetY, playerX, playerY, below: keepBelow }: Anchors): void => {
    el('prompt').style.transform = `translate(${playerX}px, ${playerY + 8}px) translateX(-50%)`;
    const popup = el('popup');
    if (popup.hidden) return;
    const { offsetWidth: w, offsetHeight: h } = popup;
    const { clientWidth, clientHeight } = container;
    const left = Math.max(8, Math.min(clientWidth - w - 8, x - w / 2));
    // Stay clear of the corner panels it would otherwise cover.
    const { offsetWidth: airEdge, offsetHeight: airHeight } = el('air');
    const { offsetLeft: statusEdge, offsetHeight: statusHeight } = el('status');
    const ceiling = 8 + Math.max(left < airEdge + 8 ? airHeight : 0, left + w > statusEdge ? statusHeight : 0);
    const below = keepBelow || headY - h - 12 < ceiling;
    const top = below ? Math.min(feetY + 14, clientHeight - h - 8) : headY - h - 12;
    popup.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    const tailX = Math.max(16, Math.min(w - 28, x - left - 6));
    const tail = el('tail');
    tail.style.left = `${tailX - 3}px`;
    tail.style.top = below ? '-8px' : 'auto';
    tail.style.bottom = below ? 'auto' : '-8px';
    tail.style.borderWidth = below ? '3px 0 0 3px' : '0 3px 3px 0';
    el('bubble').style.transformOrigin = `${tailX}px ${below ? 'top' : 'bottom'}`;
  };

  const onClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-cmd], [data-option]');
    const commands = bridge.getCommands();
    if (!target || !commands) return;

    const cmd = target.dataset.cmd;
    if (target.dataset.option) commands.chooseOption(target.dataset.option);
    else if (cmd === 'settings') {
      commands.setPaused(true);
      settings.showModal();
    } else if (cmd === 'close-settings') settings.close();
    else if (cmd === 'mute') commands.toggleMute();
    else if (cmd === 'new-game' && event.detail < 2) {
      // A double click must not count as the confirmation.
      if (sureAboutNewGame) return commands.newGame();
      sureAboutNewGame = true;
      el('new-game').textContent = 'Delete my progress and start over';
    }
    // Otherwise Space (interact) would press the button again.
    if (!settings.open) target.blur();
  };

  const onSettingsClose = (): void => {
    sureAboutNewGame = false;
    el('new-game').textContent = 'New game';
    (document.activeElement as HTMLElement | null)?.blur(); // or Space would open the settings again
    bridge.getCommands()?.setPaused(false);
  };

  // Keys meant for the settings window or a focused button must not also reach the game.
  const onKeyDown = (event: KeyboardEvent): void => {
    if (settings.open && event.repeat && event.key === 'Enter') event.preventDefault();
    if (settings.open || (event.code === 'Space' && event.target instanceof HTMLButtonElement)) event.stopPropagation();
  };

  container.addEventListener('click', onClick);
  container.addEventListener('keydown', onKeyDown);
  settings.addEventListener('close', onSettingsClose);
  bridge.onAnchors = place;
  const unsubscribe = bridge.subscribe(render);

  return () => {
    container.removeEventListener('click', onClick);
    container.removeEventListener('keydown', onKeyDown);
    settings.removeEventListener('close', onSettingsClose);
    bridge.onAnchors = null;
    unsubscribe();
  };
}
