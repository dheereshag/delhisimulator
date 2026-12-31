import { asking, FAULTS, lowest, type FaultId, type Listing } from './listings.ts';

/**
 * One table, two people and a pocket calculator that goes to and fro. The seller has a number he will not say, and
 * so many silences before he gets up. A fault that was found is a card, and every card can be played once.
 */
export interface Bargain {
  listing: string;
  /** What the calculator shows. */
  price: number;
  asked: number;
  /** How much of his patience is left, and how much there was. */
  patience: number; most: number;
  /** Faults he knows of and has not mentioned yet. */
  cards: FaultId[];
  /** He can get up and go to the door once. */
  walked: boolean;
  /** What his hands give away: he can come down a lot, a little, or not at all. */
  tell: Tell;
  /** Somebody else’s name in the seller’s telephone. */
  rival: 'none' | 'claimed' | 'real';
  said: string;
  over: 'none' | 'angry' | 'shaken';
}
export type Tell = 'easy' | 'warm' | 'tight';
export type Move = 'silence' | 'offer' | 'walk' | 'mum' | 'shake' | `card:${FaultId}`;

const TELLS: Record<Tell, string> = {
  easy: 'He is stirring his tea, and there is no sugar in it.', warm: 'He looks at the ceiling, where the arithmetic is.', tight: 'He has put the cap back on his pen.',
};
export const tellOf = (tell: Tell): string => TELLS[tell];

/** Between 0 and 1, the same for the same table on the same day. */
export type Roll = (salt: number) => number;

const step = (amount: number): number => Math.round(amount / 500) * 500;

function mood(listing: Listing, price: number, found: readonly string[]): Tell {
  const room = (price - lowest(listing, found)) / asking(listing);
  return room > 0.07 ? 'easy' : room > 0.02 ? 'warm' : 'tight';
}

export function sit(listing: Listing, found: readonly string[], roll: Roll): Bargain {
  const price = asking(listing);
  return {
    listing: listing.id, price, asked: price, patience: listing.patience, most: listing.patience, walked: false,
    cards: listing.faults.filter(id => found.includes(id)), tell: mood(listing, price, []),
    rival: roll(1) < 0.45 ? roll(2) < 0.4 ? 'real' : 'claimed' : 'none', said: `“${listing.seller.why}”`, over: 'none',
  };
}

const floorOf = (listing: Listing, found: readonly string[], cards: readonly string[]): number => lowest(listing, found.filter(id => !cards.includes(id as FaultId)));

function lower(bargain: Bargain, listing: Listing, found: readonly string[], by: number, cards: readonly FaultId[] = bargain.cards): Pick<Bargain, 'price' | 'tell'> {
  const price = Math.max(floorOf(listing, found, cards), step(bargain.price - by));
  return { price, tell: mood(listing, price, found.filter(id => !cards.includes(id as FaultId))) };
}

const SILENT = ['“… I could perhaps look at it again. As a friend.”', '“Why do you not say anything? My wife also does this.”', '“All right. This is a number I have shown to nobody.”'];
const COLD = ['He is also silent. He has had more practice.', '“I can sit as well. I sat through a cricket match for five days once.”'];

/** One move of his, and the answer. Pressing somebody who has nothing left costs patience, and an empty patience costs the house. */
export function play(bargain: Bargain, listing: Listing, found: readonly string[], move: Move, roll: Roll): Bargain {
  if (bargain.over !== 'none') return bargain;
  if (move === 'shake') return { ...bargain, over: 'shaken', said: '“Done. Now drink your tea. A price is not a price before the tea.”' };
  if (move.startsWith('card:')) return card(bargain, listing, found, move.slice(5) as FaultId);
  if (move === 'walk') return walk(bargain, listing, found);
  if (move === 'mum') return mum(bargain, listing, found);
  return move === 'offer' ? offer(bargain, listing, found) : silence(bargain, listing, found, roll);
}

function tire(bargain: Bargain, said: string, by = 1): Bargain {
  const patience = bargain.patience - by;
  return patience > 0 ? { ...bargain, patience, said } : { ...bargain, patience: 0, over: 'angry', said: '“Then buy a tent.” He takes the calculator, the biscuits and his hat.' };
}

function card(bargain: Bargain, listing: Listing, found: readonly string[], id: FaultId): Bargain {
  if (!bargain.cards.includes(id)) return bargain;
  const cards = bargain.cards.filter(other => other !== id);
  return { ...bargain, ...lower(bargain, listing, found, bargain.asked * FAULTS[id].worth, cards), cards, said: `“${FAULTS[id].reply}” But he is already typing.` };
}

function silence(bargain: Bargain, listing: Listing, found: readonly string[], roll: Roll): Bargain {
  if (bargain.tell === 'tight') return tire(bargain, COLD[Math.floor(roll(bargain.patience + 5) * COLD.length)]);
  const next = { ...bargain, ...lower(bargain, listing, found, bargain.asked * (bargain.tell === 'easy' ? 0.035 : 0.02)) };
  // Somebody with time to spare finds a silence restful.
  return roll(bargain.price / 500) < 0.3 ? tire(next, SILENT[0]) : { ...next, said: SILENT[Math.floor(roll(bargain.price / 500 + 3) * SILENT.length)] };
}

/** A figure of his own on the calculator: twice as far as a silence, and rude when there is nothing left to give. */
function offer(bargain: Bargain, listing: Listing, found: readonly string[]): Bargain {
  if (bargain.tell === 'tight') return tire(bargain, '“This is not a number. This is a telephone code.”', 2);
  return tire({ ...bargain, ...lower(bargain, listing, found, bargain.asked * (bargain.tell === 'easy' ? 0.06 : 0.03)) }, '“You will ruin me. Look, I am typing with a shaking hand.”');
}

/** Getting up is the strongest thing one can say. It works once, and not when somebody else is sitting on the stairs. */
function walk(bargain: Bargain, listing: Listing, found: readonly string[]): Bargain {
  if (bargain.walked) return tire(bargain, '“The door has not moved since last time.”', 2);
  if (bargain.rival === 'real') return { ...bargain, walked: true, over: 'angry', said: 'He lets you go. On the stairs you meet a couple with a tape measure and a cheque.' };
  const next = { ...bargain, walked: true, ...lower(bargain, listing, found, bargain.asked * (bargain.tell === 'tight' ? 0.01 : 0.05)) };
  return { ...next, said: next.price < bargain.price ? '“Wait, wait, wait. Sit. Who leaves before the biscuits?”' : '“Go with God. Mind the third step.” You come back for your helmet, and sit down again.' };
}

/** Putting her on the loudspeaker is a last resort for both sides. */
function mum(bargain: Bargain, listing: Listing, found: readonly string[]): Bargain {
  const floor = floorOf(listing, found, bargain.cards);
  const price = Math.max(floor, step(bargain.price - bargain.asked * 0.025));
  return { ...tire({ ...bargain, price, tell: mood(listing, price, found.filter(id => !bargain.cards.includes(id as FaultId))) }, '“Yes, sister. No, sister. He looks thin, yes. I will take something off.”') };
}

/** What the talk was worth, for the card at the end. */
export const saved = ({ asked, price }: Bargain): number => asked - price;

export interface TableView { bargain: Bargain; seller: string; title: string }

/** Sitting down again after another look at the walls. Whatever he has found since then is a new card. */
export function resume(table: Bargain, listing: Listing, before: readonly string[], found: readonly string[]): Bargain {
  const fresh = listing.faults.filter(id => found.includes(id) && !before.includes(id));
  return { ...table, cards: [...table.cards, ...fresh], said: '“I kept your chair warm. I have also counted the biscuits.”' };
}
