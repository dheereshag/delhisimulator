import { Pix } from '../pix.ts';

const STRING = { w: 84, h: 11, holds: 11 } as const;
type Mark = readonly [x: number, y: number, w: number, h: number, color: string];

/** What people gave him and what he could not leave behind, each as small as a thumb. */
const THINGS: Readonly<Record<string, readonly Mark[]>> = {
  sound: [[1, 0, 3, 3, '#4a505c'], [2, 3, 1, 4, '#8d959c'], [1, 0, 1, 1, '#c8ccd0']], notes: [[0, 0, 5, 6, '#fbf6ea'], [1, 1, 3, 1, '#4a6fb0'], [1, 3, 2, 1, '#4a6fb0']],
  cat: [[1, 1, 4, 5, '#ffffff'], [1, 0, 1, 1, '#ffffff'], [4, 0, 1, 1, '#ffffff'], [1, 3, 4, 1, '#d8342c']], ticket: [[0, 1, 6, 4, '#e8c8a0'], [1, 2, 3, 1, '#7a4a3a']],
  chime: [[1, 0, 4, 3, '#a8d8e8'], [3, 3, 1, 2, '#8d959c'], [2, 5, 2, 2, '#e08aa8']], whistle: [[0, 2, 5, 3, '#c8a84a'], [4, 1, 2, 1, '#ffe08a']], feather: [[2, 0, 2, 5, '#ffffff'], [2, 5, 1, 2, '#c8ccd0']],
  bell: [[1, 1, 4, 4, '#c89a3a'], [0, 5, 6, 1, '#e8c86a'], [2, 6, 2, 1, '#6a4a1a']], apron: [[1, 0, 4, 6, '#f4e6c0'], [0, 2, 6, 1, '#c8543a']], otter: [[0, 3, 6, 2, '#7a5638'], [4, 1, 2, 2, '#9a7450']],
  otterdoll: [[1, 0, 4, 6, '#7a5638'], [2, 2, 2, 3, '#e0c8a4'], [4, 4, 2, 2, '#26303f']], ribbon: [[0, 1, 2, 2, '#d8443a'], [4, 1, 2, 2, '#d8443a'], [2, 2, 2, 4, '#f4786a']],
  jess: [[1, 0, 1, 6, '#8a5a34'], [4, 0, 1, 6, '#8a5a34'], [1, 5, 4, 1, '#e8c04a']], camelbell: [[0, 3, 5, 2, '#d8a83a'], [4, 1, 2, 2, '#d8a83a'], [1, 2, 2, 1, '#ffe08a'], [0, 5, 1, 2, '#a87a1a'], [4, 5, 1, 2, '#a87a1a']],
  scarf: [[1, 0, 4, 2, '#c8343f'], [1, 2, 2, 5, '#e8a13f']], pipe: [[0, 4, 5, 1, '#f4f1ea'], [4, 2, 2, 3, '#e0dccf']], record: [[0, 0, 6, 6, '#26242a'], [2, 2, 2, 2, '#e8408a']], busmoney: [[0, 1, 6, 4, '#c8342c'], [1, 2, 4, 1, '#ffe6b0'], [1, 5, 1, 1, '#1e1e24'], [4, 5, 1, 1, '#1e1e24']],
};

/** A string along the top of the wall, with a clothes peg for each thing. The newest ones hang there. */
export function paintString(owned: readonly string[]): Pix {
  const p = new Pix(STRING.w, STRING.h);
  const things = owned.filter(id => id in THINGS).slice(-STRING.holds);
  if (!things.length) return p;
  const sag = (x: number): number => Math.round(Math.sin(x / STRING.w * Math.PI) * 2);
  for (let x = 0; x < STRING.w; x++) p.dot(x, sag(x), '#f0e4c8');
  for (const [i, id] of things.entries()) {
    const x = 2 + Math.round((i + 0.5) * (STRING.w - 10) / STRING.holds);
    const y = sag(x + 3) + 2;
    for (const [dx, dy, w, h, color] of THINGS[id]) p.rect(x + dx, y + dy, w, h, color);
    p.rect(x + 2, y - 2, 1, 3, '#d8a35a');
  }
  return p;
}

/** Upright, with a strap round it and a label from an airport. */
export function paintCase(): Pix {
  const p = new Pix(24, 24);
  p.rect(8, 0, 8, 1, '#4a505c');
  for (const x of [8, 15]) p.rect(x, 0, 1, 5, '#4a505c');
  p.box(2, 5, 20, 16, '#2f6a7a', '#5a9aa8', '#1a424e');
  p.rect(6, 5, 2, 16, '#e8a13f');
  p.box(13, 9, 6, 5, '#fbf6ea', '#ffffff', '#c8c0ac');
  p.rect(14, 11, 4, 1, '#c8342c');
  for (const x of [4, 18]) p.rect(x, 21, 3, 2, '#1e1e24');
  return p;
}
