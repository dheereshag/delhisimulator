import * as z from 'zod';
import type { OutfitId, SimState } from '../types.ts';
import { FACES, HEIGHTS, ids, initialLook, lookSchema, NAME_LENGTH, tidyName, type FaceId, type Look } from './look.ts';
import { gain, mastery, type SkillId } from './skills.ts';
import { stat, type StatId } from './stats.ts';

/** How he is made, and what each build is good and bad at. Every one of them can do everything. */
export const BUILDS = {
  lean: { label: 'Lean', size: 0, start: 0.06, pull: 0.03, padding: -0.5, appetite: 0.95 },
  regular: { label: 'Regular', size: 1, start: 0.1, pull: 0, padding: 0, appetite: 1 },
  fit: { label: 'Fit', size: 1, start: 0.08, pull: 0, padding: 0, appetite: 1.05 },
  athletic: { label: 'Athletic', size: 2, start: 0.08, pull: -0.02, padding: 0, appetite: 1.15 },
  soft: { label: 'Soft', size: 2, start: 0.18, pull: -0.03, padding: 0.5, appetite: 1.05 },
  sturdy: { label: 'Sturdy', size: 3, start: 0.18, pull: -0.05, padding: 0.5, appetite: 1.1 },
  powerful: { label: 'Powerful', size: 4, start: 0.2, pull: -0.08, padding: 0.7, appetite: 1.2 },
  big: { label: 'Big', size: 4, start: 0.3, pull: -0.09, padding: 1, appetite: 1.15 },
} as const;
export type BuildId = keyof typeof BUILDS;

/** Rows by muscle, columns by fat. */
const GRID: readonly (readonly BuildId[])[] = [
  ['lean', 'regular', 'soft', 'big'],
  ['fit', 'fit', 'sturdy', 'big'],
  ['athletic', 'athletic', 'powerful', 'powerful'],
];
const MUSCLE_CUTS = [35, 60];
const FAT_CUTS = [33, 50, 72];
/** Points he may slip back before anybody can see it. */
const SLACK = 3;

/** What the creator offers: muscle, fat and stamina. */
export const STARTS = {
  lean: [22, 24, 35], regular: [25, 40, 30], soft: [22, 58, 25], sturdy: [42, 56, 30], big: [30, 78, 25],
} as const satisfies Partial<Record<BuildId, readonly number[]>>;
export type StartId = keyof typeof STARTS;

interface Past { label: string; effect: string; muscle?: number; stamina?: number; skill?: SkillId }

/** What he did before Delhi, and the little it left him with. */
export const PASTS = {
  wrestler: { label: 'Wrestled for his school', effect: 'A little stronger', muscle: 6 },
  walker: { label: 'Walked six kilometres to class', effect: 'Tires more slowly', stamina: 8 },
  cook: { label: 'Cooked for a hostel of forty', effect: 'Knows his way round a kitchen', skill: 'cooking' },
  scorer: { label: 'Kept score at every match', effect: 'Quick with numbers', skill: 'smarts' },
} as const satisfies Record<string, Past>;
export type PastId = keyof typeof PASTS;
const PAST_XP = 40;

/** Everything he chooses before the day he moves in. */
export interface Draft { name: string; look: Look; build: StartId; past: PastId }

export const firstDraft = (): Draft => ({ name: 'Aman', look: { ...initialLook(), height: 2 }, build: 'regular', past: 'walker' });

// --- The part of a save that is his body ---

const level = z.number().min(0).max(100);
const amount = z.number().min(0).default(0);
const day = z.int().min(0).default(0);
const buildId = z.enum(ids(BUILDS));

const daySchema = z.object({
  /** Servings beyond what a body uses up, and servings that build muscle. */
  rich: amount,
  protein: amount,
  meals: amount,
  street: amount,
  /** Training that will count tonight, and training done in all. */
  lift: amount,
  cardio: amount,
  effort: amount,
  steps: amount,
  /** Minutes slept since the last midnight. */
  slept: amount,
});
export type DayLog = z.infer<typeof daySchema>;
const newDay = (): DayLog => daySchema.parse({});

const portraitSchema = z.object({ day: z.int(), build: buildId, look: lookSchema });
export type Portrait = z.infer<typeof portraitSchema>;

export const bodySchema = z.object({
  name: z.string().min(1).max(NAME_LENGTH).default('Aman'),
  look: lookSchema.default(initialLook),
  past: z.enum(ids(PASTS)).nullable().default(null),
  muscle: level.default(25),
  fat: level.default(40),
  stamina: level.default(30),
  /** The most muscle he ever had comes back faster, and what he arrived with stays. */
  peak: level.default(25),
  base: level.default(25),
  sore: level.default(0),
  /** Days since he last lifted and last got out of breath. */
  idle: day,
  still: day,
  build: buildId.default('regular'),
  /** Drawn like this whatever he eats, for players who like him as they made him. */
  fixed: buildId.nullable().default(null),
  /** The size his clothes are sewn for, and whether a button has already given up. */
  sewn: z.int().min(0).max(4).default(1),
  popped: z.boolean().default(false),
  /** The day he stopped shaving, or 0. */
  unshaven: day,
  /** The day so far. The story starts after a good night. */
  today: daySchema.default(() => ({ ...newDay(), slept: 480 })),
  /** The last seven days, oldest first. */
  week: z.array(daySchema.extend({ day: z.int() })).default([]),
  /** Lifetime counts up to last midnight, so that a snack nobody described still counts as one. */
  counted: z.record(z.string(), z.number()).default({}),
  album: z.array(portraitSchema).default([]),
  /** The day he began the week's plan in the Health app, or 0. */
  plan: day,
});
export type Body = z.infer<typeof bodySchema>;

export const initialBody = (): Body => bodySchema.parse({});

const patch = (state: SimState, change: Partial<Body>): SimState =>
  ({ ...state, life: { ...state.life, body: { ...state.life.body, ...change } } });

const log = (state: SimState, change: Partial<DayLog>): SimState =>
  patch(state, { today: { ...state.life.body.today, ...change } });

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/** The first morning of the life that was filled in on the form. */
export function beginLife(state: SimState, { name, look, build, past }: Draft): SimState {
  const { muscle: strong = 0, stamina: tough = 0, skill }: Past = PASTS[past];
  const [muscle, fat, stamina] = STARTS[build];
  const body = {
    ...initialBody(), name: tidyName(name).trim() || 'Aman', look, past, fat, stamina: stamina + tough,
    muscle: muscle + strong, peak: muscle + strong, base: muscle + strong, build, sewn: BUILDS[build].size,
    album: [{ day: state.day, build, look }],
  };
  const born = { ...state, life: { ...state.life, body } };
  return skill ? gain(born, skill, PAST_XP) : born;
}

// --- Eating, moving and sleeping ---

export interface Plate {
  /** Servings of oil, sugar and butter beyond a plain meal. About 1 in a samosa, 4 in a feast for one. */
  rich: number;
  protein: number;
  /** A proper meal, and one from a stall or a restaurant. */
  meal?: boolean;
  street?: boolean;
}

/** What is on the plate. Ids match MEALS and SHOP_ITEMS where the same thing is sold there. */
export const DISHES = {
  dal_rice: { rich: 0, protein: 1, meal: true },
  noodles: { rich: 1, protein: 0, meal: true },
  tea: { rich: 0.1, protein: 0 },
  eggs: { rich: 0.5, protein: 2, meal: true },
  salad: { rich: 0, protein: 0 },
  fruit: { rich: 0, protein: 0 },
  shake: { rich: 0.5, protein: 2 },
  samosa: { rich: 1, protein: 0, street: true },
  momos: { rich: 1, protein: 1, street: true },
  roll: { rich: 1.5, protein: 1, meal: true, street: true },
  sweets: { rich: 2, protein: 0, street: true },
  fried_bread: { rich: 3, protein: 1, meal: true, street: true },
  butter_chicken: { rich: 4, protein: 2, meal: true, street: true },
} as const satisfies Record<string, Plate>;
export type DishId = keyof typeof DISHES;

/** Call this once for everything he eats, next to its price, HP and fun. The price in his belt comes overnight. */
export function eat(state: SimState, dish: DishId | Plate): SimState {
  const { rich, protein, meal, street }: Plate = typeof dish === 'string' ? DISHES[dish] : dish;
  const { today } = state.life.body;
  return log(state, {
    rich: today.rich + rich, protein: today.protein + protein,
    meals: today.meals + Number(!!meal), street: today.street + Number(!!street),
  });
}

/** What a session leaves behind besides progress. */
const STRAIN = { lift: 42, cardio: 30, stretch: -8 } as const;
export type Training = keyof typeof STRAIN;

/** A sore muscle learns half as much, and a worn out one a quarter. */
export const freshness = (sore: number): number => sore > 70 ? 0.25 : sore > 45 ? 0.5 : 1;

/** One full session a day counts in full, and everything after it a quarter. */
const useful = (effort: number): number => Math.min(1, effort) + 0.25 * Math.max(0, effort - 1);

/**
 * Training of any kind. `effort` is the share of a full session it was worth, form included: three machines done
 * well are 0.33 each. Skill points and energy are up to the caller.
 */
export function exercise(state: SimState, kind: Training, effort = 1): SimState {
  const { today, sore } = state.life.body;
  const next = patch(state, { sore: clamp(sore + STRAIN[kind] * effort, 0, 100) });
  if (kind === 'stretch') return next;
  const worth = (useful(today.effort + effort) - useful(today.effort)) * freshness(sore);
  return log(next, { effort: today.effort + effort, [kind]: today[kind] + worth });
}

/** A game minute at walking pace is 110 steps and 55 pixels. */
const STEPS_PER_PX = 2;
export const LONG_WALK = 10_000;

export function walk(state: SimState, px: number): SimState {
  return log(state, { steps: state.life.body.today.steps + Math.round(px * STEPS_PER_PX) });
}

export function rest(state: SimState, minutes: number): SimState {
  return log(state, { slept: state.life.body.today.slept + minutes });
}

// --- What the night makes of the day ---

const WATCHED = ['streetFood', 'cricketMatches'] as const satisfies readonly StatId[];

/** Snacks and matches that some other part of the game counted without calling eat() or exercise(). */
function unspoken(state: SimState, today: DayLog): DayLog {
  const { counted } = state.life.body;
  const since = (id: StatId): number => counted[id] === undefined ? 0 : Math.max(0, stat(state, id) - counted[id]);
  const snacks = Math.max(0, since('streetFood') - today.street);
  return { ...today, street: today.street + snacks, rich: today.rich + snacks, cardio: today.cardio + 0.5 * since('cricketMatches') };
}

/** Servings used up: a long walk is worth one, lifting one, and an hour out of breath two. */
const burned = ({ steps, lift, cardio }: DayLog): number => Math.min(2, steps / LONG_WALK) + lift + 2 * cardio;

const sleptWell = ({ slept }: DayLog): number => clamp(slept / 420, 0.5, 1);

function muscleTonight({ muscle, peak, base, idle }: Body, today: DayLog): number {
  if (today.lift > 0) {
    const food = [0.4, 0.8, 1][Math.min(2, Math.floor(today.protein))];
    const memory = muscle < peak - 1 ? 1.6 : 1;
    return muscle + 3.1 * today.lift * (1 - muscle / 115) * food * sleptWell(today) * memory;
  }
  return idle < 4 ? muscle : Math.max(Math.min(muscle, Math.max(base, 0.6 * peak)), muscle - 0.6);
}

/** One rich thing more or less than he used up changes nothing, for life. */
function fatTonight({ fat }: Body, today: DayLog): number {
  const net = today.rich - burned(today);
  const gained = net > 1 ? 0.75 * (net - 1) * (1.4 - fat / 100) : 0;
  const lost = net < -1 ? 0.9 * (net + 1) * clamp((fat - 10) / 30, 0, 1.5) : 0;
  // Skipping meals is not a shortcut.
  return clamp(fat + clamp(gained + lost, today.meals > 0 ? -2 : -0.3, 2), 12, 88);
}

function staminaTonight({ stamina, still }: Body, today: DayLog): number {
  const moved = today.cardio + 0.2 * today.lift + 0.4 * Math.min(1, today.steps / LONG_WALK);
  if (moved < 0.2) return still < 3 ? stamina : Math.max(25, stamina - 0.8);
  return Math.min(95, stamina + 3.2 * moved * (1 - stamina / 115) * sleptWell(today));
}

/** The band a value falls in, giving him some slack on the way back down. */
function band(value: number, cuts: readonly number[], before: number): number {
  const now = cuts.filter(cut => value >= cut).length;
  return now === before - 1 && value >= cuts[now] - SLACK ? before : now;
}

export function buildFor(muscle: number, fat: number, before: BuildId = 'regular'): BuildId {
  // The build alone does not say which row it came from, so slack is only given where it could matter.
  const rows = GRID.map((row, i) => row.includes(before) ? i : -1);
  const row = band(muscle, MUSCLE_CUTS, Math.max(...rows));
  const column = band(fat, FAT_CUTS, Math.max(0, ...GRID.map(builds => builds.lastIndexOf(before))));
  return GRID[row][column];
}

const ALBUM = 8;

/** One picture a week and one for every change. The first one always stays. */
function keepPicture(album: readonly Portrait[], picture: Portrait): Portrait[] {
  const last = album.at(-1);
  if (last && last.build === picture.build && picture.day - last.day < 7) return [...album];
  const all = [...album, picture];
  return all.length > ALBUM ? [all[0], ...all.slice(2)] : all;
}

/** Runs once at midnight, on the state of the new day. */
export function settleBody(state: SimState): SimState {
  const { body } = state.life;
  const today = unspoken(state, body.today);
  const muscle = clamp(muscleTonight(body, today), 5, 95);
  const fat = fatTonight(body, today);
  const build = buildFor(muscle, fat, body.build);
  return patch(state, {
    muscle, fat, build, stamina: staminaTonight(body, today), peak: Math.max(body.peak, muscle),
    sore: clamp(body.sore - 28 * sleptWell(today), 0, 100),
    idle: today.lift ? 0 : body.idle + 1, still: today.cardio ? 0 : body.still + 1,
    today: newDay(), week: [...body.week, { ...today, day: state.day - 1 }].slice(-7),
    counted: Object.fromEntries(WATCHED.map(id => [id, stat(state, id)])),
    album: keepPicture(body.album, { day: state.day, build, look: { ...body.look, face: faceOf(state) } }),
  });
}

// --- How he looks today ---

/** The build that shows and that everything below goes by. */
export const buildOf = (state: SimState): BuildId => state.life.body.build;

const GROWTH: readonly (readonly [days: number, face: FaceId])[] = [[12, 'full'], [6, 'beard'], [2, 'stubble']];
const ORDER = ids(FACES);

/** His beard this morning, if he is letting it grow. */
export function faceOf(state: SimState): FaceId {
  const { look, unshaven } = state.life.body;
  if (!unshaven) return look.face;
  const grown = GROWTH.find(([days]) => state.day - unshaven >= days)?.[1] ?? look.face;
  return ORDER.indexOf(grown) > ORDER.indexOf(look.face) ? grown : look.face;
}

/** Everything a picture of him depends on. */
export interface Figure { look: Look; build: BuildId; outfit: OutfitId; tight: boolean }

export function figureOf(state: SimState): Figure {
  const { look, fixed } = state.life.body;
  return { look: { ...look, face: faceOf(state) }, build: fixed ?? buildOf(state), outfit: state.outfit, tight: tight(state) };
}

/** Pixels he is taller than the five foot five everything he wears was drawn for. */
export const liftOf = (state: SimState): number => HEIGHTS[state.life.body.look.height].px - HEIGHTS[1].px;

export function restyle(state: SimState, change: Partial<Look>): SimState {
  const look = { ...state.life.body.look, ...change };
  return patch(state, change.face ? { look, unshaven: 0 } : { look });
}

/** The law asks a man in a turban for no helmet, and nobody pulls one over it. */
export const turbaned = (state: SimState): boolean => state.life.body.look.hair === 'turban';

export const letGrow = (state: SimState): SimState => patch(state, { look: { ...state.life.body.look, face: faceOf(state) }, unshaven: state.day });

export const keepLooks = (state: SimState, keep: boolean): SimState => patch(state, { fixed: keep ? buildOf(state) : null });

// --- Clothes ---

export const TAILOR = { price: 60, minutes: 10 } as const;

/** Sizes he has grown out of his clothes. Below 0 they were sewn for somebody bigger. */
const outgrown = (state: SimState): number => state.life.body.fixed ? 0 : BUILDS[buildOf(state)].size - state.life.body.sewn;
export const tight = (state: SimState): boolean => outgrown(state) > 0;
export const loose = (state: SimState): boolean => outgrown(state) < -1;

export const alterClothes = (state: SimState): SimState => patch(state, { sewn: BUILDS[buildOf(state)].size, popped: false });
export const popButton = (state: SimState): SimState => patch(state, { popped: true });

// --- What it changes ---

/** Walking speed as a share of the usual. Fitness helps whatever he weighs. */
export function pace(state: SimState): number {
  return 1 + 0.12 * mastery(state, 'fitness') + 0.14 * (state.life.body.stamina - 25) / 70;
}

/** The share of that speed he has reached after walking for some seconds. More of him needs a moment longer. */
export function gettingGoing(state: SimState, seconds: number): number {
  return Math.min(1, 0.5 + 0.5 * seconds / BUILDS[buildOf(state)].start);
}

/** What anything tiring costs him, as a share of the usual. */
export const tiring = (state: SimState): number => 1.09 - 0.3 * state.life.body.stamina / 100;

/** Honest work makes for good sleep. A feast or a body full of aches does not. */
export function restful(state: SimState): number {
  const { today, sore } = state.life.body;
  return 1 + (today.lift + today.cardio >= 0.5 ? 0.1 : 0) - (today.rich >= 4 ? 0.1 : 0) - (sore > 70 ? 0.05 : 0);
}

/** Kilos he can carry without swaying. */
export const carries = ({ life: { body } }: SimState): number => Math.round(14 + 0.3 * body.muscle + 0.06 * body.fat);

/** Meals fill a big frame less. */
export const appetite = (state: SimState): number => BUILDS[buildOf(state)].appetite;

/** -0.5 to 1. The heat minds it, and so does the cold. */
export const padding = (state: SimState): number => BUILDS[buildOf(state)].padding;

/** The scooter's pull with him on it, as a share of the usual. */
export const load = (state: SimState): number => 1 + BUILDS[buildOf(state)].pull;

/** Weight is what a kick starter respects. Multiplies the roll, and a low one starts the engine. */
export const kickLuck = (state: SimState): number => 1 - 0.25 * Math.max(0, padding(state));
