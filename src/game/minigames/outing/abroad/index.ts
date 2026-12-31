import type { ActId } from '../act.ts';
import type { Act, ActStage } from '../stage.ts';
import { Brolly } from './brolly.ts';
import { Crane } from './crane.ts';
import { Cross } from './cross.ts';
import { Dhow } from './dhow.ts';
import { Falcon } from './falcon.ts';
import { Horn } from './horn.ts';
import { Mudlark } from './mudlark.ts';
import { Rake } from './rake.ts';
import { Sledge } from './sledge.ts';
import { Tray } from './tray.ts';
import { Wok } from './wok.ts';

/** Two things for both hands in every country, and one more in Japan. */
export const ABROAD = {
  cross: Cross, crane: Crane, rake: Rake, sledge: Sledge, horn: Horn, tray: Tray, wok: Wok, dhow: Dhow, falcon: Falcon, mudlark: Mudlark, brolly: Brolly,
} satisfies Partial<Record<ActId, new (stage: ActStage) => Act>>;
