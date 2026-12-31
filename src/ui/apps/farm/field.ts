import { stripsOf } from '../../../game/art/country/acres.ts';
import { crops } from '../../../game/art/country/crops.ts';
import { ROWS } from '../../../game/art/country/plan.ts';
import { Pix } from '../../../game/art/pix.ts';
import { dayOfYear, seasonOf, SEASONS, YEAR } from '../../../game/calendar.ts';
import { CROP_IDS, farmOf, fieldsOf, SAMPLES, stripOf, THROWS, type CropId, type Strip } from '../../../game/life/farm.ts';
import { canSow, coverage, CROPS, fairPrice, growth, inStore, phaseOf, ripeOn, straightness } from '../../../game/life/farm/crops.ts';
import { fieldName } from '../../../game/life/farm/acres.ts';
import { BRIM, feel, moisture, SOILS, thirst } from '../../../game/life/farm/soil.ts';
import { BUFFALO, buffaloFed, eggsToday, milked } from '../../../game/life/farm/beasts.ts';
import { daysToFair, marketDay } from '../../../game/life/farm/market.ts';
import { agendaOf } from '../../../game/systems/country/agenda.ts';
import type { SimState } from '../../../game/types.ts';
import { el, icon, inOneLine } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { entry, note, picture, title } from './kit.ts';

const [STEP, HIGH, FIRST, GAP] = [13, 58, 15, 12] as const;
const WIDE = STEP * THROWS;

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The plough's own handwriting: every bend of it, and every place where the seed did not fall. */
function drawStrip(strip: Strip, day: number): Pix {
  const p = new Pix(WIDE, HIGH);
  p.rect(0, 0, WIDE, HIGH, '#8d6846');
  p.specks(0, 0, WIDE, HIGH, ['#7a583a', '#a47c55'], 260, 5);
  const grown = growth(strip, day);
  const stage = grown >= 1 ? 3 : grown > 0.55 ? 2 : grown > 0.18 ? 1 : 0;
  for (let row = 0; row < ROWS; row++) {
    const furrow = strip.furrows[row < ROWS / 2 ? 0 : 1];
    if (!furrow) continue;
    for (let i = 0; i < THROWS; i++) {
      const y = FIRST + row * GAP + Math.round((furrow[Math.floor(i / THROWS * SAMPLES)] ?? 0) * 0.45);
      p.rect(i * STEP, y, STEP, 3, '#5f432c');
      p.rect(i * STEP, y - 1, STEP, 1, '#b48c62');
      if (!strip.crop || !strip.seeds[i]) continue;
      const tuft = crops[`tuft-${strip.crop}-${stage}`];
      p.offset(i * STEP - 1, y + 2 - tuft.h);
      tuft.draw(p, 0);
      p.offset(0, 0);
    }
  }
  return p;
}

function caption(state: SimState, i: number): string {
  const strip = stripOf(state, i);
  if (!strip.crop) return strip.furrows.length === 2 ? 'ploughed, wants seed' : strip.furrows.length ? 'half ploughed' : 'not ploughed';
  const { waits } = CROPS[strip.crop];
  const left = ripeOn(strip) - state.day;
  if (left > 0) return { dry: 'drooping, ', thirsty: 'thirsty, ', good: '', soaked: 'too wet, ' }[feel(state, i)] + `ripe in ${plural(left, 'day')}`;
  return left + waits < 0 ? 'past its best, still standing' : 'ready to cut';
}

/** How wet the ground is, with the part marked in which the crop is happy. */
function gauge(state: SimState, i: number): HTMLElement {
  const { crop } = stripOf(state, i);
  const [scale, now] = [BRIM * 100, moisture(state, i)];
  const root = el('div', `farm-gauge is-${feel(state, i)}`);
  if (crop) {
    const [low, high] = CROPS[crop].likes;
    const band = el('i', '');
    band.style.left = `${low * 1e4 / scale}%`;
    band.style.width = `${(high - low) * 1e4 / scale}%`;
    root.append(band);
  }
  const level = el('b', '');
  level.style.width = `${now * 1e4 / scale}%`;
  root.append(level);
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', `Ground ${Math.round(now * 100)}% wet`);
  root.title = `${Math.round(now * 100)}% wet`;
  return root;
}

/** Which strip is being looked at from above. */
let open = -1;

/** One line for each strip. Pressing it shows the strip from above. */
function strip(state: SimState, i: number, refresh: () => void): HTMLElement[] {
  const now = stripOf(state, i);
  const row = el('button', 'farm-row', icon(now.crop ?? 'farm-spade', 'size-5'), inOneLine(now.crop ? CROPS[now.crop].name : 'Empty', caption(state, i), 'farm-words'), gauge(state, i));
  row.type = 'button';
  row.dataset.key = `strip:${i}`;
  row.setAttribute('aria-expanded', String(open === i));
  row.addEventListener('click', () => {
    open = open === i ? -1 : i;
    refresh();
  });
  if (open !== i) return [row];
  const drinks = phaseOf(now, state.day) === 'growing' ? `. Drinks ${Math.round(thirst(now, state.day))} l today` : '';
  const verdict = now.furrows.length ? `${Math.round(straightness(now) * 100)}% straight${now.crop ? `, ${Math.round(coverage(now) * 100)}% covered${drinks}` : ''}` : 'Untouched';
  return [row, el('figure', 'farm-strip', picture(drawStrip(now, state.day), `The strip from above. ${caption(state, i)}`), el('figcaption', '', verdict))];
}

function fields({ state, refresh }: AppContext): HTMLElement[] {
  return fieldsOf(state).flatMap(id => [
    el('h3', '', fieldName(id), el('small', '', SOILS[id].name)),
    ...stripsOf(id).flatMap(i => strip(state, i, refresh)),
  ]);
}

// --- The sowing table ---

const percent = (day: number): string => 100 * (day - 1) / YEAR + '%';

function window(id: CropId, state: SimState): HTMLElement {
  const [from, to] = CROPS[id].sow;
  const band = el('i', canSow(state.day, id) ? 'is-open' : '');
  band.style.left = percent(from);
  band.style.width = 100 * (to - from + 1) / YEAR + '%';
  return el('li', '', el('b', '', CROPS[id].name), el('div', '', band), el('span', '', `${CROPS[id].litres} l · ${CROPS[id].days} d`));
}

function sowing(state: SimState): HTMLElement {
  const today = el('i', 'farm-today');
  today.style.setProperty('--day', String((dayOfYear(state.day) - 0.5) / YEAR));
  // Five names do not fit over eleven days each, so only the one that matters is written out.
  const names = el('div', 'farm-seasons', ...SEASONS.map(({ name }) => el('span', '', name === seasonOf(state.day).name && name)));
  for (const [i, { from }] of SEASONS.entries()) (names.children[i] as HTMLElement).style.flexGrow = String((SEASONS[i + 1]?.from ?? YEAR + 1) - from);
  return el('div', 'farm-year', names, el('ul', '', ...CROP_IDS.map(id => window(id, state))), today);
}

// --- Everything else that is his ---

function shed(state: SimState): HTMLElement[] {
  const { store, beasts } = farmOf(state);
  const sacks = CROP_IDS.filter(id => store[id]).map(id => entry(id, plural(store[id]!, `sack`) + ` of ${CROPS[id].name.toLowerCase()}`, `About ₹${fairPrice(state.day, id)} a sack today`));
  if (beasts.buffalo) sacks.push(entry('buffalo', BUFFALO.name, `${buffaloFed(state) ? 'Fed' : 'Hungry'}, ${milked(state) ? 'milked' : 'not milked today'}. Trust: ${beasts.trust} of 10`));
  if (beasts.calf) sacks.push(entry('buffalo', beasts.calf, 'Grows when nobody is looking'));
  if (beasts.hens) sacks.push(entry('hen', plural(beasts.hens, 'hen'), eggsToday(state) ? `${plural(eggsToday(state), 'egg')} waiting` : 'No eggs left today'));
  return sacks;
}

function dates({ day }: SimState): string {
  const wednesday = (3 - day % 7 + 7) % 7;
  const market = marketDay(day) ? 'The market is today' : `Market in ${plural(wednesday, 'day')}`;
  const fair = daysToFair(day);
  return `${market}. ${fair ? `Fair in ${plural(fair, 'day')}` : 'The fair is on'}.`;
}

export function fieldPage(context: AppContext): HTMLElement {
  const { state } = context;
  const { road, plot, chores } = agendaOf(state);
  const todos = [plot, road, ...chores].filter(todo => todo !== null);
  const kept = shed(state);
  return el('div', '',
    el('h2', '', seasonOf(state.day).name, el('small', '', dates(state))),
    ...(fieldsOf(state).length ? fields(context) : [note('Two empty strips at the west end of Yellowfield belong to a man called Dharampal. Mornings and evenings he sits under the big tree.')]),
    todos.length > 0 && title('To do'), todos.length > 0 && el('ul', '', ...todos.map(({ title: name, detail, icon }) => entry(icon, name, detail))),
    kept.length > 0 && title(inStore(state) ? 'In the shed' : 'In the yard'), kept.length > 0 && el('ul', '', ...kept),
    title('When to sow, litres a day, days to ripen'), sowing(state));
}
