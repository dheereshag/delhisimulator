import { paintBuildings, paintInteriors } from './interiors.ts';
import { paintNorthRoad } from './northRoad.ts';
import { paintStreet } from './streetscape.ts';
import { CROSSINGS, STOP_OFFSET } from '../traffic.ts';
import { WORLD_WIDTH } from '../config.ts';

type Brush = CanvasRenderingContext2D;

function falloff(c: Brush, x: number, y: number, w: number, h: number, color: string): void {
  const band = c.createLinearGradient(x, y, x, y + h);
  band.addColorStop(0, color);
  band.addColorStop(1, 'transparent');
  c.fillStyle = band;
  c.fillRect(x, y, w, h);
}

function crossing(c: Brush, x: number): void {
  for (let y = 344; y < 414; y += 9) {
    c.fillStyle = '#f8e9bd99';
    c.fillRect(x - 16, y, 32, 5);
    c.fillStyle = '#56535b99';
    for (let i = 0; i < 11; i++) c.fillRect(x - 16 + (y * i + i * i) % 31, y + i % 5, 2, 1);
  }
  c.fillStyle = '#f8e9bd80';
  c.fillRect(x - STOP_OFFSET - 1, 343, 2, 33);
  c.fillRect(x + STOP_OFFSET - 1, 383, 2, 32);
}

function gutter(c: Brush, x: number): void {
  c.fillStyle = '#322f37';
  c.fillRect(x, 337, 17, 5);
  c.fillStyle = '#8f8581';
  for (let i = 1; i < 17; i += 3) c.fillRect(x + i, 337, 1, 5);
  c.fillStyle = '#c5ab87';
  c.fillRect(x, 342, 17, 1);
}

function rainwater(c: Brush, x: number, y: number): void {
  for (let i = -5; i <= 5; i++) {
    const edge = Math.floor(26 - i * i + 3 * Math.sin(i + x));
    c.fillStyle = '#312e3fa0';
    c.fillRect(x - edge - 1, y + i, edge * 2 + 3, 1);
    c.fillStyle = i < 0 ? '#596472' : '#798790';
    c.fillRect(x - edge, y + i, edge * 2, 1);
    c.fillStyle = '#3c4554';
    c.fillRect(x - 8 + i % 3, y + i, 3, 1);
    c.fillStyle = i % 2 ? '#d9eada' : '#a3c1c9';
    c.fillRect(x + edge - 8, y + i, (i + 6) % 9, 1);
  }
  c.fillStyle = '#96a7ae';
  c.fillRect(x + 27, y - 2, 6, 2);
  c.fillRect(x - 18, y + 6, 6, 1);
}

function road(c: Brush): void {
  falloff(c, 0, 304, WORLD_WIDTH, 18, '#231a2ec7');
  falloff(c, 0, 336, WORLD_WIDTH, 28, '#161a32a6');
  falloff(c, 0, 416, WORLD_WIDTH, -24, '#28233785');
  for (let x = 0; x < WORLD_WIDTH; x += 13) {
    c.fillStyle = '#251e311a';
    for (const y of [350, 362, 397, 409]) c.fillRect(x, y + (x * y % 7), x % 31, 1);
  }
  for (const x of CROSSINGS) crossing(c, x);
  for (let x = 22; x < WORLD_WIDTH; x += 211) gutter(c, x);
  for (const x of [235, 599, 922, 1160, 1478, 1780, 2050]) rainwater(c, x, x % 2 ? 346 : 410);
  falloff(c, 0, 448, WORLD_WIDTH, 32, '#454821ad');
}

function terrace(c: Brush): void {
  c.fillStyle = '#423d42';
  for (const x of [189, 229, 250]) c.fillRect(x, 38, 3, 120);
  c.fillRect(179, 141, 74, 3);
  c.fillStyle = '#c7b7a5';
  for (const x of [189, 229, 250]) c.fillRect(x, 38, 1, 103);
  c.fillRect(179, 141, 74, 1);
  for (const y of [78, 110]) {
    c.fillStyle = '#302832';
    c.fillRect(186, y, 69, 1);
    for (let i = 0; i < 5; i++) {
      const x = 192 + i * 11;
      c.fillStyle = '#251c2c66';
      c.fillRect(x - 4, y + 6, 9, 14);
      c.fillStyle = ['#a33445', '#ddb355', '#3392a2', '#edddbe', '#976b9b'][(i + y) % 5];
      c.fillRect(x, y, 9, 10 + i % 3 * 3);
      c.fillStyle = '#ffffff75';
      c.fillRect(x + 1, y, 1, 9);
      c.fillRect(x, y + 7, 9, 1);
    }
  }
}

function interiors(c: Brush): void {
  terrace(c);
  for (const [x, y, w] of [[32, 96, 144], [32, 208, 224], [1792, 112, 352]]) {
    falloff(c, x, y, w, 20, '#261a368c');
    falloff(c, x, y - 32, w, 11, '#2a223d66');
  }
  falloff(c, 32, 160, 144, -18, '#823d2c55');
  falloff(c, 1792, 256, 352, -32, '#26485a55');
  for (const x of [1936, 2064]) {
    c.fillStyle = '#15334299';
    c.fillRect(x, 112, 1, 128);
    c.fillStyle = '#f4c170';
    c.fillRect(x + 2, 112, 1, 128);
  }
  for (let x = 40; x < 175; x += 16) {
    c.fillStyle = '#94513666';
    for (let y = 104; y < 159; y += 16) c.fillRect(x - 1, y - 1, 2, 2);
  }
}

/** Bake all floor detail once at native map resolution. */
export function paintSurfaces(c: Brush): void {
  paintBuildings(c);
  paintInteriors(c);
  paintStreet(c);
  road(c);
  interiors(c);
  paintNorthRoad(c);
}

export function windowLight(c: Brush): void {
  for (let y = 0; y < 68; y++) {
    const x = 28 - Math.floor(y * 0.41);
    const strength = 1 - y / 68;
    c.globalAlpha = strength * 0.22;
    c.fillStyle = '#ffbd58';
    c.fillRect(x, y, 44, 1);
    c.fillStyle = '#fff2a3';
    c.globalAlpha = strength * 0.5;
    if (y !== 37 && y !== 38) {
      for (let i = 0; i < 5; i++) c.fillRect(x + 3 + i * 8, y, 6, 1);
    }
    c.globalAlpha = strength;
    c.fillRect(x + y * 19 % 41, y, 1, 1);
  }
  c.globalAlpha = 1;
}
