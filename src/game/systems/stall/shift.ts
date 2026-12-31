import type { UpgradeId } from '../../life/stall/gear.ts';
import type { RushOutcome } from '../../life/stall/owner.ts';
import { stallOf } from '../../life/stall/trade.ts';
import { stat } from '../../life/stats.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import type { RushSetup } from '../../minigames/rush.ts';
import { dareFor } from '../../minigames/rush/dare.ts';
import { EXTRAS, type Extra } from '../../minigames/rush/orders.ts';
import type { SimState } from '../../types.ts';

/** Every few finished rushes the crowd gets fussier. */
const EACH_LEVEL = 3;
const HARDEST = 4;
const MARIGOLD = ['#d9782a', '#f3c24a'] as const;
const STRIPES = ['#c43c33', '#f6e8cc'] as const;

/** Nobody dares a beginner. */
function common(state: SimState): Pick<RushSetup, 'level' | 'lesson' | 'best' | 'dare'> {
  const rushes = stat(state, 'rushes');
  return {
    level: Math.min(HARDEST, Math.floor(rushes / EACH_LEVEL)), lesson: rushes === 0, best: state.life.records.rushBest,
    ...(rushes > 0 && { dare: dareFor(rushes) }),
  };
}

export const raghuRush = (state: SimState): RushSetup => ({ ...common(state), title: 'Rush at Raghu’s', place: 'market' });

/** What he bought for the stall is there when it gets busy. */
export function ownRush(state: SimState): RushSetup {
  const { upgrades, spot, name } = stallOf(state);
  const owns = (id: UpgradeId): boolean => upgrades.includes(id);
  return {
    ...common(state), title: name, place: spot as RushSetup['place'],
    pantry: EXTRAS.filter((extra: Extra) => extra !== 'samosa' || owns('samosa')),
    calm: 1 + (owns('bench') ? 0.08 : 0) + (owns('speaker') ? 0.08 : 0),
    heat: owns('stove') ? 0.8 : 1,
    ...(owns('awning') && { cloth: STRIPES }), ...(owns('speaker') && { station: 'geet' }),
  };
}

/** Two hundred cups on the bride’s big day, with whatever the stall has. */
export const weddingRush = (state: SimState): RushSetup => ({ ...ownRush(state), title: 'Two hundred cups', wedding: true, dare: undefined, cloth: MARIGOLD, station: 'dhol' });

export const outcomeOf = ({ finished, score, extra = {} }: MinigameResult): RushOutcome =>
  ({ finished, score, stars: extra.stars ?? 0, cups: (extra.served ?? 0) + (extra.trayFilled ?? 0), tips: extra.tips ?? 0 });
