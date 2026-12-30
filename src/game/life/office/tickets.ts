import type { CompanyId } from '../../companies.ts';
import { Luck } from './tickets/luck.ts';
import { makeChart, makeCode, makeFormula, makeRoster, makeSlot } from './tickets/figures.ts';
import { makeCable, makeSort, makeTriage } from './tickets/hands.ts';
import { makeApology, makeFiling, makeInvoice, makeMemo, makeRedact, makeStamp } from './tickets/paper.ts';

const MAKERS = {
  formula: makeFormula, sort: makeSort, invoice: makeInvoice, code: makeCode, triage: makeTriage, roster: makeRoster, chart: makeChart,
  apology: makeApology, filing: makeFiling, stamp: makeStamp, cable: makeCable, memo: makeMemo, redact: makeRedact, slot: makeSlot,
} as const;
export type TicketKind = keyof typeof MAKERS;
export type Ticket = ReturnType<typeof MAKERS[TicketKind]>;
export type TicketOf<K extends TicketKind> = Extract<Ticket, { kind: K }>;
export const TICKET_KINDS = Object.keys(MAKERS) as TicketKind[];

interface Meta {
  /** The old program it opens in. */
  program: string;
  subject: string;
  /** How to do it, in one line. */
  how: string;
  /** Seconds an ordinary person needs. */
  par: number;
}

export const TICKETS: Record<TicketKind, Meta> = {
  formula: { program: 'SumSheet 4', subject: 'One total is wrong and nobody will say which', how: 'Find the row that lies, then give it the right formula', par: 25 },
  sort: { program: 'BeltView', subject: 'Send the parcels down the right chute', how: 'Arrow keys, or click a chute', par: 30 },
  invoice: { program: 'BillFold', subject: 'Match the bills to the orders', how: 'Pick an order, then its bill. One bill was never ordered', par: 35 },
  code: { program: 'Line Editor', subject: 'One line is missing', how: 'Try a line, run the tests', par: 25 },
  triage: { program: 'PostMaster', subject: 'The inbox, after the weekend', how: '1 answers now, 2 keeps for later, 3 throws away', par: 30 },
  roster: { program: 'WhoWhen', subject: 'Next week’s rota has holes', how: 'Click the days on and off until it adds up', par: 40 },
  chart: { program: 'PictureChart', subject: 'The boss needs a chart by the end of this sentence', how: 'Choose the one that tells the truth', par: 20 },
  apology: { program: 'PostMaster', subject: 'Say sorry to a client', how: 'One sentence of each kind', par: 25 },
  filing: { program: 'Drawer 3', subject: 'Put the folders back', how: 'Click the gap where the folder belongs', par: 30 },
  stamp: { program: 'FormFeed', subject: 'Expense claims', how: 'Y pays, N does not. The rules are on the card', par: 30 },
  cable: { program: 'Under the desk', subject: 'Find the right plug', how: 'Follow the cable and click its plug', par: 25 },
  memo: { program: 'TypeWright', subject: 'The typist is on leave', how: 'Type what it says. Enter for the next line', par: 40 },
  redact: { program: 'Marker', subject: 'Make this letter safe to send', how: 'Black out what the rule names, then send', par: 30 },
  slot: { program: 'DayPlanner', subject: 'Find one hour in which nobody is busy', how: 'Click the half hour where it starts', par: 25 },
};

/** What each place sends down the pipe. The first ones come more often. */
const DIET: Record<CompanyId, readonly TicketKind[]> = {
  base: ['formula', 'invoice', 'filing', 'memo', 'stamp', 'cable'],
  chai: ['sort', 'code', 'triage', 'apology', 'chart', 'cable'],
  metro: ['chart', 'formula', 'code', 'slot', 'redact', 'triage'],
  sector: ['sort', 'roster', 'invoice', 'formula', 'slot', 'stamp'],
  bharat: ['triage', 'roster', 'sort', 'apology', 'invoice', 'cable'],
  kettle: ['filing', 'stamp', 'memo', 'apology', 'invoice', 'redact'],
  northgate: ['redact', 'stamp', 'invoice', 'formula', 'slot', 'chart'],
  limitless: ['chart', 'memo', 'apology', 'cable', 'slot', 'triage'],
  papaya: ['code', 'cable', 'chart', 'triage', 'slot', 'sort'],
  atlas: ['chart', 'slot', 'redact', 'memo', 'formula', 'roster'],
  sunrise: ['roster', 'cable', 'formula', 'sort', 'code', 'apology'],
  evening: ['apology', 'triage', 'memo', 'roster', 'redact', 'cable'],
};

/** Today's tray: five different ones, most of them in the taste of the house. */
export function queueFor(company: CompanyId, day: number): TicketKind[] {
  const luck = new Luck(day * 7919 + company.length * 131 + company.charCodeAt(0));
  const own = luck.take(DIET[company], 4);
  const other = luck.pick(TICKET_KINDS.filter((kind) => !DIET[company].includes(kind)));
  return luck.shuffle([...own, other]);
}

export const makeTicket = (kind: TicketKind, seed: number, level: number): Ticket => MAKERS[kind](new Luck(seed), level);

export type Grade = 'clean' | 'fine' | 'rough';

/** Clean means nothing wrong and not all day about it. */
export function grade(kind: TicketKind, mistakes: number, seconds: number): Grade {
  if (mistakes >= 3) return 'rough';
  return mistakes === 0 && seconds <= TICKETS[kind].par * 1.5 ? 'clean' : 'fine';
}

export const GRADES: Record<Grade, { share: number; words: readonly string[] }> = {
  clean: { share: 1.2, words: ['Not one mistake. Somebody may frame it.', 'Clean. The system blinked twice, out of respect.', 'Perfect. Do not get used to it.'] },
  fine: { share: 1, words: ['Done. Nobody will ever look at it again.', 'Good enough for the drawer.', 'Closed. It will be back in March.'] },
  rough: { share: 0.5, words: ['Finished, in the sense that it is over.', 'It is done. Best not to print it.', 'Sent. It has your name on it, sadly.'] },
};
