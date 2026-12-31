import { board, label, type Piece } from '../landmarks/kit.ts';

/** The last sign of the city, hung over the kerb by somebody who was glad to be finished. */
const signpost: Piece = {
  w: 74, h: 58, outline: true,
  draw: p => {
    for (const x of [10, 61]) p.box(x, 8, 3, 50, '#9aa2a8', '#d4dade', '#5f676d');
    p.box(1, 2, 72, 36, '#1f7a4a', '#5fb884', '#125030');
    p.rect(3, 4, 68, 32, '#f4f7f0');
    p.rect(4, 5, 66, 30, '#1f7a4a');
    for (const [i, [name, far]] of ([['YELLOWFIELD', '14'], ['SWEETWELL', '15'], ['JAIPUR', '268']] as const).entries()) {
      p.text(7, 8 + i * 9, name, '#ffffff');
      p.text(66 - far.length * 4, 8 + i * 9, far, '#ffe08a');
    }
    p.rect(8, 40, 58, 1, '#5f676d');
  },
};

/** A pole, a board and a bench that remembers everybody. */
const busStop: Piece = {
  w: 42, h: 46, outline: true,
  draw: p => {
    p.box(5, 6, 3, 40, '#9aa2a8', '#d4dade', '#5f676d');
    board(p, 0, 1, 26, 15, '#d9402f', '', '#ffffff');
    label(p, 13, 3, 'BUS', '#ffffff');
    label(p, 13, 9, '14 KM', '#ffe08a');
    p.box(14, 33, 26, 3, '#a5733f', '#d9ae78', '#6b4a2c');
    p.rect(17, 36, 2, 9, '#5f676d');
    p.rect(35, 36, 2, 9, '#5f676d');
  },
};

export const wayout = { 'country-signpost': signpost, 'country-bus-stop': busStop };
