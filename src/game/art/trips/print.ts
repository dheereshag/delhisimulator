import { write, writtenWidth } from '../handwriting.ts';
import { Pix } from '../pix.ts';

export const PRINT = { w: 156, h: 136, photo: { x: 6, y: 6, w: 144, h: 96 } } as const;
const STAR = ['....#....', '...###...', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'] as const;

export function star(p: Pix, x: number, y: number, color: string): void {
  STAR.forEach((row, j) => [...row].forEach((ink, i) => { if (ink === '#') p.dot(x + i, y + j, color); }));
}

/** White border, blue pen, and an opinion in stars. */
export function paintPrint(name: string, stars: number): Pix {
  const p = new Pix(PRINT.w, PRINT.h);
  p.rect(2, 2, PRINT.w - 2, PRINT.h - 2, '#1d1719', 0.4);
  p.rect(0, 0, PRINT.w - 2, PRINT.h - 2, '#fffaf0');
  p.rect(0, PRINT.h - 3, PRINT.w - 2, 1, '#d8cdb4');
  const { x, y, w, h } = PRINT.photo;
  p.rect(x - 1, y - 1, w + 1, h + 2, '#c9bfa8');
  write(p, Math.round((PRINT.w - writtenWidth(name)) / 2), 107, name, '#2142a0');
  for (let i = 0; i < 5; i++) star(p, 48 + i * 12, 119, i < stars ? '#e8a020' : '#e4dac4');
  return p;
}
