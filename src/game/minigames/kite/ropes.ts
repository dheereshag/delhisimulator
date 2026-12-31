import type Phaser from 'phaser';
import type { Point } from './flight.ts';
import { along, type Curve } from './string.ts';

type Graphics = Phaser.GameObjects.Graphics;
export interface View { left: number; top: number; right: number; bottom: number }

export const MINE = 0xff5d8f;
export const THEIRS = 0x7fe0ff;
const FRAYED = 0xfff6de;
const SHADE = 0x2a1030;

const inside = ({ left, top, right, bottom }: View, { x, y }: Point): boolean => x >= left && x <= right && y >= top && y <= bottom;

/** One pixel at a time, so that the thread stays a thread. */
export function drawRope(graphics: Graphics, curve: Curve, view: View, color: number, left = 1): void {
  const length = Math.hypot(curve.to.x - curve.from.x, curve.to.y - curve.from.y);
  const steps = Math.ceil(length * 1.15);
  const worn = left < 0.4 ? 3 : left < 0.7 ? 7 : Infinity;
  let last = '';
  for (let i = 0; i <= steps; i++) {
    const at = along(curve, i / steps);
    if (!inside(view, at)) continue;
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    if (last === x + ',' + y) continue;
    last = x + ',' + y;
    graphics.fillStyle(SHADE, 0.4).fillRect(x + 1, y, 1, 1).fillStyle(i % worn === 0 && i ? FRAYED : color).fillRect(x, y, 1, 1);
  }
}

/** Rags tied to the end of a heavy kite, each dragged by the one before. */
export function drawTail(graphics: Graphics, tail: readonly Point[], color: number): void {
  tail.forEach(({ x, y }, i) => graphics.fillStyle(i % 2 ? 0xfff6de : color).fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2));
}

export function dragTail(tail: Point[], from: Point, wind: number, dt: number): void {
  let { x, y } = from;
  for (const link of tail) {
    link.x += wind * dt * 0.8;
    link.y += 46 * dt;
    const [dx, dy] = [link.x - x, link.y - y];
    const far = Math.hypot(dx, dy) || 1;
    if (far > 4) Object.assign(link, { x: x + dx / far * 4, y: y + dy / far * 4 });
    ({ x, y } = link);
  }
}

/** Streaks that run ahead of a gust, thicker while it blows. */
export function drawWind(graphics: Graphics, view: View, time: number, side: number, power: number): void {
  if (power <= 0) return;
  const w = view.right - view.left;
  const direction = Math.sign(side) || 1;
  for (let i = 0; i < 16; i++) {
    const run = (time * (260 + (i * 37) % 120) + i * 97) % (w + 160) - 80;
    const x = direction > 0 ? view.left + run : view.right - run;
    const y = view.top + ((i * 61 + Math.floor(time / 2) * 23) % 100) / 100 * (view.bottom - view.top);
    graphics.fillStyle(0xffffff, 0.16 + 0.3 * power).fillRect(Math.round(x), Math.round(y + Math.sin(time * 3 + i) * 3), 14 + (i % 4) * 8, 1);
  }
}

/** Points at a kite outside the picture. */
export function drawPointer(graphics: Graphics, view: View, to: Point, color: number): void {
  if (inside(view, to)) return;
  const x = Math.round(Math.max(view.left + 9, Math.min(view.right - 9, to.x)));
  const y = Math.round(Math.max(view.top + 44, Math.min(view.bottom - 30, to.y)));
  const [dx, dy] = [Math.sign(to.x < view.left ? -1 : to.x > view.right ? 1 : 0), Math.sign(to.y < view.top ? -1 : to.y > view.bottom ? 1 : 0)];
  graphics.fillStyle(0x171723);
  arrow(graphics, x, y, dx, dy, 6);
  graphics.fillStyle(color);
  arrow(graphics, x, y, dx, dy, 4);
}

function arrow(graphics: Graphics, x: number, y: number, dx: number, dy: number, size: number): void {
  for (let i = 0; i <= size; i++) {
    const half = size - i;
    if (dx) graphics.fillRect(x + dx * i, y - half, 1, half * 2 + 1);
    else graphics.fillRect(x - half, y + dy * i, half * 2 + 1, 1);
  }
}
