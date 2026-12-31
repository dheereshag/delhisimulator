import type { Pix, Sprite } from '../pix.ts';

/** What the smallest boy has written on the blackboard. */
export interface Chalked {
  /** Such as 'LN9 24/1'. */
  top: string;
  /** One entry for each ball of this over. */
  marks: readonly string[];
  /** Such as 'NEED 12 OFF 5'. */
  low: string;
}

const COLORS: Record<string, string> = { W: '#ff9a7a', 4: '#ffe07a', 6: '#9af0a0' };

/** The small letters have no strokes and dots, so those are drawn. */
function write(p: Pix, x: number, y: number, text: string, color: string): void {
  p.text(x, y, text, color);
  [...text].forEach((char, i) => {
    if (char === '/') p.line(x + i * 4, y + 4, x + i * 4 + 2, y, color);
    if (char === '.') p.dot(x + i * 4 + 1, y + 4, color);
  });
}

/** A blackboard borrowed from the coaching centre, leaning on the front wall. */
export const blackboard = ({ top, marks, low }: Chalked): Sprite => ({
  w: 58, h: 27, outline: true,
  draw: (p: Pix) => {
    p.line(8, 22, 5, 25, '#6b4a34');
    p.line(49, 22, 52, 25, '#6b4a34');
    p.box(1, 1, 56, 22, '#8f6546', '#c79a6c', '#5a3d2c');
    p.rect(3, 3, 52, 18, '#2c4a40');
    p.specks(3, 3, 52, 18, ['#3a5a4e', '#345248'], 60, 4);
    write(p, 5, 4, top, '#fbf6e6');
    marks.slice(-8).forEach((mark, i) => write(p, 5 + i * 6, 10, mark === '·' ? '.' : mark === 'wd' ? 'X' : mark, COLORS[mark] ?? '#d8e4d8'));
    write(p, 5, 16, low, '#ffd98a');
  },
});
