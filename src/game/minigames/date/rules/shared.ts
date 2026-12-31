export type Roll = () => number;
export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));
export const between = (roll: Roll, low: number, high: number): number => low + roll() * (high - low);
export const oneOf = <T>(roll: Roll, all: readonly T[]): T => all[Math.min(all.length - 1, Math.floor(roll() * all.length))];
export function shuffled<T>(roll: Roll, all: readonly T[]): T[] {
  const rest = [...all];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return rest;
}
