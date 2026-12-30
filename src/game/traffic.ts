export const CROSSINGS = [368, 1360];
export const STOP_OFFSET = 25;
const BRAKING = 480;

export type Light = 'green' | 'amber' | 'red';
export interface Signal { x: number; light: Light; walk: boolean }

export function phaseAt(seconds: number, index: number): number {
  return (seconds + index * 5) % 20;
}

export function lightAt(phase: number): Light {
  return phase < 11 ? 'green' : phase < 14 ? 'amber' : 'red';
}

export function stopDistance(signals: readonly Signal[], x: number, direction: number, speed: number): number {
  let nearest = Infinity;
  for (const signal of signals) {
    if (signal.light === 'green') continue;
    const gap = (signal.x - x) * direction - STOP_OFFSET;
    // Once committed on amber, clear the crossing instead of braking inside it.
    if (gap < 0 || (signal.light === 'amber' && gap < speed * speed / (2 * BRAKING))) continue;
    nearest = Math.min(nearest, gap);
  }
  return nearest;
}

/** Compare consecutive positions so slow approaches and fast crossings both count once. */
export function crossedStopLine(signals: Signal[], previousX: number, x: number, y: number, halfWidth: number): Signal | undefined {
  if (y < 336 || y > 416 || x === previousX) return;
  const dir = Math.sign(x - previousX);
  return signals.find(signal => {
    const line = signal.x - dir * (STOP_OFFSET + halfWidth);
    return (previousX - line) * dir < 0 && (x - line) * dir >= 0;
  });
}
