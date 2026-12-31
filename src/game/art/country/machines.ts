import { seated } from '../vehicles.ts';
import { Model, turntable, type Turntable } from '../voxel.ts';

const [RUBBER, IRON, CHROME] = ['#231f20', '#3a3d48', '#a9adb5'];

function backWheels(m: Model, cx: number, radius: number, inset: number, width: number): void {
  m.wheel(cx, radius, width, inset);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    m.pair(Math.round(cx + Math.cos(angle) * radius), inset, Math.round(radius + Math.sin(angle) * radius), 1, width, 1, '#4a4444');
  }
}

/** Queenie: thirty-one years old, one owner, pulls to the left. */
function tractor(paint: string, light: string, shirt: string | null): Model {
  const m = new Model(44, 25, 34);
  m.box(10, 9, 6, 32, 7, 4, IRON).box(20, 8, 9, 20, 9, 8, paint).box(20, 9, 17, 19, 7, 1, light).round(20, 9, 20, 9);
  m.box(39, 9, 9, 1, 7, 7, '#2c2a2c').box(40, 9, 10, 1, 1, 5, CHROME).box(40, 12, 10, 1, 1, 5, CHROME).box(40, 15, 10, 1, 1, 5, CHROME);
  m.pair(39, 8, 13, 2, 2, 2, '#fff3b0').box(29, 10, 18, 2, 2, 9, IRON).box(29, 10, 26, 2, 2, 1, CHROME);
  m.pair(2, 2, 15, 15, 6, 2, paint).pair(2, 2, 17, 15, 6, 1, light).pair(15, 3, 8, 2, 4, 8, paint);
  m.box(5, 9, 10, 9, 7, 3, '#2c2422').box(3, 9, 12, 3, 7, 7, '#2c2422').box(18, 11, 14, 2, 3, 6, IRON).box(16, 9, 20, 1, 7, 1, RUBBER);
  m.box(1, 10, 7, 2, 5, 3, '#c43c33').pair(1, 3, 14, 1, 3, 2, '#d2453a');
  backWheels(m, 10, 7, 0, 5);
  m.wheel(35, 4, 4, 3);
  if (shirt) seated(m, 7, 9, 16, { shirt, pants: '#59493a' }, 5, 5);
  return m;
}

const CANE = ['#8fae4a', '#b9c96a', '#6d8f3c', '#a88a5a'];

/** A trolley with whatever the season has put in it. */
function trolley(load: 'empty' | 'cane' | 'sacks'): Model {
  const m = new Model(62, 27, 44);
  m.box(0, 2, 8, 54, 23, 2, '#6d4a34').box(54, 12, 8, 8, 3, 2, IRON);
  m.pair(0, 1, 10, 54, 1, 8, '#3f7a9a').pair(0, 1, 14, 54, 1, 1, '#f2bd37').box(0, 2, 10, 1, 23, 8, '#3f7a9a').box(53, 2, 10, 1, 23, 8, '#3f7a9a');
  for (let x = 6; x < 54; x += 9) m.pair(x, 0, 10, 1, 1, 8, '#2c4f6c');
  if (load === 'cane') {
    for (let z = 0; z < 16; z++) for (let y = 0; y < 23; y++) m.box((z * 5 + y * 3) % 5 - 1, 2 + y, 12 + z, 53 + (y + z) % 4, 1, 1, CANE[(y * 3 + z * 7) % 4]);
    m.pair(12, 1, 12, 1, 1, 15, '#d9c496').pair(40, 1, 12, 1, 1, 15, '#d9c496').box(12, 2, 28, 1, 23, 1, '#d9c496').box(40, 2, 28, 1, 23, 1, '#d9c496');
    seated(m, 22, 10, 28, { shirt: '#e8482f', pants: '#34507a' }, 2, 3);
  }
  if (load === 'sacks') for (let x = 3; x < 50; x += 12) for (const y of [3, 14]) m.box(x, y, 10, 11, 10, 8 + (x + y) % 3, (x + y) % 2 ? '#d9c496' : '#cbb083').box(x + 1, y + 1, 18, 9, 8, 1, '#e8dcb8');
  m.box(0, 4, 9, 1, 19, 3, '#c43c33');
  return m.wheel(16, 5, 4, 0).wheel(28, 5, 4, 0);
}

/** Eight thousand litres of milk, or of hope that there will be. */
function tanker(): Model {
  const m = new Model(76, 27, 34);
  m.box(0, 2, 5, 76, 23, 3, '#2f2a30');
  for (let i = 0; i < 9; i++) {
    const inset = Math.round(12 - Math.sqrt(1 - ((i - 4) / 5) ** 2) * 12);
    m.box(1, 1 + inset, 8 + i * 2, 50, 25 - inset * 2, 2, i > 5 ? '#f4f7f8' : '#dfe6ea');
  }
  m.pair(1, 1, 15, 50, 1, 3, '#2f7fc0').box(24, 10, 26, 6, 7, 2, CHROME).box(0, 6, 13, 1, 15, 6, '#c4ccd2').sign('sides', 17, 23, 'MILK', '#2f5a9a');
  m.box(54, 1, 6, 22, 25, 13, '#2f7fc0').box(54, 1, 19, 21, 25, 8, '#2f3d48').box(54, 1, 27, 21, 25, 3, '#2f7fc0').round(54, 6, 22, 24, 2);
  m.pair(54, 1, 19, 3, 1, 8, '#2f7fc0').box(75, 4, 9, 1, 19, 5, '#33363f').pair(75, 2, 9, 1, 3, 4, '#fff3b0').box(74, 15, 19, 1, 6, 6, '#96623e');
  return m.wheel(10, 5, 5).wheel(22, 5, 5).wheel(65, 5, 4);
}

/** Ten tons, four kilometres an hour, and no reverse worth mentioning. */
function roller(): Model {
  const m = new Model(48, 25, 32);
  for (let i = 0; i < 15; i++) {
    const half = Math.round(Math.sqrt(1 - ((i - 7) / 8) ** 2) * 8);
    m.box(38 - half, 3, i, half * 2 + 1, 19, 1, i % 4 ? '#8d959c' : '#a9b1b8');
  }
  m.pair(30, 1, 7, 16, 2, 2, '#e0a526').box(6, 6, 7, 26, 13, 9, '#f0b93a').box(6, 6, 16, 26, 13, 1, '#ffd673').box(7, 7, 11, 1, 11, 4, '#2c2a2c');
  m.box(12, 8, 16, 9, 9, 2, '#2c2422').box(9, 8, 16, 3, 9, 8, '#2c2422').box(24, 11, 16, 1, 3, 6, IRON);
  for (const x of [8, 26]) m.pair(x, 6, 16, 1, 1, 13, IRON);
  m.box(6, 4, 29, 24, 17, 2, '#c43c33').box(7, 5, 31, 22, 15, 1, '#e06a55');
  backWheels(m, 11, 7, 0, 5);
  return m;
}

/** White once, with a flag, a ladder on the roof, and a plate that makes hooks fall off wires. */
function jeep(): Model {
  const m = new Model(42, 22, 27);
  m.box(1, 2, 5, 40, 18, 9, '#e4e2d6').box(1, 2, 13, 40, 18, 1, '#f8f6ec').pair(1, 1, 8, 40, 1, 2, '#2f6f4a');
  m.box(3, 3, 14, 24, 16, 7, '#33404a').box(2, 2, 21, 26, 18, 2, '#e4e2d6').box(2, 2, 23, 26, 18, 1, '#f8f6ec').pair(3, 2, 14, 2, 1, 7, '#e4e2d6').pair(14, 2, 14, 2, 1, 7, '#e4e2d6');
  m.pair(40, 3, 9, 2, 3, 3, '#fff3b0').box(41, 7, 6, 1, 8, 4, '#33363f').box(39, 1, 4, 3, 20, 2, '#6d6a66').box(0, 8, 8, 1, 6, 3, '#c43c33');
  m.pair(0, 6, 24, 34, 1, 2, '#d9a441');
  for (let x = 2; x < 34; x += 5) m.box(x, 7, 24, 1, 8, 1, '#b8842f');
  return m.wheel(8, 4, 4).wheel(33, 4, 4);
}

const HEADINGS = 32;
const one = (model: Model): Turntable => turntable([{ model }], HEADINGS);

/** Everything on wheels that the city does not have, by texture. */
export const machines: Record<string, () => Turntable> = {
  'country-queenie': () => one(tractor('#c8433a', '#e8786a', '#efe6cf')),
  'country-queenie-alone': () => one(tractor('#c8433a', '#e8786a', null)),
  'country-tractor': () => one(tractor('#2f6fa8', '#6fa3d0', '#c46a3a')),
  'country-trolley': () => one(trolley('empty')),
  'country-cane': () => one(trolley('cane')),
  'country-sacks': () => one(trolley('sacks')),
  'country-tanker': () => one(tanker()),
  'country-roller': () => one(roller()),
  'country-jeep': () => one(jeep()),
};
/** Length and width in blocks, for whoever has to keep clear of them. */
export const SIZES: Record<string, readonly [length: number, width: number]> = {
  'country-queenie': [44, 25], 'country-tractor': [44, 25], 'country-trolley': [62, 27], 'country-cane': [62, 27], 'country-sacks': [62, 27], 'country-tanker': [76, 27], 'country-roller': [48, 25], 'country-jeep': [42, 22],
};
