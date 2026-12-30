/** One piece of dough on its way to being bread: how far it reaches in every direction. */
export const SPOKES = 24;
export const [BALL, ROUND, THIN] = [22, 58, 66];
/** Pixels a second under the pin. */
const SPREAD = 34;

export const ball = (seed: number): number[] => Array.from({ length: SPOKES }, (_, i) => BALL + 3 * Math.sin(i * 1.3 + seed) + 2 * Math.sin(i * 2.9 + seed * 2));

/** Rolling pushes the dough away from the pin on both sides, and hardly at all along it. `angle` is the way the pin moves. */
export function roll(dough: readonly number[], angle: number, dt: number): number[] {
  return dough.map((reach, i) => {
    const along = Math.abs(Math.cos(i / SPOKES * Math.PI * 2 - angle));
    return Math.min(THIN, reach + SPREAD * along ** 3 * dt * (1.25 - reach / THIN * 0.75));
  });
}

/** Thin enough everywhere to go on the fire. Nobody measures how round it is. */
export const ready = (dough: readonly number[]): boolean => dough.every(reach => reach >= ROUND - 6);
