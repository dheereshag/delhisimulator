import type { Country } from '../../life/papers.ts';
import { mix } from '../figure/solid.ts';
import { INK, label, title } from '../landmarks/kit.ts';
import { POSTERS } from '../passport/worldwide.ts';
import type { Rect } from '../../map.ts';
import { Pix } from '../pix.ts';
import { floor, partition, sign, wall } from './hall.ts';
import { ARRIVALS, FORECOURT, HALL } from './plan.ts';

interface Welcome { greeting: string; band: string; ink: string; floor: { base: string; light: string; line: string; shine: string }; sky: readonly [string, string] }

const PALE = { base: '#d3d2cb', light: '#deddd6', line: '#bfbeb6', shine: '#f0efe8' };
export const WELCOMES: Record<Country | 'home', Welcome> = {
  japan: { greeting: 'WELCOME TO JAPAN', band: '#7a2a3a', ink: '#fdf3ee', floor: { base: '#cfcabb', light: '#dcd7c9', line: '#bcb6a5', shine: '#ece8dc' }, sky: ['#f0a878', '#f7dcc0'] },
  switzerland: { greeting: 'WELCOME TO SWITZERLAND', band: '#a82a2a', ink: '#ffffff', floor: { base: '#c2c6c4', light: '#d0d4d2', line: '#aeb3b1', shine: '#e6eae8' }, sky: ['#6fa8d8', '#d8ecf6'] },
  singapore: { greeting: 'WELCOME TO SINGAPORE', band: '#2f6a5a', ink: '#fdf8e8', floor: { base: '#b59a86', light: '#c0a792', line: '#a58a76', shine: '#d2bda9' }, sky: ['#6fc0d8', '#d8f0ea'] },
  emirates: { greeting: 'WELCOME TO THE EMIRATES', band: '#8a6a34', ink: '#fff6e0', floor: { base: '#dccfb4', light: '#e8dcc4', line: '#c9baa0', shine: '#f8f0de' }, sky: ['#f0b060', '#fbe6bc'] },
  britain: { greeting: 'WELCOME TO BRITAIN', band: '#33375a', ink: '#f7d04a', floor: { base: '#a9adb6', light: '#b5b9c2', line: '#989ca6', shine: '#c9cdd6' }, sky: ['#8f9aa8', '#c9ced4'] },
  home: { greeting: 'WELCOME HOME', band: '#b0562c', ink: '#fff3d8', floor: PALE, sky: ['#e08a5a', '#f7cf9a'] },
};

function poster(p: Pix, where: Country, x: number): void {
  const view = new Pix(48, 44);
  POSTERS[where](view, 0, 0);
  p.rect(x - 2, 38, 52, 48, '#4c5254');
  p.rect(x - 1, 39, 50, 46, '#f6f3e8');
  for (let j = 0; j < 44; j++) for (let i = 0; i < 48; i++) {
    const at = (j * 48 + i) * 4;
    if (view.data[at + 3]) p.dot(x + i, 40 + j, '#' + [0, 1, 2].map(c => view.data[at + c].toString(16).padStart(2, '0')).join(''));
  }
}

/** A row of open hands, one of which means something, as at the airport here. */
function hands(p: Pix, x: number): void {
  p.rect(x - 2, 36, 104, 52, '#8a6a34');
  p.rect(x, 38, 100, 48, '#c9963f');
  for (let i = 0; i < 4; i++) {
    const left = x + 6 + i * 24;
    p.oval(left + 8, 68, 7, 8, '#e8bf72');
    for (let f = 0; f < 4; f++) p.rect(left + 2 + f * 3, 50 - (f % 3 ? 3 : 0) + (i === 1 && f > 1 ? 9 : 0), 2, 14, '#e8bf72');
    p.oval(left + 8, 69, 2, 2, '#b0562c');
  }
}

function pictures(p: Pix, where: Country | 'home'): void {
  if (where === 'home') return hands(p, 150);
  poster(p, where, 150);
  poster(p, where, 214);
}

function belt(p: Pix): void {
  const { x, y, w, h } = ARRIVALS.belt;
  p.rect(x, y, w, h, '#33383c');
  p.rect(x, y, w, 2, '#5d666c');
  p.rect(x + 26, y + 20, w - 52, h - 40, '#8d959a');
  p.rect(x + 26, y + 20, w - 52, 3, '#c4cbce');
  p.rect(x, y + h, w, 5, '#6f787d');
  p.rect(x, y + h, w, 1, '#aeb6ba');
  for (let i = 8; i < w; i += 12) for (const top of [y + 3, y + h - 17]) p.line(x + i, top, x + i - 4, top + 14, '#454c51');
  p.rect(x + w / 2 - 14, y + 22, 28, 14, INK);
  p.rect(x + w / 2 - 13, y + 23, 26, 12, '#23262e');
  label(p, x + w / 2 + 0.5, y + 26, 'BELT 4', '#f7d04a');
}

/** The windows beside the way out, which know what time it is. */
export function arrivalPanes(): Rect[] {
  const { from, to } = ARRIVALS.outside;
  return Array.from({ length: Math.ceil((to - from - 40) / 66) }, (_, n) => [from + 20 + n * 66, 40, 58, 60]);
}

function outside(p: Pix, where: Country | 'home', { sky, band }: Welcome): void {
  const { from, to } = ARRIVALS.outside;
  for (const [i] of arrivalPanes()) {
    for (let j = 0; j < 60; j++) p.rect(i, 40 + j, 58, 1, mix(sky[0], sky[1], j / 60));
    p.rect(i, 84, 58, 16, mix(band, '#6f787d', 0.6));
    for (let k = 0; k < 6; k++) p.rect(i + 3 + k * 9, 84 - (k * 5 + i) % 16, 7, (k * 5 + i) % 16, mix(sky[0], '#4a5060', 0.55));
    p.rect(i - 3, 36, 3, 66, '#4c5254');
    p.rect(i + 58, 36, 3, 66, '#4c5254');
  }
  sign(p, (from + to) / 2, 22, where === 'home' ? 'WAY OUT  TAXIS  FAMILY' : 'WAY OUT');
}

/** What can be seen through the last glass: a pavement, a road, and the first of the town that he has come for. */
function forecourt(p: Pix, { sky, band }: Welcome): void {
  const from = ARRIVALS.outside.to;
  const w = HALL.w - from;
  for (let y = 0; y < HALL.wall; y++) p.rect(from, y, w, 1, mix(sky[0], sky[1], y / HALL.wall));
  for (const [i, far] of [0.35, 0.6].entries()) for (let x = from; x < HALL.w; x += 17 + i * 6) {
    const tall = 14 + ((x * 7 + i * 31) % 34) * (1 - i * 0.35);
    p.rect(x, HALL.wall - 8 - tall, 14 + i * 7, tall + 8, mix(sky[1], '#4a4f62', far));
    for (let y = HALL.wall - 4 - tall; y < HALL.wall - 10; y += 5) p.rect(x + 3 + (y + x | 0) % 7, y, 2, 2, '#ffe2a0', 0.7);
  }
  p.rect(from, HALL.wall - 8, w, 8, mix(band, '#6f787d', 0.7));
  p.rect(from, HALL.wall, FORECOURT.pavement, HALL.h - HALL.wall, '#8b8780');
  for (let y = HALL.wall; y < HALL.h; y += 16) for (let x = from + (y / 16 % 2) * 8; x < from + FORECOURT.pavement; x += 16) p.rect(x, y, 15, 15, (x + y) % 3 ? '#938f88' : '#87837c');
  const kerb = from + FORECOURT.pavement;
  p.rect(kerb, HALL.wall, w - FORECOURT.pavement, HALL.h - HALL.wall, '#3c3d46');
  p.specks(kerb, HALL.wall, w - FORECOURT.pavement, HALL.h - HALL.wall, ['#46474f', '#33343c'], 700, 5);
  for (let y = HALL.wall; y < HALL.h; y += 7) p.rect(kerb, y, 5, 7, y / 7 % 2 < 1 ? '#f0c04a' : '#23262e');
  for (const lane of [66, 130, 194]) for (let y = 120; y < HALL.h; y += 26) p.rect(kerb + lane, y, 2, 13, '#d8d2b0', 0.7);
}

/** Passport, belt, customs and the door, dressed for whoever is saying hello. */
export function paintArrivals(where: Country | 'home'): Pix {
  const p = new Pix(HALL.w, HALL.h);
  const look = WELCOMES[where];
  const end = ARRIVALS.outside.to;
  p.rect(0, 0, HALL.w, HALL.h, INK);
  wall(p, 0, end);
  floor(p, 0, end, look.floor);
  p.rect(0, 14, end, 18, look.band);
  p.rect(0, 14, end, 1, '#ffffff', 0.3);
  title(p, 150, 18, look.greeting, look.ink);
  label(p, 530, 20, 'BAGGAGE', look.ink);
  label(p, 845, 20, 'CUSTOMS', look.ink);
  pictures(p, where);
  belt(p);
  p.rect(ARRIVALS.customs.from + 6, 172, 160, 4, '#c43c33');
  p.rect(ARRIVALS.customs.from + 6, 236, 160, 4, '#3f9a5a');
  outside(p, where, look);
  for (const x of [ARRIVALS.passport.to, ARRIVALS.belt.to, ARRIVALS.customs.to]) partition(p, x);
  p.rect(0, HALL.foot, HALL.w, HALL.h - HALL.foot, '#4c5254');
  p.rect(0, HALL.foot, end, 1, '#8d918f');
  forecourt(p, look);
  partition(p, end);
  return p;
}
