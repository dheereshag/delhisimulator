import { festivalOn, nextFestival, seasonOf, weekday } from '../../game/calendar.ts';
import { GEAR, gearPrice, gearProblem, hasCold, onSale, type GearId } from '../../game/comfort.ts';
import {
  airAdvice, apology, hoursLeft, seasonLine, summary, SUNRISE, SUNSET, weekAhead, type Forecast, type Hour,
} from '../../game/forecast.ts';
import { formatClock, getAqiMeta } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { outdoorAqi, temperatureAt, weatherOn } from '../../game/weather.ts';
import { bar, button, el, heading, icon, row, rupees } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

/** Behind the big figures, from the look of the hour. */
const BACKDROPS: Record<Hour['look'], string> = {
  clear: '#6db4dc,#cfe6ea', 'clear-night': '#1c2350,#4a4478', smog: '#a98a60,#d9b98a', haze: '#c4ab84,#e6d6b4', cloudy: '#8796a3,#c2ccd3',
  fog: '#a7b3bc,#dfe5e8', rain: '#4d6a85,#93aabc', storm: '#33405e,#6d7c96', heat: '#e08a3a,#f6d488', dust: '#b4773a,#e4b878',
};

const hourName = (hour: number): string => formatClock(hour * 60).replace(':00', '');

function now(state: SimState): HTMLElement {
  const { day, minuteOfDay } = state;
  const { look } = hoursLeft(day, minuteOfDay)[0];
  const { label, high, low } = weatherOn(day);
  const dark = ['clear-night', 'storm', 'rain'].includes(look);
  const card = el('div', `rounded-2xl p-3 ${dark ? 'text-white' : 'text-ink'}`,
    el('div', 'flex items-center gap-3',
      icon(look, 'size-14'),
      el('div', 'flex-1 leading-none',
        el('div', 'text-3xl font-bold', `${temperatureAt(day, minuteOfDay)}°`),
        el('div', 'mt-1 text-xs font-bold', `${label} · ${high}° / ${low}°`)),
      el('div', 'text-right text-[11px] leading-snug font-bold', seasonOf(day).name, el('br'), 'Uttam Nagar')),
    el('p', 'mt-2 text-xs leading-snug', summary(day, minuteOfDay)));
  card.style.background = `linear-gradient(180deg, ${BACKDROPS[look]})`;
  return card;
}

function hour({ hour, look, temperature, rain }: Hour, first: boolean): HTMLElement {
  const cell = el('div', 'grid w-11 shrink-0 justify-items-center gap-0.5 rounded-xl bg-white/60 py-1.5 text-[11px] font-bold',
    el('span', 'text-ink/60', first ? 'Now' : hourName(hour)),
    icon(look, 'size-6'),
    `${temperature}°`,
    el('span', rain > 0.15 ? 'text-[#2f6fa8]' : 'text-transparent', `${Math.round(rain * 100)}%`));
  return cell;
}

function forecastRow({ day, kind, high, low, sure }: Forecast, today: number): HTMLElement {
  const festival = festivalOn(day);
  return el('div', 'grid grid-cols-[4rem_1.5rem_1fr_auto] items-center gap-2 rounded-xl bg-white/60 px-2 py-1 text-xs',
    el('b', '', day === today + 1 ? 'Tomorrow' : weekday(day)), icon(kind, 'size-6'),
    el('span', 'truncate text-[11px] text-ink/70', festival ? festival.name : `${sure}% sure`),
    el('b', '', `${high}°`, el('span', 'font-normal text-ink/60', ` ${low}°`)));
}

function air(state: SimState): HTMLElement {
  const aqi = outdoorAqi(state.day, state.minuteOfDay);
  const { label, color } = getAqiMeta(aqi);
  return el('div', 'grid gap-1.5 rounded-xl bg-white/60 px-2.5 py-2',
    el('div', 'flex items-baseline gap-2 text-xs', el('b', 'text-xl leading-none', String(aqi)), el('b', '', label)),
    el('div', 'flex', bar(aqi / 500, color)),
    el('p', 'text-[11px] leading-snug text-ink/75', airAdvice(aqi)));
}

function skyTimes({ day }: SimState): HTMLElement {
  const { festival, inDays, day: when } = nextFestival(day);
  const today = festivalOn(day);
  return el('div', 'grid gap-1.5',
    el('div', 'grid grid-cols-2 gap-1.5', row('sunrise', formatClock(SUNRISE), 'Sunrise'), row('sunset', formatClock(SUNSET), 'Sunset')),
    today ? row('festival-lamp', `${today.name} is today`, today.tease)
      : row('festival-lamp', `${festival.name} in ${inDays} day${inDays === 1 ? '' : 's'}`, `${weekday(when)} · ${festival.tease}`));
}

/** What is left of the things he owns, or null for what he does not own. */
const OWNED: Partial<Record<GearId, (comfort: SimState['life']['comfort']) => string | null>> = {
  umbrella: ({ umbrella }) => umbrella > 0 ? `${Math.ceil(umbrella)}% of it is still an umbrella` : null,
  raincoat: ({ raincoat }) => raincoat ? 'Keeps you dry on the scooter too' : null,
  mask: ({ mask }) => mask > 0 ? `${Math.ceil(mask)}% of the filter left` : null,
  cap: ({ cap }) => cap ? 'On your head whenever the sun is out' : null,
  blanket: ({ blanket }) => blanket ? 'On the bed. It has won every fight so far' : null,
};

/** Buying happens at Bablu's barrow, and this points there. */
function gearRow(id: GearId, { state, run, close }: AppContext): HTMLElement {
  const { comfort } = state.life;
  const owned = OWNED[id]!(comfort);
  if (owned === null) return row(id, GEAR[id].label, `${rupees(gearPrice(state, id))} · ${GEAR[id].gives}`, button('Find', () => { run('weather:find', id); close(); }));
  const wear = id === 'mask' && button(comfort.masked ? 'Take off' : 'Put on', () => run('weather:mask'), { primary: !comfort.masked });
  return row(id, GEAR[id].label, owned, wear);
}

function brew({ state, run, close }: AppContext): HTMLElement {
  const drink = button(`Ginger brew ${rupees(GEAR.kadha.price)}`, () => { run('weather:kadha'); close(); }, { primary: true, disabled: !!gearProblem(state, 'kadha') });
  return row('sneeze', 'You have a cold', GEAR.kadha.blurb, drink);
}

function kit(context: AppContext): HTMLElement[] {
  const { state } = context;
  const rows = onSale(state.day).filter(id => id in OWNED).map(id => gearRow(id, context));
  return hasCold(state) ? [brew(context), ...rows] : rows;
}

function render(context: AppContext): HTMLElement {
  const { state } = context;
  const { day, minuteOfDay } = state;
  const sorry = apology(day);
  return el('div', 'grid gap-1.5 p-2.5',
    now(state),
    sorry && el('p', 'rounded-xl bg-[#ffe9b8] px-2.5 py-1.5 text-[11px] leading-snug', sorry),
    el('div', 'flex gap-1 overflow-x-auto pb-1', ...hoursLeft(day, minuteOfDay).map((entry, i) => hour(entry, i === 0))),
    heading('Air'), air(state),
    heading('Next seven days'), ...weekAhead(day).map(entry => forecastRow(entry, day)),
    heading('Sun and calendar'), skyTimes(state),
    heading('Against the weather, at Bablu’s barrow'), ...kit(context),
    el('p', 'pt-1 text-center text-[11px] leading-snug text-ink/60 italic', seasonLine(day)));
}

export const weatherApp: PhoneApp = {
  id: 'weather',
  name: 'Weather',
  icon: 'mausam',
  color: '#5b9cc4',
  render,
};
