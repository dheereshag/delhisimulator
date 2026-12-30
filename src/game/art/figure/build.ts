import type { BuildId } from '../../life/body.ts';

/** Measures of the large figure in pixels. Widths and depths are from the middle outwards. */
export interface Measures {
  shoulder: number;
  chest: number;
  waist: number;
  belly: number;
  hip: number;
  /** How far the chest and the belly come forward, and how far his back goes the other way. */
  chestOut: number;
  bellyOut: number;
  back: number;
  upperArm: number;
  forearm: number;
  thigh: number;
  neck: number;
  cheek: number;
}

const measures = (
  shoulder: number, chest: number, waist: number, belly: number, hip: number, chestOut: number, bellyOut: number, back: number,
  upperArm: number, forearm: number, thigh: number, neck: number, cheek: number,
): Measures => ({ shoulder, chest, waist, belly, hip, chestOut, bellyOut, back, upperArm, forearm, thigh, neck, cheek });

export const MEASURES: Record<BuildId, Measures> = {
  lean: measures(12, 11.5, 9.5, 9.5, 10, 6.5, 5.5, 6, 3, 2.5, 5, 4.4, -0.5),
  regular: measures(14, 13, 11.5, 11.5, 11.5, 7.5, 7.5, 7, 3.7, 3, 6, 5, 0),
  fit: measures(15.5, 14.5, 11, 11, 11.5, 8.5, 7, 7.5, 4.4, 3.4, 6.3, 5.4, 0),
  athletic: measures(18, 17, 12, 11.5, 12, 10, 7, 8.5, 5.5, 4, 7, 6.2, 0),
  soft: measures(14, 14, 14.5, 15, 13.5, 8.5, 11.5, 8, 4.3, 3.3, 7, 5.4, 0.8),
  sturdy: measures(17, 16.5, 15.5, 15.5, 14, 10, 11, 9, 5.4, 4.2, 7.5, 6.4, 0.5),
  powerful: measures(20.5, 20, 16.5, 16, 14.5, 12, 11, 10, 7, 5, 8.5, 7.6, 0.6),
  big: measures(17.5, 18, 20, 21, 18, 12, 17, 10.5, 6, 4.5, 9, 6.8, 2),
};

/** Somewhere between two bodies, so that a change of mind can be watched. */
export function between(a: Measures, b: Measures, share: number): Measures {
  return Object.fromEntries(Object.entries(a).map(([key, value]) => [key, value + (b[key as keyof Measures] - value) * share])) as unknown as Measures;
}
