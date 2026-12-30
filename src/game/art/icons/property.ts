import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

export const propertyIcons = {
  /** Two floors, one lit window, and a door that is somebody’s. */
  homes: p => {
    for (let i = 0; i < 5; i++) p.rect(7 - i, 1 + i, 2 + i * 2, 1, '#b0563c');
    p.rect(2, 6, 12, 9, '#f0e3c4');
    p.rect(2, 6, 12, 1, '#c9b58a');
    p.rect(4, 8, 3, 3, '#ffd24a');
    p.rect(9, 9, 4, 6, '#2f6fa0');
    p.dot(10, 12, '#f0d890');
  },
  stairs: p => {
    for (let i = 0; i < 4; i++) p.rect(1 + i * 3, 11 - i * 3, 14 - i * 3, 4, i % 2 ? '#c9a06a' : '#e8c08a');
  },
  thumb: p => {
    p.box(1, 1, 14, 14, '#f1ead8', '#ffffff', '#c4b9a0');
    p.oval(8, 8, 4, 5, '#3f4a9a');
    for (const y of [5, 8, 11]) p.rect(5, y, 6, 1, '#aab2e0');
  },
  notice: p => {
    p.box(2, 1, 12, 14, '#fff3d0', '#ffffff', '#c9b58a');
    p.rect(4, 3, 8, 2, '#b3271e');
    for (const y of [7, 9, 11]) p.rect(4, y, 8 - y % 3, 1, '#6d5a4a');
  },
  wrench: p => {
    p.line(4, 12, 11, 5, '#8f9aa0');
    p.line(5, 13, 12, 6, '#c9d2d6');
    p.oval(12, 4, 3, 3, '#8f9aa0');
    p.clear(12, 2, 2, 3);
    p.oval(4, 12, 2, 2, '#c43c33');
  },
} satisfies Record<string, Draw>;
