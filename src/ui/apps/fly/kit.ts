import { Pix } from '../../../game/art/pix.ts';
import { POSTERS } from '../../../game/art/passport/worldwide.ts';
import type { Country } from '../../../game/life/papers.ts';
import { el } from '../../dom.ts';
import { picture, plain } from '../papers/kit.ts';

/** What the ticket calls them. */
export const PLACES: Record<Country, { code: string; town: string }> = {
  emirates: { code: 'DXB', town: 'Dubai' }, singapore: { code: 'SIN', town: 'Singapore' }, japan: { code: 'NRT', town: 'Tokyo' }, switzerland: { code: 'ZRH', town: 'Zurich' }, britain: { code: 'LHR', town: 'London' },
};

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const dayName = (day: number): string => WEEK[day % 7];
export const longDay = (day: number): string => `${dayName(day)}, day ${day}`;

export function poster(country: Country, scale: number): HTMLCanvasElement {
  const pix = new Pix(48, 44);
  POSTERS[country](pix, 0, 0);
  return picture(pix, scale, '');
}

export interface Press { label: string; note?: string; main?: boolean; disabled?: boolean; run: () => void }

export function press(key: string, { label, note, main = false, disabled = false, run }: Press): HTMLButtonElement {
  const button = plain(key, '', run, `fly-act ${main ? 'is-main' : ''}`);
  button.append(el('span', '', label));
  if (note) button.append(el('small', '', note));
  button.disabled = disabled;
  return button;
}
