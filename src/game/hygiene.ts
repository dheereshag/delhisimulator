import * as z from 'zod';
import { seasonOf } from './calendar.ts';
import { SHOP_HOURS } from './config.ts';
import { gameOver } from './finance.ts';
import { applyEffects } from './life/effects.ts';
import { owns } from './life/flat.ts';
import { track } from './life/stats.ts';
import { advanceMinutes, hasPower } from './simulation.ts';
import type { Menu, SimState } from './types.ts';

const count = z.int().min(0);
const supplies = z.object({ gel: count, shampoo: count, perfume: count, brush: count, toothpaste: count });
const tankLitres = 36;

export const hygieneSchema = z.object({
  supplies,
  shop: supplies,
  supplyDay: count,
  water: count.max(tankLitres),
  cleanUntil: count,
  scentUntil: count,
  breathUntil: count,
});

export type Hygiene = z.infer<typeof hygieneSchema>;

function delivery(day: number) {
  return { supplyDay: day, water: tankLitres, shop: { gel: 2, shampoo: 3, perfume: 1, brush: 2, toothpaste: 2 } };
}

export function initialHygiene(): Hygiene {
  return {
    ...delivery(1),
    supplies: { gel: 5, shampoo: 3, perfume: 6, brush: 20, toothpaste: 8 },
    cleanUntil: 0,
    scentUntil: 0,
    breathUntil: 0,
  };
}

// Refill only the building tank and shop. Home supplies carry over, including through jail and long naps.
function inventory({ hygiene, day }: SimState): Hygiene {
  return hygiene.supplyDay === day ? hygiene : { ...hygiene, ...delivery(day) };
}

const now = (state: SimState): number => (state.day - 1) * 1440 + state.minuteOfDay;

function smells(state: SimState): string[] {
  const time = now(state);
  const issues = [];
  if (time >= state.hygiene.cleanUntil) issues.push('Sweaty');
  if (time >= state.hygiene.breathUntil) issues.push('Bad breath');
  if (time >= state.hygiene.scentUntil) issues.push('No perfume');
  return issues;
}

export function hygienePenalty(state: SimState): number {
  return smells(state).length;
}

export function hygieneSummary(state: SimState): string {
  return smells(state).join(' · ') || 'Fresh enough for a packed Metro';
}

const products = [
  { id: 'gel', name: 'Shower gel', units: 10, price: 85 },
  { id: 'shampoo', name: 'Shampoo sachet', units: 1, price: 3 },
  { id: 'perfume', name: 'Pocket perfume', units: 15, price: 120 },
  { id: 'brush', name: 'Toothbrush', units: 60, price: 30 },
  { id: 'toothpaste', name: 'Toothpaste', units: 30, price: 45 },
] as const;

function storeMenu(state: SimState, stock: Hygiene): Menu {
  const open = state.minuteOfDay >= SHOP_HOURS.open && state.minuteOfDay < SHOP_HOURS.close;
  return {
    title: open ? 'Toiletries · Packs left today' : 'General store closed',
    options: products.map(({ id, name, units, price }) => ({
      id, icon: id, disabled: !open || !stock.shop[id] || price > state.balanceInr,
      label: `${name} · ${units} use${units === 1 ? '' : 's'} · ₹${price} · ${stock.shop[id] || 'Sold out'}`,
    })),
  };
}

function routines({ supplies: s }: Hygiene) {
  return [
    { id: 'brush', label: `Brush · ${s.brush} brush uses, ${s.toothpaste} paste`, minutes: 3, water: 1, needs: ['brush', 'toothpaste'] },
    { id: 'shower', label: `Shower · ${s.gel} gel`, minutes: 7, water: 10, needs: ['gel'] },
    { id: 'shampoo', label: `Shower + hair · ${s.gel} gel, ${s.shampoo} shampoo`, minutes: 12, water: 16, needs: ['gel', 'shampoo'] },
    { id: 'perfume', label: `Perfume · ${s.perfume} sprays`, minutes: 1, water: 0, needs: ['perfume'] },
  ] as const;
}

export function hygieneMenu(state: SimState, page: string): Menu {
  const stock = inventory(state);
  if (page === 'store') return storeMenu(state, stock);
  return {
    title: `${hygieneSummary(state)} · Tank ${stock.water} L`,
    options: routines(stock).map(({ id, label, minutes, water, needs }) => ({
      id, icon: id, disabled: water > stock.water || needs.some(item => !stock.supplies[item]),
      label: `${label} · ${minutes} min${water ? ' · ' + water + ' L' : ''}`,
    })),
  };
}

function purchase(state: SimState, stock: Hygiene, item: typeof products[number]): SimState {
  const { id, units, price } = item;
  const hygiene = {
    ...stock,
    shop: { ...stock.shop, [id]: stock.shop[id] - 1 },
    supplies: { ...stock.supplies, [id]: stock.supplies[id] + units },
  };
  return advanceMinutes({ ...state, hygiene, balanceInr: state.balanceInr - price }, 2);
}

/** The same bucket, and a different morning. */
function hotWater(state: SimState): SimState {
  const hygiene = { ...state.hygiene, cleanUntil: state.hygiene.cleanUntil + 2 * 60 };
  return applyEffects({ ...state, hygiene }, { fun: seasonOf(state.day).id === 'winter' ? 8 : 4, energy: 4 });
}

function wash(state: SimState, stock: Hygiene, task: ReturnType<typeof routines>[number]): SimState {
  const items = { ...stock.supplies };
  for (const item of task.needs) items[item]--;
  const hygiene = { ...stock, supplies: items, water: stock.water - task.water };
  const later = advanceMinutes({ ...state, hygiene }, task.minutes);
  const finish = now(later);
  if (task.id === 'brush') hygiene.breathUntil = finish + 12 * 60;
  else if (task.id === 'perfume') hygiene.scentUntil = finish + 12 * 60;
  else {
    hygiene.cleanUntil = finish + (task.id === 'shampoo' ? 20 : 14) * 60;
    hygiene.scentUntil = 0;
    const washed = track(later, 'showers');
    return owns(state, 'geyser') && hasPower(state) ? hotWater(washed) : washed;
  }
  return later;
}

export function hygieneChoice(state: SimState, page: string, id: string): { state: SimState; page: string | null; message?: string } {
  if (state.incident || gameOver(state) || state.phase !== 'exploring') return { state, page: null };
  const option = hygieneMenu(state, page).options.find(item => item.id === id);
  if (!option || option.disabled) return { state, page };
  const stock = inventory(state);
  if (page === 'store') {
    const item = products.find(product => product.id === id)!;
    return { state: purchase(state, stock, item), page };
  }
  const task = routines(stock).find(task => task.id === id)!;
  return { state: wash(state, stock, task), page };
}
