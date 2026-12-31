import * as z from 'zod';
import { seasonOf } from './calendar.ts';
import { SHOP_HOURS } from './config.ts';
import { gameOver } from './finance.ts';
import { applyEffects } from './life/effects.ts';
import { owns } from './life/flat.ts';
import { track } from './life/stats.ts';
import { advanceMinutes, hasPower } from './simulation.ts';
import type { Menu, MenuOption, SimState } from './types.ts';

const count = z.int().min(0);
const tankLitres = 36;

/** Brushes and toothpaste used to be counted apart. Whoever still has both keeps the larger number. */
function joinKit(supplies: unknown): unknown {
  const apart = z.looseObject({ brush: count, toothpaste: count }).safeParse(supplies);
  if (!apart.success) return supplies;
  const { brush, toothpaste, ...rest } = apart.data;
  return { kit: Math.max(brush, toothpaste), ...rest };
}
const supplies = z.preprocess(joinKit, z.object({ kit: count, gel: count, shampoo: count, perfume: count }));

/** What makes a second shower in one day reasonable. */
const SOILED = {
  field: 'half the field came home with me',
  colours: 'I am still four colours',
  rain: 'that rain was not clean',
} as const;
export type SoiledBy = keyof typeof SOILED;

const never = () => ({ teeth: 0, bath: 0, scent: 0 });

export const hygieneSchema = z.object({
  supplies,
  shop: supplies,
  supplyDay: count,
  water: count.max(tankLitres),
  cleanUntil: count,
  scentUntil: count,
  breathUntil: count,
  /** The last morning he did each of them for. */
  done: z.object({ teeth: count, bath: count, scent: count }).default(never),
  /** What has got at him since his last shower. */
  soiled: z.enum(['field', 'colours', 'rain']).nullable().default(null),
});

export type Hygiene = z.infer<typeof hygieneSchema>;
type Habit = keyof Hygiene['done'];

function delivery(day: number) {
  return { supplyDay: day, water: tankLitres, shop: { kit: 2, gel: 2, shampoo: 3, perfume: 1 } };
}

export function initialHygiene(): Hygiene {
  return {
    ...delivery(1),
    supplies: { kit: 12, gel: 5, shampoo: 3, perfume: 6 },
    cleanUntil: 0,
    scentUntil: 0,
    breathUntil: 0,
    done: never(),
    soiled: null,
  };
}

// Refill only the building tank and shop. Home supplies carry over, including through jail and long naps.
function inventory({ hygiene, day }: SimState): Hygiene {
  return hygiene.supplyDay === day ? hygiene : { ...hygiene, ...delivery(day) };
}

const now = (state: SimState): number => (state.day - 1) * 1440 + state.minuteOfDay;

/** A shower at one at night still belongs to yesterday. */
const NEW_MORNING = 4 * 60;
const morningOf = (state: SimState): number => Math.floor((now(state) - NEW_MORNING) / 1440) + 1;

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

// --- What wears off ---

/** Mud to the elbows, or a morning of colours: the shower no longer counts, and the washroom offers it again. */
export function soil(state: SimState, by: SoiledBy): SimState {
  return { ...state, hygiene: { ...state.hygiene, cleanUntil: Math.min(state.hygiene.cleanUntil, now(state)), soiled: by } };
}

/** Wet through, which takes some hours off the shower and leaves the perfume alone. */
export function rainedOn({ hygiene }: SimState): Hygiene {
  return { ...hygiene, cleanUntil: Math.max(0, hygiene.cleanUntil - 4 * 60), soiled: hygiene.soiled ?? 'rain' };
}

/** True once he has seen to it for today. What has worn off since then may be done again. */
function doneToday(state: SimState, habit: Habit): boolean {
  const { done, cleanUntil, breathUntil, scentUntil } = state.hygiene;
  const until = { teeth: breathUntil, bath: cleanUntil, scent: scentUntil }[habit];
  return done[habit] === morningOf(state) && now(state) < until;
}
export const bathed = (state: SimState): boolean => doneToday(state, 'bath');

// --- The general store ---

const products = [
  { id: 'kit', icon: 'brush', name: 'Brushing kit', units: 30, price: 60 },
  { id: 'gel', icon: 'gel', name: 'Shower gel', units: 10, price: 85 },
  { id: 'shampoo', icon: 'shampoo', name: 'Shampoo sachet', units: 1, price: 3 },
  { id: 'perfume', icon: 'perfume', name: 'Pocket perfume', units: 15, price: 120 },
] as const;

const uses = (n: number): string => `${n} use${n === 1 ? '' : 's'}`;

export function toiletries(state: SimState): Menu {
  const { shop } = inventory(state);
  const open = state.minuteOfDay >= SHOP_HOURS.open && state.minuteOfDay < SHOP_HOURS.close;
  return {
    title: open ? 'Toiletries · Packs left today' : 'General store closed',
    options: products.map(({ id, icon, name, units, price }) => ({
      id, icon, disabled: !open || !shop[id] || price > state.balanceInr,
      label: `${name} · ${uses(units)} · ₹${price} · ${shop[id] || 'Sold out'}`,
    })),
  };
}

export function buyToiletry(state: SimState, id: string): SimState {
  const item = products.find(product => product.id === id);
  if (!item || toiletries(state).options.find(option => option.id === id)?.disabled) return state;
  const stock = inventory(state);
  const hygiene = {
    ...stock,
    shop: { ...stock.shop, [item.id]: stock.shop[item.id] - 1 },
    supplies: { ...stock.supplies, [item.id]: stock.supplies[item.id] + item.units },
  };
  return advanceMinutes({ ...state, hygiene, balanceInr: state.balanceInr - item.price }, 2);
}

// --- The washroom ---

export type WashId = 'brush' | 'shower' | 'shampoo' | 'perfume';
type Supply = typeof products[number]['id'];
interface Routine { habit: Habit; name: string; minutes: number; water: number; needs: readonly Supply[]; hours: number }

/** `hours` is how long it lasts: until the next morning, when he would do it again anyway. */
const ROUTINES: Record<WashId, Routine> = {
  brush: { habit: 'teeth', name: 'Brush my teeth', minutes: 3, water: 1, needs: ['kit'], hours: 22 },
  shower: { habit: 'bath', name: 'Shower', minutes: 7, water: 10, needs: ['gel'], hours: 22 },
  shampoo: { habit: 'bath', name: 'Shower + hair', minutes: 12, water: 16, needs: ['gel', 'shampoo'], hours: 26 },
  perfume: { habit: 'scent', name: 'Perfume', minutes: 1, water: 0, needs: ['perfume'], hours: 18 },
};
const ORDER = ['brush', 'shower', 'shampoo', 'perfume'] as const satisfies readonly WashId[];
export const minutesFor = (id: WashId): number => ROUTINES[id].minutes;

function supplyLine({ supplies: left }: Hygiene, needs: readonly Supply[]): string {
  const parts = needs.map(id => id === 'kit' ? `Brushing kit · ${uses(left.kit)}` : id === 'perfume' ? uses(left.perfume) : `${left[id]} ${id}`);
  return parts.join(', ');
}

/** What the store has to sell him first, or null when he has everything. */
function missing({ supplies: left }: Hygiene, needs: readonly Supply[]): string | null {
  const item = products.find(({ id }) => needs.includes(id) && !left[id]);
  return item ? `no ${item.name.toLowerCase()} left, ₹${item.price} at the store` : null;
}

function washOption(state: SimState, stock: Hygiene, id: WashId): MenuOption {
  const { habit, name, minutes, water, needs } = ROUTINES[id];
  const again = habit === 'bath' && stock.done.bath === morningOf(state);
  const lacks = missing(stock, needs);
  const reason = again ? ` again · ${stock.soiled ? SOILED[stock.soiled] : 'it has been a long day'}` : ` · ${supplyLine(stock, needs)}`;
  return {
    id, icon: id, disabled: !!lacks || water > stock.water,
    label: lacks ? `${name} · ${lacks}` : `${name}${reason} · ${minutes} min${water ? ` · ${water} L` : ''}`,
  };
}

/** Only what he has not seen to yet today, so there may be no options at all. */
export function washroomMenu(state: SimState): Menu {
  const stock = inventory(state);
  return {
    title: `${hygieneSummary(state)} · Tank ${stock.water} L`,
    options: ORDER.filter(id => !doneToday(state, ROUTINES[id].habit)).map(id => washOption(state, stock, id)),
  };
}

/** One of each that is still to do and that there is soap and water for: what he would do half asleep. */
export function usualWash(state: SimState): WashId[] {
  let { water } = inventory(state);
  const possible = washroomMenu(state).options.filter(({ disabled }) => !disabled).map(({ id }) => id);
  return (['brush', 'shower', 'perfume'] as const).filter(id => {
    const { water: litres } = ROUTINES[id];
    if (!possible.includes(id) || litres > water) return false;
    water -= litres;
    return true;
  });
}

/** The same bucket, and a different morning. */
function hotWater(state: SimState): SimState {
  const hygiene = { ...state.hygiene, cleanUntil: state.hygiene.cleanUntil + 2 * 60 };
  return applyEffects({ ...state, hygiene }, { fun: seasonOf(state.day).id === 'winter' ? 8 : 4, energy: 4 });
}

function useUp(state: SimState, { needs, water }: Routine): SimState {
  const stock = inventory(state);
  const left = { ...stock.supplies };
  for (const item of needs) left[item]--;
  return { ...state, hygiene: { ...stock, supplies: left, water: stock.water - water } };
}

function freshen(state: SimState, { habit, hours }: Routine): SimState {
  const until = now(state) + hours * 60;
  const { hygiene } = state;
  const done = { ...hygiene.done, [habit]: morningOf(state) };
  if (habit === 'teeth') return { ...state, hygiene: { ...hygiene, done, breathUntil: until } };
  if (habit === 'scent') return { ...state, hygiene: { ...hygiene, done, scentUntil: until } };
  return { ...state, hygiene: { ...hygiene, done, cleanUntil: until, soiled: null } };
}

/** What it was all for. `minutes` is what is left of the time it takes, when part of that has already gone by. */
export function washed(state: SimState, id: WashId, minutes: number = ROUTINES[id].minutes): SimState {
  if (state.incident || gameOver(state) || state.phase !== 'exploring') return state;
  const option = washroomMenu(state).options.find(item => item.id === id);
  if (!option || option.disabled) return state;
  const routine = ROUTINES[id];
  const later = freshen(advanceMinutes(useUp(state, routine), minutes), routine);
  if (routine.habit !== 'bath') return later;
  const counted = track(later, 'showers');
  return owns(state, 'geyser') && hasPower(state) ? hotWater(counted) : counted;
}
