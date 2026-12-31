/** Repeatable luck. The same seed always makes the same ticket, so a reload changes nothing. */
export class Luck {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
  }

  /** 0 up to, but not including, 1. */
  next(): number {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let n = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }

  /** A whole number, both ends included. */
  int(low: number, high: number): number {
    return low + Math.floor(this.next() * (high - low + 1));
  }

  pick<T>(list: readonly T[]): T {
    return list[this.int(0, list.length - 1)];
  }

  shuffle<T>(list: readonly T[]): T[] {
    const left = [...list];
    const mixed: T[] = [];
    while (left.length) mixed.push(...left.splice(this.int(0, left.length - 1), 1));
    return mixed;
  }

  take<T>(list: readonly T[], count: number): T[] {
    return this.shuffle(list).slice(0, count);
  }
}
