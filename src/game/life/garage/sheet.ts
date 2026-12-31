import { modelOf, type ModelId } from './catalogue.ts';

/** Who gets the money on a line. */
export type Share = 'vehicle' | 'tax' | 'dealer' | 'air';
/** What the player calls a line: nobody can change it, the shop can, or it does not exist. */
export type Mark = 'fixed' | 'theirs' | 'air';

export interface Line {
  id: string;
  label: string;
  /** What it says in brackets, or how it was worked out. */
  note?: string;
  amount: number;
  /** What it said before the pencil went through it. */
  was?: number;
  share: Share;
  /** Added by hand in blue ballpoint. */
  inked?: boolean;
  truth: Mark;
  /** What is left once the shop has been caught: 0 for air. */
  honest: number;
}

const round = Math.round;

/** Price with GST: what every percentage after it is counted on. */
export function exShowroom(id: ModelId): number {
  const { base, gst } = modelOf(id).price;
  return round(base * (1 + gst / 100));
}

/** Everything that has to be paid, by somebody who has never met a salesman. */
export function printedLines(id: ModelId): Line[] {
  const { fuel, price: { base, gst, road, plate, insurance, green = 0, source = 0 } } = modelOf(id);
  const ex = exShowroom(id);
  const electric = fuel === 'electric';
  const fixed = (line: Pick<Line, 'id' | 'label' | 'note' | 'amount'>, share: Share = 'tax'): Line => ({ ...line, share, truth: 'fixed', honest: line.amount });
  return [
    fixed({ id: 'vehicle', label: 'Vehicle', note: 'before tax', amount: base }, 'vehicle'),
    fixed({ id: 'gst', label: `Sales tax ${gst}%`, note: gst === 5 ? 'electric rate' : gst === 40 ? 'the big rate' : 'the usual rate', amount: ex - base }),
    fixed({ id: 'road', label: `Road tax ${road}%`, note: road ? 'Delhi, on the price with sales tax' : 'electric, nil until 31 March 2030', amount: round(ex * road / 100) }),
    fixed({ id: 'plate', label: electric && !road ? 'Number plate' : 'Registration and plate', note: electric && !road ? 'registration fee nil' : 'one plate, two screws', amount: plate }),
    fixed({ id: 'green', label: 'Green levy', note: 'yes, a real one', amount: green }),
    fixed({ id: 'source', label: 'Tax collected at source 1%', note: 'comes back, in July, to the patient', amount: round(ex * source / 100) }),
    fixed({ id: 'insurance', label: 'Insurance, one year', note: 'the insurer’s price', amount: insurance }, 'dealer'),
  ].filter(({ id: line, amount }) => amount > 0 || line === 'road');
}

export const total = (lines: readonly Line[]): number => lines.reduce((sum, { amount }) => sum + amount, 0);

/** The price nobody can argue with. */
export const onRoad = (id: ModelId): number => total(printedLines(id));

/** Where the money goes, for the bar at the foot of the page. */
export function split(lines: readonly Line[]): Record<Share, number> {
  const shares: Record<Share, number> = { vehicle: 0, tax: 0, dealer: 0, air: 0 };
  for (const { share, amount } of lines) if (amount > 0) shares[share] += amount;
  return shares;
}

interface Trick {
  id: string;
  label: string;
  note: string;
  /** Percent of the price with GST. */
  percent: number;
  /** Share of it that survives once it has been noticed: 0 means it was never there. */
  honest: number;
  /** Only for these. */
  electric?: boolean;
  /** What he says when it is called what it is. */
  caught: string;
}

/** Written on the sheet by hand, in the time it takes to say good morning. */
export const TRICKS: readonly Trick[] = [
  { id: 'handling', label: 'Handling charges', note: 'for handling', percent: 2.4, honest: 0, caught: 'Handling is for the handling. Who handled it? ... I will remove it.' },
  { id: 'kit', label: 'Essential kit', note: 'mats, a guard, a perfume called Success', percent: 4.5, honest: 0.35, caught: 'The mats are real, sir. The guard is mostly real. I will take off the Success.' },
  { id: 'file', label: 'Fast file movement', note: 'the file has legs', percent: 1.2, honest: 0, caught: 'The file will walk by itself, then. It is good for a file.' },
  { id: 'warranty', label: 'Extended peace of mind', note: 'years four and five', percent: 3, honest: 0.55, caught: 'Peace of mind has a dealer price also. There. Now it is only a warranty.' },
  { id: 'waiting', label: 'Priority in the queue', note: 'six weeks waiting, for you two', percent: 2, honest: 0, caught: 'There are eleven in the yard. You have seen the yard. Fine.' },
  { id: 'polish', label: 'Ceramic diamond coating', note: 'also protects from evil eyes', percent: 3.2, honest: 0.3, caught: 'It is a polish. It is a very good polish. This is the price of a polish.' },
  { id: 'cess', label: 'Green mobility charge', note: 'government, sir, what can I do', percent: 1.5, honest: 0, electric: true, caught: 'You have read the notification. Nobody has read the notification.' },
  { id: 'evroad', label: 'Road tax, provisional', note: 'refundable, they say', percent: 3, honest: 0, electric: true, caught: 'Until March 2030, nil. You are right. My pen is from an older government.' },
];

/** Percent the shop adds to an insurer’s price for picking up the phone. */
const COMMISSION = 20;

function inked(id: ModelId, { id: trick, label, note, percent, honest }: Trick): Line {
  const amount = Math.max(60, round(exShowroom(id) * percent / 1000) * 10);
  return { id: trick, label, note, amount, share: honest ? 'dealer' : 'air', inked: true, truth: honest ? 'theirs' : 'air', honest: round(amount * honest / 10) * 10 };
}

/** The sheet as it is handed over. `roll` is 0 to 1 for this shop on this day, `tricks` how many lines he adds. */
export function salesSheet(id: ModelId, roll: number, tricks: number): Line[] {
  const electric = modelOf(id).fuel === 'electric';
  const pool = TRICKS.filter(trick => !trick.electric || electric);
  const start = Math.floor(roll * pool.length);
  // Five shares no factor with either pool, so no trick comes up twice.
  const added = Array.from({ length: Math.min(tricks, pool.length) }, (_, i) => inked(id, pool[(start + i * 5) % pool.length]));
  return [...printedLines(id).map(line => line.id === 'insurance' ? padded(line) : line), ...added];
}

function padded(line: Line): Line {
  return { ...line, note: 'arranged by us, no trouble to you', amount: round(line.amount * (1 + COMMISSION / 100)), truth: 'theirs' };
}

/** Lines that only turn up on a used-car sheet. */
const CAUGHT: Record<string, string> = {
  vehicle: 'You looked under everything. Nobody looks under everything. Yes. That comes off.',
  poetry: 'You cannot put a price on emotion, sir. ... Apparently you can. It is nothing.',
};
export const caughtLine = (id: string): string | undefined => TRICKS.find(trick => trick.id === id)?.caught ?? CAUGHT[id];
