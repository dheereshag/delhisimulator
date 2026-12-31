/** The line runs from half past five in the morning to half past eleven at night. */
export const SERVICE = { from: 330, to: 1410 } as const;
/** Seconds between two trains, which take turns in each direction. */
export const HEADWAY = 95;

const CRUISE = 215;
const BRAKE = 58;
const DWELL = 8;
/** Far enough for the last coach to be off the map at both ends. */
export const REACH = 1650;

const BRAKING = CRUISE ** 2 / (2 * BRAKE);
const RUN_IN = (REACH - BRAKING) / CRUISE;
const SLOWING = CRUISE / BRAKE;
export const ARRIVES = RUN_IN + SLOWING;
const LEAVES = ARRIVES + DWELL;
export const GONE = LEAVES + ARRIVES;

export interface TrainAt {
  /** Pixels past the platform, negative while it is still coming. */
  at: number;
  speed: number;
  stopped: boolean;
}

/** Where a train is some seconds after it came into view. It pulls out exactly as it pulled in. */
export function trainAt(seconds: number): TrainAt {
  if (seconds >= ARRIVES && seconds <= LEAVES) return { at: 0, speed: 0, stopped: true };
  if (seconds > LEAVES) {
    const { at, speed } = trainAt(ARRIVES - (seconds - LEAVES));
    return { at: -at, speed, stopped: false };
  }
  if (seconds <= RUN_IN) return { at: -REACH + CRUISE * seconds, speed: CRUISE, stopped: false };
  const left = ARRIVES - seconds;
  return { at: -BRAKE * left * left / 2, speed: BRAKE * left, stopped: false };
}

export const running = (minuteOfDay: number): boolean => minuteOfDay >= SERVICE.from && minuteOfDay < SERVICE.to;
