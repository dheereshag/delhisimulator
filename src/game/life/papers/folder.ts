import { holds, paperOf, papersOf, patchPapers, receive, type Paper, type PaperId } from '../papers.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';

/** How each paper is called, and what somebody who reads slowly will find on it. */
export const PAPER: Record<PaperId, { name: string; proves: string; lines: readonly string[]; note: string }> = {
  card: { name: 'Identity card', proves: 'Who you are', lines: ['Name: Aman', 'Born: 14 March 1999', 'Address: the old one, at home'], note: 'The address is where you grew up. It proves who you are and not where you live.' },
  certificate: { name: 'School certificate', proves: 'When you were born', lines: ['Name: Aman', 'Born: 14 March 1999', 'Conduct: improving'], note: 'One round stain, two centimetres. It smells of cardamom.' },
  birth: { name: 'Birth certificate, copy', proves: 'When you were born', lines: ['Name: Aman', 'Born: 14 March 1999', 'Weight: corrected'], note: 'From the records window. The seal is only a little crooked.' },
  agreement: { name: 'Rent agreement', proves: 'Where you live', lines: ['Guest: Aman', 'Room 11, Lane No. 9', 'The word “tenant” does not occur'], note: 'She prefers “guest”. The law does not mind.' },
  passbook: { name: 'Bank passbook, stamped', proves: 'Where you live', lines: ['Name: Aman', 'Room 11, Lane No. 9', 'Yamuna Bank, with a stamp'], note: 'Somebody at the bank typed this with both elbows.' },
  letter: { name: 'Sushma aunty’s letter', proves: 'That you are a good boy', lines: ['To whom it concerns', 'He is quiet, mostly', 'He pays, mostly'], note: 'Helps when nobody was at home. Never replaces anything.' },
  photos: { name: 'Photographs, two', proves: 'That you have ears', lines: ['White background', 'Both ears', 'No joy'], note: 'The rules ask for ears. They do not say why.' },
  copies: { name: 'Photocopies', proves: 'That the others exist', lines: ['One of everything', 'Signed at the bottom', 'Two of the card, to be safe'], note: 'Three rupees a page. Rain is their natural enemy.' },
  leave: { name: 'Leave letter', proves: 'That somebody expects you back', lines: ['Aman may go', 'Aman will return', 'Aman knows this'], note: 'From work, or from Mum, who is stricter.' },
};

/** The bank hears every name once and writes down what it heard. */
export const misspelt = (name: string): string => /[aeiou]/.test(name.slice(1)) ? name[0] + name.slice(1).replace(/[aeiou]/, '$&$&') : name + 'a';

/** What is spelt wrong is only spelt wrong on one of them, and one has to look. */
export function linesOf(state: SimState, id: PaperId): readonly string[] {
  const { name } = state.life.body;
  const wrong = paperOf(state, id)?.flaw === 'name';
  return PAPER[id].lines.map(line => line.replace('Aman', wrong ? misspelt(name) : name));
}

/** Four questions are asked at Counter B, and each can be answered by more than one paper. */
export const NEEDS = [
  { id: 'identity', label: 'Proof of identity', short: 'Identity', by: ['card'] },
  { id: 'born', label: 'Proof of date of birth', short: 'Date of birth', by: ['certificate', 'birth'] },
  { id: 'address', label: 'Proof of present address', short: 'Address', by: ['agreement', 'passbook'] },
  { id: 'photos', label: 'Two photographs, ears visible', short: 'Photographs', by: ['photos'] },
  { id: 'copies', label: 'Photocopies of everything', short: 'Photocopies', by: ['copies'] },
] as const satisfies readonly { id: string; label: string; short: string; by: readonly PaperId[] }[];
export type NeedId = typeof NEEDS[number]['id'];

/** The paper that answers a question best: one without a mistake in it, if he has one. */
export function answerFor(state: SimState, need: NeedId): PaperId | null {
  const options: readonly PaperId[] = NEEDS.find(({ id }) => id === need)!.by;
  const held = options.filter(id => holds(state, id));
  return held.find(id => paperOf(state, id)!.flaw !== 'name') ?? held[0] ?? null;
}

/** What he can lay on Counter B, in the order of his sleeves. */
export const sleeves = (state: SimState): PaperId[] => papersOf(state).order.filter(id => id !== 'leave' && holds(state, id));

export const missing = (state: SimState): NeedId[] => NEEDS.filter(({ id }) => !answerFor(state, id)).map(({ id }) => id);

/** Two of his papers do not agree about who he is. */
export function clash(state: SimState): PaperId | null {
  const used = NEEDS.map(({ id }) => answerFor(state, id));
  return used.find(id => id && paperOf(state, id)!.flaw === 'name') ?? null;
}

export const complete = (state: SimState): boolean => !missing(state).length && !clash(state);

/** Copies are of what there is on the day. A paper that came later is not among them. */
export function outdatedCopies(state: SimState): boolean {
  const copies = paperOf(state, 'copies');
  return !!copies && (['identity', 'born', 'address'] as const).some(need => {
    const id = answerFor(state, need);
    return id !== null && paperOf(state, id)!.day > copies.day;
  });
}

// --- Where they come from ---

export const PRICES = { post: 60, birth: 20, typist: 350, photos: 80, copy: 3 } as const;
/** Days until each of them has been sent, stamped or corrected. */
export const POST_DAYS = 2;
export const BANK_DAYS = 1;

export const expected = (state: SimState, id: PaperId): number | null => papersOf(state).coming.find(({ paper }) => paper === id)?.day ?? null;

function order(state: SimState, paper: PaperId, days: number, flaw: Paper['flaw'] = null): SimState {
  if (expected(state, paper) !== null) return state;
  return patchPapers(state, { coming: [...papersOf(state).coming, { paper, day: state.day + days, flaw }] });
}

export const askMaa = (state: SimState): SimState =>
  holds(state, 'certificate') || expected(state, 'certificate') !== null || state.balanceInr < PRICES.post ? state : applyEffects(order(state, 'certificate', POST_DAYS, 'stain'), { cash: -PRICES.post, friends: { mom: 10 } });

/** The first one always has a mistake in it. A correction is the same thing again with an apology. */
export const askBank = (state: SimState): SimState => order(state, 'passbook', BANK_DAYS, holds(state, 'passbook') ? null : 'name');

/** For an embassy. Somebody has to want him back, and it can be the office. */
export const askLeaveLetter = (state: SimState): SimState => holds(state, 'leave') ? state : order(state, 'leave', 1);

/** Tomorrow, in the ordinary way and for the ordinary fee. */
export const askRecords = (state: SimState): SimState =>
  expected(state, 'birth') !== null || state.balanceInr < PRICES.birth ? state : applyEffects(order(state, 'birth', 1), { cash: -PRICES.birth });

/** Everything that arrives with the morning. */
export function deliver(state: SimState): { state: SimState; arrived: PaperId[] } {
  const { coming } = papersOf(state);
  const now = coming.filter(({ day }) => day <= state.day);
  if (!now.length) return { state, arrived: [] };
  const rest = patchPapers(state, { coming: coming.filter(one => !now.includes(one)) });
  return { state: now.reduce((next, { paper, flaw }) => receive(next, paper, flaw), rest), arrived: now.map(({ paper }) => paper) };
}

/** One of everything there is to copy. */
export function copyCost(state: SimState): number {
  const originals = (['card', 'certificate', 'birth', 'agreement', 'passbook'] as const).filter(id => holds(state, id));
  return originals.length ? (originals.length + 1) * PRICES.copy : 0;
}

export function photocopy(state: SimState): SimState {
  const cost = copyCost(state);
  return !cost || state.balanceInr < cost ? state : applyEffects(receive(state, 'copies'), { cash: -cost });
}

export const photograph = (state: SimState): SimState =>
  state.balanceInr < PRICES.photos ? state : applyEffects(receive(state, 'photos'), { cash: -PRICES.photos });
