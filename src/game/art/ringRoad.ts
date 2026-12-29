import { WORLD_HEIGHT, WORLD_WIDTH } from '../config.ts';
import { avenues, ring, skylineBay } from '../district.ts';
import { Pix } from './pix.ts';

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

function lawns(c: CanvasRenderingContext2D): void {
  const { x, y, edge } = ring;
  c.fillStyle = '#536047';
  c.fillRect(0, ring.gate, WORLD_WIDTH, WORLD_HEIGHT);
  c.beginPath();
  c.arc(x, y, edge, 0, Math.PI * 2);
  c.fillStyle = '#94a565';
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = '#ccb58b';
  c.stroke();
  for (let r = 140; r < 690; r += 160) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.lineWidth = 17;
    c.strokeStyle = '#b6b179';
    c.stroke();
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

function grain(c: CanvasRenderingContext2D): void {
  let seed = 245;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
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
  lawns(c);
  ringRoad(c);
  grain(c);
  skylineParking(c);
}
