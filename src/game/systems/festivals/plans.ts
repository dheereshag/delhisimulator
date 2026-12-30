import type { FestivalId } from '../../calendar.ts';
import { bonfire } from './bonfire.ts';
import { cup } from './cup.ts';
import { diwali } from './diwali.ts';
import { eid } from './eid.ts';
import { flag } from './flag.ts';
import { holi } from './holi.ts';
import type { Planner } from './party.ts';
import { sisters } from './sisters.ts';
import { temple } from './temple.ts';

export const PLANS: Record<FestivalId, Planner> = {
  diwali, gurpurab: temple, lohri: bonfire, holi, league: cup, eid, rakhi: sisters, independence: flag,
};
