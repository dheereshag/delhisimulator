import type { Country } from '../journey.ts';

/** Six pictures, five countries. */
export const LANDS = {
  tokyo: { name: 'Tokyo', country: 'japan', at: [92, 186], first: 'Two thousand people crossed the road at once, and nobody touched anybody. I have lived in Delhi all my life. I did not know this was allowed.' },
  kyoto: { name: 'Kyoto', country: 'japan', at: [150, 206], first: 'The bamboo creaks like a door in an old house. I am whispering, and nobody has asked me to.' },
  alps: { name: 'Lakeside', country: 'switzerland', at: [84, 184], first: 'It looks like the calendar in Mr. Gupta’s shop. I always thought somebody had painted that.' },
  singapore: { name: 'Singapore', country: 'singapore', at: [66, 182], first: 'The air is warm soup with orchids in it. Even the traffic smells of flowers. I do not trust it yet.' },
  dubai: { name: 'Dubai', country: 'emirates', at: [60, 182], first: 'Boats made of wood in front of towers made of money. And every second voice sounds like my lane.' },
  london: { name: 'London', country: 'britain', at: [70, 186], first: 'It is raining, but politely. Everybody walks as if it were not happening.' },
} as const satisfies Record<string, { name: string; country: Country; at: readonly [x: number, y: number]; first: string }>;

export type Land = keyof typeof LANDS;
export const LAND_IDS = Object.keys(LANDS) as Land[];
export const isLand = (id: string | null | undefined): id is Land => !!id && Object.hasOwn(LANDS, id);

/** Where he comes out of the airport train. Points are on the picture of that stage. */
export const ARRIVES: Readonly<Record<Country, Land>> = { japan: 'tokyo', switzerland: 'alps', singapore: 'singapore', emirates: 'dubai', britain: 'london' };
export const landsOf = (country: Country): Land[] => LAND_IDS.filter(id => LANDS[id].country === country);

export interface Cash {
  /** In front of the number, and how many rupees one of them is. */
  sign: string;
  rate: number;
  /** What a careful day costs in rupees, bed included. */
  day: number;
}

export const CASH: Readonly<Record<Country, Cash>> = {
  japan: { sign: '¥', rate: 0.57, day: 5200 },
  switzerland: { sign: 'CHF ', rate: 110, day: 9500 },
  singapore: { sign: 'S$', rate: 68, day: 4600 },
  emirates: { sign: 'AED ', rate: 24, day: 3900 },
  britain: { sign: '£', rate: 118, day: 7200 },
};

/** The only currency he can feel in his stomach. */
export const PLATE_OF_MOMOS = 80;

export const local = (country: Country, price: number): string => {
  const whole = Number.isInteger(price) ? price.toLocaleString('en-US') : price.toFixed(2);
  return CASH[country].sign + whole;
};
export const inRupees = (country: Country, price: number): number => Math.round(price * CASH[country].rate);
export const inMomos = (rupees: number): number => Math.max(1, Math.round(rupees / PLATE_OF_MOMOS));
