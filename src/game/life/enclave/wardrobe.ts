import { OUTFITS } from '../../config.ts';
import { isSunday } from '../../simulation.ts';
import type { OutfitId, SimState } from '../../types.ts';
import { enclaveOf, patchEnclave } from '../enclave.ts';
import { applyEffects, affords } from '../effects.ts';
import { buyOnLoan, holding, patchLoans } from '../loans.ts';

export interface Piece {
  label: string;
  price: number;
  /** What its cousin costs at the Sunday bazaar. */
  copy: number;
  /** What the cousin has written on it, if you look. */
  tell: string;
  wear: 'outfit' | 'with';
}

/** Everything that changes how he looks, or is looked at. */
export const PIECES = {
  suit: { label: 'The suit', price: 24000, copy: 900, tell: 'Label reads VALERIEN', wear: 'outfit' },
  linen: { label: 'Linen jacket', price: 14000, copy: 650, tell: 'It is linen from the front', wear: 'outfit' },
  evening: { label: 'Evening coat', price: 18500, copy: 850, tell: 'One button is painted on', wear: 'outfit' },
  tracksuit: { label: 'Designer tracksuit', price: 9500, copy: 480, tell: 'The stripe is a sticker', wear: 'outfit' },
  shoes: { label: 'Hand-stitched shoes', price: 7800, copy: 350, tell: 'Both are nearly the left one', wear: 'with' },
  watch: { label: 'Meridian watch', price: 32000, copy: 250, tell: 'Right twice a day', wear: 'with' },
  perfume: { label: 'Perfume, Old Money', price: 3900, copy: 120, tell: 'Smells of New Money', wear: 'with' },
} as const satisfies Record<string, Piece>;
export type PieceId = keyof typeof PIECES;
export const PIECE_IDS = Object.keys(PIECES) as PieceId[];

/** Same hands, same cloth, no doorman. */
export const LANE_SUIT = 6500;
export const SCENT_DAYS = 10;
/** Anything dearer than this can be paid off in instalments. */
export const ON_LOAN = 9000;
const FIRST_FOUR: readonly string[] = ['casual', 'formal', 'kurta', 'hoodie'] satisfies OutfitId[];

export const assetOf = (id: PieceId): string => 'enclave:' + id;

/** Real, a copy, or nothing, because a loan company can take back a jacket. */
export function hasPiece(state: SimState, id: PieceId): 'real' | 'copy' | null {
  const kind = enclaveOf(state).owns[id] ?? null;
  if (id === 'perfume') return kind && enclaveOf(state).scentUntil >= state.day ? kind : null;
  return kind === 'real' && holding(state, assetOf(id)) !== 'his' ? null : kind;
}

/** Nobody sells him a second one, nor a copy to hang where the one that the bank is holding belongs. */
export const forSale = (state: SimState, id: PieceId): boolean => hasPiece(state, id) !== 'real' && holding(state, assetOf(id)) !== 'seized';

export const inWardrobe = (state: SimState, id: string): boolean => FIRST_FOUR.includes(id) || hasPiece(state, id as PieceId) !== null;
export const wardrobe = (state: SimState): OutfitId[] => (Object.keys(OUTFITS) as OutfitId[]).filter(id => inWardrobe(state, id));

/** A copy never replaces the real one. */
export function own(state: SimState, id: PieceId, kind: 'real' | 'copy'): SimState {
  const { owns, scentUntil } = enclaveOf(state);
  if (kind === 'copy' && hasPiece(state, id) === 'real') return state;
  return patchEnclave(state, { owns: { ...owns, [id]: kind }, scentUntil: id === 'perfume' ? state.day + SCENT_DAYS : scentUntil });
}

/** A new one is paid for, so the one that was auctioned no longer counts, and is not his again either while the new one is sewn. */
function replaced(state: SimState, id: PieceId): SimState {
  const { [id]: old, ...owns } = enclaveOf(state).owns;
  const next = old === 'real' ? patchEnclave(state, { owns }) : state;
  return patchLoans(next, { lost: next.life.loans.lost.filter(asset => asset !== assetOf(id)) });
}

/** Friends of the house pay a little less, and people who look as if they could pay more do not. */
const FRIEND = 0.9;
export const priceOf = (state: SimState, id: PieceId): number => {
  const friend = PIECES[id].wear === 'outfit' && (enclaveOf(state).stories.label ?? 0) >= 6;
  return Math.round(PIECES[id].price * (friend ? FRIEND : 1) / 100) * 100;
};

/** At the bazaar it is the other way round. Never wear a suit to buy a suit. */
export const copyPrice = (state: SimState, id: PieceId): number => Math.round(PIECES[id].copy * (dressedUp(state) ? 1.6 : 1) / 10) * 10;
export const isBazaar = ({ day, minuteOfDay }: SimState): boolean => isSunday(day) && minuteOfDay >= 540 && minuteOfDay < 1200;

export function buyPiece(state: SimState, id: PieceId, price = priceOf(state, id)): SimState {
  return affords(state, { cash: -price }) ? own(replaced(applyEffects(state, { cash: -price }), id), id, 'real') : state;
}

export function buyCopy(state: SimState, id: PieceId): SimState {
  const cash = -copyPrice(state, id);
  return affords(state, { cash }) && forSale(state, id) ? own(applyEffects(state, { cash }), id, 'copy') : state;
}

export function buyInParts(state: SimState, id: PieceId, weeks: number): SimState {
  const price = priceOf(state, id);
  const next = buyOnLoan(state, { kind: 'goods', price, weeks, label: PIECES[id].label, asset: assetOf(id) });
  return next === state ? state : own(replaced(next, id), id, 'real');
}

const DRESSED_UP: readonly OutfitId[] = ['formal', 'suit', 'evening'];
/** Good enough for an interview, a head waiter and a man who sells marble cars. */
export const dressedUp = ({ outfit }: Pick<SimState, 'outfit'>): boolean => DRESSED_UP.includes(outfit);

const POLISH = { shoes: 0.35, watch: 0.4, perfume: 0.25 } as const;

/** 0 to 1: what the small things add to a first impression. */
export function polish(state: SimState): number {
  return Object.entries(POLISH).reduce((sum, [id, worth]) => sum + (hasPiece(state, id as PieceId) ? worth : 0), 0);
}

/** Copies he has on right now, for the four people in the city who can tell. */
export function copiesWorn(state: SimState): PieceId[] {
  return PIECE_IDS.filter(id => hasPiece(state, id) === 'copy' && (PIECES[id].wear === 'with' || state.outfit === id));
}

// --- Three fittings ---

export const FITTINGS = 3;

export const beginSuit = (state: SimState, maker: 'shop' | 'lane'): SimState =>
  patchEnclave(replaced(state, 'suit'), { suit: { fitting: 0, on: -1, maker } });

export const fittingToday = (state: SimState): boolean => {
  const { suit } = enclaveOf(state);
  return suit !== null && suit.fitting < FITTINGS && suit.on < state.day;
};

/** After the third one it is his, and so is the way he stands in it. */
export function fit(state: SimState): SimState {
  const { suit } = enclaveOf(state);
  if (!suit || !fittingToday(state)) return state;
  const next = patchEnclave(state, { suit: { ...suit, fitting: suit.fitting + 1, on: state.day } });
  return suit.fitting + 1 < FITTINGS ? next : patchEnclave(own(next, 'suit', 'real'), { suit: null });
}
