export const PAPER = { w: 236, h: 104 } as const;
export const DRAWS = 15;
type Line = readonly (readonly [along: number, down: number])[];
/** Against the sky: how far along, and how far down the paper. The fort from the lawn, */
const FORT: Line = [[0, 70], [22, 70], [28, 56], [52, 54], [57, 40], [70, 26], [83, 40], [88, 54], [118, 52], [124, 66], [142, 66], [150, 44], [162, 30], [174, 44], [180, 62], [204, 60], [212, 74], [236, 76]];
/** the pavilion on the water between its trees, */
const PAVILION: Line = [[0, 62], [16, 48], [34, 44], [48, 56], [60, 74], [84, 74], [90, 50], [104, 46], [118, 24], [132, 46], [146, 50], [152, 74], [170, 74], [186, 54], [206, 46], [224, 52], [236, 64]];
/** and the broken end, where the stairs go up to nothing. */
const STAIRS: Line = [[0, 40], [30, 40], [36, 50], [62, 50], [68, 62], [94, 62], [102, 74], [126, 74], [134, 34], [146, 22], [160, 22], [172, 36], [180, 58], [204, 66], [220, 60], [236, 60]];
/** Farida turns the easel round a little every day. */
export const VIEWS: readonly Line[] = [FORT, PAVILION, STAIRS];
const HAND = 58;

export function skyline(x: number, view = 0): number {
  const line = VIEWS[view];
  const next = Math.max(1, line.findIndex(([at]) => at >= x));
  const [[x1, y1], [x2, y2]] = [line[next - 1], line[next]];
  return y1 + (y2 - y1) * (x - x1) / (x2 - x1);
}

/** The pencil goes along by itself. Up and down are his. */
export class Outline {
  x = 0;
  y: number;
  readonly view: number;
  readonly line: number[] = [];
  private speed = 0;
  private missed = 0;

  constructor(view = 0) {
    this.view = view;
    this.y = skyline(0, view);
  }

  step(dt: number, push: number): boolean {
    if (this.over) return false;
    this.speed += (push * HAND - this.speed) * Math.min(1, dt * 9);
    this.y = Math.max(4, Math.min(PAPER.h - 4, this.y + this.speed * dt));
    this.x = Math.min(PAPER.w, this.x + PAPER.w / DRAWS * dt);
    while (this.line.length < Math.floor(this.x)) {
      this.missed += Math.abs(this.y - skyline(this.line.length, this.view));
      this.line.push(Math.round(this.y));
    }
    return this.over;
  }

  get over(): boolean {
    return this.x >= PAPER.w;
  }

  /** Two pixels are the paper’s fault. */
  get quality(): number {
    return this.line.length < PAPER.w ? 0 : Math.max(0, Math.min(1, 1 - (this.missed / this.line.length - 2) / 13));
  }
}
