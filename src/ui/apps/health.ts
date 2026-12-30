import { portrait } from '../../game/art/figure/portrait.ts';
import { signature } from '../../game/art/hero.ts';
import { render as paint } from '../../game/art/pix.ts';
import { buildOf, BUILDS, carries, LONG_WALK, pace, TAILOR, tight, type BuildId, type Figure, type Portrait } from '../../game/life/body.ts';
import { advice, pictures, planOf, weekOf, type DayMark, type Entry, type PlanDay } from '../../game/life/health.ts';
import type { SimState } from '../../game/types.ts';
import { button, el, heading, icon, row } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

const MEAL = '#3f8f5a';
const RICH = '#d9701f';
const STEPS = '#2f6fa8';

/** What each build is like to live in. Every one of them is good for something. */
const LIVING: Record<BuildId, string> = {
  lean: 'Off the mark at once, and easy on the scooter. Cold in January.',
  regular: 'Everything fits, including the chairs in the Metro.',
  fit: 'Stairs are only a floor that goes up.',
  athletic: 'Strong, quick and hungry again already.',
  soft: 'Comfortable in winter. A moment longer to get going.',
  sturdy: 'Hard to push over, on foot or on the scooter.',
  powerful: 'Carries what two people carry, and eats what two people eat.',
  big: 'Slow to start, impossible to push over, and warm in January.',
};

// --- How he has changed ---

const drawn = new Map<string, string>();

function pictureOf(figure: Figure): string {
  const key = signature(figure);
  const known = drawn.get(key);
  if (known) return known;
  const { data, w, h } = paint(portrait(figure));
  const canvas = el('canvas');
  [canvas.width, canvas.height] = [w, h];
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0);
  const url = canvas.toDataURL();
  drawn.set(key, url);
  return url;
}

function standing({ day, build, look }: Portrait, today: number): HTMLElement {
  const image = el('img', 'h-[130px] w-[72px] object-none [image-rendering:pixelated]');
  image.src = pictureOf({ look, build, outfit: 'casual', tight: false });
  image.alt = `Day ${day}, ${BUILDS[build].label.toLowerCase()}`;
  return el('figure', 'shrink-0', image,
    el('figcaption', 'bg-frame py-1 text-center text-[11px] font-bold text-white', day === today ? 'Now' : `Day ${day}`));
}

/** Everybody in the row stands on the same step, in front of the same door frame. */
function album(state: SimState): HTMLElement {
  const taken = pictures(state);
  const wall = el('div', 'grid flex-1 content-center border-b-[24px] border-frame px-2 text-[11px] leading-snug',
    taken.length < 3 && 'One picture a week, and one more whenever you change. The rest of the wall is yours.');
  const strip = el('div', 'flex overflow-x-auto rounded-xl border-2 border-ink bg-[#d9c9a8]', ...taken.map(picture => standing(picture, state.day)), wall);
  // The newest picture is the one he came to see.
  requestAnimationFrame(() => { strip.scrollLeft = strip.scrollWidth; });
  return strip;
}

// --- What he can do ---

const aches = (sore: number): string => sore > 70 ? 'Everything aches' : sore > 45 ? 'Stiff, in a satisfied way' : sore > 15 ? 'A little stiff' : 'Nothing aches';

function abilities(state: SimState): HTMLElement[] {
  const { sore, stamina } = state.life.body;
  const faster = Math.round((pace(state) - 1) * 100);
  return [
    row('crates', `Carries ${carries(state)} kg`, 'Before anything starts to sway'),
    row('walk', faster > 0 ? `Walks ${faster}% faster than most` : 'Walks like most people', stamina > 60 ? 'And hardly notices the stairs' : 'The stairs still win some days'),
    row('snooze', aches(sore), sore > 45 ? 'Training counts half until it eases' : 'Ready for whatever today is'),
    ...(tight(state) ? [row('needle', 'Two shirts no longer close', `The tailor lets them out for ₹${TAILOR.price}`)] : []),
  ];
}

// --- The week ---

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHOWN = 5;

function blocks(count: number, color: string): HTMLElement[] {
  return Array.from({ length: Math.min(SHOWN, Math.round(count)) }, () => {
    const block = el('i', 'block h-1.5 w-full rounded-[1px]');
    block.style.background = color;
    return block;
  });
}

function walked(steps: number): HTMLElement {
  const fill = el('i', 'block w-full rounded-t-[2px]');
  fill.style.height = `${Math.round(100 * Math.min(1, steps / LONG_WALK))}%`;
  fill.style.background = STEPS;
  return el('div', 'flex h-10 items-end border-b border-ink/30', fill);
}

function column(entry: Entry | undefined, day: number, today: number): HTMLElement {
  const { meals = 0, rich = 0, steps = 0, lift = 0, cardio = 0 } = entry ?? {};
  const trained = lift + cardio >= 0.4;
  const cell = el('div', 'grid gap-1',
    el('div', 'flex h-10 items-end gap-0.5 border-b border-ink/30',
      el('div', 'grid flex-1 content-end gap-0.5', ...blocks(meals, MEAL)), el('div', 'grid flex-1 content-end gap-0.5', ...blocks(rich, RICH))),
    walked(steps),
    el('div', 'text-center text-[11px] leading-none' + (day === today ? ' font-bold' : ''), NAMES[day % 7]),
    el('div', 'h-3 text-center text-[11px] leading-none font-bold text-stamp', trained && 'x'));
  cell.setAttribute('role', 'img');
  cell.ariaLabel = `${NAMES[day % 7]}: ${Math.round(meals)} meals, ${Math.round(rich)} rich, ${steps} steps${trained ? ', trained' : ''}`;
  return cell;
}

function key(color: string, text: string): HTMLElement {
  const swatch = el('i', 'inline-block size-2 rounded-[1px]');
  swatch.style.background = color;
  return el('span', 'inline-flex items-center gap-1', swatch, text);
}

function week(state: SimState): HTMLElement {
  const entries = weekOf(state);
  const days = Array.from({ length: 7 }, (_, i) => state.day - 6 + i);
  return el('div', 'grid gap-2 rounded-xl bg-white/60 p-2.5',
    el('div', 'grid grid-cols-7 gap-2', ...days.map(day => column(entries.find(entry => entry.day === day), Math.max(0, day + 7), state.day + 7))),
    el('div', 'flex flex-wrap gap-x-3 gap-y-1 text-[11px]', key(MEAL, 'Proper meals'), key(RICH, 'Fried or sweet'), key(STEPS, 'Steps, up to 10,000'),
      el('span', '', el('b', 'text-stamp', 'x'), ' Trained')));
}

// --- The plan ---

const MARKS: Record<DayMark, string> = { kept: 'Done', missed: 'Missed', today: 'Today', ahead: '' };

function planLine({ day, label, task, mark }: PlanDay, on: boolean): HTMLElement {
  const now = on && mark === 'today';
  return el('li', `grid grid-cols-[1.9rem_2.6rem_1fr_auto] items-baseline gap-1.5 px-1.5 py-1 text-xs ${now ? 'rounded-lg bg-amber/50' : ''}`,
    el('span', 'text-ink/70', NAMES[day % 7]), el('b', '', label), el('span', 'text-[11px] leading-snug', task),
    el('span', `text-[11px] font-bold ${mark === 'missed' ? 'text-ink/60' : 'text-[#2f6f45]'}`, on && MARKS[mark]));
}

function plan({ state, run }: AppContext): HTMLElement {
  const on = !!state.life.body.plan;
  return el('div', 'grid gap-1.5 rounded-xl bg-white/60 p-2',
    el('p', 'px-1 text-[11px] leading-snug', 'Rest, walk, sweat, and the same again. Keep five of the seven days and nothing aches, with a little more stamina to show for it.'),
    el('ol', 'grid', ...planOf(state).map(day => planLine(day, on))),
    button(on ? 'Stop the plan' : 'Start today', () => run('body:plan'), { primary: !on, className: 'justify-self-end' }));
}

function keepSwitch({ state, run }: AppContext): HTMLElement {
  const kept = !!state.life.body.fixed;
  const toggle = button(kept ? 'On' : 'Off', () => run('body:keep'), { primary: kept });
  toggle.setAttribute('role', 'switch');
  toggle.ariaChecked = String(kept);
  toggle.ariaLabel = 'Always draw me as I am now';
  return row('mirror', 'Always draw me as I am now', 'Food and training still count. They just don’t show.', toggle);
}

function render(context: AppContext): HTMLElement {
  const { state } = context;
  const build = state.life.body.fixed ?? buildOf(state);
  return el('div', 'grid gap-1.5 p-2.5',
    album(state),
    el('p', 'px-1 text-xs leading-snug', el('b', '', BUILDS[build].label + '. '), LIVING[build]),
    ...abilities(state),
    heading('This week'), week(state),
    ...advice(state).map(text => el('p', 'flex items-start gap-2 rounded-xl bg-[#ffe9b8] px-2.5 py-2 text-xs leading-snug', icon('checkup', 'size-5'), text)),
    heading('A week of rest, in the right order'), plan(context),
    heading('Appearance'), keepSwitch(context));
}

export const healthApp: PhoneApp = { id: 'health', name: 'Health', icon: 'health', color: '#f3d3c4', render };
