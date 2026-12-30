import type { Occasion } from '../../art/country/layout.ts';
import { farmOf, leased } from '../../life/farm.ts';
import { has } from '../../life/farm/house.ts';
import { fairDay, marketDay } from '../../life/farm/market.ts';
import { roadPast } from '../../life/farm/road.ts';
import type { SimState } from '../../types.ts';

const UP: Record<Occasion, (state: SimState) => boolean> = {
  market: ({ day }) => marketDay(day) && !fairDay(day),
  fair: ({ day }) => fairDay(day),
  fence: state => has(state, 'fence'),
  pump: state => has(state, 'pump'),
  garden: state => has(state, 'garden'),
  wild: state => !has(state, 'pump'),
  coop: state => farmOf(state).beasts.hens > 0,
  found: state => roadPast(state, 'book'),
  covered: state => !roadPast(state, 'book'),
  scarecrow: state => farmOf(state).scarecrow && leased(state),
};

/** What the countryside is wearing today. */
export const occasions = (state: SimState): Set<Occasion> => new Set((Object.keys(UP) as Occasion[]).filter(id => UP[id](state)));
