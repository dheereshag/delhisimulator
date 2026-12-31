/**
 * Draws sprites and icons from an art module into one PNG, so they can be looked at without starting the game.
 *
 *   node scripts/preview-art.ts src/game/art/street.ts sheet.png            every sprite in the file
 *   node scripts/preview-art.ts src/game/art/street.ts sheet.png auto car   only these
 *   SCALE=8 BACK=#404050 node scripts/preview-art.ts ...                    bigger, on another background
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { Pix, render, type Sprite } from '../src/game/art/pix.ts';

const [file, out, ...only] = process.argv.slice(2);
if (!file || !out) throw Error('Usage: node scripts/preview-art.ts <art module> <out.png> [names...]');
const scale = Number(process.env.SCALE ?? 4);
const back = process.env.BACK ?? '#6d6a75';
const PAD = 4;
const MAX_WIDTH = 460;

function isSprite(value: unknown): value is Sprite {
  return typeof value === 'object' && value !== null && 'draw' in value && 'w' in value;
}

function pictures(module: Record<string, unknown>): [string, Pix][] {
  const found: [string, Pix][] = [];
  const add = (name: string, value: unknown): void => {
    if (only.length && !only.includes(name)) return;
    if (isSprite(value)) found.push([name, render(value)]);
    else if (typeof value === 'function' && value.length === 1) {
      const pix = new Pix(16, 16);
      value(pix);
      pix.outline();
      found.push([name, pix]);
    }
  };
  for (const [name, value] of Object.entries(module)) {
    if (isSprite(value)) add(name, value);
    else if (typeof value === 'object' && value !== null) for (const [key, entry] of Object.entries(value)) add(key, entry);
  }
  return found;
}

function layout(items: [string, Pix][]): { places: [Pix, number, number, string][]; w: number; h: number } {
  const places: [Pix, number, number, string][] = [];
  let [x, y, tall, wide] = [PAD, PAD, 0, 0];
  for (const [name, pix] of items) {
    if (x > PAD && x + pix.w > MAX_WIDTH) [x, y, tall] = [PAD, y + tall + PAD + 7, 0];
    places.push([pix, x, y, name]);
    x += Math.max(pix.w, name.length * 4) + PAD;
    tall = Math.max(tall, pix.h);
    wide = Math.max(wide, x);
  }
  return { places, w: wide, h: y + tall + PAD + 7 };
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const size = Buffer.alloc(4);
  const sum = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, sum]);
}

function png(sheet: Pix): Buffer {
  const w = sheet.w * scale;
  const h = sheet.h * scale;
  const rows = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const from = (Math.floor(y / scale) * sheet.w + Math.floor(x / scale)) * 4;
      rows.set(sheet.data.subarray(from, from + 4), y * (w * 4 + 1) + 1 + x * 4);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

const { places, w, h } = layout(pictures(await import(resolve(file))));
const sheet = new Pix(w, h);
sheet.rect(0, 0, w, h, back);
for (const [pix, x, y, name] of places) {
  for (let j = 0; j < pix.h; j++) {
    for (let i = 0; i < pix.w; i++) {
      const k = (j * pix.w + i) * 4;
      if (pix.data[k + 3]) sheet.dot(x + i, y + j, '#' + Buffer.from(pix.data.subarray(k, k + 3)).toString('hex'), pix.data[k + 3] / 255);
    }
  }
  sheet.text(x, y + pix.h + 1, name.toUpperCase().replaceAll('-', ' '), '#ffffff');
}
writeFileSync(out, png(sheet));
console.log(`${places.length} drawn · ${w * scale} x ${h * scale} · ${out}`);
