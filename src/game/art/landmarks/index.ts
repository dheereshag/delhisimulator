import { akhada } from './akhada.ts';
import { bagh } from './bagh.ts';
import { bazaar } from './bazaar.ts';
import { colony } from './colony.ts';
import { fronts } from '../garage/fronts.ts';
import { gali } from './gali.ts';
import { gurudwara } from './gurudwara.ts';
import { khau } from './khau.ts';
import type { PieceSet } from './kit.ts';
import { maidan } from './maidan.ts';
import { play } from './play.ts';
import { station } from './station.ts';
import { street } from '../street.ts';
import { trees } from './trees.ts';
import { verge } from './verge.ts';

/** Everything that stands beyond the market, by name. */
export const pieces: PieceSet = {
  auto: { ...street.auto, solid: [[-16, -8, 32, 8]], shade: 34 },
  ...trees, ...station, ...maidan, ...khau, ...bagh, ...akhada, ...gurudwara, ...colony, ...play, ...bazaar, ...gali, ...verge, ...fronts,
};
