import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;
const PAPER = '#fff6e1';
const RED = '#c8452e';

/** A folder with as many slips sticking out of it as there are people after him. */
const file = (count: number): Draw => p => {
  for (let i = 0; i < count; i++) {
    p.rect(2 + i * 2.5, 3 - i % 2 * 2, 2, 7, i % 2 ? PAPER : '#ffd98a');
    p.rect(2 + i * 2.5, 3 - i % 2 * 2, 2, 1, RED);
  }
  p.box(1, 7, 14, 8, count > 3 ? RED : '#c99a5a', count > 3 ? '#f08a6a' : '#f0cf9a', count > 3 ? '#8a2a1c' : '#8a6434');
  p.rect(4, 10, 8, 3, PAPER);
  p.rect(5, 11, 6, 1, '#8d94a4');
};

const receiver: Draw = p => {
  p.rect(2, 2, 4, 5, '#3f8f5a');
  p.rect(10, 10, 4, 4, '#3f8f5a');
  p.line(3, 6, 10, 13, '#3f8f5a');
  p.line(4, 6, 11, 12, '#7fd09a');
  p.rect(2, 2, 1, 4, '#7fd09a');
  for (const [x, y] of [[9, 2], [11, 3], [13, 5], [9, 5], [11, 7]]) p.dot(x, y, '#f0c04a');
};

export const missionsIcons = {
  calls: receiver,
  'slip-1': file(1), 'slip-2': file(2), 'slip-3': file(3), 'slip-4': file(4), 'slip-5': file(5),
  'mission-chairs': p => { p.rect(4, 1, 8, 8, RED); p.rect(6, 3, 1, 4, '#8a2a1c'); p.rect(9, 3, 1, 4, '#8a2a1c'); p.rect(3, 9, 10, 2, '#f08a6a'); for (const x of [3, 12]) p.rect(x, 11, 1, 4, '#8a2a1c'); },
  'mission-form': p => { p.box(3, 1, 10, 14, PAPER, '#ffffff', '#cbbf9f'); for (const y of [4, 6, 8]) p.rect(5, y, 6, 1, '#8d94a4'); p.oval(9, 12, 2, 1, '#a83a5a'); },
  'mission-reverse': p => { p.rect(7, 3, 2, 10, RED); for (const [x, y] of [[5, 5], [6, 4], [9, 4], [10, 5]]) p.dot(x, y, RED); p.line(3, 8, 6, 8, '#f0c04a'); p.line(10, 8, 13, 8, '#f0c04a'); p.line(5, 6, 6, 8, '#f0c04a'); p.line(11, 6, 10, 8, '#f0c04a'); },
  'mission-eye': p => { p.oval(8, 8, 6, 4, PAPER); p.oval(8, 8, 2, 2, '#3f6fa0'); p.dot(8, 8, '#1d1719'); },
  'mission-steps': p => { for (let i = 0; i < 4; i++) p.box(1 + i * 3, 11 - i * 3, 14 - i * 3, 4, '#b8ac9a', '#ece2d0', '#7d7264'); },
  'mission-lamp': p => { p.oval(8, 6, 4, 4, '#ffe08a'); p.oval(7, 5, 1, 1, '#ffffff'); p.box(6, 11, 4, 3, '#8d959c', '#dfe6ea', '#5a606c'); },
  'mission-boot': p => { p.box(1, 4, 14, 8, '#e8b83a', '#ffe08a', '#a87a1c'); p.oval(8, 8, 3, 3, '#33363f'); p.oval(8, 8, 1, 1, '#aebccb'); },
  'mission-bus': p => { p.box(1, 3, 14, 9, '#5a9a4a', '#a8d880', '#33602c'); p.rect(3, 5, 10, 3, '#cfe4f0'); p.oval(4, 13, 1, 1, '#1d1719'); p.oval(11, 13, 1, 1, '#1d1719'); },
  'mission-measure': p => { p.box(1, 6, 14, 5, '#f0c04a', '#fff0a8', '#a87a1c'); for (let x = 3; x < 14; x += 2) p.rect(x, 6, 1, x % 4 === 3 ? 3 : 2, '#5a3a0a'); },
  'mission-tray': p => { p.box(1, 10, 14, 3, '#aeb9c0', '#eef4f6', '#6d7880'); for (const [x, y] of [[3, 7], [7, 7], [11, 7], [5, 4], [9, 4]]) p.box(x, y, 3, 3, '#e8a13f', '#ffe0a0', '#a8641c'); },
  'mission-hand': p => { p.rect(4, 6, 8, 8, '#a87048'); for (const [x, y] of [[4, 2], [6, 1], [8, 1], [10, 3]]) p.rect(x, y, 2, 6, '#c28a60'); p.rect(2, 8, 3, 3, '#a87048'); p.rect(4, 13, 8, 2, '#3f6fa0'); },
  'mission-shirt': p => { p.rect(4, 3, 8, 11, '#f4f7f8'); p.rect(1, 3, 3, 5, '#dfe6ea'); p.rect(12, 3, 3, 5, '#dfe6ea'); p.rect(7, 3, 2, 11, '#aebccb'); p.oval(10, 11, 2, 1, '#8a6a44'); },
  'mission-scale': p => { p.oval(8, 6, 5, 5, RED); p.oval(8, 6, 3, 3, PAPER); p.line(8, 6, 10, 4, '#1d1719'); p.rect(7, 11, 2, 2, '#6d747b'); p.rect(3, 13, 10, 2, '#6d747b'); },
  'mission-umbrella': p => { p.oval(8, 7, 6, 5, '#2f7f8c'); p.clear(0, 8, 16, 8); p.rect(8, 7, 1, 6, '#6b4a34'); p.rect(6, 13, 3, 1, '#6b4a34'); },
  'mission-child': p => { p.oval(8, 5, 3, 3, '#a87048'); p.rect(5, 1, 6, 3, '#2a1c1c'); p.rect(4, 3, 1, 5, '#2a1c1c'); p.rect(11, 3, 1, 5, '#2a1c1c'); p.rect(5, 9, 6, 6, '#3f8f5a'); },
  'mission-buffalo': p => { p.rect(2, 6, 11, 6, '#8d8488'); p.rect(11, 4, 4, 5, '#a89ea2'); p.rect(10, 2, 1, 3, '#cbbf9f'); p.rect(14, 2, 1, 3, '#cbbf9f'); p.rect(3, 12, 2, 3, '#6a6266'); p.rect(10, 12, 2, 3, '#6a6266'); },
  'mission-vote': p => { p.box(2, 8, 12, 7, '#8a6a4a', '#c49a70', '#5a4028'); p.rect(5, 1, 6, 8, PAPER); p.line(6, 5, 7, 6, '#3f8f5a'); p.line(7, 6, 10, 3, '#3f8f5a'); },
  respect: p => { p.oval(8, 6, 5, 5, '#f0c04a'); p.oval(8, 6, 3, 3, '#fff0a8'); p.rect(4, 10, 3, 5, RED); p.rect(9, 10, 3, 5, '#a8361f'); },
} satisfies Record<string, Draw>;
