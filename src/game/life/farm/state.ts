import * as z from 'zod';
import { ACRE_IDS } from '../../art/country/acres.ts';

// What the save keeps about bought fields, pumps and the electricity that drives them.

const day = z.int().min(0).default(0);
const count = z.int().min(0).default(0);

const deedSchema = z.object({
  /** Index into DEED_STEPS in farm/acres.ts. */
  step: count,
  stepOn: day,
  /** The day on which the certified copy, or his turn in the queue, comes up. */
  readyOn: day,
  owned: z.boolean().default(false),
});
export type Deed = z.infer<typeof deedSchema>;
export const landSchema = z.partialRecord(z.enum(['ribbon', 'long', 'corner']), deedSchema);
export const newDeed = (): Deed => deedSchema.parse({});

export const PUMPS = ['none', 'diesel', 'electric'] as const;
export const SPREADS = ['furrow', 'sprinkler', 'drip'] as const;
const setSchema = z.object({
  pump: z.enum(PUMPS).default('none'),
  spread: z.enum(SPREADS).default('furrow'),
  /** The box that opens the valve by itself, and how wet it keeps the ground, in percent. 0 is off. */
  timer: z.boolean().default(false),
  goal: z.int().min(0).max(150).default(0),
  /** The switch was left on, so it runs once when the power comes. */
  tonight: z.boolean().default(false),
  burnt: z.boolean().default(false),
  stabiliser: z.boolean().default(false),
});
export type Gear = z.infer<typeof setSchema>;
export const gearSchema = z.partialRecord(z.enum(ACRE_IDS), setSchema);
export const NO_GEAR: Gear = setSchema.parse({});

const billSchema = z.object({ amount: z.number().min(0), dueOn: z.int(), units: z.number().min(0), late: z.boolean().default(false) });
export type Bill = z.infer<typeof billSchema>;

const visitSchema = z.object({
  day: z.int(),
  minute: z.int(),
  /** He came while nobody was there, and has pinned a notice to the pole. */
  notice: z.boolean().default(false),
  /** Rupees that the notice asks for. */
  penalty: z.number().min(0).default(0),
});
export type Visit = z.infer<typeof visitSchema>;

export const powerSchema = z.object({
  /** The day on which the farm's own line goes live. 0 before he has asked for one. */
  joinedOn: day,
  /** Everything the meter has ever counted, and how much of it has been billed. */
  units: z.number().min(0).default(0),
  billed: z.number().min(0).default(0),
  billedOn: day,
  bill: billSchema.nullable().default(null),
  cut: z.boolean().default(false),
  /** Bills paid in time, which are what an honest farmer has to show. */
  paid: count,
  /** Since when his hook has been hanging on the line. 0 while there is none. */
  hookedOn: day,
  /** Units that never met a meter since the last visit. */
  stolen: z.number().min(0).default(0),
  /** The neighbour has shown him how it is done. */
  shown: z.boolean().default(false),
  /** How often an officer has found it. */
  caught: count,
  /** The transformer is dead until this day, and until when the village will bring it up. */
  darkUntil: day,
  blamedUntil: day,
  burns: count,
  visit: visitSchema.nullable().default(null),
});
export type Power = z.infer<typeof powerSchema>;
