import type { Pix, Sprite } from '../../game/art/pix.ts';
import type { Scene } from '../../game/life/flat/channels.ts';

const [W, H] = [112, 63];

const fill = (p: Pix, color: string): void => p.rect(0, 0, W, H, color);

/** Somebody from the chest up, facing the camera. */
function bust(p: Pix, x: number, y: number, { hair, skin, shirt }: { hair: string; skin: string; shirt: string }, talking: boolean): void {
  p.oval(x, y + 19, 13, 9, shirt);
  p.rect(x - 3, y + 7, 6, 6, skin);
  p.oval(x, y, 8, 9, hair);
  p.oval(x, y + 2, 6, 7, skin);
  p.rect(x - 4, y + 1, 2, 2, '#1d1719');
  p.rect(x + 2, y + 1, 2, 2, '#1d1719');
  p.rect(x - 2, y + 6, 4, talking ? 2 : 1, '#7a2f2c');
}

function news(p: Pix, beat: number): void {
  fill(p, '#1f3f7a');
  p.rect(66, 6, 40, 26, '#7fb0e0');
  p.rect(70, 20, 6, 12, '#3a5a8a');
  p.rect(80, 14, 8, 18, '#3a5a8a');
  p.rect(92, 23, 9, 9, '#3a5a8a');
  bust(p, 36, 20, { hair: '#241a1c', skin: '#b87850', shirt: '#8a1f2c' }, beat === 1);
  p.rect(0, 46, W, 9, '#d8dee6');
  p.rect(0, 55, W, 8, '#b3271e');
  for (let x = -beat * 5; x < W; x += 15) p.rect(x, 58, 10, 2, '#fff3d0');
}

function cricket(p: Pix, beat: number): void {
  fill(p, '#4f9a4a');
  p.rect(0, 0, W, 14, '#2c3a5a');
  p.specks(0, 2, W, 11, ['#e8c890', '#d8584a', '#f0f0e8'], 60, 4 + beat);
  p.rect(44, 14, 24, 49, '#d8bc84');
  for (const x of [53, 56, 59]) p.rect(x, 21, 1, 8, '#fff8e7');
  p.rect(62, 38, 5, 11, '#f4f1ea');
  p.oval(64, 35, 3, 3, '#24508a');
  p.line(67, 44, beat ? 76 : 71, beat ? 37 : 52, '#c89048');
  p.oval(beat ? 88 : 57, beat ? 24 : 34, 1, 1, '#c4322c');
}

function soap(p: Pix, beat: number): void {
  fill(p, beat ? '#e8d8f4' : '#6a2f5a');
  p.rect(0, 0, 12, H, '#b3873f');
  p.rect(100, 0, 12, H, '#b3873f');
  bust(p, 34, 22, { hair: '#d8d2cc', skin: '#b87850', shirt: '#c9a227' }, false);
  bust(p, 78, 20, { hair: '#241a1c', skin: '#c88a60', shirt: '#b3271e' }, beat === 1);
  for (let i = 0; i < 9; i++) p.rect(24 + i * 2, 52 + (i % 2) * 2, 1, 5, '#ffd75e');
}

function shop(p: Pix, beat: number): void {
  fill(p, '#f0a030');
  for (let i = 0; i < 12; i++) p.line(56, 30, 56 + Math.round(80 * Math.cos(i * 0.52 + beat * 0.26)), 30 + Math.round(80 * Math.sin(i * 0.52 + beat * 0.26)), '#f8c860');
  p.box(40, 20, 32, 24, '#b98a52', '#dcb27c', '#7f5a32');
  p.rect(54, 20, 4, 24, '#efe2bc');
  p.rect(0, 50, W, 13, '#b3271e');
  p.rect(8, 55, 58, 3, '#fff3d0');
  if (beat) p.rect(76, 54, 26, 5, '#ffd75e');
}

function nature(p: Pix, beat: number): void {
  fill(p, '#a8d0c0');
  p.oval(90, 14, 8, 8, '#fff0b8');
  p.rect(0, 40, W, 23, '#5f8f4a');
  p.oval(56, 40, 22, 9, '#3a3436');
  p.oval(33, 34 + beat, 8, 6, '#3a3436');
  p.line(28, 29 + beat, 20, 26 + beat, '#d8d0c0');
  p.line(38, 29 + beat, 45, 26 + beat, '#d8d0c0');
  p.dot(30, 33 + beat, '#fff8e7');
  p.rect(20, 47, 72, 16, '#4f8f9a');
  p.rect(26 + beat * 4, 51, 20, 1, '#a8d8dc');
  p.rect(62 - beat * 3, 56, 18, 1, '#a8d8dc');
}

function kitchen(p: Pix, beat: number): void {
  fill(p, '#e8dcc4');
  for (let x = 0; x < W; x += 12) p.rect(x, 0, 1, 36, '#d0c0a0');
  for (let y = 8; y < 36; y += 9) p.rect(0, y, W, 1, '#d0c0a0');
  bust(p, 36, 16, { hair: '#3a2a2c', skin: '#a86a48', shirt: '#f4f1ea' }, beat === 1);
  p.rect(0, 44, W, 19, '#8a5a3a');
  p.box(66, 34, 26, 13, '#8f99a4', '#d8e0e6', '#4a525c');
  p.rect(64, 31 - beat * 4, 30, 3, '#5a626c');
  for (let i = 0; i < 4; i++) p.oval(70 + i * 6, 24 - ((i + beat) % 3) * 4, 2, 2, '#ffffff', 0.55);
}

function fish(p: Pix, beat: number): void {
  fill(p, '#2f86a8');
  p.rect(0, 52, W, 11, '#d8bc84');
  p.box(74, 34, 18, 19, '#8a8690', '#b8b4be', '#55525c');
  p.rect(80, 43, 6, 10, '#2c2a34');
  for (const [i, [x, y, color]] of ([[22, 18, '#f08a3a'], [50, 30, '#ffd75e'], [34, 42, '#e8586a'], [92, 14, '#c8e0f0']] as const).entries()) {
    const at = x + beat * (i % 2 ? -4 : 4);
    p.oval(at, y, 6, 3, color);
    p.rect(at + (i % 2 ? 6 : -8), y - 3, 3, 7, color);
    p.dot(at + (i % 2 ? -4 : 4), y - 1, '#1d1719');
  }
  for (let i = 0; i < 4; i++) p.oval(64, 46 - i * 11 - beat * 4, 1, 1, '#d0f0ff', 0.8);
}

const DRAW: Record<Scene, (p: Pix, beat: number) => void> = { news, cricket, soap, shop, nature, kitchen, fish };

/** What is on the screen, in two pictures that take turns. */
export const scene = (channel: Scene, beat: number): Sprite => ({ w: W, h: H, draw: p => DRAW[channel](p, beat) });
