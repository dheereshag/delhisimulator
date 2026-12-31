import { drawLockup } from '../game/art/lockup.ts';
import { careerSummary, careerPayMultiplier } from '../game/career.ts';
import { companyFor, employed } from '../game/companies.ts';
import { hygieneSummary } from '../game/hygiene.ts';
import { onCityMap } from '../game/art/gali/plan.ts';
import { countryName, inCountry, onCountrySheet } from './countryMap.ts';
import { drawStreetMap, plan } from './streetMap.ts';
import { AMBULANCE, canCallAmbulance, damageList } from '../game/incidents.ts';
import { GameBridge } from '../game/bridge.ts';
import { optionIcon } from '../game/art/icons.ts';
import { figureOf } from '../game/life/body.ts';
import { inCar, silent, tankOf } from '../game/life/garage.ts';
import { rangeLeft } from '../game/life/garage/roadside.ts';
import { moodOf } from '../game/life/needs.ts';
import { STAGES, stageAt } from '../game/places.ts';
import { iconUrl, inOneLine, resumeIfClear, rupees } from './dom.ts';
import { Feed } from './feed.ts';
import { Desk } from './office/pc.ts';
import { callHim, named } from './name.ts';
import { Phone } from './phone.ts';
import { guardWindows } from './press.ts';
import { BargainTable } from './bargain.ts';
import { PriceSheet } from './pricesheet.ts';
import { RouteMap } from './routeMap.ts';
import { healthLimit, formatClock, isSunday, moodPay, qualifiesToday, unpaidBill } from '../game/simulation.ts';
import { cameraRow, stepView } from './view.ts';
import { gameOver, netSalary } from '../game/finance.ts';
import { JOB, WORLD_HEIGHT, WORLD_WIDTH } from '../game/config.ts';
import type { Anchors, Menu, Mood, SimSnapshot, SimState, StreetMap } from '../game/types.ts';

/** Litres, or what is left of the battery and how far that goes. */
function fuelText(state: SimState): string {
  return silent(state) ? `${Math.round(state.petrolL / tankOf(state) * 100)}%, ${rangeLeft(state)} km` : `${state.petrolL.toFixed(2)} L`;
}

/** What it is, and after the first dot, quieter, what it costs and gives. */
function optionLabel(label: string): HTMLElement {
  const [name, ...rest] = label.split(' · ');
  return inOneLine(name, rest.join(' · '));
}

function statColor(value: number): string {
  if (value >= 65) return '#6db878';
  if (value >= 38) return '#e0b94a';
  return '#d4524a';
}

const MOODS: Record<Mood, string> = { happy: '😊 Happy', okay: '🙂 Okay', annoyed: '😤 Annoyed' };

const BAR = 'h-1 min-w-6 flex-1 bg-black/60';
const BUTTON = 'cursor-pointer rounded-lg border-2 border-ink px-2.5 py-1 hover:bg-amber focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const KEY = 'rounded border border-ink/40 bg-white px-1 text-[11px]';
/** Days before the rent is due from which it stands on the screen. Until then it is in the settings. */
const RENT_SOON = 5;
const MINI_ZOOM = 4;

const HUD_HTML = `
  <div class="absolute inset-0 bg-[#171820]" data-hud="jail" hidden>
    <canvas class="absolute left-1/2 top-[38%] max-h-[43vh] w-[min(80vw,76vh)] -translate-1/2 [image-rendering:pixelated]" data-hud="cell" aria-label="The police lockup, with you in it"></canvas>
  </div>
  <button class="mini-map" type="button" data-cmd="map" data-hud="mini" aria-label="Open street map" hidden>
    <span class="mini-viewport">
      <span data-hud="mini-road" class="map-road" style="width:${MINI_ZOOM * 100}%">${plan}</span>
      <span data-hud="destination" class="destination-dot" hidden></span>
      <span data-hud="goal-dots"></span>
      <span data-hud="player-pin" class="player-dot left-1/2 top-1/2"></span>
    </span>
    <span class="mini-label"><kbd class="text-amber">M</kbd> <span data-hud="pin-label">Uttam Nagar</span></span>
  </button>
  <button class="phone-button" type="button" data-cmd="phone" data-hud="phone" aria-label="Open phone"><kbd class="text-amber">P</kbd> <span data-hud="phone-label">Phone</span><b data-hud="phone-badge" hidden></b></button>
  <section class="hud-panel left-2" data-hud="air" aria-label="Air quality">
    <span data-hud="place"></span><span>Air <span data-hud="aqi"></span> <span data-hud="aqi-label"></span></span>
  </section>

  <section class="hud-panel right-2" data-hud="status" aria-label="Character status">
    <div class="hud-line">
      <span data-hud="time"><span class="text-amber" data-hud="weekday"></span> <span data-hud="clock"></span></span>
      <span class="font-hud text-sm leading-none font-normal" data-hud="money"></span>
      <span data-hud="mood"></span>
      <button class="ml-auto cursor-pointer text-amber hover:text-white" type="button" data-cmd="settings" aria-label="Settings">Esc</button>
      <button class="cursor-pointer hover:text-amber" type="button" data-cmd="visibility" aria-label="Show the panels" aria-pressed="true">Hide</button>
    </div>
    <div data-hud="details" class="grid gap-0.5">
      <div class="hud-line">
        <span data-hud="hp"></span> <div class="${BAR}" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="100" data-hud="health"><div class="h-full"></div></div>
        <span>Energy</span> <div class="${BAR}" role="meter" aria-label="Energy" data-hud="energy"><div class="h-full"></div></div>
        <span>Fun</span> <div class="${BAR}" role="meter" aria-label="Fun" data-hud="fun"><div class="h-full"></div></div>
      </div>
      <div class="hud-line" data-hud="petrol" hidden>
        <span data-hud="petrol-text"></span> <div class="${BAR}"><div class="h-full" data-hud="petrol-fill"></div></div>
      </div>
      <div data-hud="pantry" hidden></div>
      <div data-hud="rent"></div>
    </div>
  </section>

  <div class="absolute top-0 left-0 rounded-full bg-black/70 px-2 py-0.5 text-[11px] leading-tight whitespace-nowrap" data-hud="prompt"></div>

  <section class="absolute top-0 left-0" data-hud="popup" aria-live="polite">
    <div class="bubble" data-hud="bubble">
      <span class="absolute -top-2.5 left-2.5 rounded-full border-2 border-ink bg-amber px-1.5 text-[11px] leading-[13px] whitespace-nowrap" data-hud="speaker"></span>
      <div data-hud="alarm" class="mb-1.5 flex items-center gap-2.5 rounded-lg bg-[#262434] px-2.5 py-1.5 text-amber" hidden>
        <div class="dial"><i data-hud="hour"></i><i data-hud="minute"></i></div>
        <time class="font-mono text-lg tabular-nums" data-hud="digits"></time>
      </div>
      <div data-hud="speech"></div>
      <div class="pointer-events-auto mt-0.5 grid max-h-[55dvh] overflow-y-auto" data-hud="options"></div>
      <i class="absolute size-2.5 rotate-45 border-ink bg-paper" data-hud="tail"></i>
    </div>
  </section>

  <section class="pointer-events-auto absolute inset-0 z-10 grid place-items-center bg-[#171723]/95" data-hud="over" hidden>
    <div class="grid gap-4 text-center">
      <h2 class="font-hud text-4xl text-amber">Game over</h2>
      <p data-hud="loss"></p>
      <button class="${BUTTON} bg-amber text-ink" data-cmd="restart">Start a new game</button>
    </div>
  </section>

  <dialog class="pointer-events-auto m-auto max-h-[94dvh] w-[min(94vw,846px)] overflow-y-auto rounded-2xl border-[3px] border-ink bg-paper p-3 text-ink backdrop:bg-black/50" data-hud="map" aria-label="Street map">
    <header class="flex items-center justify-between">
      <h2 class="text-lg font-bold">Uttam Nagar</h2>
      <button class="${BUTTON} text-xs" data-cmd="close-map">Close · M</button>
    </header>
    <div class="map-layout">
      <div>
        <div class="map-road" aria-hidden="true"></div>
        <div class="mt-1 flex flex-wrap items-center gap-x-3 text-[11px]">
          <span class="text-teal-800">● You</span><span class="text-red-800">■ Scooter</span>
          <span data-map-hint>Tap a place to pin it · Straight-line distances</span>
        </div>
      </div>
      <ol class="map-directory"></ol>
    </div>
    <button class="${BUTTON} mt-2 bg-amber text-xs" data-cmd="ambulance" data-hud="ambulance">Call ambulance · ₹${AMBULANCE} · 30 min</button>
  </dialog>
  <dialog class="settings" data-hud="settings" aria-label="Settings">
    <header class="flex items-center justify-between">
      <h2 class="text-base">Settings</h2>
      <button type="button" class="${BUTTON}" data-cmd="close-settings">Back · Esc</button>
    </header>
    <section aria-label="Stats" class="rounded-xl bg-[#272431] px-3 py-2 text-paper">
      <h3 class="mb-1 flex justify-between text-amber">Stats <span data-hud="date"></span></h3>
      <dl data-hud="stats" class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-px"></dl>
      <div class="mt-1 border-t border-white/20 pt-1">
        <div class="text-amber" data-hud="shift"></div>
        <div data-hud="pay"></div>
        <div data-hud="review"></div>
        <div class="text-white/75" data-hud="rules"></div>
      </div>
    </section>
    <details class="rounded-lg border border-ink/30 px-2.5 py-1">
      <summary class="cursor-pointer">Salary slips</summary>
      <p class="mt-1" data-hud="salary"></p>
    </details>
    <div data-hud="camera"></div>
    <div class="grid grid-cols-2 gap-1.5">
      <button type="button" class="${BUTTON}" data-cmd="mute" data-hud="mute"></button>
      <button type="button" class="${BUTTON}" data-cmd="new-game" data-hud="new-game"></button>
    </div>
    <dl class="settings-keys">
      <dt><kbd class="${KEY}">WASD</kbd></dt><dd>Move or ride, also the arrows</dd>
      <dt><kbd class="${KEY}">E</kbd></dt><dd>Use, or choose what is marked</dd>
      <dt><kbd class="${KEY}">1</kbd>–<kbd class="${KEY}">9</kbd></dt><dd>Choose from a menu at once</dd>
      <dt><kbd class="${KEY}">F</kbd></dt><dd>Get on, push or park</dd>
      <dt><kbd class="${KEY}">Space</kbd></dt><dd>Brake while riding</dd>
      <dt><kbd class="${KEY}">H</kbd></dt><dd>Horn</dd>
      <dt><kbd class="${KEY}">P</kbd></dt><dd>Phone</dd>
      <dt><kbd class="${KEY}">M</kbd></dt><dd>Street map</dd>
      <dt><kbd class="${KEY}">J</kbd></dt><dd>Work: the file, leave and jobs</dd>
      <dt><kbd class="${KEY}">V</kbd></dt><dd>Camera closer or further away</dd>
    </dl>
  </dialog>
`;

class Hud {
  private state!: SimSnapshot['state'];
  private shown: Menu | string | null = null;
  private sureAboutNewGame = false;
  private readonly map: HTMLDialogElement;
  private pinned?: StreetMap['places'][number];
  private readonly elements = new Map<string, HTMLElement>();
  private miniX = NaN;
  private miniY = NaN;
  private readonly miniRoad: HTMLElement;
  private readonly destination: HTMLElement;
  private readonly settings: HTMLDialogElement;
  private readonly container: HTMLElement;
  private readonly bridge: GameBridge;
  private readonly feed: Feed;
  private readonly phone: Phone;
  private readonly desk: Desk;
  private readonly priceSheet: PriceSheet;
  private readonly bargainTable: BargainTable;
  private readonly routeMap: RouteMap;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.container = container;
    this.bridge = bridge;
    container.innerHTML = HUD_HTML;
    for (const element of container.querySelectorAll<HTMLElement>('[data-hud]')) {
      this.elements.set(element.dataset.hud!, element);
    }
    container.hidden = true;
    this.miniRoad = this.el('mini-road');
    this.destination = this.el('destination');
    this.map = this.el('map') as HTMLDialogElement;
    this.settings = this.el('settings') as HTMLDialogElement;
    this.phone = new Phone(container, bridge);
    this.desk = new Desk(container, bridge);
    this.priceSheet = new PriceSheet(container, bridge);
    this.bargainTable = new BargainTable(container, bridge);
    this.routeMap = new RouteMap(container, bridge);
    this.feed = new Feed(container, bridge, (app) => this.phone.toggle(app));
  }

  private el(name: string): HTMLElement {
    return this.elements.get(name)!;
  }

  private renderOptions = (menu: Menu | null): void => {
    this.el('options').hidden = !menu;
    this.el('options').replaceChildren(
      ...(menu?.options ?? []).map(({ id, label, disabled, icon }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className =
          "flex cursor-pointer items-center gap-1.5 rounded-md px-1 py-px text-left hover:bg-amber/30 focus-visible:-outline-offset-2 disabled:cursor-default disabled:opacity-45 data-[on=true]:bg-amber/60";
        button.dataset.option = id;
        button.disabled = disabled ?? false;
        const image = document.createElement('img');
        image.src = iconUrl(optionIcon(id, icon));
        image.alt = '';
        image.className = 'size-4 shrink-0 [image-rendering:pixelated]';
        button.append(image, optionLabel(label));
        return button;
      })
    );
  };

  private renderSettings = (muted: boolean): void => {
    this.el('mute').textContent = `Sound: ${muted ? 'off' : 'on'}`;
    this.el('new-game').textContent = this.sureAboutNewGame ? 'Delete my progress and start over' : 'New game';
  };

  private renderSalary(): void {
    const { salarySlips, day, monthPay, lastCredit } = this.state;
    const payday = day + 7 - day % 7;
    const weeks = Math.floor(day / 7);
    const slips = [1, 2, 3].map((offset, i) =>
      weeks < offset ? '—' : salarySlips[i] ? '₹' + salarySlips[i] : 'No slip');
    const credit = lastCredit ? `Last credit ₹${lastCredit.amount} on day ${lastCredit.day} at ${formatClock(lastCredit.minute)}.` : '';
    this.el('salary').textContent = `Payday every Saturday midnight, next before day ${payday}. ${credit} This week · ₹${monthPay} gross · ₹${netSalary(this.state)} expected. Last three weeks · ${slips.join(' / ')}. Loans are in the Bank app on the phone.`;
  }

  private renderStats(): void {
    const state = this.state;
    const company = companyFor(state);
    this.el('date').textContent = `Day ${state.day} · ${this.el('weekday').textContent} · ${formatClock(state.minuteOfDay)}`;
    const [career, nextStep] = careerSummary(state).split(' → ');
    const rows = [
      ['Health', `${Math.round(state.health)} of ${healthLimit(state)} · ${MOODS[moodOf(state)]}`],
      ['Career', career],
      ...nextStep ? [['Next step', nextStep]] : [],
      ['Workplace', `${company.name} · ${company.duty}`],
      ['Culture', company.culture],
      ['Hygiene', hygieneSummary(state)],
      ['Traffic fines', state.cameraFines + ' paid' + (state.challanDay === state.day ? ' · Covered today' : '')],
      ['Cash', this.el('money').textContent],
      ['Saturday’s salary', `₹${netSalary(state)} after deductions`],
      ['Home', this.el('rent').textContent],
      ['Electricity', `₹${unpaidBill(state)} unpaid`],
      ['Injuries & repairs', damageList(state).join(' · ') || 'None'],
    ];
    this.el('stats').replaceChildren(...rows.flatMap(([label, value]) => {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      detail.className = 'truncate text-right text-[#b3e6d8]';
      detail.title = detail.textContent ?? '';
      return [term, detail];
    }));
    this.renderAttendance(state);
    this.renderSalary();
  }

  private renderAttendance = (state: SimSnapshot['state']): void => {
    const { arrivedAt, workedToday, outsideMinutes, day, goodDays, lastBonus } = state;
    if (!employed(state)) return this.renderJobless();
    const { startMinute, endMinute, lateMinute, targetMinutes } = companyFor(state);
    this.el('shift').textContent = isSunday(day) ? 'Sunday · Office closed'
      : `Attendance · In ${arrivedAt === null ? '—' : formatClock(arrivedAt)} · ${workedToday} min worked`;
    const bonus = state.meetingDay === day ? state.meetingBonus : 0;
    const gross = workedToday * JOB.wageInrPerMin * careerPayMultiplier(state) * moodPay(state) + bonus + state.ticketBonus;
    this.el('pay').textContent = `${outsideMinutes} min missed · Today’s gross ₹${Math.round(gross)} · Pending salary deduction ₹${Math.round(state.pendingDeductionInr)}`;
    this.el('review').textContent = `This week · ${goodDays + Number(qualifiesToday(state))} qualifying · ${JOB.requiredDays} earn ₹${JOB.bonusInr}${lastBonus === null ? '' : ` · Last ₹${lastBonus}`}`;
    this.el('rules').textContent = `Mon–Sat ${formatClock(startMinute)}–${formatClock(endMinute)} · Clock in by ${formatClock(lateMinute)} · Work ${targetMinutes / 60} hours`;
  };

  private renderJobless(): void {
    this.el('shift').textContent = 'Between jobs';
    this.el('pay').textContent = 'Nothing coming in from an office';
    this.el('review').textContent = 'The Work app on the phone has this week’s openings';
    this.el('rules').textContent = '';
  }

  private renderHealth(state: SimSnapshot['state']): void {
    const hp = Math.round(state.health);
    const limit = healthLimit(state);
    this.el('hp').textContent = `HP ${hp}`;
    this.el('health').setAttribute('aria-valuemax', String(limit));
    this.el('health').setAttribute('aria-valuenow', String(hp));
    const fill = this.el('health').firstElementChild as HTMLElement;
    fill.style.width = `${100 * hp / limit}%`;
    fill.style.background = statColor(hp);
  }

  private renderNeeds(state: SimSnapshot['state']): void {
    for (const need of ['energy', 'fun'] as const) {
      const value = state.life.needs[need];
      const fill = this.el(need).firstElementChild as HTMLElement;
      this.el(need).setAttribute('aria-valuenow', String(Math.round(value)));
      fill.style.width = `${value}%`;
      fill.style.background = statColor(value);
    }
    const badge = this.el('phone-badge');
    const count = this.phone.badges({ state } as SimSnapshot);
    const news = !count && this.phone.news({ state } as SimSnapshot);
    badge.hidden = !count && !news;
    badge.classList.toggle('news-dot', news);
    badge.textContent = count ? String(count) : '';
    this.el('phone').hidden = this.el('mini').hidden;
    this.renderPhone();
  }

  private renderConsequences(state: SimSnapshot['state']): void {
    const jail = state.incident?.stage === 'jail';
    this.el('jail').hidden = !jail;
    this.el('tail').hidden = jail;
    if (!jail) return;
    this.el('place').textContent = 'Uttam Nagar police lockup';
    drawLockup(this.el('cell') as HTMLCanvasElement, figureOf(state), state.incident!, state.minuteOfDay);
  }

  private renderPopup(state: SimSnapshot['state']): void {
    this.el('prompt').textContent = state.prompt?.replace(/^\[(E.*?)\] /, '$1 · ').replace(/^\[E\]$/, 'E') ?? '';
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
    // A menu learns who asks it a moment after it opens.
    this.el('speaker').textContent = state.speaker;
    this.el('speaker').hidden = !state.speaker;
    if (content && content !== this.shown) {
      this.write(named(state.menu?.title ?? state.speech ?? ''), state.menu);
      this.el('bubble').animate([{ transform: 'scale(0.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], 180);
    }
    this.shown = content;
    if (state.menu) this.highlightOption(state.menuIndex);
  }

  /** A menu is as wide as its longest line, so that each option keeps to one. What is asked wraps to that. */
  private write(words: string, menu: Menu | null): void {
    const bubble = this.el('bubble');
    bubble.classList.toggle('is-menu', !!menu);
    bubble.style.minWidth = menu ? `min(${words.length + 3}ch, 17rem)` : '';
    this.el('speech').textContent = words;
    this.renderOptions(menu);
  }

  private highlightOption(index: number): void {
    const options = this.el('options');
    const selected = options.children[index] as HTMLElement | undefined;
    if (!selected || selected.dataset.on === 'true') return;
    options.querySelector('[data-on="true"]')?.removeAttribute('data-on');
    selected.dataset.on = 'true';
    if (options.contains(document.activeElement)) selected.focus({ preventScroll: true });
    if (options.scrollHeight > options.clientHeight) selected.scrollIntoView({ block: 'nearest' });
  }

  private renderEnvironment({ state, clockText, zoneLabel, aqiMeta, aqi, temperatureC }: SimSnapshot): void {
    this.el('aqi').textContent = String(aqi);
    const hurts = aqi > 200 && !(state.riding && inCar(state));
    this.el('aqi').style.color = this.el('aqi-label').style.color = hurts ? '#ff8a70' : aqiMeta.color;
    this.el('aqi-label').textContent = hurts ? 'is hurting you' : aqiMeta.label;
    this.el('place').textContent = `${temperatureC}°C · ${zoneLabel.split(',')[0]}`;

    this.el('clock').textContent = clockText;
  }

  private render = (snapshot: SimSnapshot): void => {
    const { state, rentNote } = snapshot;
    this.container.hidden = false;
    callHim(state.life.body.name);
    this.state = state;
    if (gameOver(state)) {
      for (const name of ['air', 'status', 'popup', 'prompt', 'jail', 'mini', 'phone']) this.el(name).hidden = true;
      this.feed.setHidden(true);
      this.el('over').hidden = false;
      this.el('loss').textContent = `Day ${state.day} · Your balance fell below zero (−₹${Math.abs(state.balanceInr).toFixed(2)}).`;
      return;
    }
    this.el('mini').hidden = this.el('air').hidden || state.incident !== null;
    this.renderEnvironment(snapshot);
    this.el('money').textContent = rupees(Math.trunc(state.balanceInr));
    this.el('money').style.color = state.balanceInr < 0 ? '#ff7a6e' : '#96e08b';
    this.el('rent').textContent = rentNote;
    this.el('rent').hidden = state.rentDueDay - state.day > RENT_SOON;
    // The face alone: the word is among the statistics, and it pushed the buttons out of the panel.
    const [face, ...word] = MOODS[moodOf(state)].split(' ');
    this.el('mood').textContent = face;
    this.el('mood').title = word.join(' ');
    this.renderHealth(state);
    this.renderNeeds(state);
    this.phone.update(snapshot);
    this.desk.update(snapshot);
    this.el('pantry').textContent = `Pantry · ${state.groceries} meal${state.groceries === 1 ? '' : 's'} · Gas ${state.gasPercent}%`;
    this.el('weekday').textContent = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][state.day % 7];
    this.el('petrol').hidden = !state.riding;
    this.el('petrol-text').textContent = `${state.xpShare ? 'Premium ' + Math.round(state.xpShare * 100) + '% · ' : ''}${state.wear >= 75 ? 'Service due' : `Wear ${Math.round(state.wear)}%`} · ${fuelText(state)}`;
    this.el('petrol-fill').style.width = `${(state.petrolL / tankOf(state)) * 100}%`;
    this.el('petrol-fill').style.background = statColor((state.petrolL / tankOf(state)) * 200);
    this.renderSettings(state.muted);

    this.renderConsequences(state);
    this.renderPopup(state);
  };

  /** Hangs speech over the speaker's head and choices beside them, or under the feet when neither has room. */
  private place = ({ x, headY, feetY, worldX, worldY, inKitchen, promptX, promptY, beside, side, reach }: Anchors): void => {
    this.placeMiniMap(worldX, worldY);
    const pantry = this.el('pantry');
    if (pantry.hidden === inKitchen) pantry.hidden = !inKitchen;
    const prompt = this.el('prompt');
    if (!prompt.hidden) prompt.style.transform = `translate(${promptX}px, ${promptY + 8}px) translateX(-50%)`;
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
        left: fits > 0 ? '-6px' : 'auto', right: fits > 0 ? 'auto' : '-6px', top: `${tailY}px`, bottom: 'auto',
        borderWidth: fits > 0 ? '0 0 2px 2px' : '2px 2px 0 0',
      });
      this.el('bubble').style.transformOrigin = `${fits > 0 ? 'left' : 'right'} ${tailY}px`;
      return;
    }
    this.placeVertical({ x, headY, feetY, beside, left, ceiling, w, h });
  };

  private popupCeiling(left: number, width: number): number {
    const air = this.el('air');
    const status = this.el('status');
    return 8 + Math.max(left < air.offsetWidth + 8 ? air.offsetHeight : 0, left + width > status.offsetLeft ? Math.max(status.offsetHeight, this.feed.bottom) : 0);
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
    tail.style.top = below ? '-6px' : 'auto';
    tail.style.bottom = below ? 'auto' : '-6px';
    tail.style.borderWidth = below ? '2px 0 0 2px' : '0 2px 2px 0';
    this.el('bubble').style.transformOrigin = `${tailX}px ${below ? 'top' : 'bottom'}`;
  }

  private placeMiniMap(worldX: number, worldY: number): void {
    const away = inCountry({ x: worldX, y: worldY });
    const { x, y } = away ? onCountrySheet({ x: worldX, y: worldY }) : onCityMap({ x: worldX, y: worldY });
    if (this.el('mini').hidden || (this.miniX === x && this.miniY === y && !this.feed.targets.size)) return;
    this.miniX = x;
    this.miniY = y;
    this.miniRoad.style.transform = `translate(${-100 * x / WORLD_WIDTH}%, ${-100 * y / WORLD_HEIGHT}%)`;
    const stage = stageAt(worldX, worldY);
    this.el('pin-label').textContent = this.pinned?.name ?? (away ? countryName({ x: worldX, y: worldY }) : stage ? STAGES[stage].name : 'Uttam Nagar');
    this.placeGoals(x, y);
    if (this.pinned) this.placeDot(this.destination, this.pinned, x, y);
  }

  /** Keeps distant destinations visible on the rim while preserving their direction. */
  private placeDot(dot: HTMLElement, target: { x: number; y: number }, x: number, y: number): void {
    const dx = MINI_ZOOM * (target.x - x) / WORLD_WIDTH;
    const dy = MINI_ZOOM * (target.y - y) / WORLD_HEIGHT;
    const scale = 100 / Math.max(1, Math.hypot(dx, dy) / 0.4);
    dot.style.left = 50 + dx * scale + '%';
    dot.style.top = 50 + dy * scale + '%';
  }

  private placeGoals(x: number, y: number): void {
    const dots = this.el('goal-dots');
    const targets = [...this.feed.targets.values()];
    while (dots.children.length > targets.length) dots.lastElementChild!.remove();
    while (dots.children.length < targets.length) {
      const dot = document.createElement('span');
      dot.className = 'goal-dot';
      dots.append(dot);
    }
    targets.forEach((target, i) => this.placeDot(dots.children[i] as HTMLElement, inCountry(target) ? onCountrySheet(target) : target, x, y));
  }

  /** The telephone in the corner says who is ringing, and P picks up. */
  private renderPhone(): void {
    const { ringing } = this.feed;
    this.el('phone').classList.toggle('ringing', !!ringing);
    this.el('phone-label').textContent = ringing ?? 'Phone';
  }

  private openMap(): void {
    const commands = this.bridge.getCommands();
    // Somebody is waiting for an answer, and some of them count the seconds.
    if (!commands || this.state.incident || this.state.menu) return;
    drawStreetMap(this.map, { ...commands.streetMap(), goals: [...this.feed.targets.values()] }, this.pinned);
    this.el('ambulance').hidden = !canCallAmbulance(this.state);
    commands.setPaused(true);
    this.map.showModal();
  }

  private openSettings(): void {
    this.renderStats();
    this.el('camera').replaceChildren(cameraRow());
    this.bridge.getCommands()!.setPaused(true);
    this.settings.showModal();
  }

  private stepCamera(): void {
    this.feed.handle({ type: 'toast', title: 'Camera', text: stepView(), icon: 'eye' });
  }

  private togglePhone(app?: string): void {
    if (!this.phone.open && this.feed.ringing && this.bridge.getCommands()?.answer()) return;
    if (!this.phone.open && (this.state.incident || this.state.menu || this.state.phase !== 'exploring')) return;
    this.phone.toggle(app);
  }

  private pinPlace(place: StreetMap['places'][number]): void {
    this.pinned = this.pinned?.name === place.name ? undefined : place;
    this.miniX = NaN; // A new pin needs placement even if the player hasn't moved.
    this.destination.hidden = !this.pinned;
    this.map.close();
  }

  private onClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-cmd], [data-option]');
    const commands = this.bridge.getCommands();
    if (!target || !commands) return;

    const cmd = target.dataset.cmd;
    if (target.dataset.option) commands.chooseOption(target.dataset.option);
    else if (cmd === 'map') return this.openMap();
    else if (cmd === 'phone') return this.togglePhone();
    else if (cmd === 'pin') return this.pinPlace(commands.streetMap().places[Number(target.dataset.index)]);
    else if (cmd === 'restart') return commands.newGame();
    else if (cmd === 'visibility') {
      const hide = !this.el('air').hidden;
      for (const name of ['air', 'time', 'money', 'mood', 'details']) this.el(name).hidden = hide;
      this.el('mini').hidden = this.el('phone').hidden = hide || this.state.incident !== null;
      this.feed.setHidden(hide);
      target.textContent = hide ? 'Show' : 'Hide';
      target.setAttribute('aria-pressed', String(!hide));
    } else if (cmd === 'settings') this.openSettings();
    else if (cmd === 'close-map') this.map.close();
    else if (cmd === 'ambulance') {
      this.map.close();
      commands.ambulance();
    } else if (cmd === 'close-settings') this.settings.close();
    else if (cmd === 'mute') commands.toggleMute();
    else if (cmd === 'new-game' && event.detail < 2) {
      // A double click must not count as the confirmation.
      if (this.sureAboutNewGame) return commands.newGame();
      this.sureAboutNewGame = true;
      this.el('new-game').textContent = 'Delete my progress and start over';
    }
    if (!this.settings.open && !this.map.open && event.detail) target.blur();
  };

  private onSettingsClose = (): void => {
    this.sureAboutNewGame = false;
    this.el('new-game').textContent = 'New game';
    (document.activeElement as HTMLElement | null)?.blur(); // or Space would open the settings again
    resumeIfClear(this.bridge);
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    // Dialogs with their own keys, and minigames, get every key first.
    if (this.phone.open || this.desk.open || this.priceSheet.open || this.bargainTable.open || this.routeMap.open || this.feed.cardOpen || this.container.classList.contains('playing')) return;
    const select = event.code === 'KeyE' || event.key === 'Enter' || event.code === 'Space';
    const focused = event.target;
    if (select && focused instanceof HTMLButtonElement && this.container.contains(focused)
        && !event.metaKey && !event.ctrlKey && !event.altKey) {
      // Focused DOM buttons take priority over the highlighted Phaser choice.
      event.stopPropagation();
      event.preventDefault();
      if (!event.repeat) focused.click();
      return;
    }
    if (this.settings.open || this.map.open) {
      event.stopPropagation();
      if (event.repeat && (event.key === 'Enter' || event.key === 'Escape')) event.preventDefault();
      if (this.map.open && event.code === 'KeyM' && !event.repeat) this.map.close();
      return;
    }
    const commands = this.bridge.getCommands();
    if (!commands || !this.state || gameOver(this.state) || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.code === 'KeyM') {
      if (event.repeat || this.state.incident) return;
      this.openMap();
    } else if (event.code === 'KeyP') {
      if (event.repeat) return;
      this.togglePhone();
    } else if (event.key === 'Escape' && !this.state.menu?.options.some(({ id }) => id === 'cancel')) {
      if (event.repeat) return;
      this.openSettings();
    } else if (event.code === 'KeyV') {
      if (event.repeat) return;
      this.stepCamera();
    } else return;
    event.stopPropagation();
    event.preventDefault();
  };

  mount(): () => void {
    const { container, settings, bridge, onClick, onKeyDown, onSettingsClose, place, render } = this;
    container.addEventListener('click', onClick);
    const unguard = guardWindows(container);
    const below = new ResizeObserver(() => container.style.setProperty('--below-status', `${this.el('status').offsetHeight + 14}px`));
    below.observe(this.el('status'));
    window.addEventListener('keydown', onKeyDown, true);
    this.map.addEventListener('close', onSettingsClose);
    settings.addEventListener('close', onSettingsClose);
    bridge.onAnchors = place;
    bridge.listen((event) => event.type === 'pricesheet' ? this.priceSheet.show(event.view) : event.type === 'bargain' ? this.bargainTable.show(event.view) : event.type === 'metro' ? this.routeMap.show(event.view) : event.type === 'desk' ? this.desk.start(event.mode) : this.feed.handle(event));
    const unsubscribe = bridge.subscribe(render);

    return () => {
      below.disconnect();
      unguard();
      container.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown, true);
      this.map.removeEventListener('close', onSettingsClose);
      settings.removeEventListener('close', onSettingsClose);
      bridge.onAnchors = null;
      bridge.listen(null);
      unsubscribe();
    };
  }
}

export function mountHud(container: HTMLElement, bridge: GameBridge): () => void {
  return new Hud(container, bridge).mount();
}
