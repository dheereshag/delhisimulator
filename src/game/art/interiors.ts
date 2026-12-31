import { paintPassage, paintRoom } from './gali/indoors.ts';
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

function home(p: Pix): void {
  paintRoom(p);
  paintPassage(p);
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
  const roof = new Pix(384, 32);
  rooftop(roof, 0, 24, 384);
  c.putImageData(new ImageData(roof.data, 384, 32), 1776, 0);
}
