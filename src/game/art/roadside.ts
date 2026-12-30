import { BREAKER_HALF, ROAD } from '../surface.ts';
import type { Pix, Sprite, SpriteSet } from './pix.ts';

const YELLOW = ['#f0c04a', '#d9a531', '#a87c22'];
const BLACK = ['#4a4650', '#332f3a', '#221f29'];

/** A speed breaker across a road that runs along any angle: a striped hump, lit from the top left, paint long tired. */
export function breaker(along: number): Sprite {
  const [cos, sin] = [Math.cos(along), Math.sin(along)];
  const reach = (a: number, b: number): number => Math.ceil(BREAKER_HALF * Math.abs(a) + ROAD.half * Math.abs(b)) + 1;
  const [rx, ry] = [reach(cos, sin), reach(sin, cos)];
  const lit = cos + sin > 0 ? 1 : -1;
  return {
    w: rx * 2, h: ry * 2,
    draw: (p) => {
      for (let y = -ry; y < ry; y++) for (let x = -rx; x < rx; x++) {
        const [a, b] = [(x + 0.5) * cos + (y + 0.5) * sin, (y + 0.5) * cos - (x + 0.5) * sin];
        if (Math.abs(a) > BREAKER_HALF || Math.abs(b) > ROAD.half - 1) continue;
        const paint = Math.floor((b + ROAD.half) / 8) % 2 ? YELLOW : BLACK;
        const worn = (x * 7 + y * 13 + x * y) % 11 === 0;
        p.dot(x + rx, y + ry, worn ? BLACK[1] : paint[a * lit < -1.7 ? 0 : a * lit < 2.4 ? 1 : 2]);
      }
    },
  };
}

function tilted(draw: (p: Pix, frame: number) => void, w: number, h: number, frames: number): Sprite {
  return { w, h, frames, outline: true, draw };
}

/** Upright, then tumbling through quarter turns. */
const cone = tilted((p, frame) => {
  const rows: Array<[number, string]> = [[1, '#e2562c'], [1, '#e2562c'], [2, '#f3efe2'], [2, '#e2562c'], [3, '#e2562c'], [3, '#f3efe2'], [4, '#e2562c']];
  rows.forEach(([half, color], i) => {
    if (frame === 0) p.rect(6 - half, 1 + i, half * 2, 1, color);
    else if (frame === 1) p.rect(1 + (6 - i) + 2, 7 - half, 1, half * 2, color);
    else if (frame === 2) p.rect(6 - half, 9 - i, half * 2, 1, color);
    else p.rect(3 + i, 7 - half, 1, half * 2, color);
  });
  if (frame === 0) p.rect(1, 8, 10, 2, '#c1431d');
  else if (frame === 2) p.rect(1, 2, 10, 1, '#c1431d');
  else p.rect(frame === 1 ? 1 : 10, 2, 2, 9, '#c1431d');
}, 13, 12, 4);

const bucket = tilted((p, frame) => {
  const [body, light, dark] = ['#3f7fb0', '#8cbfe0', '#285a82'];
  if (frame % 2 === 0) {
    p.rect(1, 2, 8, 2, dark);
    p.rect(2, 4, 6, 5, body);
    p.rect(2, 4, 1, 5, light);
    p.rect(1, frame ? 8 : 2, 8, 1, light);
  } else {
    const mouth = frame === 1 ? 8 : 1;
    p.rect(2, 3, 6, 6, body);
    p.rect(2, 3, 6, 1, light);
    p.rect(mouth, 2, 1, 8, light);
    p.rect(mouth === 8 ? 7 : 2, 3, 1, 6, dark);
  }
}, 11, 11, 4);

const box = tilted((p, frame) => {
  const [side, top, tape, dark] = ['#b88450', '#dcae72', '#e9d3a2', '#8a5f36'];
  if (frame % 2 === 0) {
    p.rect(1, 1, 12, 4, top);
    p.rect(1, 5, 12, 6, side);
    p.rect(6, 1, 2, frame ? 10 : 6, tape);
    p.rect(9, 7, 3, 2, dark);
  } else {
    // On an edge, mid-tumble
    for (let i = 0; i < 6; i++) p.rect(6 - i, 1 + i, 2 + i * 2, 1, i < 3 ? top : side);
    for (let i = 0; i < 5; i++) p.rect(2 + i, 7 + i, 10 - i * 2, 1, side);
    p.line(4, 4, 9, 9, tape);
  }
}, 14, 12, 4);

const matka = tilted((p) => {
  p.oval(6, 7, 5, 4, '#b4583a');
  p.oval(5, 6, 3, 2, '#d67f57');
  p.rect(4, 1, 5, 2, '#8f3f28');
  p.rect(4, 1, 5, 1, '#c96c48');
  p.rect(2, 7, 9, 1, '#e8c9a0');
}, 13, 12, 1);

const stool = tilted((p, frame) => {
  const [seat, light, leg] = ['#c8353f', '#ee7a78', '#8f1f2b'];
  if (frame % 2 === 0) {
    const top = frame ? 8 : 1;
    p.rect(1, top, 9, 2, seat);
    p.rect(1, top, 9, 1, light);
    for (const x of [2, 5, 8]) p.rect(x, frame ? 1 : 3, 1, 7, leg);
    p.rect(2, 5, 7, 1, seat);
  } else {
    const back = frame === 1 ? 9 : 1;
    p.rect(back, 1, 2, 9, seat);
    p.rect(back, 1, 1, 9, light);
    for (const y of [2, 5, 8]) p.rect(frame === 1 ? 2 : 3, y, 7, 1, leg);
  }
}, 12, 11, 4);

const football = tilted((p, frame) => {
  p.oval(4, 4, 3, 3, '#f3efe2');
  p.rect(5, 6, 2, 1, '#bdb6a4');
  for (const [x, y] of [[[4, 4], [2, 2]], [[5, 3], [2, 5]], [[3, 5], [6, 3]], [[3, 3], [5, 6]]][frame]) p.rect(x, y, 2, 1, '#2b2630');
}, 9, 9, 4);

const tyre = tilted((p, frame) => {
  if (frame === 0) {
    p.oval(7, 5, 6, 4, '#231f26');
    p.oval(7, 4, 6, 3, '#3a3540');
    p.oval(7, 4, 3, 1, '#141118');
    return;
  }
  // Up on its tread and rolling
  p.oval(7, 7, 6, 6, '#2b2730');
  p.oval(7, 7, 3, 3, '#6b6570');
  p.oval(7, 7, 2, 2, '#1a171e');
  const [x, y] = [[7, 1], [13, 7], [7, 13]][frame - 1];
  p.rect(x - 1, y - 1, 2, 2, '#544e5c');
}, 15, 15, 4);

const shard = tilted((p, frame) => {
  p.rect(1, 1, 2 + frame % 2, 2, frame % 2 ? '#8f3f28' : '#c96c48');
}, 5, 4, 2);

export const roadside: SpriteSet = {
  'prop-cone': cone, 'prop-bucket': bucket, 'prop-box': box, 'prop-matka': matka, 'prop-stool': stool, 'prop-football': football,
  'prop-tyre': tyre, 'prop-shard': shard,
};
