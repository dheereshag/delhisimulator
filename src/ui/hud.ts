import { GameBridge } from '../game/bridge.ts';
import type { SimSnapshot } from '../game/types.ts';

function statColor(value: number, invert = false): string {
  const effective = invert ? 100 - value : value;
  if (effective >= 65) return '#6db878';
  if (effective >= 38) return '#e0b94a';
  return '#d4524a';
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderStatBar(label: string, value: number, hint?: string): string {
  const rounded = Math.round(value);
  const color = statColor(rounded);
  return `
    <div class="stat-row">
      <div class="stat-head">
        <span><span class="stat-name">${label}</span>${hint ? `<span class="stat-sub">${hint}</span>` : ''}</span>
        <span class="stat-value">${rounded}%</span>
      </div>
      <div class="stat-track">
        <div class="stat-fill" style="width:${rounded}%;background:${color};"></div>
      </div>
    </div>
  `;
}

export function mountHud(container: HTMLElement, bridge: GameBridge): () => void {
  const render = (snapshot: SimSnapshot): void => {
    const focusedCmd =
      container.contains(document.activeElement)
        ? (document.activeElement as HTMLElement | null)?.dataset.cmd ?? null
        : null;
    const { state, clockText, dayPhaseText, zoneLabel, aqiMeta, outdoorExposure } = snapshot;
    const isAlarm = state.phase === 'alarm';
    const isNapping = state.phase === 'napping';

    const actionHtml = isAlarm
      ? `
        <div class="hud-card hud-card-alarm">
          <div class="hud-label">Alarm Baj Raha Hai</div>
          <div class="hud-alarm-banner">
            ${state.alarmRinging ? 'Subah ke ' + clockText + ' — phone table par vibrate ho raha hai.' : 'Snoozed... bas 10 minute aur.'}
          </div>
          <div class="hud-action-row">
            <button type="button" class="hud-btn hud-btn-primary" data-cmd="stop-alarm">Stop Alarm (E)</button>
            <button type="button" class="hud-btn hud-btn-secondary" data-cmd="snooze-alarm">Snooze +10m</button>
          </div>
          ${
            !state.audioUnlocked && !state.muted
              ? '<div class="hud-alarm-hint">Click anywhere or press any key to enable sound.</div>'
              : ''
          }
        </div>
      `
      : isNapping
        ? `
          <div class="hud-card">
            <div class="hud-label">Action</div>
            <div class="hud-btn hud-btn-quiet">Halka nap chal raha hai...</div>
          </div>
        `
        : state.nearbyPrompt
          ? `
            <div class="hud-card">
              <div class="hud-label">Aas-paas</div>
              <button type="button" class="hud-btn hud-btn-primary" style="width:100%" data-cmd="interact">${escapeHtml(state.nearbyPrompt)}</button>
            </div>
          `
          : `
            <div class="hud-card">
              <div class="hud-label">Aas-paas</div>
              <div class="hud-btn hud-btn-quiet">Kisi cheez ke paas jao (door, switch, window...)</div>
            </div>
          `;

    const logHtml = state.log
      .map(
        (entry, idx) =>
          `<li class="hud-log-item${idx > 0 ? ' is-older' : ''}"><span class="hud-log-time">${entry.timeText}</span>${escapeHtml(entry.text)}</li>`
      )
      .join('');

    container.innerHTML = `
      <header class="hud-header">
        <div class="hud-title-group">
          <div class="hud-name-row">
            <h1 class="hud-name">${escapeHtml(state.characterName)}</h1>
            <span class="hud-zone-badge">${escapeHtml(zoneLabel)}</span>
          </div>
          <p class="hud-subtitle">${escapeHtml(state.roomLabel)} · ${escapeHtml(state.areaLabel)}</p>
        </div>
        <button
          type="button"
          class="hud-mute-btn"
          data-cmd="toggle-mute"
          data-muted="${state.muted}"
          aria-pressed="${state.muted}"
        >${state.muted ? 'MUTED' : 'SFX ON'}</button>
      </header>

      <section class="hud-top-grid">
        <div class="hud-card">
          <div class="hud-label">Day ${state.day} · ${dayPhaseText}</div>
          <div class="hud-clock">${clockText}</div>
          <div class="hud-meta">${state.snoozeCount > 0 ? `Snoozed ×${state.snoozeCount}` : '1s = 1 game min'}</div>
        </div>
        <div class="hud-card">
          <div class="hud-label">Balance</div>
          <div class="hud-balance">₹${Math.floor(state.balanceInr)}</div>
          <div class="hud-rent-note">${escapeHtml(state.rentNote)}</div>
        </div>
      </section>

      <section class="hud-card">
        <div class="hud-label">Vitals</div>
        <div class="hud-stats-list">
          ${renderStatBar('Health', state.health)}
          ${renderStatBar('Energy', state.energy, 'fatigue')}
          ${renderStatBar('Hunger', state.hunger, 'fullness')}
          ${renderStatBar('Mood', state.mood, 'stress')}
        </div>
      </section>

      <section class="hud-card">
        <div class="hud-label">Delhi Mausam & AQI</div>
        <div class="env-row">
          <div class="env-aqi">
            <span class="env-aqi-num" style="color:${aqiMeta.color}">${Math.round(state.aqi)}</span>
            <span class="env-pill" style="background:${aqiMeta.color}">${aqiMeta.label}</span>
          </div>
          <div class="env-temp">${Math.round(state.temperatureC)}°C</div>
        </div>
        <div class="env-note">
          <span>${outdoorExposure ? 'Dhundhli dhoop & smog' : state.zone === 'corridor' ? 'Band corridor hava' : state.devices.fanOn ? 'Pankha chalu hai' : 'Band kamra, garmi'}</span>
          ${outdoorExposure ? '<span class="env-exposure">+AQI Exposure</span>' : ''}
        </div>
      </section>

      <section class="hud-card">
        <div class="hud-label">Kamra & Gate</div>
        <div class="chips-grid">
          <div class="device-chip" data-on="${state.devices.fanOn}"><span>Fan</span><strong>${state.devices.fanOn ? 'ON' : 'OFF'}</strong></div>
          <div class="device-chip" data-on="${state.devices.lightOn}"><span>Light</span><strong>${state.devices.lightOn ? 'ON' : 'OFF'}</strong></div>
          <div class="device-chip" data-on="${state.devices.roomDoorOpen}"><span>Door</span><strong>${state.devices.roomDoorOpen ? 'OPEN' : 'SHUT'}</strong></div>
          <div class="device-chip" data-on="${state.devices.mainGateOpen}"><span>Gate</span><strong>${state.devices.mainGateOpen ? 'OPEN' : 'SHUT'}</strong></div>
        </div>
      </section>

      ${actionHtml}

      <section class="hud-card hud-log-card">
        <div class="hud-label">Dimag mein</div>
        <ul class="hud-log-list">${logHtml}</ul>
      </section>

      <footer class="hud-controls">
        WASD / Arrows: Move · E / Space: Interact<br />
        Room se corridor aur Delhi gully tak jao
      </footer>
    `;

    if (focusedCmd) {
      const nextBtn = container.querySelector<HTMLElement>(`[data-cmd="${focusedCmd}"]`);
      nextBtn?.focus();
    }
  };

  const onClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement | null)?.closest('[data-cmd]') as HTMLElement | null;
    if (!target) return;
    const cmd = target.dataset.cmd;
    const commands = bridge.getCommands();
    if (!commands) return;

    if (cmd === 'stop-alarm') commands.stopAlarm();
    else if (cmd === 'snooze-alarm') commands.snoozeAlarm();
    else if (cmd === 'interact') commands.interact();
    else if (cmd === 'toggle-mute') commands.toggleMute();
  };

  container.addEventListener('click', onClick);
  const unsubscribe = bridge.subscribe(render);

  return () => {
    container.removeEventListener('click', onClick);
    unsubscribe();
  };
}
