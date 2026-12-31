import { TOTAL_HEIGHT } from '../places.ts';

// Everything that stands on the ground uses the y of its feet as its depth, so these start above every y.
/** Fans, wires, the metro line: overhead, but still darkened at night. */
export const DEPTH_CEILING = TOTAL_HEIGHT + 100;
/** The night. */
export const DEPTH_SHADE = DEPTH_CEILING + 100;
/** Light, which the night must not darken. */
export const DEPTH_GLOW = DEPTH_SHADE + 10;
/** Rain, fog and anything between the camera and the world. */
export const DEPTH_AIR = DEPTH_GLOW + 10;
