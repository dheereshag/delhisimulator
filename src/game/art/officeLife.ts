import type { TenantId } from '../companies.ts';
import { office } from './office.ts';
import type { Pix, SpriteSet } from './pix.ts';

const ink = '#272335';
const cream = '#fff2ce';

/** What each floor is made of. Desks, walls and chairs all come out of the same drawer. */
export const FLOORS: Record<TenantId, { sign: string; wall: string; low: string; floor: string; seam: string; brand: string; trim: string; desk: string; panel: string }> = {
  kettle: { sign: 'KETTLE SONS 1951', wall: '#c9b98d', low: '#7a5636', floor: '#7e4a42', seam: '#935c4e', brand: '#3f5a45', trim: '#e0c98c', desk: '#8a5b38', panel: '#6b7a55' },
  northgate: { sign: 'NORTHGATE BANK', wall: '#cfccc4', low: '#3a4152', floor: '#b9b6ad', seam: '#a19d93', brand: '#1f2736', trim: '#c9a552', desk: '#4a2f22', panel: '#2f3b4c' },
  limitless: { sign: 'LIMITLESS', wall: '#efe9f4', low: '#ff7ab0', floor: '#d9d2e6', seam: '#c9bfdc', brand: '#5a3f9a', trim: '#7dffd0', desk: '#f3f0fa', panel: '#ffd23f' },
  papaya: { sign: 'PAPAYA GAMES', wall: '#3b2c4a', low: '#2f7a68', floor: '#4a4560', seam: '#57516f', brand: '#e8743b', trim: '#9ff06a', desk: '#d99a4a', panel: '#2f7a68' },
  atlas: { sign: 'ATLAS BRIDGE', wall: '#aebccc', low: '#4a5578', floor: '#7d8798', seam: '#8b95a6', brand: '#2e3658', trim: '#f1efe8', desk: '#d8d4ca', panel: '#5b6a8c' },
  sunrise: { sign: 'SUNRISE POWER', wall: '#f2dca2', low: '#7d8a3c', floor: '#c69a63', seam: '#b58a55', brand: '#b0691a', trim: '#fff2ce', desk: '#c98d4a', panel: '#7d8a3c' },
  evening: { sign: 'EVENING STAR', wall: '#3a3f66', low: '#2a2d4c', floor: '#565a80', seam: '#63678e', brand: '#4a2f66', trim: '#ffd98a', desk: '#8e88b0', panel: '#5a4f86' },
};
export const FLOOR_IDS = Object.keys(FLOORS) as TenantId[];

/** The four with a hall of their own, for the colleagues' desks there. */
const HALLS = { chai: ['#b06a43', '#863a28'], metro: ['#a9b8c0', '#153956'], sector: ['#b0a58c', '#313544'], bharat: ['#c08d5a', '#932837'] } as const;
export const DESK_FRAMES = [...FLOOR_IDS, ...Object.keys(HALLS)];

function deskColours(frame: number): readonly [string, string] {
  const id = DESK_FRAMES[frame];
  return id in HALLS ? HALLS[id as keyof typeof HALLS] : [FLOORS[id as TenantId].desk, FLOORS[id as TenantId].panel];
}

/** Seen from behind the person who sits at it, like every other desk in the city. */
function paintDesk(p: Pix, frame: number): void {
  const [top, panel] = deskColours(frame);
  p.box(1, 6, 28, 8, panel, cream, ink);
  p.rect(2, 8, 26, 5, panel);
  p.box(1, 13, 28, 6, top, cream, ink);
  p.rect(2, 19, 26, 5, ink, 0.55);
  p.rect(3, 19, 4, 6, panel);
  p.rect(23, 19, 4, 6, panel);
  p.box(9, 1, 12, 9, '#cfc4a6', '#efe6cc', '#8d8162');
  p.rect(10, 2, 10, 6, '#1d2f2c');
  for (let i = 0; i < 3; i++) p.rect(11, 3 + i * 2, 4 + (frame * 3 + i * 5) % 5, 1, i % 2 ? '#f0b04a' : '#8fe0a8');
  p.rect(13, 10, 4, 3, '#a5987a');
  p.rect(9, 15, 11, 2, '#efe6cc');
  p.rect(22, 14, 4, 3, cream);
  p.dot(4, 14, '#d4524a');
  p.rect(4, 13, 2, 3, '#f1efe8');
}

/** Steel doors that take their time. */
function paintLift(p: Pix, frame: number): void {
  p.box(0, 0, 32, 48, '#7b7f8a', '#c9ced6', ink);
  p.rect(3, 9, 26, 39, '#2a2630');
  p.box(5, 11, 22, 36, '#b9a583', '#e0cfa8', '#6d5f48');
  p.rect(6, 24, 20, 1, '#6d5f48');
  const open = [0, 5, 10][frame];
  for (const [x, side] of [[3, -1], [16, 1]] as const) {
    const width = 13 - open;
    const left = side < 0 ? x : x + open;
    p.box(left, 9, width, 39, '#a3abb5', '#dfe6ec', '#5a616d');
    p.rect(side < 0 ? left + width - 2 : left + 1, 11, 1, 35, '#7b838f');
  }
  p.box(9, 2, 14, 6, ink, '#4a4557', ink);
  p.text(11, 3, frame ? 'UP' : 'G', '#ffb84a');
  p.dot(30, 26, '#ffb84a');
}

/** A grey box with a grudge. The lamp tells how it feels. */
function paintPrinter(p: Pix, frame: number): void {
  const lean = frame === 2 ? 1 : 0;
  p.rect(2, 25, 24, 2, ink, 0.4);
  p.box(3 + lean, 12, 22, 14, '#b9b3a3', '#e2dccb', '#6f695a');
  p.box(1 + lean, 7, 26, 7, '#d3ccb8', '#f1ead6', '#8b8471');
  p.rect(5 + lean, 9, 14, 2, ink);
  p.rect(6 + lean, 15, 16, 2, '#4b463c');
  p.box(6 + lean, 19, 16, 5, '#a59e8c', '#cbc4b0', '#6f695a');
  p.dot(23 + lean, 10, frame === 1 ? '#ff4b3a' : '#7fe06a');
  if (frame === 1) for (let i = 0; i < 5; i++) p.rect(8 + i * 2, 3 + (i % 2) * 2, 2, 6, '#f6f1e4');
  else p.box(8 + lean, 2, 12, 6, '#f6f1e4', '#ffffff', '#b8b3a6');
}

/** One career, about 40 litres. */
function paintBox(p: Pix): void {
  p.box(1, 6, 16, 10, '#b78748', '#e0b877', '#7a5628');
  p.rect(1, 6, 16, 2, '#cf9f5f');
  p.rect(7, 11, 4, 2, '#5f4019');
  p.line(4, 6, 4, 1, '#3f7a4a');
  p.oval(3, 2, 2, 1, '#5b9a5a');
  p.oval(6, 1, 1, 1, '#5b9a5a');
  p.box(9, 2, 5, 5, '#d4524a', '#f08a7e', '#8f2f2a');
  p.rect(14, 3, 1, 2, '#d4524a');
}

function paintCake(p: Pix): void {
  p.oval(9, 13, 8, 2, '#d8dde0');
  p.box(3, 7, 12, 6, '#f3e0c0', '#fff8ea', '#c9a67a');
  p.rect(3, 7, 12, 2, '#e58fa5');
  for (const x of [4, 8, 12]) p.rect(x, 9, 1, 2, '#e58fa5');
  for (const x of [6, 9, 12]) {
    p.rect(x, 3, 1, 4, '#7ec3e6');
    p.dot(x, 2, '#ffd24a');
  }
}

/** A swivel chair in profile, with room for a person who should know better. */
function paintRacer(p: Pix): void {
  p.box(3, 2, 3, 12, '#30343c', '#6a7180', '#1f2228');
  p.box(4, 13, 13, 4, '#3b4150', '#6a7180', '#1f2228');
  p.rect(10, 17, 2, 4, '#8b93a0');
  p.rect(4, 21, 14, 1, '#8b93a0');
  for (const x of [4, 11, 17]) p.oval(x, 22, 1, 1, ink);
}

function paintBeanBag(p: Pix, frame: number): void {
  const color = ['#ff7ab0', '#ffd23f', '#5ad0c0'][frame];
  p.oval(12, 13, 11, 6, ink);
  p.oval(12, 12, 11, 6, color);
  p.oval(12, 7, 7, 5, color);
  p.oval(10, 6, 3, 2, '#ffffff', 0.4);
  p.oval(13, 11, 6, 3, ink, 0.14);
}

/** The interview table: water nobody drinks, a pen that clicks, his CV upside down. */
function paintPanel(p: Pix): void {
  p.rect(3, 27, 74, 3, ink, 0.35);
  p.box(1, 8, 78, 10, '#8a5b38', '#c08a58', '#57361f');
  p.rect(3, 18, 74, 11, '#6d4529');
  p.rect(3, 18, 74, 1, '#57361f');
  for (const x of [24, 52]) p.rect(x, 19, 1, 9, '#57361f');
  p.box(33, 10, 12, 6, '#f6f1e4', '#ffffff', '#b8b3a6');
  for (let i = 0; i < 2; i++) p.rect(35, 12 + i * 2, 8, 1, '#8b8471');
  p.rect(48, 13, 5, 1, '#2f5fa0');
  for (const x of [12, 64]) {
    p.rect(x, 5, 4, 7, '#a9d5de');
    p.rect(x, 5, 4, 2, '#e6f6f8');
  }
}

export const officeLife: SpriteSet = {
  'firm-desk': { w: 30, h: 26, frames: DESK_FRAMES.length, outline: true, draw: paintDesk },
  'office-lift': { w: 32, h: 48, frames: 3, draw: paintLift },
  'office-printer': { w: 30, h: 28, frames: 3, outline: true, draw: paintPrinter },
  'office-box': { w: 18, h: 17, outline: true, draw: paintBox },
  'office-cake': { w: 18, h: 16, outline: true, draw: paintCake },
  'racing-chair': { w: 20, h: 24, outline: true, draw: paintRacer },
  'bean-bag': { w: 25, h: 20, frames: 3, outline: true, draw: paintBeanBag },
  'interview-table': { w: 80, h: 31, outline: true, draw: paintPanel },
};

/** One of the older props, painted straight into a room. */
export function fixture(p: Pix, name: string, x: number, y: number, frame = 0): void {
  p.offset(x, y);
  office[name].draw(p, frame);
  p.offset(0);
}
