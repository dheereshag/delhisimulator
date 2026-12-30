import type { TrayId } from '../../art/airport/security.ts';
import { itemOf } from '../../life/flights/packing.ts';

export const POCKETS = ['belt', 'phone', 'coins', 'shoes', 'bottle', 'keys', 'watch'] as const;
const NAMES: Record<string, string> = { belt: 'Belt', phone: 'Phone', coins: 'Coins', bottle: 'Half a bottle of water', keys: 'Keys', watch: 'Watch' };
const BATTERY = ['phone', 'bank', 'camera'];
const LIQUID = ['bottle', 'pickle'];

export const nameOfThing = (id: string): string => NAMES[id] ?? itemOf(id)?.name ?? id;

/** The one tray in which it causes no conversation. */
export function trayFor(id: string): TrayId {
  const never = itemOf(id)?.never;
  if (LIQUID.includes(id) || never === 'cabin' || never === 'anywhere') return 'bin';
  return BATTERY.includes(id) ? 'battery' : 'rest';
}

/** Out of the pockets first, then out of the bag, never twice in the same order. */
export function handfuls(things: readonly string[], day: number): string[] {
  const pockets = POCKETS.map((id, i) => ({ id, at: (i * 5 + day * 3) % 7 })).sort((a, b) => a.at - b.at).map(({ id }) => id);
  return [...pockets, ...things];
}

/** Things out of his own bag that do not come with him. */
export const staysBehind = (things: readonly string[]): string[] => things.filter(id => trayFor(id) === 'bin');

export const calmOf = ({ wrong, falls, missed, late }: { wrong: number; falls: number; missed: number; late: boolean }): number =>
  Math.max(0, 100 - wrong * 10 - falls * 15 - missed * 8 - (late ? 15 : 0));
export const minutesOf = ({ wrong, falls, missed, late }: { wrong: number; falls: number; missed: number; late: boolean }): number =>
  6 + wrong * 2 + falls + missed * 2 + (late ? 6 : 0);
