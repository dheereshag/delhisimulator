import * as z from 'zod';
import type { SimState } from '../types.ts';
import { ACRE_IDS, PLACES, type AcreId } from '../art/country/acres.ts';
import { gearSchema, landSchema, powerSchema } from './farm/state.ts';
import { holding } from './loans.ts';

export const CROP_IDS = ['mustard', 'wheat', 'potatoes', 'carrots', 'tomatoes', 'sugarcane', 'okra', 'cotton', 'rice', 'marigold'] as const;
export type CropId = typeof CROP_IDS[number];

const day = z.int().min(0).default(0);
const share = z.number().min(0).max(1);
const count = z.int().min(0).default(0);

/** Throws of seed along a strip, there and back. */
export const THROWS = 24;
/** Places along a furrow where its wobble is written down. */
export const SAMPLES = 24;

const stripSchema = z.object({
  /** How far each pass of the plough strayed, in pixels, from the west end. Two passes make a strip. */
  furrows: z.array(z.array(z.number())).max(2).default([]),
  crop: z.enum(CROP_IDS).nullable().default(null),
  /** 1 for every throw that landed, 0 for every gap. */
  seeds: z.array(share).default([]),
  sownOn: day,
  /** Litres in the ground this morning, and whatever he has poured on since. */
  wet: z.number().min(0).default(90),
  /** How many days' worth of growing it has lost to thirst, and to wet feet. */
  dry: z.number().min(0).default(0),
  soaked: z.number().min(0).default(0),
  /** Share of the crop that birds, floods and late harvests have had. */
  lost: share.default(0),
  pickings: count,
  pickedOn: day,
});
export type Strip = z.infer<typeof stripSchema>;
export const emptyStrip = (): Strip => stripSchema.parse({});

const personSchema = z.object({ metOn: day, talkedOn: day, chapter: count, chapterOn: day });
export type Known = z.infer<typeof personSchema>;

const roadSchema = z.object({
  /** Index into ROAD_STEPS in farm/road.ts. */
  step: count,
  stepOn: day,
  photos: z.array(z.string()).default([]),
  signed: z.array(z.string()).default([]),
  /** The information request has been sent, and is answered on this day. */
  answerOn: day,
  /** How the measurement book was opened. */
  book: z.enum(['paid', 'asked', 'witness']).nullable().default(null),
  /** Share of the chalk rings the buffaloes kept bare, and how straight the roller went. */
  rings: share.default(0),
  rolled: share.default(0),
  /** He ate the contractor’s sweets and kept quiet for a while. */
  sweetsOn: day,
});
export type RoadCase = z.infer<typeof roadSchema>;

const plotSchema = z.object({
  /** Index into PLOT_STEPS in farm/plot.ts. */
  step: count,
  stepOn: day,
  /** The strips are rented until this day. */
  leasedUntil: day,
  /** Lines in the three papers that he has marked as not agreeing. */
  marks: z.array(z.string()).default([]),
  copyOn: day,
  corrected: z.enum(['paid', 'copy', 'witness']).nullable().default(null),
  line: z.enum(['moved', 'left', 'tree']).nullable().default(null),
  owned: z.boolean().default(false),
  /** The dealer’s ready farmhouse: he has looked behind the flowers, or paid first. */
  dealer: z.enum(['seen', 'paid', 'refunded']).nullable().default(null),
  dealerOn: day,
});
export type PlotCase = z.infer<typeof plotSchema>;

export const WALLS = ['lime', 'butter', 'sky', 'rose', 'brick'] as const;
export const ROOFS = ['tiles', 'terrace'] as const;
export const DOORS = ['blue', 'green', 'red', 'wood'] as const;
const lookSchema = z.object({ wall: z.enum(WALLS).default('lime'), roof: z.enum(ROOFS).default('tiles'), door: z.enum(DOORS).default('blue') });
export type HouseLook = z.infer<typeof lookSchema>;

const houseSchema = z.object({
  built: z.int().min(0).max(6).default(0),
  work: z.object({ stage: z.int().min(1).max(6), readyOn: z.int(), helped: count, helpedOn: day, late: z.boolean().default(false) }).nullable().default(null),
  tarpaulin: z.boolean().default(false),
  look: lookSchema.default(() => lookSchema.parse({})),
  name: z.string().max(18).default(''),
  partyOn: day,
  parties: count,
  /** 0 nobody has asked, 1 to 3 things to get ready, 4 it has happened. */
  wedding: z.int().min(0).max(4).default(0),
  weddingOn: day,
});
export type House = z.infer<typeof houseSchema>;

const beastsSchema = z.object({
  /** The day the buffalo moved in, or 0. */
  buffalo: day,
  trust: z.int().min(0).max(10).default(0),
  fedOn: day,
  milkedOn: day,
  hens: z.int().min(0).max(4).default(0),
  eggsOn: day,
  calfOn: day,
  calf: z.string().max(14).default(''),
});
export type Beasts = z.infer<typeof beastsSchema>;

const waterSchema = z.object({
  /** In the two buckets on his shoulder. */
  litres: z.number().min(0).max(30).default(0),
  /** Buckets he has pulled up so far, and how many of them came up without spilling. */
  drawn: count,
  clean: count,
  /** Pots filled for other people, by who they were. */
  pots: z.record(z.string(), z.int().min(0)).default({}),
});

export const farmSchema = z.object({
  /** The first day he came out here. */
  cameOn: day,
  /** The last day of every small thing that counts once a day, or once at all. */
  did: z.record(z.string(), z.int().min(0)).default({}),
  people: z.record(z.string(), personSchema).default({}),
  road: roadSchema.default(() => roadSchema.parse({})),
  plot: plotSchema.default(() => plotSchema.parse({})),
  house: houseSchema.default(() => houseSchema.parse({})),
  /** In the order of PLACES in art/country/acres.ts. The first two are the rented ones; the rest are added when he buys land. */
  strips: z.array(stripSchema).min(2).max(PLACES.length).default(() => [emptyStrip(), emptyStrip()]),
  /** Sacks in the shed. */
  store: z.partialRecord(z.enum(CROP_IDS), z.number().min(0)).default({}),
  beasts: beastsSchema.default(() => beastsSchema.parse({})),
  scarecrow: z.boolean().default(false),
  /** Rules in farm/water.ts. */
  water: waterSchema.default(() => waterSchema.parse({})),
  /** Fields besides the plot. Rules in farm/acres.ts. */
  land: landSchema.default({}),
  /** Pumps, pipes and the box with the dial, field by field. Rules in farm/gear.ts. */
  gear: gearSchema.default({}),
  /** The farm's own meter, and what is hanging on the line next to it. Rules in farm/power.ts and farm/hook.ts. */
  power: powerSchema.default(() => powerSchema.parse({})),
});
export type Farm = z.infer<typeof farmSchema>;

export const initialFarm = (): Farm => farmSchema.parse({});

export const farmOf = (state: SimState): Farm => state.life.farm;

export function patchFarm(state: SimState, change: Partial<Farm>): SimState {
  return { ...state, life: { ...state.life, farm: { ...state.life.farm, ...change } } };
}

/** Replaces part of one part. */
export function patchPart<K extends 'road' | 'plot' | 'house' | 'beasts'>(state: SimState, part: K, change: Partial<Farm[K]>): SimState {
  return patchFarm(state, { [part]: { ...farmOf(state)[part], ...change } });
}

export const did = (state: SimState, id: string): SimState => patchFarm(state, { did: { ...farmOf(state).did, [id]: state.day } });
export const everDid = (state: SimState, id: string): boolean => id in farmOf(state).did;
export const didToday = (state: SimState, id: string): boolean => farmOf(state).did[id] === state.day;
/** Days since he last did it. Infinity for never. */
export const since = (state: SimState, id: string): number => everDid(state, id) ? state.day - farmOf(state).did[id] : Infinity;

export const FARM_ASSET = 'farm';
/** The land is his, and no bank has hung a lock on the gate. */
export const mine = (state: SimState): boolean => farmOf(state).plot.owned && holding(state, FARM_ASSET) === 'his';
export const leased = (state: SimState): boolean => mine(state) || farmOf(state).plot.leasedUntil >= state.day;

/** What the bank calls one of the other fields. */
export const acreAsset = (id: AcreId): string => id === 'plot' ? FARM_ASSET : `${FARM_ASSET}:${id}`;
/** The field is his, and no bank has hung a lock on it. */
export const holds = (state: SimState, id: AcreId): boolean =>
  id === 'plot' ? mine(state) : !!farmOf(state).land[id]?.owned && holding(state, acreAsset(id)) === 'his';
/** He may work it, as owner or as tenant. */
export const works = (state: SimState, id: AcreId): boolean => id === 'plot' ? leased(state) : holds(state, id);
export const fieldsOf = (state: SimState): AcreId[] => ACRE_IDS.filter(id => works(state, id));
/** One strip. Those he does not have yet are bare. */
export const stripOf = (state: SimState, i: number): Strip => farmOf(state).strips[i] ?? emptyStrip();
/** Numbers of the strips he may work today. */
export const workable = (state: SimState): number[] => PLACES.flatMap(({ acre }, i) => works(state, acre) ? [i] : []);

// --- People ---

const STRANGER: Known = personSchema.parse({});
export const knownOf = (state: SimState, who: string): Known => farmOf(state).people[who] ?? STRANGER;
export const met = (state: SimState, who: string): boolean => knownOf(state, who).metOn > 0;
export const setKnown = (state: SimState, who: string, change: Partial<Known>): SimState =>
  patchFarm(state, { people: { ...farmOf(state).people, [who]: { ...knownOf(state, who), ...change } } });

export const meet = (state: SimState, who: string): SimState => met(state, who) ? state : setKnown(state, who, { metOn: state.day });
/** The next part of somebody’s story comes on a later day, never in the same breath. */
export const turnPage = (state: SimState, who: string): SimState =>
  setKnown(state, who, { chapter: knownOf(state, who).chapter + 1, chapterOn: state.day });
