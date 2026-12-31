/**
 * The property ladder: finding a home, paying for it, its papers, moving in and living there.
 * Other features mostly want `homeOf`, `roomForTwo`, `household` and `guestsAllowed`.
 */
import type { SimState } from '../types.ts';
import { HOMES, type HomeId, type HomeKind } from './property/homes.ts';

export * from './property/base.ts';
export * from './property/deal.ts';
export * from './property/homes.ts';
export * from './property/listings.ts';
export * from './property/living.ts';
export * from './property/loading.ts';
export type { Deal, Held, Property } from './property/slice.ts';
export { LIKED, lived, tenancy } from './property/tenancy.ts';

/** Where he sleeps. */
export const homeOf = (state: SimState): HomeKind & { id: HomeId } => ({ ...HOMES[state.life.property.home], id: state.life.property.home });
