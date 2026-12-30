import { WORLD_HEIGHT, WORLD_WIDTH } from '../config.ts';
import { avenues, clearings, ring, skylineBay } from '../district.ts';
import { VIADUCT } from '../places.ts';
import { CITY, pieceOf } from '../city/layout.ts';
import { overRoads, rooftop, treetop, underRoads } from './landmarks/grounds.ts';
import { paintPlots } from './garage/plots.ts';
import { Pix, render, type Sprite } from './pix.ts';

function road(c: CanvasRenderingContext2D, path: Path2D): void {
  for (const [width, color] of [[116, '#685b50'], [112, '#baa384'], [88, '#efd9ac'], [82, '#514f59']] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(path);
  }
  c.setLineDash([12, 14]);
  c.strokeStyle = '#f6d68e';
  c.lineWidth = 2;
  c.stroke(path);
  c.setLineDash([]);
}

const LAWN = '#94a565';
const BEYOND_WALL = 856;

/** A picture that can be drawn into the map. Unlike with putImageData, what is under its empty pixels stays. */
function canvasOf(sprite: Sprite): HTMLCanvasElement {
  const pix = render(sprite);
  const canvas = document.createElement('canvas');
  canvas.width = pix.w;
  canvas.height = pix.h;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  return canvas;
}

/** There are thousands of crowns and roofs, but only a hundred different ones. */
function onceEach(make: (seed: number) => Sprite): (seed: number) => HTMLCanvasElement {
  const done: Record<number, HTMLCanvasElement> = {};
  return seed => done[seed] ??= canvasOf(make(seed));
}

function stamp(c: CanvasRenderingContext2D, picture: HTMLCanvasElement, x: number, y: number): void {
  c.drawImage(picture, Math.round(x), Math.round(y));
}

function lawns(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.arc(ring.x, ring.y, BEYOND_WALL - 4, 0, Math.PI * 2);
  c.fillStyle = LAWN;
  c.fill();
  tufts(c);
}

/** Uneven grass, a few clover patches and the wild flowers nobody planted. */
function tufts(c: CanvasRenderingContext2D): void {
  const rand = random(77);
  const inside = (): [number, number] => {
    const [angle, far] = [rand() * Math.PI * 2, Math.sqrt(rand()) * ring.edge];
    return [Math.round(ring.x + Math.cos(angle) * far), Math.round(ring.y + Math.sin(angle) * far)];
  };
  for (let i = 0; i < 260; i++) {
    c.fillStyle = i % 2 ? '#8a9c5a66' : '#a3b27066';
    c.beginPath();
    c.ellipse(...inside(), 14 + rand() * 34, 7 + rand() * 13, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 5200; i++) {
    const [x, y] = inside();
    c.fillStyle = ['#7f9354', '#b1c07a', '#6f8648'][i % 3];
    c.fillRect(x, y, 1, 3);
    c.fillRect(x + 2, y + 1, 1, 2);
    if (i % 13) continue;
    c.fillStyle = ['#fff6d8', '#f6d24a', '#f0a0b8'][i % 7 % 3];
    c.fillRect(x + 1, y - 1, 2, 2);
  }
}

/** Where feet have decided the path should be. */
export const TRAILS: readonly (readonly [number, number])[][] = [
  [[640, 1146], [640, 1190]], [[1320, 1146], [1320, 1180]], [[1622, 1146], [1622, 1230], [1690, 1300]], [[1622, 1230], [1622, 1420], [1576, 1450], [1580, 1640]],
  [[640, 1390], [560, 1430], [470, 1440]], [[1054, 806], [960, 806]], [[1154, 780], [1240, 806]], [[930, 540], [1054, 532]],
  [[1054, 1000], [985, 960], [985, 880], [1054, 850]], [[1156, 1010], [1222, 960], [1222, 890], [1156, 856]],
  [[1054, 1440], [985, 1470], [985, 1590], [1054, 1630]], [[1156, 1440], [1226, 1490], [1226, 1600], [1156, 1630]],
  [[540, 1640], [560, 1560], [520, 1440]], [[1440, 1742], [1470, 1870], [1340, 1884]], [[640, 1742], [690, 1820], [660, 1870]],
  [[1376, 780], [1480, 800]], [[830, 780], [900, 810]], [[590, 1044], [590, 900], [640, 850]], [[1676, 1046], [1676, 940], [1620, 880]],
];

function trails(c: CanvasRenderingContext2D): void {
  for (const [size, color] of [[9, '#a79a63'], [6.5, '#bfa977'], [4, '#cdb788']] as const) {
    const rand = random(19);
    c.fillStyle = color;
    for (const points of TRAILS) for (let i = 1; i < points.length; i++) {
      const [[x1, y1], [x2, y2]] = [points[i - 1], points[i]];
      const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 5);
      for (let step = 0; step <= steps; step++) {
        const [x, y] = [x1 + (x2 - x1) * step / steps, y1 + (y2 - y1) * step / steps];
        c.beginPath();
        c.ellipse(x + rand() * 4 - 2, y + rand() * 4 - 2, size + rand() * 3, size * 0.8 + rand() * 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
}

/** A service lane under the metro line: dust, tyre marks and whatever the contractor left. */
function underTheLine(c: CanvasRenderingContext2D): void {
  const rand = random(31);
  c.fillStyle = '#c2ae89';
  c.fillRect(0, ring.gate, WORLD_WIDTH, 110);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = ['#a8936c', '#d6c39c', '#8f7d5c'][i % 3];
    c.fillRect(Math.floor(rand() * WORLD_WIDTH), ring.gate + Math.floor(rand() * 110), 1 + i % 3, 1);
  }
  c.fillStyle = '#a08a63';
  for (const y of [512, 526]) for (let x = 0; x < WORLD_WIDTH; x += 6) c.fillRect(x, y + Math.round(Math.sin(x / 60) * 3), 4, 2);
}

/** Somebody has bought this piece of the outside, with a little air around it. */
const isCleared = (x: number, y: number, margin = 14): boolean =>
  clearings.some(([left, top, w, h]) => x > left - margin && x < left + w + margin && y > top - margin && y < top + h + margin);

const fromMiddle = (x: number, y: number): number => Math.hypot(x - ring.x, y - ring.y);

const houseSize = (seed: number): [w: number, h: number] => [48 + seed % 4 * 7, 62 + seed % 3 * 5];

/** Packed houses to the north, the ridge and the river to the south. */
function beyond(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#b9a581';
  c.fillRect(0, ring.gate, WORLD_WIDTH, WORLD_HEIGHT);
  river(c);
  woods(c);
  const house = onceEach(seed => rooftop(seed, ...houseSize(seed)));
  for (let y = 560, row = 0; y < 1290; y += 52, row++) {
    for (let x = -20 - (row % 2) * 24, i = 0; x < WORLD_WIDTH; i++) {
      const seed = row * 7 + i * 3;
      const [w, h] = houseSize(seed);
      const near = Math.min(...[x, x + w].flatMap(px => [y, y + h].map(py => fromMiddle(px, py))));
      if (near > BEYOND_WALL + 4 && !clearings.some(([left, top, pw, ph]) => x < left + pw + 6 && x + w > left - 6 && y < top + ph && y + h > top - 4)) stamp(c, house(seed), x, y);
      x += w + (seed % 5 === 0 ? 8 : 2);
    }
  }
}

/** The ridge, and whatever green the houses to the north have left along the wall. */
function woods(c: CanvasRenderingContext2D): void {
  const crown = onceEach(treetop);
  for (let y = 580; y < WORLD_HEIGHT + 20; y += 13) {
    for (let x = (y % 2) * 9 - 10; x < WORLD_WIDTH + 20; x += 21) {
      const seed = Math.abs(Math.round(x * 7 + y * 13)) % 97;
      const near = fromMiddle(x, y) - BEYOND_WALL;
      const sparse = y < 1270 ? near > 80 || seed % 5 < 2 : y > 1900 && near > 130 + seed;
      if (near > 12 && !sparse && !isCleared(x, y)) stamp(c, crown(seed), x - 14 + seed % 7, y - 20 + seed % 5);
    }
  }
}

/** The Yamuna, on one of its better days, and the fields along it. */
function river(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#7f9354';
  c.fillRect(0, 1280, WORLD_WIDTH, WORLD_HEIGHT);
  for (let i = 0; i < 40; i++) {
    c.fillStyle = ['#a5ad5c', '#8a9c50', '#c2b266', '#75904a'][i % 4];
    c.fillRect(i % 2 ? WORLD_WIDTH - 230 + i % 5 * 46 : (i % 5) * 46, 1860 + Math.floor(i / 5) * 34, 44, 32);
  }
  c.fillStyle = '#4f7f86';
  c.fillRect(0, 2128, WORLD_WIDTH, 80);
  c.fillStyle = '#6fa3a4';
  for (let x = 0; x < WORLD_WIDTH; x += 34) c.fillRect(x + (x * 7) % 23, 2136 + (x * 5) % 64, 16, 1);
  c.fillStyle = '#d6c79a';
  c.fillRect(0, 2124, WORLD_WIDTH, 4);
}

/** The wall that keeps the city out of the district, or the other way round. */
function boundary(c: CanvasRenderingContext2D): void {
  const gap = 70 / BEYOND_WALL;
  for (const [offset, width, color] of [[4, 9, '#4a3a34'], [2, 9, '#a87a60'], [-2, 7, '#c9977a'], [-4, 3, '#ecd3b4']] as const) {
    c.beginPath();
    c.arc(ring.x, ring.y + offset, BEYOND_WALL - 2, -Math.PI / 2 + gap, Math.PI * 1.5 - gap);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
}

/** The deck's own shadow, then soft contact shadows, so that nothing floats. */
function shadows(c: CanvasRenderingContext2D): void {
  for (const inset of [0, 3, 6]) {
    c.fillStyle = '#19142e1c';
    c.fillRect(0, VIADUCT.top + 66 + inset, WORLD_WIDTH, VIADUCT.bottom - VIADUCT.top - inset * 2);
  }
  for (const put of CITY) {
    const { shade = 0 } = pieceOf(put);
    if (!shade || put.on) continue;
    for (const [grow, alpha] of [[1, '2e'], [0.86, '2e']] as const) {
      c.fillStyle = '#19142e' + alpha;
      c.beginPath();
      c.ellipse(put.x + 2, put.y - 1, shade / 2 * grow, Math.min(9, 3 + shade * 0.07) * grow, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}

function ringRoad(c: CanvasRenderingContext2D): void {
  const { x, y, radius } = ring;
  const loop = new Path2D();
  loop.arc(x, y, radius, 0, Math.PI * 2);
  const lanes = new Path2D(loop);
  lanes.moveTo(x, 417);
  lanes.lineTo(x, y + radius);
  for (const row of avenues) {
    const dx = Math.sqrt(radius ** 2 - (row - y) ** 2);
    lanes.moveTo(x - dx, row);
    lanes.lineTo(x + dx, row);
  }
  road(c, lanes);
  for (const row of [y - radius, ...avenues]) {
    for (const dir of [-1, 1]) {
      c.fillStyle = '#ded2b6';
      for (let d = -36; d <= 36; d += 9) {
        c.fillRect(x + d, row + dir * 61, 4, 14);
        c.fillRect(x + dir * 61, row + d, 14, 4);
      }
    }
  }
}

function random(seed: number): () => number {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

function grain(c: CanvasRenderingContext2D): void {
  const rand = random(245);
  for (const color of ['#29263536', '#f7dfaa47']) {
    c.fillStyle = color;
    for (let i = 0; i < 38000; i++) {
      c.fillRect(Math.floor(rand() * WORLD_WIDTH), ring.gate + Math.floor(rand() * 1760), i % 3 + 1, 1);
    }
  }
}

function skylineParking(c: CanvasRenderingContext2D): void {
  const [x, y, w, h] = skylineBay;
  c.fillStyle = '#605b60';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#f9ce70';
  c.fillRect(x, y, w, 2);
  for (let i = 0; i <= w; i += 32) c.fillRect(x + i, y, 2, h);
  const sign = new Pix(16, 16);
  sign.box(0, 0, 16, 16, '#214d7e', '#fff1c9', '#25324b');
  sign.text(6, 5, 'P', '#ffffff');
  c.putImageData(new ImageData(sign.data, 16, 16), x - 17, y + 13);
}

export function paintDistrict(c: CanvasRenderingContext2D): void {
  beyond(c);
  lawns(c);
  underTheLine(c);
  trails(c);
  for (const ground of underRoads) stamp(c, canvasOf(ground), ground.x, ground.y);
  ringRoad(c);
  grain(c);
  for (const ground of overRoads) stamp(c, canvasOf(ground), ground.x, ground.y);
  boundary(c);
  paintPlots(c);
  shadows(c);
  skylineParking(c);
}
