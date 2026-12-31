import type { Machine } from '../../riding.ts';

/** Where somebody with a torch and a minute can look. */
export const LOOKS = {
  bonnet: 'Put a hand on the engine', paint: 'Run a magnet along the paint', oil: 'Open the oil cap',
  cabin: 'Look at the pedals and the clock', papers: 'Read the papers', under: 'Look under the seat',
} as const;
export type LookId = keyof typeof LOOKS;

export interface Fault {
  look: LookId;
  /** What he sees when he looks there. */
  found: string;
  /** What it is called afterwards, on the bill. */
  name: string;
  /** Share of the price it takes off, and what putting it right costs. */
  cut: number;
  repair: number;
  effect?: Partial<Record<keyof Machine, number>>;
  /** Nobody can look for these: they come home with him. */
  hidden?: boolean;
}

export const FAULTS = {
  filler: { look: 'paint', found: 'The magnet lets go halfway along. Under the paint it is mostly plaster, and hope.', name: 'Plaster under the paint', cut: 0.05, repair: 0.04 },
  twowhites: { look: 'paint', found: 'Two halves, two shades of the same colour. One of them remembers an accident.', name: 'Repainted side', cut: 0.03, repair: 0.02 },
  milky: { look: 'oil', found: 'The cap comes off with something like milk under it. Engines do not give milk.', name: 'Water in the oil', cut: 0.09, repair: 0.07, effect: { pull: 0.82 } },
  smoke: { look: 'oil', found: 'The oil is as black as his conscience and half as thick.', name: 'Tired engine', cut: 0.06, repair: 0.05, effect: { pull: 0.9 } },
  pedals: { look: 'cabin', found: 'The clock says 18,000 kilometres. The pedals are worn down to the metal. One of them is lying.', name: 'Wound-back clock', cut: 0.06, repair: 0.03 },
  warm: { look: 'bonnet', found: 'Warm. At eleven in the morning, in a yard nobody has opened yet. It did not want to start for him either.', name: 'Hard to start', cut: 0.05, repair: 0.03 },
  tide: { look: 'under', found: 'A brown line, ankle high, all the way round. This has been a boat.', name: 'Drowned once', cut: 0.08, repair: 0.06, effect: { pull: 0.92, grip: 0.95 } },
  lender: { look: 'papers', found: 'There is a bank on page two. It thinks this is still theirs.', name: 'A bank’s name on the papers', cut: 0.07, repair: 0.05 },
  owners: { look: 'papers', found: 'The card forgot to mention it: four owners in six years. Nobody passes on something they love that quickly.', name: 'Four owners', cut: 0.04, repair: 0 },
  gearbox: { look: 'under', hidden: true, found: 'It whines in third, on a note the radio cannot reach.', name: 'Singing gearbox', cut: 0.06, repair: 0.05, effect: { top: 0.9 } },
  brakes: { look: 'bonnet', hidden: true, found: 'The brakes consider the request.', name: 'Thoughtful brakes', cut: 0.04, repair: 0.03, effect: { grip: 0.86 } },
} as const satisfies Record<string, Fault>;
export type FaultId = keyof typeof FAULTS;

export const faultOf = (id: FaultId): Fault => FAULTS[id];
const VISIBLE = (Object.keys(FAULTS) as FaultId[]).filter(id => !faultOf(id).hidden);
const HIDDEN = (Object.keys(FAULTS) as FaultId[]).filter(id => faultOf(id).hidden);

/** Up to `seen` faults he could find and perhaps one he cannot. `roll` takes a salt and gives 0 to 1. */
export function pickFaults(roll: (salt: number) => number, seen: number): FaultId[] {
  const found = VISIBLE.map((id, i) => ({ id, order: roll(i + 1) })).sort((a, b) => a.order - b.order).slice(0, seen).map(({ id }) => id);
  return roll(30) < 0.4 ? [...found, HIDDEN[Math.floor(roll(31) * HIDDEN.length)]] : found;
}

/** What is left of a machine with these. */
export function ailing(machine: Machine, faults: readonly FaultId[]): Machine {
  return faults.reduce((next, id) => {
    const { effect = {} } = faultOf(id);
    return { ...next, top: next.top * (effect.top ?? 1), pull: next.pull * (effect.pull ?? 1), grip: next.grip * (effect.grip ?? 1) };
  }, machine);
}

export const repairShare = (faults: readonly FaultId[]): number => faults.reduce((sum, id) => sum + faultOf(id).repair, 0);
