import type { Effects } from '../effects.ts';

/** What things cost on the far side of the metal arch, where nobody can go and ask next door. */
export interface Ware { label: string; minutes: number; effects: Effects; line: string; /** Pleasant the first time on every journey. */ once?: boolean; /** Goes into the cabin bag. */ carry?: { id: string; name: string; kg: number; gift: string; worth: number } }

export const DOSA: Record<string, Ware> = {
  dosa: { label: 'Plain rice crepe', minutes: 7, effects: { cash: -340, hp: 16, energy: 3 }, line: 'Three hundred and forty rupees. I ate the paper cone as well, out of respect for the price.' },
  water: { label: 'Water', minutes: 1, effects: { cash: -90, hp: 4 }, line: 'It is the same water. It has simply been through security.' },
  tea: { label: 'Tea', minutes: 3, effects: { cash: -160, energy: 7, hp: 1 }, line: 'At the stall it costs twelve and has an opinion. This one had a lid.' },
};

export const BOOKS: Record<string, Ware> = {
  novel: { label: 'A thick novel about a family', once: true, minutes: 4, effects: { cash: -499, fun: 8, xp: { smarts: 6 } }, line: 'By page nine everybody had moved to Boston and was sad about it.' },
  phrases: { label: 'Say It Right: 200 phrases', once: true, minutes: 5, effects: { cash: -250, xp: { charm: 8, smarts: 4 } }, line: 'Page one: “Where is the station?” Page two: “My trousers are on fire.” It escalates.' },
  magazine: { label: 'A magazine, only looking', once: true, minutes: 5, effects: { fun: 2 }, line: 'He let me read eleven pages. Then he dusted the magazine while I was still holding it.' },
};

export const DUTY: Record<string, Ware> = {
  chocolate: { label: 'A gold box of chocolates, for whoever hosts you', once: true, minutes: 3, effects: { cash: -1450 }, line: 'It is duty free. It is not free. There is a difference, and I have now paid it.', carry: { id: 'chocolate', name: 'Gold box of chocolates', kg: 0.6, gift: 'host', worth: 1450 } },
  scent: { label: 'Try every perfume', once: true, minutes: 4, effects: { fun: 3, xp: { charm: 2 } }, line: 'Left wrist: a forest. Right wrist: a lawyer. Together: an accident in a forest.' },
};
