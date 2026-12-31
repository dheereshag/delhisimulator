import type { MorningId } from '../../../life/lane.ts';
import type { Morning } from './base.ts';
import { FRONT_MORNINGS } from './front.ts';
import { INNER_MORNINGS } from './inner.ts';
import { MIDDLE_MORNINGS } from './middle.ts';

export const SCENES: Record<MorningId, Morning> = { ...INNER_MORNINGS, ...MIDDLE_MORNINGS, ...FRONT_MORNINGS };
export type { Choice, Morning, Prop } from './base.ts';
