/** Thirty-six pages, or as many as anybody can watch. A row is one page: `x` is a stamp, `.` is Mrs. Sahay turning it. */
const PAGES = ['x...x...', 'x...x.x.', 'x..x..x.', 'x.x.x...', 'x..xx...'] as const;
const STEP = 0.29;
const LEAD = 1.8;
const [CLEAN, FAIR] = [0.085, 0.17];

export type Hit = 'clean' | 'fair' | 'miss';
export interface Mark { at: number; page: number; hit: Hit | null }

/** Ink, page, ink. She keeps time with her glasses. */
export class Beat {
  time = 0;
  readonly marks: readonly Mark[];

  constructor(first: number) {
    this.marks = PAGES.map((_, i) => PAGES[(i + first) % PAGES.length]).flatMap((row, page) =>
      [...row].flatMap((ink, i) => ink === 'x' ? [{ at: LEAD + (page * row.length + i) * STEP, page, hit: null }] : []));
  }

  get over(): boolean {
    return this.time > this.marks.at(-1)!.at + 0.9;
  }
  get page(): number {
    return this.marks.find(({ at }) => at > this.time - 0.2)?.page ?? this.marks.at(-1)!.page;
  }

  step(dt: number, press: boolean): Hit[] {
    this.time += dt;
    const hits: Hit[] = [];
    for (const mark of this.marks) if (!mark.hit && this.time - mark.at > FAIR) hits.push(mark.hit = 'miss');
    if (!press) return hits;
    const next = this.marks.find(({ hit }) => !hit);
    if (!next || next.at - this.time > FAIR * 2) return hits;
    const off = Math.abs(this.time - next.at);
    hits.push(next.hit = off <= CLEAN ? 'clean' : off <= FAIR ? 'fair' : 'miss');
    return hits;
  }

  /** 0 to 1. */
  get share(): number {
    return this.marks.reduce((sum, { hit }) => sum + (hit === 'clean' ? 1 : hit === 'fair' ? 0.6 : 0), 0) / this.marks.length;
  }
}
