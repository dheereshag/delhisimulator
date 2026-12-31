/** Somebody on the mat: what is on the plate, and how much is enough. */
export interface Eater { x: number; plate: number; enough: number; spilt: boolean }

/** Plates filled in a second. */
const POUR = 0.62;
/** How much further than "enough" it can go before it is on the floor. */
const BRIM = 0.2;

export const seat = (count: number, gap: number, seed: number): Eater[] =>
  Array.from({ length: count }, (_, i) => ({ x: i * gap, plate: 0, enough: 0.42 + 0.5 * Math.abs(Math.sin(i * 2.3 + seed)), spilt: false }));

export const full = ({ plate, enough }: Eater): boolean => plate >= enough;

/** A little more from the bucket. Past the brim it lands beside the plate. */
export function pour(eater: Eater, dt: number): Eater {
  const plate = eater.plate + POUR * dt;
  return { ...eater, plate: Math.min(plate, eater.enough + BRIM), spilt: eater.spilt || plate > eater.enough + BRIM };
}
