import { GameBridge } from '../game/bridge.ts';
import type { SimSnapshot } from '../game/types.ts';

function statColor(value: number): string {
  if (value >= 65) return '#6db878';
  if (value >= 38) return '#e0b94a';
  return '#d4524a';
}

const HUD_HTML = `
  <section class="hud-corner hud-air" aria-label="Air quality">
    <div class="hud-air-main">
      <span class="hud-aqi" data-hud="aqi"></span>
      <span class="hud-aqi-side">
        <span class="hud-small">AQI</span>
        <span class="hud-aqi-label" data-hud="aqi-label"></span>
      </span>
    </div>
    <div class="hud-small" data-hud="temp"></div>
    <div class="hud-small" data-hud="place"></div>
    <div class="hud-exposure" data-hud="exposure">Smog is hurting your health</div>
  </section>

  <section class="hud-corner hud-status" aria-label="Character status">
    <div class="hud-clock" data-hud="clock"></div>
    <div class="hud-money" data-hud="money"></div>
    <div class="hud-small" data-hud="rent"></div>
    <div class="hud-hp">
      <span>HP</span>
      <div class="hud-bar" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="100" data-hud="health"><div></div></div>
    </div>
  </section>

  <div class="hud-menu">
    <button type="button" class="hud-btn" data-cmd="toggle-mute" data-hud="mute"></button>
    <button type="button" class="hud-btn" data-cmd="new-game">New game</button>
  </div>

  <div class="hud-bottom">
    <div class="hud-subtitle" data-hud="subtitle" role="status"></div>
    <div class="hud-prompt" data-hud="prompt"></div>
    <section class="hud-alarm" data-hud="alarm" aria-label="Alarm">
      <button type="button" class="hud-btn hud-btn-primary" data-cmd="stop-alarm">Stop alarm (E)</button>
      <button type="button" class="hud-btn" data-cmd="snooze-alarm">Snooze +10 min</button>
      <div class="hud-small">WASD / arrows to move · E or Space to interact</div>
      <div class="hud-small" data-hud="sound-hint">Click or press any key to enable sound</div>
    </section>
  </div>
`;

export function mountHud(container: HTMLElement, bridge: GameBridge): () => void {
  container.innerHTML = HUD_HTML;
  const el = (name: string): HTMLElement => container.querySelector<HTMLElement>(`[data-hud="${name}"]`)!;

  const render = (snapshot: SimSnapshot): void => {
    const { state, clockText, zoneLabel, aqiMeta, outdoorExposure } = snapshot;

    el('aqi').textContent = String(Math.round(state.aqi));
    el('aqi').style.color = aqiMeta.color;
    el('aqi-label').textContent = aqiMeta.label;
    el('aqi-label').style.background = aqiMeta.color;
    el('temp').textContent = `${Math.round(state.temperatureC)} °C`;
    el('place').textContent = `${zoneLabel} · ${state.areaLabel}`;
    el('exposure').hidden = !outdoorExposure;

    el('clock').textContent = clockText;
    el('money').textContent = `₹${Math.floor(state.balanceInr).toLocaleString('en-IN')}`;
    el('rent').textContent = state.rentNote;
    const hp = Math.round(state.health);
    const bar = el('health');
    bar.setAttribute('aria-valuenow', String(hp));
    const fill = bar.firstElementChild as HTMLElement;
    fill.style.width = `${hp}%`;
    fill.style.background = statColor(hp);

    el('mute').textContent = state.muted ? 'Sound off' : 'Sound on';
    el('subtitle').textContent = state.subtitle;
    el('subtitle').hidden = !state.subtitle;
    el('prompt').textContent = state.prompt;
    el('prompt').hidden = !state.prompt || state.phase !== 'exploring';
    el('alarm').hidden = state.phase !== 'alarm';
    el('sound-hint').hidden = state.audioUnlocked || state.muted;
  };

  const onClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-cmd]');
    const commands = bridge.getCommands();
    if (!target || !commands) return;

    const cmd = target.dataset.cmd;
    if (cmd === 'stop-alarm') commands.stopAlarm();
    else if (cmd === 'snooze-alarm') commands.snoozeAlarm();
    else if (cmd === 'toggle-mute') commands.toggleMute();
    else if (cmd === 'new-game' && window.confirm('Start over? Your saved progress will be deleted.')) commands.newGame();
    // Otherwise Space (interact) would press the button again.
    target.blur();
  };

  container.addEventListener('click', onClick);
  const unsubscribe = bridge.subscribe(render);

  return () => {
    container.removeEventListener('click', onClick);
    unsubscribe();
  };
}
