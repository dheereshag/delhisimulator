import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

export const flatIcons = {
  // A chair in a doorway of cardboard
  furniture: (p: Pix) => {
    p.box(2, 1, 12, 7, '#c9573f', '#f0957a', '#8f3218');
    p.rect(4, 3, 8, 1, '#8f3218', 0.5);
    p.box(1, 7, 14, 4, '#d8694e', '#f0957a', '#8f3218');
    p.box(1, 5, 3, 6, '#b5482f', '#f0957a', '#8f3218');
    p.box(12, 5, 3, 6, '#b5482f', '#f0957a', '#8f3218');
    for (const x of [2, 12]) p.rect(x, 11, 2, 3, '#5a3420');
  },
  parcel: (p: Pix) => {
    p.box(1, 4, 14, 10, '#b98a52', '#dcb27c', '#7f5a32');
    p.rect(1, 4, 14, 3, '#cfa06a');
    p.rect(7, 4, 2, 10, '#efe2bc');
    p.rect(3, 10, 3, 2, '#fff8e7');
  },
  guitar: (p: Pix) => {
    p.line(9, 6, 14, 1, '#5a3420');
    p.line(10, 6, 14, 2, '#3a2418');
    p.oval(5, 10, 4, 4, '#d8934a');
    p.oval(8, 7, 2, 2, '#d8934a');
    p.oval(5, 10, 1, 1, '#3a2418');
    p.rect(2, 12, 3, 1, '#5a3420');
  },
  television: (p: Pix) => {
    p.box(1, 3, 14, 9, '#26262e', '#5a5a68', '#1d1719');
    p.rect(2, 4, 12, 7, '#3f8fd0');
    p.rect(4, 6, 6, 1, '#fff8e7');
    p.rect(4, 8, 4, 1, '#ffd75e');
    p.rect(5, 12, 6, 2, '#26262e');
  },
  beanbag: (p: Pix) => {
    p.oval(8, 9, 6, 4, '#2f7f86');
    p.oval(7, 6, 4, 3, '#3f9aa0');
    p.oval(5, 6, 1, 1, '#8fd6d2');
  },
  plate: (p: Pix) => {
    p.oval(8, 9, 7, 4, '#dfe3e6');
    p.oval(8, 8, 5, 3, '#f6f7f4');
    p.oval(6, 8, 3, 2, '#fffdf4');
    p.oval(10, 8, 2, 2, '#e0a83c');
    p.dot(10, 7, '#c4322c');
  },
  coldwater: (p: Pix) => {
    p.rect(6, 1, 4, 2, '#3a78a8');
    p.box(5, 3, 6, 11, '#a8dcf0', '#e6f8ff', '#5f9ab8');
    p.rect(5, 7, 6, 6, '#6fbfe4');
    p.dot(4, 6, '#e6f8ff');
    p.dot(12, 10, '#e6f8ff');
  },
} satisfies Record<string, Draw>;
