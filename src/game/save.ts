import { del, get, set } from 'idb-keyval';
import * as z from 'zod';
import { inOldLane, rehoused } from './art/gali/moved.ts';
import { BY_HEART } from './life/laneWalk.ts';
import { BAYS, FACING_ROAD } from './life/stand.ts';
import { careerSchema, initialCareer } from './careerState.ts';
import { initialLife, lifeSchema } from './life/index.ts';
import { LARGEST_TANK } from './life/garage/catalogue.ts';
import { addLoan } from './life/loans.ts';
import { SCOOTER_START, TOTAL_HEIGHT } from './places.ts';
import { hygieneSchema, initialHygiene } from './hygiene.ts';
import { ids } from './life/look.ts';
import { MONTH, OUTFITS, SCOOTER, WORLD_WIDTH } from './config.ts';
import { WAKE_POS } from './map.ts';
import { createInitialState, dailyStock } from './simulation.ts';
import type { SimState } from './types.ts';

/** Three lives in Delhi. The first keeps the name saves had when there was only one. */
export const SLOTS = ['delhisimulator-save', 'delhisimulator-save-2', 'delhisimulator-save-3'] as const;
let slot: string = SLOTS[0];

export function chooseSlot(index: number): void {
  slot = SLOTS[index];
}

const x = z.number().min(0).max(WORLD_WIDTH);
const y = z.number().min(0).max(TOTAL_HEIGHT);

const count = z.int().min(0);
const stock = z.object({
  general_store: z.object({ groceries: count, samosa: count }),
  chai_tapri: z.object({ tea: count, samosa: count }),
  sweet_shop: z.object({ samosa: count }),
  salon: z.object({ haircut: count }),
  clinic: z.object({ checkup: count, medicine: count.default(3), cast: count.default(1) }),
  tailor: z.object({ pressing: count }),
  mobile_shop: z.object({ delivery: count, screen: count.default(2) }),
  mechanic: z.object({ mirror: count, lamp: count.default(2), belt: count.default(1) }).default(() => ({ mirror: 2, lamp: 2, belt: 1 })),
  sabzi: z.object({ groceries: count }),
});

/** The lane as it is laid out now. */
const LANE_NOW = 2;

// Existing v3 saves predate the daily deliveries and appraisal cycle.
const saveSchema = z.object({
  version: z.literal(4),
  career: careerSchema.default(initialCareer),
  hygiene: hygieneSchema.default(initialHygiene),
  life: lifeSchema.default(initialLife),
  cameraDue: z.array(count).default([]),
  cameraFines: count.default(0),
  x,
  y,
  scooter: z.object({ x, y }),
  /** 1 until the lane was straightened. */
  lane: count.default(1),
  zone: z.enum(['room', 'corridor', 'street', 'office']),
  day: z.int().min(1),
  minuteOfDay: z.number().min(0).lt(1440),
  balanceInr: z.number(),
  monthPay: count.default(0),
  previouslyPaid: count.default(0),
  salarySlips: z.array(count).max(3).default([]),
  lastCredit: z.object({ amount: count, day: count, minute: count }).nullable().default(null),
  /** Before there was a Bank app he could have one loan, paid by the month. restoreState() moves it. */
  loan: z.object({
    principal: count.positive(), rate: z.number().positive(),
    emi: count.positive(), remaining: count.positive().max(12), dueDay: count.positive(),
  }).nullable().default(null),
  xpShare: z.number().min(0).max(1).default(0),
  health: z.number().min(0).max(100),
  mood: z.enum(['happy', 'okay', 'annoyed']),
  roomAqi: z.number().min(0),
  devices: z.object({
    fanOn: z.boolean(),
    lightOn: z.boolean(),
    purifierOn: z.boolean(),
    curtainsOpen: z.boolean(),
    roomDoorOpen: z.boolean(),
    mainGateOpen: z.boolean(),
  }),
  meterUnits: z.number().min(0),
  paidUnits: z.number().min(0),
  rentDueDay: z.int(),
  gasPercent: z.number().min(0).max(100),
  groceries: count,
  stock: stock.optional(),
  outsideMinutes: count.default(0),
  pendingDeductionInr: z.number().min(0).default(0),
  goodDays: count.default(0),
  lastBonus: count.nullable().default(null),
  incident: z.object({
    kind: z.enum(['bull', 'pedestrian', 'crash']),
    stage: z.enum(['bill', 'warning', 'police', 'jail', 'recovery']),
    days: count,
    hospitalBill: count,
    fell: z.boolean(),
    damage: count,
    entered: count.default(0),
    typed: count.default(0),
    typing: z.boolean().default(false),
    out: z.enum(['tea', 'magistrate', 'friend', 'typed']).nullable().default(null),
    by: z.string().nullable().default(null),
  }).nullable().default(null),
  brokenPhone: z.boolean().default(false),
  needsMedicine: z.boolean().default(false),
  brokenLeg: z.boolean().default(false),
  brokenMirror: z.boolean().default(false),
  brokenLamp: z.boolean().default(false),
  brokenBelt: z.boolean().default(false),
  ticketBonus: count.default(0),
  meetingBonus: count.default(0),
  meetingDay: count.default(0),
  gigDay: count.default(0),
  wear: z.number().min(0).max(100).default(55),
  outfit: z.enum(ids(OUTFITS)),
  fuelStock: z.object({
    Regular: z.number().min(0).max(SCOOTER.dailySupply.Regular),
    XP95: z.number().min(0).max(SCOOTER.dailySupply.XP95),
  }).default(() => ({ ...SCOOTER.dailySupply })),
  petrolL: z.number().min(0).max(LARGEST_TANK),
  riding: z.boolean(),
  helmet: z.boolean().default(true),
  challanDay: z.int().default(0),
  learned: z.array(z.string()).default([]),
  workedToday: z.number().min(0),
  arrivedAt: z.number().nullable(),
  muted: z.boolean(),
});

export type SaveGame = z.infer<typeof saveSchema>;

interface Point {
  x: number;
  y: number;
}

export function toSave(state: SimState, position: Point, scooter: Point): SaveGame {
  return saveSchema.parse({ ...state, version: 4, lane: LANE_NOW, x: position.x, y: position.y, scooter: { x: scooter.x, y: scooter.y } });
}

/** Whoever stopped playing in the old lane goes on in the new one, and everything he had left in there is at the stand. */
function moveLane(save: SaveGame): SaveGame {
  if (save.lane >= LANE_NOW) return save;
  const { x: left, y: top } = rehoused(save);
  const { garage, gali } = save.life;
  let bay = 0;
  const out = (at: Point): Point => inOldLane(at) ? BAYS[bay++ % BAYS.length] : at;
  const scooter = out(save.scooter);
  const owned = garage.owned.map(one => one.key === garage.current ? { ...one, at: scooter } : { ...one, at: out(one.at) })
    .map(one => BAYS.includes(one.at) ? { ...one, heading: FACING_ROAD } : one);
  const walks = save.day > BY_HEART ? { day: 0, days: BY_HEART } : gali.walks;
  return { ...save, lane: LANE_NOW, x: left, y: top, scooter, life: { ...save.life, garage: { ...garage, owned }, gali: { ...gali, walks } } };
}

export function parseSave(data: unknown): SaveGame | null {
  // Version 2 had a larger map: keep the progress, but start again from his bed.
  const old = z.looseObject({ version: z.literal(2) }).safeParse(data);
  const moved = { version: 3, ...WAKE_POS, scooter: SCOOTER_START, zone: 'room', riding: false, mood: 'okay' };
  const input = old.success ? { ...old.data, ...moved } : data;
  const legacy = z.looseObject({ version: z.literal(3), day: count, rentDueDay: z.int() }).safeParse(input);
  const result = saveSchema.safeParse(legacy.success ? {
    ...legacy.data, version: 4, monthPay: 0, previouslyPaid: legacy.data.monthPay ?? 0,
    rentDueDay: Math.max(legacy.data.rentDueDay, Math.ceil(legacy.data.day / MONTH) * MONTH + 1),
  } : input);
  if (result.success) return moveLane(result.data);
  console.warn(`Ignoring unreadable save:\n${z.prettifyError(result.error)}`);
  return null;
}

/** The same debt in weekly parts. */
function moveOldLoan(state: SimState, { principal, rate, emi, remaining }: NonNullable<SaveGame['loan']>): SimState {
  return addLoan(state, {
    kind: 'personal', label: 'Personal loan', asset: null, value: 0, principal, rate, emi: Math.ceil(emi / 4), remaining: remaining * 4,
  });
}

export function restoreState(save: SaveGame): SimState {
  const { version, lane, x, y, scooter, loan, ...saved } = save;
  const state: SimState = { ...createInitialState(), ...saved, stock: saved.stock ?? dailyStock(saved.day), phase: 'exploring', alarmRinging: false };
  return loan ? moveOldLoan(state, loan) : state;
}

export async function loadGame(index?: number): Promise<SaveGame | null> {
  try {
    const data: unknown = await get(index === undefined ? slot : SLOTS[index]);
    return data === undefined ? null : parseSave(data);
  } catch (error) {
    // Storage can be blocked, e.g. in private windows. The game still works, it just won't save.
    console.warn('Could not read the save:', error);
    return null;
  }
}

// idb-keyval can also throw synchronously when storage is blocked, so these await inside try.
export async function saveGame(state: SimState, position: Point, scooter: Point): Promise<void> {
  try {
    await set(slot, toSave(state, position, scooter));
  } catch (error) {
    console.warn('Could not save:', error);
  }
}

export async function deleteSave(index?: number): Promise<void> {
  try {
    await del(index === undefined ? slot : SLOTS[index]);
  } catch (error) {
    console.warn('Could not delete the save:', error);
  }
}
