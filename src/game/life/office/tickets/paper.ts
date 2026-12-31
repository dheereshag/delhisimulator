import type { Luck } from './luck.ts';

// Tickets made of paper, or of something that would rather be paper.

const CLIENTS = [
  'Apex Pickles', 'Bluebird Cabs', 'City Zoo', 'Delta Lamps', 'Eastern Mops', 'Fine Shirts', 'Golden Taps', 'Happy Dental', 'Ivory Pianos',
  'Jolly Tyres', 'King Cement', 'Lucky Locks', 'Metro Mangoes', 'Noble Socks', 'Orbit Fans', 'Pearl Ices', 'Quick Glass', 'Royal Brooms',
] as const;

export interface InvoiceTicket {
  kind: 'invoice';
  orders: { client: string; amount: number }[];
  /** Positions of the matching order, or null for the bill nobody ordered. */
  invoices: { client: string; amount: number; order: number | null }[];
}

/** Orders on the left, bills on the right. One bill is an invention. */
export function makeInvoice(luck: Luck, level: number): InvoiceTicket {
  const clients = luck.take(CLIENTS, 4 + Math.min(2, Math.floor(level / 2)));
  const orders = clients.map((client) => ({ client, amount: luck.int(12, 99) * 100 + luck.int(1, 9) * 10 }));
  const matches: InvoiceTicket['invoices'] = orders.map((order, i) => ({ ...order, order: i }));
  const copied = luck.pick(orders);
  // Same name, two digits swapped: the oldest trick in the drawer.
  const extra = { client: copied.client, amount: copied.amount + luck.pick([900, -900, 90, -90]), order: null };
  return { kind: 'invoice', orders, invoices: luck.shuffle([...matches, extra]) };
}

export interface FilingTicket { kind: 'filing'; drawer: string[]; folders: string[] }

/** The drawer is in order. The folders on the desk are not. */
export function makeFiling(luck: Luck, level: number): FilingTicket {
  const picked = luck.take(CLIENTS, 9 + Math.min(4, level));
  const folders = picked.slice(0, 4 + Math.floor(level / 3));
  const drawer = picked.filter((name) => !folders.includes(name)).sort();
  return { kind: 'filing', drawer, folders };
}

/** Where a folder belongs: in front of the drawer's folder with this index. */
export const placeOf = (drawer: readonly string[], folder: string): number => drawer.filter((name) => name < folder).length;

export interface Claim { who: string; what: string; amount: number; receipt: boolean; ok: boolean }
export interface StampTicket { kind: 'stamp'; limit: number; claims: Claim[] }

const ALLOWED = ['Taxi to a client', 'Lunch with a client', 'Printer paper', 'Train ticket', 'Courier'] as const;
const NEVER = ['Haircut', 'Fish tank', 'Birthday balloons', 'Gym shoes', 'Lottery tickets'] as const;
const STAFF = ['Ajay', 'Bela', 'Chand', 'Dipa', 'Eka', 'Farah', 'Gopi', 'Hema', 'Irfan'] as const;

/** Three rules on a card and a pile of claims. */
export function makeStamp(luck: Luck, level: number): StampTicket {
  const limit = luck.pick([500, 800, 1000]);
  const count = 6 + Math.min(3, level);
  const claims = luck.take(STAFF, count).map((who, i): Claim => {
    const fault = i % 2 ? luck.int(0, 2) : -1;
    const what = luck.pick(fault === 0 ? NEVER : ALLOWED);
    const amount = fault === 1 ? limit + luck.int(1, 9) * 10 : luck.int(5, limit / 10) * 10;
    return { who, what, amount, receipt: fault !== 2, ok: fault === -1 };
  });
  return { kind: 'stamp', limit, claims: luck.shuffle(claims) };
}

export interface RedactTicket { kind: 'redact'; rule: string; words: { text: string; secret: boolean }[] }

const LETTERS: readonly string[] = [
  'Dear board, the new *lift* will cost *₹420,000* and arrives from *Pune* in the care of *Mr. Lobo* who asks for a ladder.',
  'We met *Ms. Batra* at the *Hotel Rainbow* where she offered *₹95,000* for the name and *₹200* for the logo.',
  'The thief of the good stapler is *Gopi* from the third floor, seen by *Hema* on *Tuesday* with ink on both hands.',
  'Please pay *Dr. Rao* a sum of *₹18,500* for looking at the roof and *₹40* for looking worried on *Friday* evening.',
  'The merger with *Golden Taps* is off since *Mr. Pinto* sat on the model and *Ms. Sethi* laughed for *four* minutes.',
];

/** Black out what is between the lines. Rule: names, places, days and sums of money. */
export function makeRedact(luck: Luck, level: number): RedactTicket {
  const letters = luck.take(LETTERS, level >= 3 ? 2 : 1).join(' ');
  const words = letters.split(/(\*[^*]+\*)|\s+/).filter(Boolean).map((text) => {
    const secret = /^\*(?!lift|four)/.test(text);
    return { text: text.replaceAll('*', ''), secret };
  });
  return { kind: 'redact', rule: 'Names, places, days and sums of money', words };
}

export interface ApologyTicket { kind: 'apology'; client: string; wrong: string; parts: { options: string[]; right: number; hint: string }[] }

const MISHAPS = ['Forty chairs arrived without legs', 'The invoice was sent eleven times', 'The hold music played for two hours', 'We delivered to your neighbour. Again', 'Your name was printed as “Dear Sir or Madame Tussaud”'] as const;

const PARTS: readonly { right: string[]; wrong: string[]; hint: string }[] = [
  { right: ['We made a mistake, and it cost you a morning.', 'This was our fault, start to finish.'], wrong: ['We are sorry if you felt inconvenienced.', 'As you failed to notice in clause nine,', 'Mistakes were made, by history.'], hint: 'An apology with an “if” is not one' },
  { right: ['A new delivery leaves today at four.', 'It will be right by noon tomorrow. I am checking it myself.'], wrong: ['We are looking into looking into it.', 'It will be sorted soon, or at some point.', 'Our system is down, spiritually.'], hint: 'Say what happens, and when' },
  { right: ['Here is my direct number. Aman.', 'You will not have to ask twice. Aman.'], wrong: ['Do not reply to this email.', 'Have you heard about our premium plan?', 'Kindly rate this apology.'], hint: 'End with a person' },
];

/** Three sentences. Two out of three ways to say each of them make it worse. */
export function makeApology(luck: Luck): ApologyTicket {
  const parts = PARTS.map(({ right, wrong, hint }) => {
    const good = luck.pick(right);
    const options = luck.shuffle([good, ...luck.take(wrong, 2)]);
    return { options, right: options.indexOf(good), hint };
  });
  return { kind: 'apology', client: luck.pick(CLIENTS), wrong: luck.pick(MISHAPS), parts };
}

export interface MemoTicket { kind: 'memo'; lines: string[] }

const MEMOS = [
  'The lift is for people. The trolley can take the stairs.', 'Whoever took the blue mug knows what they did.', 'Monday is cancelled due to a lack of interest.',
  'The third floor will smell of paint until Friday.', 'Please label your lunch, or it becomes our lunch.', 'The printer is not broken. It is thinking.',
  'Visitors must sign in, sign out and mean it.', 'The fire drill at four is a drill. The one at five is not.',
] as const;

/** The typist is on leave. */
export const makeMemo = (luck: Luck, level: number): MemoTicket => ({ kind: 'memo', lines: luck.take(MEMOS, level >= 2 ? 3 : 2) });

/** Keys that differ from the text, counting what is missing. */
export function typos(wanted: string, typed: string): number {
  let row = Array.from({ length: typed.length + 1 }, (_, i) => i);
  for (let i = 1; i <= wanted.length; i++) {
    const next = [i];
    for (let j = 1; j <= typed.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(wanted[i - 1] !== typed[j - 1])));
    row = next;
  }
  return row[typed.length];
}
