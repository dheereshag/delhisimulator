export const CROSSINGS = [368, 1360];
export const STOP_OFFSET = 25;
export const BRAKING = 480;

export type Light = 'green' | 'amber' | 'red';
export interface Signal { x: number; light: Light; walk: boolean }
interface RoadUser { x: number; y: number; width: number }

export function phaseAt(seconds: number, index: number): number {
  return (seconds + index * 5) % 20;
}

export function lightAt(phase: number): Light {
  return phase < 11 ? 'green' : phase < 14 ? 'amber' : 'red';
}

export function stopDistance(signals: Signal[], x: number, direction: number, speed: number): number {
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

export function speedLimit(distance: number): number {
  return Math.sqrt(2 * BRAKING * Math.max(0, distance - 2));
}

export function roadAhead(car: RoadUser, direction: number, speed: number, obstacles: RoadUser[], signals: Signal[]) {
  const front = car.x + direction * car.width / 2;
  let distance = stopDistance(signals, front, direction, speed);
  let blocker: RoadUser | undefined;
  for (const other of obstacles) {
    const ahead = (other.x - car.x) * direction;
    if (ahead <= 0 || Math.abs(other.y - car.y) > 13) continue;
    const gap = ahead - (car.width + other.width) / 2 - 8;
    if (gap >= distance) continue;
    distance = gap;
    blocker = other;
  }
  return { limit: speedLimit(distance), blocker };
}

export function waitingAtLight(player: RoadUser, direction: number, signals: Signal[]): boolean {
  const front = player.x + direction * player.width / 2;
  return stopDistance(signals, front, direction, 0) <= 12;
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
