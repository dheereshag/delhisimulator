import type { Luck } from './luck.ts';

// Tickets with numbers in them. Every maker takes some luck and a level from 0 to 5.

const GOODS = ['Staplers', 'Umbrellas', 'Desk fans', 'Tea cups', 'Chairs', 'Printer ink', 'Name badges', 'Door mats', 'Lamps', 'Folders', 'Biscuit tins', 'Extension leads'] as const;

export interface FormulaTicket {
  kind: 'formula';
  rows: { name: string; count: number; price: number; formula: string; value: number }[];
  /** The row that lies. */
  broken: number;
  fixes: string[];
  right: number;
}

/** One total in the column has been typed by a tired person. */
export function makeFormula(luck: Luck, level: number): FormulaTicket {
  const names = luck.take(GOODS, 5 + Math.min(3, Math.floor(level / 2)));
  const broken = luck.int(0, names.length - 1);
  const rows = names.map((name, i) => {
    const count = luck.int(3, 9 + level * 4);
    const price = luck.int(4, 24) * 5;
    return { name, count, price, formula: `=B${i + 2}*C${i + 2}`, value: count * price };
  });
  const row = broken + 2;
  const { count, price, formula } = rows[broken];
  const slips = [
    { formula: `=B${row}+C${row}`, value: count + price },
    { formula: `=B${row}-C${row}`, value: count - price },
    { formula: `=B${row}*10`, value: count * 10 },
  ];
  const [slip, ...others] = luck.shuffle(slips);
  rows[broken] = { ...rows[broken], ...slip };
  const fixes = luck.shuffle([formula, others[0].formula, `=C${row}*C${row}`]);
  return { kind: 'formula', rows, broken, fixes, right: fixes.indexOf(formula) };
}

type Patch = (a: number, b: number) => number;
export const PATCHES = {
  'a + b': (a, b) => a + b, 'a - b': (a, b) => a - b, 'a * b': (a, b) => a * b,
  'floor(a / b)': (a, b) => Math.floor(a / b), 'ceil(a / b)': (a, b) => Math.ceil(a / b), 'a % b': (a, b) => a % b,
  'max(0, a - b)': (a, b) => Math.max(0, a - b), 'min(a, b)': (a, b) => Math.min(a, b), 'max(a, b)': (a, b) => Math.max(a, b),
} as const satisfies Record<string, Patch>;
export type PatchId = keyof typeof PATCHES;

interface Bug { name: string; args: [string, string]; asks: string; right: PatchId; wrong: [PatchId, PatchId]; edge: [number, number] }

const BUGS: readonly Bug[] = [
  { name: 'salaryWithBonus', args: ['salary', 'bonus'], asks: 'Add the bonus to the salary', right: 'a + b', wrong: ['a * b', 'max(a, b)'], edge: [80, 0] },
  { name: 'wages', args: ['hours', 'perHour'], asks: 'Pay every hour at the hourly rate', right: 'a * b', wrong: ['a + b', 'max(a, b)'], edge: [0, 120] },
  { name: 'bill', args: ['price', 'coupon'], asks: 'Take off the coupon. A bill is never below zero', right: 'max(0, a - b)', wrong: ['a - b', 'min(a, b)'], edge: [10, 25] },
  { name: 'canSell', args: ['wanted', 'inStock'], asks: 'Sell what is wanted, but not more than there is', right: 'min(a, b)', wrong: ['max(a, b)', 'a - b'], edge: [9, 0] },
  { name: 'busiestGate', args: ['gateOne', 'gateTwo'], asks: 'Report the busier gate', right: 'max(a, b)', wrong: ['a + b', 'min(a, b)'], edge: [8, 3] },
  { name: 'change', args: ['today', 'yesterday'], asks: 'Change since yesterday. It may be a loss', right: 'a - b', wrong: ['max(0, a - b)', 'a + b'], edge: [3, 8] },
  { name: 'trucksNeeded', args: ['crates', 'perTruck'], asks: 'How many trucks, if no crate stays behind', right: 'ceil(a / b)', wrong: ['floor(a / b)', 'a % b'], edge: [9, 8] },
  { name: 'looseCrates', args: ['crates', 'perBox'], asks: 'Crates left over once the boxes are full', right: 'a % b', wrong: ['ceil(a / b)', 'floor(a / b)'], edge: [8, 8] },
  { name: 'fullTeams', args: ['people', 'perTeam'], asks: 'Only full teams count', right: 'floor(a / b)', wrong: ['ceil(a / b)', 'a % b'], edge: [8, 3] },
];

export interface CodeTicket {
  kind: 'code';
  name: string;
  args: [string, string];
  asks: string;
  choices: PatchId[];
  cases: { a: number; b: number; expected: number }[];
}

export const patched = (id: PatchId, args: readonly [string, string]): string => id.replace(/\ba\b/, args[0]).replace(/\bb\b/, args[1]);

/** One line is missing. The tests know which. */
export function makeCode(luck: Luck, level: number): CodeTicket {
  const { right, wrong, edge, ...bug } = luck.pick(BUGS);
  const b = luck.int(3, 7);
  const inputs = [[b * luck.int(3, 6 + level) + 1, b], edge] as const;
  const cases = inputs.map(([x, y]) => ({ a: x, b: y, expected: PATCHES[right](x, y) }));
  return { kind: 'code', ...bug, choices: luck.shuffle([right, ...wrong]), cases };
}

export const passes = ({ cases }: CodeTicket, id: PatchId): boolean => cases.every(({ a, b, expected }) => PATCHES[id](a, b) === expected);

export interface RosterTicket {
  kind: 'roster';
  people: { name: string; off: number }[];
  days: string[];
  /** People wanted each day, and the most days for anybody. */
  need: number;
  most: number;
}

const TEAM = ['Ajay', 'Bela', 'Chand', 'Dipa', 'Eka', 'Farah', 'Gopi'] as const;

/** Everybody has one day they cannot. Nobody works more than their share. */
export function makeRoster(luck: Luck, level: number): RosterTicket {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].slice(0, level >= 2 ? 5 : 4);
  const people = luck.take(TEAM, 4).map((name, i) => ({ name, off: (i + luck.int(0, 1)) % days.length }));
  return { kind: 'roster', people, days, need: 2, most: days.length === 5 ? 3 : 2 };
}

/** What is still wrong with the plan. Nothing means it can go on the wall. */
export function rosterFaults({ people, days, need, most }: RosterTicket, plan: readonly (readonly boolean[])[]): string[] {
  const faults: string[] = [];
  days.forEach((day, d) => {
    const there = people.filter((_, p) => plan[p][d]).length;
    if (there !== need) faults.push(`${day} has ${there} of ${need}`);
  });
  people.forEach(({ name, off }, p) => {
    const worked = plan[p].filter(Boolean).length;
    if (plan[p][off]) faults.push(`${name} is off on ${days[off]}`);
    if (worked > most) faults.push(`${name} works ${worked} days, ${most} at most`);
  });
  return faults;
}

export type ChartKind = 'line' | 'bars' | 'pie' | 'cut' | 'cake';
export interface ChartTicket { kind: 'chart'; rounds: { asks: string; values: number[]; options: ChartKind[]; right: ChartKind; why: string }[] }

const CHARTS: readonly { asks: string; right: ChartKind; wrong: [ChartKind, ChartKind]; why: string; shape: 'time' | 'parts' | 'things' }[] = [
  { asks: 'Sales over the last eight months', right: 'line', wrong: ['pie', 'cake'], why: 'Time runs along a line', shape: 'time' },
  { asks: 'Which of the five shops sells the most', right: 'bars', wrong: ['line', 'cut'], why: 'Shops are not a journey, and the axis starts at zero', shape: 'things' },
  { asks: 'How one rupee of the budget is split', right: 'pie', wrong: ['line', 'cut'], why: 'Parts of one whole', shape: 'parts' },
  { asks: 'Compare two very similar branches, honestly', right: 'bars', wrong: ['cut', 'cake'], why: 'The other one starts at ninety and makes a hill of a crumb', shape: 'things' },
  { asks: 'Is the queue getting longer through the day', right: 'line', wrong: ['cake', 'pie'], why: 'Getting longer needs a before and an after', shape: 'time' },
  { asks: 'Complaints by floor', right: 'bars', wrong: ['cake', 'line'], why: 'Three dimensions hide the second floor', shape: 'things' },
];

/** The boss wants a picture. Some pictures lie. */
export function makeChart(luck: Luck, level: number): ChartTicket {
  const rounds = luck.take(CHARTS, level >= 2 ? 4 : 3).map(({ asks, right, wrong, why, shape }) => {
    const count = shape === 'time' ? 8 : shape === 'parts' ? 4 : 5;
    const values = Array.from({ length: count }, () => luck.int(20, 95));
    return { asks, values, options: luck.shuffle([right, ...wrong]), right, why };
  });
  return { kind: 'chart', rounds };
}

export interface SlotTicket {
  kind: 'slot';
  hours: number;
  /** Half hours needed. */
  length: number;
  people: { name: string; busy: boolean[] }[];
  /** Every half hour at which it would fit. */
  starts: number[];
}

/** Half hours from ten to six. */
const HALVES = 16;

/** Everybody is free at the same time exactly once or twice a day. */
export function makeSlot(luck: Luck, level: number): SlotTicket {
  const length = level >= 2 ? 3 : 2;
  const free = luck.int(1, HALVES - length - 1);
  const people = luck.take(TEAM, level >= 3 ? 5 : 4).map((name) => ({
    name, busy: Array.from({ length: HALVES }, (_, i) => i < free || i >= free + length ? luck.next() < 0.45 : false),
  }));
  // Whatever else happens to be free gets a dentist.
  const fits = (at: number): boolean => people.every(({ busy }) => busy.slice(at, at + length).every((taken) => !taken));
  for (let at = 0; at + length <= HALVES; at++) {
    if (at !== free && fits(at)) people[at % people.length].busy[at < free ? at : at + length - 1] = true;
  }
  const starts = Array.from({ length: HALVES - length + 1 }, (_, at) => at).filter(fits);
  return { kind: 'slot', hours: HALVES / 2, length, people, starts };
}
