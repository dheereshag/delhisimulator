import { drawLockup } from '../game/art/lockup.ts';
import { damageList } from '../game/incidents.ts';
import { GameBridge } from '../game/bridge.ts';
import { icons, type IconId } from '../game/art/icons.ts';
import { Pix } from '../game/art/pix.ts';
import { healthLimit, formatClock, isSunday, qualifiesToday, unpaidBill } from '../game/simulation.ts';
import { gameOver, loanOffers, netSalary, TERM } from '../game/finance.ts';
import { JOB, MONTH, RENT, SCOOTER } from '../game/config.ts';
import type { Anchors, Menu, Mood, SimSnapshot } from '../game/types.ts';

function statColor(value: number): string {
  if (value >= 65) return '#6db878';
  if (value >= 38) return '#e0b94a';
  return '#d4524a';
}

const MOODS: Record<Mood, string> = { happy: '😊 Happy', okay: '🙂 Okay', annoyed: '😤 Annoyed' };

/** Draws an option's icon as a picture the page can show. */
function iconUrl(id: IconId): string {
  const pix = new Pix(16, 16);
  icons[id](pix);
  pix.outline();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, 16, 16), 0, 0);
  return canvas.toDataURL();
}

const BAR = 'h-1.5 w-20 border border-black bg-black/60';
const BUTTON = 'cursor-pointer rounded-lg border-2 border-ink px-3 py-1.5 hover:bg-amber focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const KEY = 'rounded border border-ink/40 bg-white px-1.5 py-0.5';

const HUD_HTML = `
  <div class="absolute inset-0 bg-[#171820]" data-hud="jail" hidden>
    <canvas class="absolute left-1/2 top-[38%] max-h-[43vh] w-[min(80vw,76vh)] -translate-1/2 [image-rendering:pixelated]" data-hud="cell" aria-label="Aman in police lockup"></canvas>
  </div>
  <section class="hud-panel left-2" data-hud="air" aria-label="Air quality">
    <div class="hud-header">AQI <span data-hud="aqi"></span></div>
    <div class="hud-info">
      <div data-hud="aqi-label"></div>
      <div data-hud="place"></div>
      <div class="text-[#ff9b6a]" data-hud="exposure">Smog is hurting you</div>
    </div>
  </section>

  <section class="hud-panel right-2" data-hud="status" aria-label="Character status">
    <div class="flex items-center justify-end">
      <div class="hud-header" data-hud="time">
        <span class="text-amber" data-hud="weekday"></span>
        <span data-hud="clock"></span>
      </div>
      <button class="cursor-pointer px-2 py-2 text-[11px] hover:text-amber" data-cmd="visibility" aria-pressed="true">Hide HUD</button>
      <button type="button" class="pointer-events-auto cursor-pointer border-l border-white/20 px-2 hover:text-amber focus-visible:text-amber" data-cmd="settings" aria-label="Settings">
        <svg viewBox="0 0 24 24" class="size-5 drop-shadow-[0_1px_1px_#000]" fill="currentColor" stroke="#000" stroke-width="1" fill-rule="evenodd"><path d="M10 2h4l.6 2.7 1.9.8 2.4-1.5 2.8 2.8-1.5 2.4.8 1.9 2.7.6v4l-2.7.6-.8 1.9 1.5 2.4-2.8 2.8-2.4-1.5-1.9.8L14 23h-4l-.6-2.7-1.9-.8-2.4 1.5-2.8-2.8 1.5-2.4-.8-1.9L.3 14V10l2.700-.6.8-1.900L2.300 5.100 5.100 2.300l2.400 1.500 1.900-.8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /></svg>
      </button>
    </div>
    <div data-hud="details" class="hud-info flex flex-col items-end gap-1">
      <div class="font-hud text-xl leading-none font-normal" data-hud="money"></div>
      <div class="text-[10px]" data-hud="rent"></div>
      <div class="flex items-center gap-1.5 text-[10px]">
        <span data-hud="hp"></span> <div class="${BAR}" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="100" data-hud="health"><div class="h-full"></div></div>
      </div>
      <div class="flex items-center gap-1.5 text-[10px]" data-hud="petrol">
        <span data-hud="petrol-text"></span> <div class="${BAR}"><div class="h-full" data-hud="petrol-fill"></div></div>
      </div>
      <div class="text-[10px] text-amber" data-hud="horn">H · Horn</div>
      <div class="text-[10px]" data-hud="pantry"></div>
      <div class="whitespace-pre-line text-[11px] text-[#ffbf83]" data-hud="damage"></div>
      <div class="text-[10px]" data-hud="mood"></div>
    </div>
  </section>

  <div class="absolute top-0 left-0 rounded-full bg-black/70 px-2.5 py-1 text-[11px] whitespace-nowrap" data-hud="prompt"></div>

  <section class="absolute top-0 left-0" data-hud="popup" aria-live="polite">
    <div class="relative max-w-72 rounded-2xl border-[3px] border-ink bg-paper px-3.5 py-2.5 text-[13px] leading-snug text-ink shadow-[0_3px_0_#0005]" data-hud="bubble">
      <span class="absolute -top-3 left-3 rounded-full border-2 border-ink bg-amber px-2 text-[10px]" data-hud="speaker"></span>
      <div data-hud="alarm" class="mb-2 flex items-center gap-3 rounded-lg bg-[#262434] px-3 py-2 text-amber" hidden>
        <div class="dial"><i data-hud="hour"></i><i data-hud="minute"></i></div>
        <time class="font-mono text-xl tabular-nums" data-hud="digits"></time>
      </div>
      <div data-hud="speech"></div>
      <div class="mt-2 grid gap-0.5" data-hud="options"></div>
      <i class="absolute size-3 rotate-45 border-ink bg-paper" data-hud="tail"></i>
    </div>
  </section>

  <section class="pointer-events-auto absolute inset-0 z-10 grid place-items-center bg-[#171723]/95" data-hud="over" hidden>
    <div class="grid gap-4 text-center">
      <h2 class="font-hud text-4xl text-amber">Game over</h2>
      <p data-hud="loss"></p>
      <button class="${BUTTON} bg-amber text-ink" data-cmd="restart">Start a new game</button>
    </div>
  </section>

  <dialog class="pointer-events-auto m-auto w-[min(94vw,460px)] max-h-[94dvh] overflow-y-auto rounded-2xl border-[3px] border-ink bg-paper p-5 text-[13px] text-ink backdrop:bg-black/50" data-hud="settings" aria-label="Settings">
    <div class="grid gap-3">
      <h2 class="text-lg">Settings</h2>
      <section aria-label="Stats" class="rounded-xl bg-[#272431] p-4 text-paper">
        <h3 class="mb-2 flex justify-between text-amber">Stats <span data-hud="date"></span></h3>
        <dl data-hud="stats" class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs"></dl>
        <div class="mt-3 border-t border-white/20 pt-2 text-xs leading-relaxed">
          <div class="text-amber" data-hud="shift"></div>
          <div data-hud="pay"></div>
          <div data-hud="review"></div>
          <div class="text-white/70" data-hud="rules"></div>
        </div>
      </section>
      <details class="rounded-xl border border-ink/30 p-3">
        <summary class="cursor-pointer">Salary slips &amp; personal loans</summary>
        <p class="mt-2 text-xs" data-hud="salary"></p>
        <p class="my-2 text-xs" data-hud="loans"></p>
        <div class="grid gap-2 text-xs" data-hud="offers"></div>
      </details>
      <button type="button" class="${BUTTON}" data-cmd="mute" data-hud="mute"></button>
      <button type="button" class="${BUTTON}" data-cmd="new-game" data-hud="new-game"></button>
      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-[11px]">
        <dt><kbd class="${KEY}">WASD</kbd></dt><dd>Walk or ride (or arrow keys)</dd>
        <dt><kbd class="${KEY}">E</kbd></dt><dd>Use, choose, get off the scooter (or Space)</dd>
        <dt><kbd class="${KEY}">H</kbd></dt><dd>Scooter horn · Some pedestrians ignore it</dd>
        <dt><kbd class="${KEY}">Esc</kbd></dt><dd>Never mind</dd>
      </dl>
      <button type="button" class="${BUTTON} bg-amber" data-cmd="close-settings">Back to the game</button>
    </div>
  </dialog>
`;

class Hud {
  private state!: SimSnapshot['state'];
  private shown: Menu | string | null = null;
  private sureAboutNewGame = false;
  private readonly settings: HTMLDialogElement;
  private readonly container: HTMLElement;
  private readonly bridge: GameBridge;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.container = container;
    this.bridge = bridge;
    container.innerHTML = HUD_HTML;
    container.hidden = true;
    this.settings = this.el('settings') as HTMLDialogElement;
  }

  private el(name: string): HTMLElement {
    return this.container.querySelector<HTMLElement>(`[data-hud="${name}"]`)!;
  }

  private renderOptions = (menu: Menu | null): void => {
    this.el('options').hidden = !menu;
    this.el('options').replaceChildren(
      ...(menu?.options ?? []).map(({ id, label, disabled, icon }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className =
          "pointer-events-auto flex cursor-pointer items-center gap-2 rounded-lg py-0.5 pr-2.5 pl-1.5 text-left hover:bg-amber/30 disabled:cursor-default disabled:opacity-45 data-[on=true]:bg-amber/60";
        button.dataset.option = id;
        button.disabled = disabled ?? false;
        if (icon) {
          const image = document.createElement('img');
          image.src = iconUrl(icon);
          image.alt = '';
          image.className = 'size-6 shrink-0 [image-rendering:pixelated]';
          button.append(image);
        }
        button.append(label);
        return button;
      })
    );
  };

  private renderSettings = (muted: boolean): void => {
    this.el('mute').textContent = `Sound: ${muted ? 'off' : 'on'}`;
    this.el('new-game').textContent = this.sureAboutNewGame ? 'Delete my progress and start over' : 'New game';
  };

  private renderBank(selected?: string): void {
    const { loan, salarySlips, day, monthPay, lastCredit, balanceInr } = this.state;
    const month = Math.ceil(day / MONTH);
    const slips = [1, 2, 3].map((offset, i) =>
      month <= offset ? '—' : `M${month - offset} · ${salarySlips[i] ? '₹' + salarySlips[i] : 'No slip'}`);
    const credit = lastCredit ? `Last credit ₹${lastCredit.amount} on day ${lastCredit.day} at ${formatClock(lastCredit.minute)}.` : '';
    this.el('salary').textContent = `Payday at midnight after day ${month * MONTH}. ${credit} Month ${month} · ₹${monthPay} gross · ₹${netSalary(this.state)} expected. Previous 30-day months · ${slips.join(' / ')}`;
    const offers = this.el('offers');
    offers.replaceChildren();
    if (loan) {
      this.el('loans').textContent = `${loan.bank} · ₹${loan.principal} at ${loan.rate}% p.a. · ${loan.remaining} × ₹${loan.emi} left. Next debit on day ${loan.dueDay}.`;
      return;
    }
    this.el('loans').textContent = balanceInr > RENT.amountInr ? `Loans open at ₹${RENT.amountInr} cash or less.`
      : 'Banks check three slips. Missing months count as ₹0. Minimum average ₹1,000. Instalments auto-debit every 30 days. A negative balance ends your run.';
    for (const { bank, principal, rate, emi } of loanOffers(this.state)) {
      const button = document.createElement('button');
      button.className = BUTTON;
      button.dataset.cmd = bank === selected ? 'borrow' : 'quote';
      button.dataset.bank = bank;
      button.textContent = bank === selected ? `Confirm ₹${principal} from ${bank} · Repay ₹${emi * TERM} total`
        : `${bank} · ₹${principal} at ${rate}% p.a. · ${TERM} × ₹${emi}`;
      offers.append(button);
    }
  }

  private renderStats(): void {
    const state = this.state;
    this.el('date').textContent = `Day ${state.day} · ${this.el('weekday').textContent} · ${formatClock(state.minuteOfDay)}`;
    const rows = [
      ['Health', `${this.el('hp').textContent} · ${MOODS[state.mood]}`],
      ['Cash', this.el('money').textContent],
      ['Month-end salary', `₹${netSalary(state)} after deductions`],
      ['Home', this.el('rent').textContent],
      ['Electricity', `₹${unpaidBill(state)} unpaid`],
      ['Kitchen', `${state.groceries} meal${state.groceries === 1 ? '' : 's'} · Gas ${state.gasPercent}%`],
      ['Scooter', this.el('petrol-text').textContent],
      ['Injuries & repairs', damageList(state).join(' · ') || 'None'],
    ];
    this.el('stats').replaceChildren(...rows.flatMap(([label, value]) => {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      detail.className = 'text-right text-[#b3e6d8]';
      return [term, detail];
    }));
    this.renderAttendance(state);
    this.renderBank();
  }

  private renderAttendance = (state: SimSnapshot['state']): void => {
    const { arrivedAt, workedToday, outsideMinutes, day, goodDays, lastBonus } = state;
    this.el('shift').textContent = isSunday(day) ? 'Sunday · Office closed'
      : `Attendance · In ${arrivedAt === null ? '—' : formatClock(arrivedAt)} · ${workedToday} min worked`;
    const bonus = state.meetingDay === day ? state.meetingBonus : 0;
    const gross = workedToday * JOB.wageInrPerMin + bonus;
    this.el('pay').textContent = `${outsideMinutes} min missed · Today’s gross ₹${gross} · Pending salary deduction ₹${state.pendingDeductionInr}`;
    this.el('review').textContent = `Review day ${(day - 1) % JOB.reviewDays + 1}/${JOB.reviewDays} · ${goodDays + Number(qualifiesToday(state))} qualifying · ${JOB.requiredDays} earn ₹${JOB.bonusInr}${lastBonus === null ? '' : ` · Last ₹${lastBonus}`}`;
    this.el('rules').textContent = 'Mon–Sat · Clock in by 9:30 AM · Work 8h · No exits';
  };

  private renderHealth(state: SimSnapshot['state']): void {
    const hp = Math.round(state.health);
    const limit = healthLimit(state);
    this.el('hp').textContent = `HP ${hp}/${limit}`;
    this.el('health').setAttribute('aria-valuemax', String(limit));
    this.el('health').setAttribute('aria-valuenow', String(hp));
    const fill = this.el('health').firstElementChild as HTMLElement;
    fill.style.width = `${100 * hp / limit}%`;
    fill.style.background = statColor(hp);
  }

  private renderConsequences(state: SimSnapshot['state']): void {
    const jail = state.incident?.stage === 'jail';
    this.el('jail').hidden = !jail;
    this.el('tail').hidden = jail;
    this.el('damage').textContent = damageList(state).join('\n');
    if (!jail) return;
    this.el('place').textContent = 'Uttam Nagar police lockup';
    this.el('exposure').hidden = true;
    drawLockup(this.el('cell') as HTMLCanvasElement, state.outfit, state.incident!.days);
  }

  private renderPopup(state: SimSnapshot['state']): void {
    this.el('prompt').textContent = state.prompt?.replace(/^\[E\] /, 'E · ').replace(/^\[E\]$/, 'E') ?? '';
    this.el('prompt').hidden = !state.prompt || !['exploring', 'working'].includes(state.phase) || state.menu !== null;

    const alarm = state.phase === 'alarm';
    this.el('alarm').hidden = !alarm;
    if (alarm) {
      this.el('digits').textContent = formatClock(state.minuteOfDay);
      this.el('hour').style.transform = `rotate(${state.minuteOfDay / 2}deg)`;
      this.el('minute').style.transform = `rotate(${state.minuteOfDay * 6}deg)`;
    }
    const content = state.menu ?? state.speech;
    this.el('popup').hidden = !content;
    if (content && content !== this.shown) {
      this.el('speech').textContent = state.menu?.title ?? state.speech;
      this.el('speaker').textContent = state.speaker;
      this.el('speaker').hidden = !state.speaker;
      this.renderOptions(state.menu);
      this.el('bubble').animate([{ transform: 'scale(0.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], 180);
    }
    this.shown = content;
    [...this.el('options').children].forEach((option, i) => ((option as HTMLElement).dataset.on = String(i === state.menuIndex)));
  }

  private renderEnvironment({ clockText, zoneLabel, aqiMeta, aqi, temperatureC }: SimSnapshot): void {
    this.el('aqi').textContent = String(aqi);
    this.el('aqi').style.color = this.el('aqi-label').style.color = aqiMeta.color;
    this.el('aqi-label').textContent = aqiMeta.label;
    this.el('place').textContent = `${temperatureC} °C · ${zoneLabel}`;
    this.el('exposure').hidden = aqi <= 200;

    this.el('clock').textContent = clockText;
  }

  private render = (snapshot: SimSnapshot): void => {
    const { state, rentNote } = snapshot;
    this.container.hidden = false;
    this.state = state;
    if (gameOver(state)) {
      for (const name of ['air', 'status', 'popup', 'prompt', 'jail']) this.el(name).hidden = true;
      this.el('over').hidden = false;
      this.el('loss').textContent = `Day ${state.day} · Your balance fell below zero (−₹${Math.abs(state.balanceInr).toFixed(2)}).`;
      return;
    }
    this.renderEnvironment(snapshot);
    this.el('money').textContent = `${state.balanceInr < 0 ? '-' : ''}₹${Math.floor(Math.abs(state.balanceInr)).toLocaleString('en-IN')}`;
    this.el('money').style.color = state.balanceInr < 0 ? '#ff7a6e' : '#96e08b';
    this.el('rent').textContent = rentNote;
    this.el('mood').textContent = MOODS[state.mood];
    this.renderHealth(state);
    this.el('pantry').textContent = `Pantry · ${state.groceries} meal${state.groceries === 1 ? '' : 's'} · Gas ${state.gasPercent}%`;
    this.el('weekday').textContent = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][state.day % 7];
    this.el('horn').hidden = !state.riding;
    this.el('petrol-text').textContent = `${state.xpShare ? 'XP95 ' + Math.round(state.xpShare * 100) + '% · ' : ''}${state.wear >= 75 ? 'Service due' : `Wear ${Math.round(state.wear)}%`} · ${state.petrolL.toFixed(2)} L`;
    this.el('petrol-fill').style.width = `${(state.petrolL / SCOOTER.tankL) * 100}%`;
    this.el('petrol-fill').style.background = statColor((state.petrolL / SCOOTER.tankL) * 200);
    this.renderSettings(state.muted);

    this.renderConsequences(state);
    this.renderPopup(state);
  };

  /** Hangs speech over the speaker's head and choices beside them, or under the feet when neither has room. */
  private place = ({ x, headY, feetY, promptX, promptY, beside, side, reach }: Anchors): void => {
    this.el('prompt').style.transform = `translate(${promptX}px, ${promptY + 8}px) translateX(-50%)`;
    const popup = this.el('popup');
    if (popup.hidden) return;
    if (!this.el('jail').hidden) {
      popup.style.transform = 'translate(calc(50vw - 50%), calc(97vh - 100%))';
      return;
    }
    const maxWidth = this.el('alarm').hidden ? '' : `min(18rem, ${Math.max(150, this.container.clientWidth - x - reach - 22)}px)`;
    const bubble = this.el('bubble');
    if (bubble.style.maxWidth !== maxWidth) bubble.style.maxWidth = maxWidth;
    const { offsetWidth: w, offsetHeight: h } = popup;
    const { clientWidth, clientHeight } = this.container;
    const besideAt = (s: number): number => (s > 0 ? x + reach + 12 : x - reach - 12 - w);
    const first = x < clientWidth / 2 ? 1 : -1;
    const fits = beside ? (side ? [side] : [first, -first]).find((s) => besideAt(s) >= 8 && besideAt(s) + w <= clientWidth - 8) : undefined;
    const left = fits ? besideAt(fits) : Math.max(8, Math.min(clientWidth - w - 8, x - w / 2));
    const ceiling = this.popupCeiling(left, w);
    const tail = this.el('tail');
    if (fits) {
      const top = Math.max(ceiling, Math.min(clientHeight - h - 8, headY));
      popup.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      const tailY = Math.max(14, Math.min(h - 26, headY - top + 8));
      Object.assign(tail.style, {
        left: fits > 0 ? '-8px' : 'auto', right: fits > 0 ? 'auto' : '-8px', top: `${tailY}px`, bottom: 'auto',
        borderWidth: fits > 0 ? '0 0 3px 3px' : '3px 3px 0 0',
      });
      this.el('bubble').style.transformOrigin = `${fits > 0 ? 'left' : 'right'} ${tailY}px`;
      return;
    }
    this.placeVertical({ x, headY, feetY, beside, left, ceiling, w, h });
  };

  private popupCeiling(left: number, width: number): number {
    const air = this.el('air');
    const status = this.el('status');
    return 8 + Math.max(left < air.offsetWidth + 8 ? air.offsetHeight : 0, left + width > status.offsetLeft ? status.offsetHeight : 0);
  }

  private placeVertical({ x, headY, feetY, beside, left, ceiling, w, h }: Pick<Anchors, 'x' | 'headY' | 'feetY' | 'beside'> & {
    left: number; ceiling: number; w: number; h: number;
  }): void {
    const { clientHeight } = this.container;
    const popup = this.el('popup');
    const tail = this.el('tail');
    const roomAbove = headY - h - 12 >= ceiling;
    const roomBelow = feetY + 14 + h <= clientHeight - 8;
    const below = roomAbove ? beside && roomBelow : true;
    const top = below ? Math.min(feetY + 14, clientHeight - h - 8) : headY - h - 12;
    popup.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    const tailX = Math.max(16, Math.min(w - 28, x - left - 6));
    tail.style.right = 'auto';
    tail.style.left = `${tailX - 3}px`;
    tail.style.top = below ? '-8px' : 'auto';
    tail.style.bottom = below ? 'auto' : '-8px';
    tail.style.borderWidth = below ? '3px 0 0 3px' : '0 3px 3px 0';
    this.el('bubble').style.transformOrigin = `${tailX}px ${below ? 'top' : 'bottom'}`;
  }

  private onClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-cmd], [data-option]');
    const commands = this.bridge.getCommands();
    if (!target || !commands) return;

    const cmd = target.dataset.cmd;
    if (target.dataset.option) commands.chooseOption(target.dataset.option);
    else if (cmd === 'restart') return commands.newGame();
    else if (cmd === 'visibility') {
      const hide = !this.el('air').hidden;
      for (const name of ['air', 'time', 'details']) this.el(name).hidden = hide;
      target.textContent = hide ? 'Show HUD' : 'Hide HUD';
      target.setAttribute('aria-pressed', String(!hide));
    } else if (cmd === 'quote') this.renderBank(target.dataset.bank);
    else if (cmd === 'borrow' && event.detail < 2) {
      commands.borrow(target.dataset.bank!);
      this.renderStats();
    } else if (cmd === 'settings') {
      this.renderStats();
      commands.setPaused(true);
      this.settings.showModal();
    } else if (cmd === 'close-settings') this.settings.close();
    else if (cmd === 'mute') commands.toggleMute();
    else if (cmd === 'new-game' && event.detail < 2) {
      // A double click must not count as the confirmation.
      if (this.sureAboutNewGame) return commands.newGame();
      this.sureAboutNewGame = true;
      this.el('new-game').textContent = 'Delete my progress and start over';
    }
    // Otherwise Space (interact) would press the button again.
    if (!this.settings.open && event.detail) target.blur();
  };

  private onSettingsClose = (): void => {
    this.sureAboutNewGame = false;
    this.el('new-game').textContent = 'New game';
    (document.activeElement as HTMLElement | null)?.blur(); // or Space would open the settings again
    this.bridge.getCommands()?.setPaused(false);
  };

  // Keys meant for the settings window or a focused button must not also reach the game.
  private onKeyDown = (event: KeyboardEvent): void => {
    if (this.settings.open && event.repeat && event.key === 'Enter') event.preventDefault();
    if (this.settings.open || (event.code === 'Space' && event.target instanceof HTMLButtonElement)) event.stopPropagation();
  };

  mount(): () => void {
    const { container, settings, bridge, onClick, onKeyDown, onSettingsClose, place, render } = this;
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
}

export function mountHud(container: HTMLElement, bridge: GameBridge): () => void {
  return new Hud(container, bridge).mount();
}
