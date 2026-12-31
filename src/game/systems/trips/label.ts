import type { Effects } from '../../life/effects.ts';
import { rupees } from '../../format.ts';

const signed = (value: number): string => (value > 0 ? '+' : '−') + Math.abs(value);

/** Price, time and use, as the menus write them. The second time in a day only the pleasure is left, and not all of it. */
export function effectsText({ cash = 0, hp = 0, energy = 0, fun = 0 }: Effects, minutes: number, again: boolean): string {
  return [
    cash && rupees(Math.abs(cash)), minutes && `${minutes} min`, !again && hp && `${signed(hp)} HP`, energy < 0 && `${signed(energy)} energy`,
    fun > 0 && (again ? 'a little fun' : `+${fun} fun`),
  ].filter(Boolean).join(' · ');
}
