import { dayRoll } from '../../weather.ts';

export const SELLERS = ['chole', 'momo', 'golgappa', 'kulfi', 'jalebi', 'paan'] as const;
export type StallId = typeof SELLERS[number];

/** Two evenings out of seven somebody of Food Street is not there. Nobody closes on a Sunday. */
export function awayOn(day: number): StallId | null {
  return day % 7 === 0 || day < 3 || dayRoll(day, 411) > 0.33 ? null : SELLERS[Math.floor(dayRoll(day, 412) * SELLERS.length)];
}
