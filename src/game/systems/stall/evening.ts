import { rupees } from '../../format.ts';
import { HELPERS, type HelperId } from '../../life/stall/gear.ts';
import { stallOf } from '../../life/stall/trade.ts';
import type { Stall } from '../../life/stall.ts';
import type { World } from '../world.ts';

const signed = (amount: number): string => `${amount < 0 ? '−' : '+'}${rupees(Math.abs(Math.round(amount)))}`;

/** What else is worth a word tonight: one thing, and the weightiest. */
export interface Aside { lapsed: string | null; quit: string | null }

interface Sum { cups: number; profit: number; missed: number; stock: number }

function footnote(stall: Stall, { missed, cups: sold, profit, stock }: Sum, { lapsed, quit }: Aside): string {
  if (quit) return `${quit} has left. The apron is on the hook. You need a new helper, or a free day.`;
  if (lapsed) return lapsed;
  if (!sold) return stall.staff ? `${HELPERS[stall.staff.id as HelperId]?.name ?? 'Your helper'} had the day off. The rent did not.` : 'Nobody stood at the counter, so the milkman did not stop either. A helper would sell while you are away.';
  if (missed > sold * 0.15) return `${Math.round(missed)} people left without chai. More milk or a second stove would keep them.`;
  if (profit < 0 && stock > -profit) return `${rupees(stock)} went into milk and tea for tomorrow, and that comes back a cup at a time.`;
  return stall.reviews[0] ? `“${stall.reviews[0].text}”` : 'The milk for tomorrow is ordered and paid.';
}

/** The day’s result, as one line, however many days have gone by. */
export class Evening {
  private readonly world: World;
  private told: number;

  constructor(world: World) {
    this.world = world;
    this.told = stallOf(world.state).ledger.at(-1)?.day ?? 0;
  }

  report(aside: Aside): void {
    const stall = stallOf(this.world.state);
    const days = stall.ledger.filter(({ day }) => day > this.told);
    if (!days.length) return void (aside.lapsed && this.world.toast('At your stall', { text: aside.lapsed, icon: 'stall-cart' }));
    this.told = days.at(-1)!.day;
    const sum = (key: keyof Sum): number => days.reduce((total, line) => total + line[key], 0);
    const total: Sum = { cups: Math.round(sum('cups')), profit: sum('profit'), missed: sum('missed'), stock: sum('stock') };
    const { cups, profit } = total;
    const when = days.length > 1 ? `${days.length} days at your stall` : 'Stall closed';
    this.world.toast(`${when}: ${cups} ${cups === 1 ? 'cup' : 'cups'}, ${signed(profit)}`, { text: footnote(stall, total, aside), tone: profit < 0 ? 'bad' : 'good', icon: 'stall-cart' });
  }
}
