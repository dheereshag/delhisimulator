import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';

export type SkyNeed = 'wet' | 'dry';

/** Whether the weather is in the mood. */
export function skySuits({ day, minuteOfDay }: SimState, need?: SkyNeed): boolean {
  if (!need) return true;
  const { rain } = skyAt(day, minuteOfDay);
  return need === 'wet' ? rain > 0.1 : rain < 0.1;
}

