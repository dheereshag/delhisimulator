import { del, get, set } from 'idb-keyval';
import * as z from 'zod';
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { createInitialState, syncEnvironment } from './simulation.ts';
import type { SimState } from './types.ts';

const SAVE_KEY = 'delhisimulator-save';

const vital = z.number().min(0).max(100);

// Only what cannot be recomputed. Bump the version when the shape changes; older saves are then ignored.
const saveSchema = z.object({
  version: z.literal(1),
  x: z.number().min(0).max(WORLD_WIDTH),
  y: z.number().min(0).max(WORLD_HEIGHT),
  zone: z.enum(['room', 'corridor', 'gully']),
  day: z.int().min(1),
  minuteOfDay: z.number().min(0).lt(1440),
  balanceInr: z.number(),
  health: vital,
  energy: vital,
  hunger: vital,
  mood: vital,
  devices: z.object({
    fanOn: z.boolean(),
    lightOn: z.boolean(),
    roomDoorOpen: z.boolean(),
    mainGateOpen: z.boolean(),
  }),
  muted: z.boolean(),
});

export type SaveGame = z.infer<typeof saveSchema>;

export function toSave(state: SimState, position: { x: number; y: number }): SaveGame {
  return saveSchema.parse({ ...state, version: 1, x: position.x, y: position.y });
}

export function parseSave(data: unknown): SaveGame | null {
  const result = saveSchema.safeParse(data);
  if (result.success) return result.data;
  console.warn(`Ignoring unreadable save:\n${z.prettifyError(result.error)}`);
  return null;
}

export function restoreState(save: SaveGame): SimState {
  const { version, x, y, ...saved } = save;
  return syncEnvironment({ ...createInitialState(), ...saved, phase: 'exploring', alarmRinging: false });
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
export async function saveGame(state: SimState, position: { x: number; y: number }): Promise<void> {
  try {
    await set(SAVE_KEY, toSave(state, position));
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
