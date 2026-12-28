import { del, get, set } from 'idb-keyval';
import * as z from 'zod';
import { SCOOTER, WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { SCOOTER_START, WAKE_POS } from './map.ts';
import { createInitialState } from './simulation.ts';
import type { SimState } from './types.ts';

const SAVE_KEY = 'delhisimulator-save';

const x = z.number().min(0).max(WORLD_WIDTH);
const y = z.number().min(0).max(WORLD_HEIGHT);

// Only what cannot be recomputed. Bump the version when the shape changes; older saves are then ignored.
const saveSchema = z.object({
  version: z.literal(3),
  x,
  y,
  scooter: z.object({ x, y }),
  zone: z.enum(['room', 'corridor', 'street', 'office']),
  day: z.int().min(1),
  minuteOfDay: z.number().min(0).lt(1440),
  balanceInr: z.number(),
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
  groceries: z.int().min(0),
  outfit: z.enum(['casual', 'formal', 'kurta', 'hoodie']),
  petrolL: z.number().min(0).max(SCOOTER.tankL),
  riding: z.boolean(),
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
  return saveSchema.parse({ ...state, version: 3, x: position.x, y: position.y, scooter: { x: scooter.x, y: scooter.y } });
}

export function parseSave(data: unknown): SaveGame | null {
  // Version 2 had a larger map: keep the progress, but start again from his bed.
  const old = z.looseObject({ version: z.literal(2) }).safeParse(data);
  const moved = { version: 3, ...WAKE_POS, scooter: SCOOTER_START, zone: 'room', riding: false, mood: 'okay' };
  const result = saveSchema.safeParse(old.success ? { ...old.data, ...moved } : data);
  if (result.success) return result.data;
  console.warn(`Ignoring unreadable save:\n${z.prettifyError(result.error)}`);
  return null;
}

export function restoreState(save: SaveGame): SimState {
  const { version, x, y, scooter, ...saved } = save;
  return { ...createInitialState(), ...saved, phase: 'exploring', alarmRinging: false };
}

export async function loadGame(): Promise<SaveGame | null> {
  try {
    const data: unknown = await get(SAVE_KEY);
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
    await set(SAVE_KEY, toSave(state, position, scooter));
  } catch (error) {
    console.warn('Could not save:', error);
  }
}

export async function deleteSave(): Promise<void> {
  try {
    await del(SAVE_KEY);
  } catch (error) {
    console.warn('Could not delete the save:', error);
  }
}
