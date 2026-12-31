import { KINDS, type Kind } from '../../life/flowers.ts';
import { blossom } from '../flowers.ts';
import type { Pix } from '../pix.ts';

type Icon = (p: Pix) => void;

/** The same flower as on the plant, twice over, on one stalk. */
const flower = (kind: Kind): Icon => p => {
  p.line(8, 6, 7, 15, '#43783f');
  p.rect(8, 10, 3, 2, '#6a9f4e');
  p.rect(4, 12, 3, 1, '#2c5533');
  const big = kind === 'sunflower' || kind === 'hibiscus';
  for (const [x, y] of big ? [[8, 4]] as const : [[5, 5], [10, 4], [8, 8]] as const) blossom(p, x, y, kind);
};

export const floraIcons = {
  ...Object.fromEntries(KINDS.map(kind => ['flower-' + kind, flower(kind)])) as Record<`flower-${Kind}`, Icon>,
  'flower-bunch': p => {
    for (const x of [4, 8, 12]) p.line(x, 6, 8, 13, '#43783f');
    p.rect(6, 12, 5, 3, '#f3ead2');
    p.rect(6, 13, 5, 1, '#c9a13a');
    blossom(p, 4, 5, 'rose');
    blossom(p, 12, 5, 'marigold');
    blossom(p, 8, 3, 'jasmine');
    blossom(p, 8, 8, 'bougainvillea');
  },
  'cat-paw': p => {
    p.oval(8, 11, 4, 3, '#e8b9a0');
    p.rect(6, 10, 3, 1, '#ffd9c4');
    for (const [x, y] of [[3, 7], [6, 4], [10, 4], [13, 7]] as const) p.rect(x - 1, y - 1, 2, 3, '#e8b9a0');
  },
  'cat-milk': p => {
    p.rect(1, 9, 14, 2, '#e9e4d8');
    p.rect(3, 11, 10, 2, '#a9a294');
    p.rect(3, 8, 10, 1, '#ffffff');
  },
  'cat-fish': p => {
    p.oval(7, 8, 5, 3, '#9fb7c4');
    p.rect(4, 6, 6, 1, '#d3e3ea');
    p.rect(12, 5, 2, 2, '#7f98a6');
    p.rect(12, 9, 2, 2, '#7f98a6');
    p.dot(4, 7, '#1d1719');
  },
} satisfies Record<string, Icon>;
