import { Pix } from './pix.ts';

function planter(p: Pix, x: number, y: number): void {
  p.oval(x, y, 6, 1, '#291b31', 0.35);
  p.box(x - 3, y - 6, 7, 6, '#a24930', '#e18c53', '#5b2e31');
  p.rect(x - 4, y - 6, 9, 2, '#df7343');
  for (let i = -2; i <= 2; i++) {
    const tip = y - 17 + i * i * 2;
    p.line(x, y - 6, x + i * 2, tip, '#244940');
    p.oval(x + i * 2, tip, 2, 2, i % 2 ? '#498449' : '#316451');
    p.rect(x + i * 2 - 1, tip - 1, 2, 1, '#b2c755');
  }
}

function runner(p: Pix, x: number, y: number, w: number, h: number, cloth: string): void {
  p.rect(x, y + 1, w, h, '#291a2c', 0.42);
  p.rect(x, y, w, h, cloth);
  for (let i = 1; i < h; i += 2) {
    p.rect(x - 1, y + i, w + 2, 1, '#edb961', 0.25);
    p.dot(x + 2, y + i, '#ffe2a1');
    p.dot(x + w - 3, y + i, '#ffe2a1');
  }
  for (let i = 6; i < w - 4; i += 6) {
    const mid = y + Math.floor(h / 2);
    p.oval(x + i, mid, 2, 2, '#ecad59');
    p.oval(x + i, mid, 1, 1, '#984430');
    p.dot(x + i, mid, '#fcedbb');
  }
}

function plaster(p: Pix, x: number, y: number, w: number): void {
  p.rect(x, y - 2, w, 2, '#312236', 0.45);
  p.rect(x, y - 3, w, 1, '#ffe7b7', 0.38);
  for (let i = 0; i < w; i += 17) {
    const h = 2 + (i * 23 % 7);
    p.rect(x + i, y - h, 1, h, '#734733', 0.21);
    p.rect(x + i + 1, y - h + 2, 1, h - 2, '#664d3c', 0.12);
  }
  p.rect(x, y - 29, w, 1, '#f3ddbe', 0.7);
  p.rect(x, y - 28, w, 1, '#322332', 0.4);
}

function home(p: Pix): void {
  plaster(p, 32, 96, 144);
  plaster(p, 32, 208, 224);
  for (const x of [68, 75, 127, 158]) {
    const y = x < 100 ? 68 : 180;
    p.line(x, y, x, y + 12, '#56483e', 0.68);
  }
  p.box(116, 71, 6, 8, '#744431', '#cf9756', '#492a2a');
  p.rect(117, 72, 4, 6, '#f8bc54');
  p.oval(119, 75, 1, 2, '#bf4530');
  p.rect(32, 96, 3, 64, '#412238', 0.24);
  p.rect(173, 96, 3, 64, '#412238', 0.22);
  runner(p, 59, 111, 11, 14, '#84394a');
  runner(p, 93, 151, 23, 8, '#286265');
  runner(p, 93, 209, 23, 8, '#ac5030');
  runner(p, 179, 209, 23, 8, '#286265');
  planter(p, 40, 145);
  planter(p, 164, 157);
  planter(p, 248, 215);
  planter(p, 158, 215);
  p.box(206, 182, 25, 16, '#895537', '#d8b57a', '#493040');
  for (let i = 0; i < 3; i++) {
    p.rect(208 + i * 8, 184 + i, 6, 9, ['#e4d8af', '#edb652', '#abd5d3'][i]);
    for (let j = 0; j < 3; j++) p.rect(209 + i * 8, 186 + i + j * 2, 3, 1, '#62534c');
  }
}

function office(p: Pix): void {
  // Alternating carpet pile and brushed brass edging.
  for (let y = 112; y < 240; y += 16) {
    for (let x = 1936; x < 2064; x += 16) {
      const across = (x + y) % 32 === 0;
      for (let i = 0; i < 16; i += 3) {
        p.rect(x + (across ? 0 : i), y + (across ? i : 0), across ? 16 : 1, across ? 1 : 16, '#204654', 0.2);
      }
    }
  }
  for (const x of [1800, 1927, 2072, 2135]) p.rect(x, 112, 1, 128, '#9c7542', 0.5);
  for (const y of [119, 239]) p.rect(1800, y, 128, 1, '#9c7542', 0.5);
  for (const [radius, tone] of [[29, '#bb945a'], [28, '#24465a'], [25, '#e5bf78'], [24, '#31566a']] as const) {
    p.oval(1864, 188, radius, Math.round(radius * 0.6), tone);
  }
  for (let i = -1; i <= 1; i++) {
    const h = i ? 9 : 14;
    p.rect(1862 + i * 6, 193 - h, 4, h, '#dea658');
    p.rect(1862 + i * 6, 193 - h, 1, h, '#ffe6a4');
  }
  p.rect(1853, 194, 22, 1, '#efcf87');
  p.rect(1874, 244, 44, 12, '#183c50');
  p.text(1882, 247, 'SKYLINE', '#e9c381');
  for (const x of [1870, 1922]) planter(p, x, 248);
}

export function paintInteriors(c: CanvasRenderingContext2D): void {
  const p = new Pix(256, 208);
  p.offset(-32, -48);
  home(p);
  c.putImageData(new ImageData(p.data, p.w, p.h), 32, 48);
  const lobby = new Pix(352, 144);
  lobby.offset(-1792, -112);
  office(lobby);
  c.putImageData(new ImageData(lobby.data, lobby.w, lobby.h), 1792, 112);
}

function marigolds(p: Pix, x: number, y: number, width: number): void {
  for (let i = 0; i <= width; i += 2) {
    const sag = Math.round(3 * Math.abs(Math.sin(2 * Math.PI * i / width)));
    p.rect(x + i, y + sag, 2, 3, '#763623');
    p.rect(x + i, y + sag, 2, 2, i % 4 === 0 ? '#ffc647' : '#e97424');
    if (i % 6 === 0) p.rect(x + i, y + sag + 2, 1, 3, '#38704a');
  }
}

function wallPosters(p: Pix, x: number): void {
  for (const [i, label] of ['PG', 'TO LET', 'IAS'].entries()) {
    const left = x + i * 11;
    const y = 283 - i * 3;
    const width = label.length * 4 + 3;
    p.rect(left, y, width, 15, '#5b2929', 0.42);
    p.rect(left, y, width, 14, '#f3d9a2');
    p.rect(left, y, width, 2, i === 2 ? '#2c6774' : '#ae4133');
    p.text(left + 2, y + 3, label, '#613237');
    for (let j = 0; j < 2; j++) p.rect(left + 2, y + 9 + j * 2, width - 4 - j * 2, 1, '#ad7957');
  }
}

function facade(p: Pix): void {
  plaster(p, 0, 304, 272);
  for (let x = 0; x < 272; x += 18) {
    p.rect(x, 288, 10, 1, '#6d3028', 0.28);
    p.rect(x + 3, 289, 6, 2, '#eaab74', 0.5);
    p.rect(x, 300, 5, 1, '#4e3639', 0.26);
  }
  p.box(42, 277, 70, 19, '#34313b', '#efcc86', '#562838');
  p.box(43, 278, 68, 16, '#0d5257', '#83b4a5', '#083d45');
  p.text(46, 280, 'UTTAM NAGAR', '#ffebbb');
  p.text(46, 287, 'BLOCK B', '#95e2cd');
  p.rect(92, 279, 1, 14, '#fbe3ac');
  p.text(96, 284, '101', '#ffcd58');
  marigolds(p, 87, 271, 28);
  wallPosters(p, 164);
  for (const x of [18, 235]) {
    p.rect(x, 272, 4, 32, '#553c3c');
    p.rect(x + 1, 272, 2, 31, '#9c8675');
    for (const y of [279, 295]) p.box(x - 1, y, 6, 3, '#7c6455', '#c5a27c', '#573c38');
  }
}

function rooftop(p: Pix, x: number, y: number, width: number): void {
  p.rect(x, y, width, 9, '#392d37', 0.4);
  p.box(x, y, width, 6, '#a97961', '#e1be91', '#66463d');
  for (let i = 3; i < width - 4; i += 7) p.rect(x + i, y + 2, 4, 2, '#5d4846');
  p.rect(x + 16, 0, 2, y, '#554856');
  p.rect(x + 16, y - 4, width - 25, 2, '#554856');
  for (let i = 0; i < 4; i++) {
    const dx = x + 50 + i * 22;
    p.box(dx, y - 19, 21, 13, '#364157', '#b5b6a8', '#171c31');
    for (const j of [4, 9, 14, 19]) p.rect(dx + j, y - 18, 1, 11, '#6b8796');
    p.rect(dx, y - 13, 21, 1, '#8498a1');
  }
}

export function paintBuildings(c: CanvasRenderingContext2D): void {
  const front = new Pix(272, 32);
  front.offset(0, -272);
  facade(front);
  c.putImageData(new ImageData(front.data, front.w, front.h), 0, 272);
  for (const [x, w, y] of [[0, 272, 25], [1776, 384, 24]]) {
    const roof = new Pix(w, 32);
    rooftop(roof, 0, y, w);
    c.putImageData(new ImageData(roof.data, w, 32), x, 0);
  }
}
