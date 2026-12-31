import type { Guest } from './guest.ts';
import { EXTRA_NAMES, EXTRAS, type Extra } from './orders.ts';
import type { Service } from './service.ts';

type Skill = 'pour' | 'lift' | 'sweep' | 'choose' | Extra;
const MASTERED: Record<string, number> = { pour: 3, lift: 2, sweep: 2, choose: 1 };
const SLOW = 5;

/** One line of help at a time, and only about things he has not done often enough yet. */
export class Lesson {
  private readonly done = new Map<Skill, number>();
  private readonly known: boolean;

  /** Somebody who has done this before is only helped when he is stuck. */
  constructor(known: boolean) {
    this.known = known;
  }

  did(skill: Skill): void {
    this.done.set(skill, (this.done.get(skill) ?? 0) + 1);
  }

  private fresh(skill: Skill): boolean {
    return !this.known && (this.done.get(skill) ?? 0) < (MASTERED[skill] ?? 2);
  }

  hint(service: Service, mouse: boolean): string {
    const { tray, stove, guest, walker } = service;
    if (tray) return mouse ? 'Hold the button over each glass, let go over each gap' : 'Hold Space over each glass, let go over each gap';
    if (walker) return mouse ? 'He forgot to pay. Click the price list' : 'He forgot to pay. X points at the price list';
    if (stove.foam > 0.3 && (this.fresh('lift') || stove.foam > 0.6)) return mouse ? 'The pan is rising. Click it before it boils over' : 'The pan is rising. ↑ lifts it before it boils over';
    if (stove.cups <= 0) return 'The kettle is empty. Wait for the pan to rise, then lift it';
    if (service.coins.length > 1 && this.fresh('sweep')) return mouse ? 'Move over the coins to sweep them into the tin' : '↓ sweeps the coins into the tin';
    return guest ? this.help(guest, mouse) : '';
  }

  private help(guest: Guest, mouse: boolean): string {
    const stuck = guest.patience < 0.4 && guest.time > SLOW;
    if (guest.quality === null) {
      if (guest.pours > 0) return this.fresh('pour') ? 'A little more, up to the red line' : '';
      return this.fresh('pour') || stuck ? mouse ? 'Hold the button on the glass, let go at the red line' : 'Hold Space to pour, let go at the red line' : '';
    }
    const extra = EXTRAS.find(one => guest.left(one) > 0);
    return extra && (this.fresh(extra) || stuck) ? this.wants(extra, guest.left(extra), mouse) : '';
  }

  private wants(extra: Extra, times: number, mouse: boolean): string {
    const key = EXTRAS.indexOf(extra) + 1;
    if (extra === 'ginger') return mouse ? 'Click the ginger three times, in a steady beat' : 'Press 2 three times, in a steady beat, to crush the ginger';
    const often = times > 1 ? `${times} times` : 'once';
    if (extra === 'sugar') return mouse ? `Click the sugar ${often}` : `Press 1 ${often} for sugar`;
    return mouse ? `Click the tin marked ${EXTRA_NAMES[extra]}` : `Press ${key} for ${EXTRA_NAMES[extra]}`;
  }
}
