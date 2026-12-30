import type { CastId } from '../../art/gig/cast.ts';
import type { Stall } from '../stall.ts';

export type SpotId = 'market' | 'metro' | 'campus';

export interface Pitch {
  name: string;
  blurb: string;
  /** Paid once. Coming back later costs only the cart man. */
  deposit: number;
  rent: number;
  from: number;
  to: number;
  /** Reputation the landlord wants to have heard of. */
  known: number;
  /** How quickly a higher price sends people away. */
  tight: number;
  crowd: (hour: number, weekday: number) => number;
}

/** A bump of people around an hour of the day. */
const peak = (hour: number, at: number, width: number, height: number): number => height * Math.exp(-(((hour + 0.5 - at) / width) ** 2));

/** Cups an hour at an ordinary price, in ordinary weather, for a stall that people have heard of. */
export const PITCHES: Record<SpotId, Pitch> = {
  market: {
    name: 'The market', blurb: 'Shoppers and old friends. Busiest on Sundays.', deposit: 0, rent: 40, from: 7, to: 22, known: 0, tight: 0.14,
    crowd: (hour, day) => (5 + peak(hour, 9, 1.8, 6) + peak(hour, 18.5, 2.4, 9)) * (day === 0 ? 1.25 : day === 1 ? 0.86 : 1),
  },
  metro: {
    name: 'The metro station', blurb: 'Under a tree, across the crossing from the gates. Two floods a day, thin weekends.', deposit: 6000, rent: 90, from: 6, to: 21, known: 45, tight: 0.12,
    crowd: (hour, day) => (2.4 + peak(hour, 8.8, 1.5, 15) + peak(hour, 18.4, 1.7, 14)) * (day === 0 ? 0.45 : day === 6 ? 0.7 : 1.08),
  },
  campus: {
    name: 'The office campus', blurb: 'They pay with a wave of the phone and never look at the price. Dead on weekends.', deposit: 9000, rent: 110, from: 9, to: 19, known: 60, tight: 0.09,
    crowd: (hour, day) => (6.5 + peak(hour, 11, 1.2, 14) + peak(hour, 16, 1.4, 16)) * (day === 0 ? 0.08 : day === 6 ? 0.25 : 1.05),
  },
};

export const pitchOf = ({ spot }: Pick<Stall, 'spot'>): Pitch => PITCHES[spot as SpotId] ?? PITCHES.market;

export interface Upgrade { name: string; price: number; does: string; needs?: UpgradeId }

export const OPENING = 12_000;
export const PRACTICE = 3;

export const UPGRADES = {
  stove: { name: 'Second stove', price: 14_000, does: 'A longer counter and twice the chai. The queue stops walking away.' },
  bench: { name: 'Benches', price: 2_400, does: 'People who sit order again.' },
  board: { name: 'Menu board', price: 1_200, does: 'Fewer questions, more bread and butter.' },
  sign: { name: 'Painted sign', price: 900, does: 'A name of its own, by the man who paints trucks.' },
  awning: { name: 'Awning', price: 3_200, does: 'Somewhere to stand when it rains.' },
  lights: { name: 'String lights', price: 1_800, does: 'Brings the evening crowd across the road.' },
  icebox: { name: 'Ice box', price: 2_800, does: 'Lemon water on hot days, when nobody wants chai.' },
  samosa: { name: 'Samosa counter', price: 6_000, does: 'One in six wants something to hold in the other hand.' },
  speaker: { name: 'Speaker', price: 2_200, does: 'Old songs. People wait longer without noticing.' },
} as const satisfies Record<string, Upgrade>;
export type UpgradeId = keyof typeof UPGRADES;

export const has = ({ upgrades }: Pick<Stall, 'upgrades'>, id: UpgradeId): boolean => upgrades.includes(id);

/** Every lamp, bench and basket takes up road, and the road has an owner. */
export const PER_THING = 10;
export const rentOf = (stall: Pick<Stall, 'spot' | 'upgrades'>): number => pitchOf(stall).rent + stall.upgrades.length * PER_THING;

/** What comes in the morning, in cups to a pack. */
export const SUPPLIES = {
  milk: { name: 'Milk', unit: 'litre', units: 'litres', price: 60, cups: 20, most: 16 },
  tea: { name: 'Tea', unit: 'packet', units: 'packets', price: 120, cups: 80, most: 6 },
  ginger: { name: 'Ginger', unit: 'bag', units: 'bags', price: 20, cups: 40, most: 8 },
} as const;
export type SupplyId = keyof typeof SUPPLIES;

export const PRICES = { from: 5, to: 20, fair: 11 } as const;

export interface Helper {
  name: string;
  /** Who they are drawn as. */
  look: CastId;
  wage: number;
  /** Cups an hour compared with him, how much people like them, and the share of milk that ends up on the floor. */
  pace: number;
  kind: number;
  waste: number;
  about: string;
  habit: string;
  /** Hours they are not there, whatever the wage. */
  away?: (weekday: number, hour: number) => boolean;
}

export const HELPERS = {
  babloo: { name: 'Bablu', look: 'sonu', wage: 110, pace: 1, kind: 6, waste: 0.09, about: 'Nineteen, whistles, knows every song and drops one glass in ten.', habit: 'Breaks glasses' },
  sunita: { name: 'Sunita', look: 'zareena', wage: 130, pace: 1.05, kind: 4, waste: 0.01, about: 'Counts change without looking. Goes to evening school on Wednesdays.', habit: 'Leaves at six on Wednesdays', away: (day, hour) => day === 3 && hour >= 18 },
  dixit: { name: 'Mr. Dixit', look: 'gopal', wage: 115, pace: 0.8, kind: 13, waste: 0.02, about: 'Thirty-six years on the railways. Slow hands, long stories, and people come for the stories.', habit: 'Tells stories' },
  farhan: { name: 'Farhan', look: 'asif', wage: 170, pace: 1.35, kind: 0, waste: 0.03, about: 'Faster than the pan. Mondays begin when Farhan says so.', habit: 'An hour late on Mondays', away: (day, hour) => day === 1 && hour < 10 },
} as const satisfies Record<string, Helper>;
export type HelperId = keyof typeof HELPERS;

export const helperOf = ({ staff }: Pick<Stall, 'staff'>): Helper | null => staff ? HELPERS[staff.id as HelperId] ?? null : null;
