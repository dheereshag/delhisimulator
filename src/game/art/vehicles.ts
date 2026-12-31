import { Model, turntable, type Turntable } from './voxel.ts';

interface Body { shirt: string; pants?: string; skin?: string; hair?: string; helmet?: string }

/** Somebody sitting with the feet `drop` blocks below the seat, hands reaching `reach` blocks forward. */
export function seated(m: Model, x: number, y: number, z: number, { shirt, pants = '#34363f', skin = '#a87048', hair = '#211b1a', helmet }: Body, reach = 5, drop = 6): void {
  m.box(x, y, z, 5, 7, 7, shirt).box(x, y, z + 7, 5, 7, 1, shirt);
  for (const side of [y - 1, y + 6]) {
    m.box(x + 3, side, z + 3, reach, 2, 2, shirt).box(x + 3 + reach, side, z + 3, 2, 2, 2, skin);
    m.box(x + 1, side, z - 2, 6, 2, 3, pants).box(x + 5, side, z - drop, 2, 2, drop - 1, pants).box(x + 5, side, z - drop, 3, 2, 1, '#2a2020');
  }
  head(m, x, y + 1, z + 8, skin, helmet ?? hair, !!helmet);
}

function head(m: Model, x: number, y: number, z: number, skin: string, top: string, helmet: boolean): void {
  if (helmet) {
    m.box(x, y - 1, z, 6, 7, 6, top).box(x + 5, y, z + 1, 1, 5, 2, '#26303a').box(x + 3, y - 1, z + 1, 2, 7, 2, '#26303a');
    return;
  }
  m.box(x, y, z, 5, 5, 5, skin).box(x, y, z + 3, 5, 5, 2, top).box(x, y, z + 1, 2, 5, 3, top);
  m.pair(x + 4, y + 1, z + 2, 1, 1, 1, '#1d1719');
}

function standing(m: Model, x: number, y: number, step: number, { shirt, pants = '#34363f', skin = '#a87048', hair = '#211b1a' }: Body, reach: number): void {
  m.box(x + step * 2, y, 0, 3, 3, 9, pants).box(x - step * 2, y + 4, 0, 3, 3, 9, pants);
  m.box(x - 1, y, 8, 5, 7, 8, shirt);
  for (const side of [y - 1, y + 6]) m.box(x + 2, side, 11, reach, 2, 2, shirt).box(x + 2 + reach, side, 11, 2, 2, 2, skin);
  head(m, x - 1, y + 1, 16, skin, hair, false);
}

const GLASS = '#2f3d48';
const SHINE = '#86a8b6';
const CHROME = '#a9adb5';

/** Hatchback, 3.8 m. The driver sits on the right. */
function car(paint: string, roof = paint, taxi = false): Model {
  const m = new Model(50, 21, 20);
  m.box(0, 0, 3, 50, 21, 2, '#343742').box(1, 0, 5, 48, 21, 5, paint).round(0, 3, 50, 7, 2);
  m.box(5, 1, 10, 34, 19, 1, paint).box(6, 2, 11, 30, 17, 5, GLASS).box(36, 3, 11, 2, 15, 3, GLASS);
  m.pair(6, 2, 11, 2, 1, 5, paint).pair(20, 2, 11, 2, 1, 5, paint).pair(35, 2, 11, 1, 1, 5, paint);
  m.pair(11, 2, 13, 3, 1, 3, SHINE).pair(26, 2, 13, 3, 1, 3, SHINE).box(35, 6, 13, 1, 3, 3, SHINE);
  m.box(27, 12, 11, 4, 4, 5, '#b47750').box(7, 2, 16, 28, 17, 1, roof).box(8, 3, 17, 26, 15, 1, roof);
  m.pair(2, 0, 8, 46, 1, 1, '#ffffff').pair(21, 0, 4, 1, 1, 6, '#6d747b').pair(17, 0, 7, 3, 1, 1, CHROME).pair(31, 0, 7, 3, 1, 1, CHROME);
  m.pair(48, 1, 6, 2, 4, 2, '#fff3b0').box(49, 6, 5, 1, 9, 3, '#30333f').box(49, 7, 3, 1, 7, 2, '#f1f1ec');
  m.pair(0, 1, 6, 2, 4, 3, '#d2453a').box(0, 7, 4, 1, 7, 2, '#f0c94a').pair(34, 0, 11, 2, 1, 2, '#30333f');
  if (taxi) m.box(18, 7, 18, 5, 7, 2, '#f1f1ec').box(17, 8, 18, 1, 5, 2, '#d2453a').pair(2, 0, 6, 46, 1, 1, '#f0b93a');
  return m.wheel(10, 3, 3).wheel(39, 3, 3);
}

/** Everyone's green and yellow three-wheeler. */
function auto(shirt: string): Model {
  const m = new Model(35, 17, 23);
  const [green, dark, yellow] = ['#3f7a4a', '#2b5634', '#e0b13a'];
  m.box(2, 0, 4, 24, 17, 2, dark).box(2, 0, 6, 24, 17, 6, green).round(2, 4, 24, 8).box(26, 3, 4, 5, 11, 8, green).box(31, 5, 4, 3, 7, 6, green);
  m.pair(2, 0, 8, 24, 1, 1, '#f2bd37').pair(5, 0, 6, 5, 1, 2, '#f8ca42').pair(14, 0, 6, 1, 1, 6, dark);
  m.pair(14, 0, 8, 9, 1, 4, null).pair(14, 1, 8, 9, 1, 4, null);
  m.box(4, 1, 6, 20, 15, 1, '#4a4444').box(4, 2, 7, 6, 13, 5, '#503835').box(4, 2, 12, 2, 13, 5, '#6b4a3e');
  m.box(2, 1, 12, 1, 15, 7, '#2c2a2c').box(2, 5, 13, 1, 7, 4, '#7a6a5a');
  for (const x of [2, 12, 25]) m.pair(x, 0, 11, 2, 1, 9, yellow);
  m.box(26, 2, 12, 1, 13, 6, '#9fc4cc').box(26, 8, 12, 1, 1, 6, yellow).box(26, 3, 15, 1, 3, 2, '#d6eef0');
  m.box(1, 0, 19, 27, 17, 2, yellow).box(2, 1, 21, 24, 15, 1, '#f3cf63').round(1, 19, 27, 2).box(27, 3, 18, 1, 11, 1, '#d2453a');
  m.box(16, 5, 7, 5, 7, 6, shirt).box(16, 6, 13, 5, 5, 5, '#96623e').box(15, 6, 16, 5, 5, 2, '#211b1a').box(21, 5, 10, 4, 2, 1, shirt).box(21, 10, 10, 4, 2, 1, shirt);
  m.box(34, 7, 7, 1, 3, 2, '#fff6b9').pair(1, 1, 6, 1, 3, 2, '#d2453a').box(1, 5, 5, 1, 7, 2, '#f0c94a');
  return m.wheel(8, 3, 2).wheel(29, 3, 3, null);
}

/** The Dilli Bus: a midi with a number, a destination and no intention of stopping. */
function bus(paint: string, number: string): Model {
  const m = new Model(98, 29, 35);
  m.box(0, 0, 3, 98, 29, 3, '#3a3d48').box(0, 0, 6, 98, 29, 9, paint).box(0, 0, 15, 98, 29, 13, GLASS).box(0, 0, 28, 98, 29, 5, paint).box(2, 1, 33, 94, 27, 1, '#eeeade');
  m.round(0, 3, 98, 30, 2);
  m.pair(0, 0, 13, 98, 1, 2, '#f4f1e6').pair(0, 0, 8, 98, 1, 1, '#f2bd37');
  for (let x = 4; x < 96; x += 13) m.pair(x, 0, 15, 2, 1, 13, paint).pair(x + 4, 0, 23, 3, 1, 3, SHINE).pair(x + 3, 0, 15, 9, 1, 1, '#20262e');
  for (const [i, x] of [9, 22, 35, 48, 61, 74].entries()) {
    const skin = ['#96623e', '#c28a60', '#8f5b38'][i % 3];
    m.pair(x, 1, 15, 6, 2, 3, ['#d09a3a', '#b54a63', '#7ea3c9'][i % 3]).pair(x + 1, 1, 18, 4, 2, 4, skin).pair(x + 1, 1, 21, 4, 2, 1, '#211b1a');
  }
  m.box(80, 0, 6, 9, 1, 22, '#7c868e').box(84, 0, 6, 1, 1, 22, '#3a3d48').box(81, 0, 16, 3, 1, 10, GLASS).box(85, 0, 16, 3, 1, 10, GLASS);
  m.sign('sides', 30, 32, 'DELHI BUS', '#fff6d8');
  m.box(97, 3, 28, 1, 23, 5, '#1d1b20').sign('nose', 6, 32, number + ' ', '#ffb43d');
  m.box(0, 5, 28, 1, 19, 5, '#1d1b20').sign('tail', 9, 32, number, '#ffb43d').box(0, 8, 7, 1, 13, 5, '#4a4e58');
  m.pair(97, 2, 7, 1, 5, 3, '#fff3b0').pair(0, 1, 7, 1, 4, 4, '#d2453a').box(97, 10, 5, 1, 9, 2, '#f1f1ec').box(0, 10, 4, 1, 9, 2, '#f0c94a');
  m.box(97, 14, 15, 1, 1, 13, paint).box(97, 17, 16, 1, 4, 5, '#a89a6a').box(97, 17, 20, 1, 4, 4, '#96623e');
  m.box(30, 9, 34, 14, 11, 1, '#c9c4b6').box(62, 9, 34, 10, 11, 1, '#c9c4b6');
  return m.wheel(18, 5, 4).wheel(78, 5, 4);
}

/** A goods carrier with more personality than its owner. */
function truck(paint: string, trim: string): Model {
  const m = new Model(84, 29, 36);
  m.box(0, 2, 5, 84, 25, 3, '#2f2a30').box(0, 0, 8, 58, 29, 19, paint).box(2, 2, 12, 54, 25, 15, null).box(2, 2, 12, 54, 25, 11, '#b08a5e');
  for (let x = 5; x < 54; x += 9) m.box(x, 3, 23, 8, 23, 3 + x % 3, x % 2 ? '#cbb083' : '#d9c496');
  for (let x = 0; x < 58; x += 8) m.pair(x, 0, 8, 1, 1, 19, trim).pair(x + 3, 0, 20, 3, 1, 3, '#f2bd37').pair(x + 4, 0, 21, 1, 1, 1, '#c43c33');
  m.pair(0, 0, 17, 58, 1, 1, trim).pair(0, 0, 26, 58, 1, 1, '#f2bd37').pair(0, 0, 10, 58, 1, 1, '#fff1cf');
  m.box(61, 1, 6, 23, 27, 14, trim).box(61, 1, 20, 22, 27, 9, GLASS).box(61, 1, 29, 22, 27, 3, trim).box(58, 3, 32, 25, 23, 3, '#f2bd37').round(61, 6, 23, 26, 2);
  m.pair(61, 1, 20, 3, 1, 9, trim).pair(80, 1, 20, 3, 1, 9, trim).pair(65, 1, 13, 14, 1, 4, '#fff1cf').pair(70, 1, 14, 4, 1, 2, '#c43c33');
  m.box(82, 13, 20, 1, 1, 9, trim).box(82, 17, 20, 1, 6, 5, '#a89a6a').box(82, 18, 24, 1, 4, 4, '#8f5b38');
  m.box(83, 5, 9, 1, 19, 6, '#3a3036').box(83, 8, 15, 1, 13, 4, '#f2bd37').pair(83, 2, 9, 1, 4, 4, '#fff3b0').box(83, 10, 6, 1, 9, 2, '#f1f1ec');
  for (let y = 4; y < 26; y += 4) m.box(83, y, 32, 1, 2, 3, y % 8 ? '#c43c33' : '#3f8f9a').box(83, y, 28, 1, 1, 1, '#1d1719');
  m.box(0, 1, 9, 1, 27, 17, '#2c4f7c').sign('tail', 7, 25, 'HORN', '#fff1cf').sign('tail', 3, 19, 'PLEASE', '#f2bd37').box(0, 1, 9, 1, 27, 4, '#c43c33');
  for (let y = 2; y < 27; y += 4) m.box(0, y, 10, 1, 2, 2, '#f2bd37');
  m.pair(0, 2, 5, 1, 4, 3, '#ff5a45').box(0, 10, 5, 1, 9, 3, '#f0c94a').pair(0, 1, 3, 1, 3, 2, '#1d1719');
  return m.wheel(10, 5, 5).wheel(23, 5, 5).wheel(72, 5, 4);
}

/** Six seats, one tarpaulin, silent as a cat. */
function rickshaw(paint: string, hood: string): Model {
  const m = new Model(35, 15, 24);
  m.box(1, 0, 4, 27, 15, 3, paint).box(28, 3, 4, 4, 9, 8, paint).box(30, 4, 12, 1, 7, 2, '#33302f').box(32, 6, 9, 1, 3, 2, '#fff6b9').pair(1, 0, 6, 27, 1, 1, '#fff1cf');
  m.box(2, 1, 7, 5, 13, 4, '#7a3550').box(1, 1, 11, 2, 13, 5, '#7a3550').box(12, 1, 7, 4, 13, 4, '#7a3550').box(20, 2, 7, 4, 11, 4, '#2c2422');
  for (const x of [1, 17, 27]) m.pair(x, 0, 7, 1, 1, 14, CHROME);
  const passenger = (x: number, y: number, shirt: string, skin: string): void => {
    m.box(x, y, 11, 4, 5, 6, shirt).box(x, y + 1, 17, 4, 4, 4, skin).box(x, y + 1, 19, 4, 4, 2, '#211b1a');
  };
  passenger(3, 1, '#d2743c', '#a87048');
  passenger(3, 8, '#e8e6df', '#9c6843');
  passenger(12, 2, '#4f9a7c', '#c28a60');
  passenger(21, 5, '#7ea3c9', '#8f5b38');
  m.box(0, 0, 21, 30, 15, 1, hood).box(1, 1, 22, 28, 13, 1, hood).round(0, 21, 30, 1);
  for (let x = 0; x < 30; x += 3) m.pair(x, 0, 20, 2, 1, 1, x % 2 ? '#f2bd37' : '#c43c33');
  m.pair(0, 1, 5, 1, 2, 1, '#d2453a').box(1, 4, 8, 1, 7, 2, '#f0c94a');
  return m.wheel(7, 3, 2).wheel(29, 3, 1, null);
}

/** Two on the seat is legal. Three is a family. */
function motorbike(tank: string, riders: Body[]): Model {
  const m = new Model(28, 13, 28);
  m.wheel(4, 4, 1, null).wheel(23, 4, 1, null).box(4, 6, 3, 1, 1, 1, CHROME).box(6, 5, 4, 12, 3, 4, '#3a3d48').box(8, 3, 3, 4, 7, 2, CHROME);
  m.box(1, 5, 10, 13, 3, 2, '#2c2422').box(14, 4, 9, 6, 5, 4, tank).box(20, 5, 8, 2, 3, 6, '#3a3d48').box(19, 1, 14, 1, 11, 1, '#33302f').box(22, 5, 11, 2, 3, 3, '#fff3b0').box(0, 5, 9, 1, 3, 2, '#d2453a');
  riders.forEach((rider, i) => seated(m, 10 - i * 5, 3, 12, rider, i ? 1 : 5));
  return m;
}

/** One gear, one bell, two milk cans. */
function bicycle(): Model {
  const m = new Model(26, 13, 28);
  m.wheel(4, 4, 1, null).wheel(21, 4, 1, null);
  for (let i = 0; i < 9; i++) m.box(5 + i, 6, 4 + i, 1, 1, 1, '#c43c33').box(12 + i, 6, 5 + Math.round(i * 0.7), 1, 1, 1, '#c43c33');
  m.box(5, 6, 12, 14, 1, 1, '#c43c33').box(19, 6, 8, 1, 1, 7, CHROME).box(18, 2, 14, 1, 9, 1, '#33302f').box(9, 5, 12, 4, 3, 1, '#2c2422');
  m.pair(2, 1, 5, 4, 3, 6, '#c9cfd4').pair(2, 1, 11, 4, 3, 1, '#7c868e').box(1, 4, 10, 7, 5, 1, '#6d747b');
  seated(m, 8, 3, 13, { shirt: '#efe6cf', pants: '#d9d2bd', skin: '#9c6843' }, 5, 8);
  return m;
}

/** A thela loaded as high as optimism allows, and the man behind it. */
function cart(step: number): Model {
  const m = new Model(42, 17, 24);
  m.box(12, 0, 7, 30, 17, 2, '#8d6244').pair(12, 0, 7, 30, 1, 2, '#b98a62').pair(6, 3, 8, 8, 1, 1, '#a0784f');
  m.box(15, 2, 9, 11, 13, 6, '#cbb083').box(17, 3, 15, 9, 11, 4, '#d9c496').box(27, 2, 9, 12, 6, 8, '#3f8f9a').box(27, 9, 9, 12, 6, 5, '#d2743c').box(28, 9, 14, 10, 5, 4, '#e8e2d0');
  for (const x of [18, 30]) m.box(x, 2, 9, 1, 13, 10, '#6b4a34');
  standing(m, 3, 5, step, { shirt: '#5d7a4f', pants: '#59493a', skin: '#c28a60' }, 3);
  return m.wheel(18, 4, 1, 1).wheel(35, 4, 1, 1);
}

export const HEADINGS = 32;
const one = (model: Model): Turntable => turntable([{ model }], HEADINGS);

/** Turning pictures of everything on the road, by `vehicle-<kind>-<paint>`. */
export const vehicles: Record<string, Turntable> = {
  'vehicle-car-0': one(car('#e9e5da')),
  'vehicle-car-1': one(car('#c44d44')),
  'vehicle-car-2': one(car('#6195aa')),
  'vehicle-car-3': one(car('#2f3038', '#f0b93a', true)),
  'vehicle-car-4': one(car('#8d8f98')),
  'vehicle-auto-0': one(auto('#a89a6a')),
  'vehicle-auto-1': one(auto('#7ea3c9')),
  'vehicle-bus-0': one(bus('#3a8a5c', '47A')),
  'vehicle-bus-1': one(bus('#c8663a', '101')),
  'vehicle-truck-0': one(truck('#c8663a', '#2c6f9a')),
  'vehicle-truck-1': one(truck('#3f7a4a', '#b5423a')),
  'vehicle-rickshaw-0': one(rickshaw('#2f6fa8', '#c43c33')),
  'vehicle-rickshaw-1': one(rickshaw('#b5423a', '#2f8f7a')),
  'vehicle-motorbike-0': one(motorbike('#a5382f', [{ shirt: '#e0c04a', helmet: '#30333f' }, { shirt: '#4f9a7c', pants: '#d8a13f', skin: '#c28a60' }])),
  'vehicle-motorbike-1': one(motorbike('#2b3145', [{ shirt: '#efe6cf', helmet: '#c9cfd4' }, { shirt: '#6a5aa8', skin: '#643d29' }, { shirt: '#d2743c', skin: '#a87048' }])),
  'vehicle-bicycle-0': one(bicycle()),
  'vehicle-cart-0': turntable([{ model: cart(1) }, { model: cart(-1) }], HEADINGS),
};
