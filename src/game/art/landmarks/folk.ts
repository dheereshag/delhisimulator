import { Pix, type Sprite } from '../pix.ts';
import { INK } from './kit.ts';

type Lower = 'trousers' | 'saree' | 'salwar' | 'skirt' | 'shorts' | 'dhoti' | 'langot';

/** Everyone who has no name yet. Same size and frame order as art/people.ts, then a few poses of their own. */
export interface Folk {
  top: string;
  low: string;
  wear?: Lower;
  skin?: string;
  hair?: string;
  bun?: boolean;
  longHair?: boolean;
  kid?: boolean;
  bare?: boolean;
  turban?: string;
  beard?: string;
  veil?: string;
  cap?: string;
  band?: string;
  drape?: string;
  vest?: string;
  bag?: string;
  glasses?: boolean;
}

/** After the twelve walking frames: sitting, arms up, clapping, eating, bending. */
export const POSE = { sit: 12, cheer: 13, clap: 14, eat: 15, bend: 16 } as const;
export const FOLK_FRAMES = 17;

function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const part = (shift: number): string => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount)).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

/** Where everything goes, so that children are the same people with less leg. */
interface Build { head: number; chest: number; waist: number; feet: number }

function build(look: Folk, frame: number): Build {
  const bob = frame % 3 === 0 || frame >= 12 ? 1 : 0;
  const top = look.kid ? 6 : 0;
  const sit = frame === POSE.sit ? 5 : frame === POSE.bend ? 3 : 0;
  return { head: top + bob + sit, chest: top + 7 + bob + sit, waist: (look.kid ? 17 : 14) + sit, feet: 21 };
}

function lowerBody(p: Pix, look: Folk, at: Build, dir: number, swing: number, frame: number): void {
  const { low, wear = 'trousers' } = look;
  const dark = shade(low, -26);
  const skin = look.skin ?? '#b07a52';
  const h = at.feet - at.waist;
  if (frame === POSE.sit) {
    p.rect(3, at.waist, 10, 2, wear === 'shorts' ? skin : low);
    p.rect(3, at.waist + 2, 10, 1, dark);
    return;
  }
  if (wear === 'saree' || wear === 'skirt') {
    const hem = wear === 'skirt' ? h - 3 : h;
    for (let i = 0; i < hem; i++) p.rect(5 - Math.min(1, i / 3), at.waist + i, 6 + 2 * Math.min(1, i / 3), 1, low);
    p.rect(9, at.waist, 2, hem, dark);
    p.rect(4 + (swing > 0 ? 1 : 0), at.waist + hem - 1, 7, 1, shade(low, 34));
    if (wear === 'skirt') for (const x of [5, 9]) p.rect(x, at.feet - 3, 2, 3 - Number(swing === (x === 5 ? 1 : -1)), skin);
    p.rect(5, at.feet, 2, 1, '#2a2020');
    p.rect(9, at.feet, 2, 1, '#2a2020');
    return;
  }
  legs(p, look, at, dir, swing);
}

function legs(p: Pix, look: Folk, at: Build, dir: number, swing: number): void {
  const { low, wear = 'trousers' } = look;
  const skin = look.skin ?? '#b07a52';
  const dark = shade(low, -26);
  const h = at.feet - at.waist;
  const short = wear === 'shorts' || wear === 'langot';
  const cloth = wear === 'langot' ? 2 : wear === 'shorts' ? 4 : h;
  const spread = dir >= 2 ? swing * 2 : 0;
  const lift = dir >= 2 ? Math.abs(swing) : 0;
  for (const [x, color, up, bareLeg] of [[5 + spread, low, swing > 0, skin], [8 - spread, dark, swing < 0, shade(skin, -26)]] as const) {
    const length = h - Number(up) - lift;
    p.rect(x, at.waist, 3, length, short ? bareLeg : color);
    p.rect(x, at.waist, 3, Math.min(cloth, length), color);
    if (wear === 'salwar' || wear === 'dhoti') p.rect(x - (x < 7 ? 1 : 0), at.waist, 4, Math.max(1, length - 3), color);
    p.rect(x, at.waist + length, 3, 1, short && wear === 'langot' ? bareLeg : '#2a2020');
  }
}

const ARM_LIFT: Partial<Record<number, readonly [left: number, right: number]>> = {
  [POSE.cheer]: [-9, -9], [POSE.clap]: [-3, -3], [POSE.eat]: [0, -5],
};

function torso(p: Pix, look: Folk, at: Build, dir: number, swing: number, frame: number): void {
  const skin = look.skin ?? '#b07a52';
  const top = look.bare ? skin : look.top;
  const dark = shade(top, -28);
  const h = at.waist - at.chest + (look.wear === 'salwar' || look.wear === 'dhoti' ? 4 : 1);
  const sleeve = Math.max(3, at.waist - at.chest - 1);
  if (dir >= 2) {
    p.rect(5, at.chest, 6, h, top);
    p.rect(5, at.chest, 6, 1, shade(top, 22));
    p.rect(dir === 2 ? 10 : 5, at.chest + 1, 1, h - 1, dark);
    const reach = 7 - swing * (dir === 2 ? 1 : -1);
    p.rect(reach, at.chest + 1, 2, sleeve - 1, dark);
    p.rect(reach - swing * (dir === 2 ? 1 : -1), at.chest + sleeve, 2, 2, skin);
  } else {
    p.rect(4, at.chest, 8, h, top);
    p.rect(4, at.chest, 8, 1, shade(top, 22));
    p.rect(10, at.chest + 1, 2, h - 1, dark);
    arms(p, at, top, dark, skin, swing, ARM_LIFT[frame] ?? [0, 0], sleeve);
  }
  if (look.bare && dir === 0) {
    p.rect(6, at.chest + 2, 1, 1, shade(skin, -40));
    p.rect(9, at.chest + 2, 1, 1, shade(skin, -40));
    p.rect(7, at.chest + 4, 2, 1, shade(skin, -24));
  }
}

function arms(p: Pix, at: Build, top: string, dark: string, skin: string, swing: number, [left, right]: readonly [number, number], sleeve: number): void {
  for (const [x, lift, forward, color] of [[3, left, swing > 0, top], [11, right, swing < 0, dark]] as const) {
    if (lift < -6) {
      p.rect(x, at.chest - 5, 2, 7, color);
      p.rect(x, at.chest - 7, 2, 2, skin);
    } else if (lift < 0) {
      p.rect(x, at.chest + 1, 2, 4, color);
      p.rect(x < 7 ? 5 : 9, at.chest + 3 + (lift === -5 ? -4 : 0), 2, 2, skin);
    } else {
      p.rect(x, at.chest + 1, 2, sleeve, color);
      p.rect(x, at.chest + sleeve + (forward ? 0 : 1), 2, 2, skin);
    }
  }
}

function extras(p: Pix, look: Folk, at: Build, dir: number): void {
  const h = at.waist - at.chest;
  if (look.vest) {
    p.rect(dir >= 2 ? 5 : 4, at.chest + 1, dir >= 2 ? 6 : 8, h - 1, look.vest);
    p.rect(dir >= 2 ? 5 : 4, at.chest + 3, dir >= 2 ? 6 : 8, 1, '#f4f7c0');
  }
  if (look.drape) {
    // A saree's fall or a dupatta: over one shoulder and down the back
    for (let i = 0; i < h + 3; i++) p.rect(dir === 0 ? 9 - Math.min(5, i * 0.8) : dir === 1 ? 5 + Math.min(4, i * 0.6) : 7, at.chest + i, 3, 1, look.drape);
    p.rect(dir === 0 ? 9 : 5, at.chest, 3, 1, shade(look.drape, 30));
  }
  if (look.bag) {
    const x = dir === 0 ? 2 : dir === 1 ? 5 : dir === 2 ? 10 : 2;
    p.rect(x, at.chest + 1, dir === 1 ? 6 : dir === 0 ? 2 : 4, 7, look.bag);
    p.rect(x, at.chest + 1, dir === 1 ? 6 : dir === 0 ? 2 : 4, 1, shade(look.bag, 40));
  }
}

function face(p: Pix, look: Folk, y: number, dir: number): void {
  const { skin = '#b07a52', hair = '#211b1a' } = look;
  p.rect(5, y + 1, 6, 5, skin);
  p.rect(6, y + 6, 4, 1, shade(skin, -32));
  p.rect(10, y + 2, 1, 4, shade(skin, -26));
  p.rect(5, y, 6, 2, hair);
  p.rect(6, y, 3, 1, shade(hair, 28));
  if (dir === 1) p.rect(5, y + 1, 6, 4, hair);
  if (dir >= 2) p.rect(dir === 2 ? 8 : 5, y + 1, 3, 3, hair);
  if (look.longHair && dir !== 1) for (const x of dir === 0 ? [4, 11] : [dir === 2 ? 10 : 5]) p.rect(x, y + 1, 1, 8, hair);
  if (look.longHair && dir === 1) p.rect(5, y + 4, 6, 5, hair);
  if (look.bun) p.rect(dir === 2 ? 11 : dir === 3 ? 3 : 7, dir >= 2 ? y + 2 : y - 1, 2, 2, hair);
  if (look.beard && dir !== 1) {
    p.rect(dir === 3 ? 7 : 5, y + 4, dir === 0 ? 6 : 4, 3, look.beard);
    if (dir === 0) p.rect(7, y + 4, 2, 1, shade(skin, -30));
  }
  if (dir === 1) return;
  for (const x of dir === 0 ? [6, 9] : [dir === 2 ? 6 : 9]) p.dot(x, y + 3, INK);
  if (look.glasses) p.rect(dir === 0 ? 5 : dir === 2 ? 5 : 8, y + 3, dir === 0 ? 6 : 3, 1, INK);
}

function headgear(p: Pix, look: Folk, y: number, dir: number): void {
  if (look.turban) {
    p.rect(4, y - 1, 8, 3, look.turban);
    p.rect(5, y - 2, 6, 1, look.turban);
    p.line(5, y + 1, 10, y - 2, shade(look.turban, -34));
    p.rect(5, y - 1, 2, 1, shade(look.turban, 34));
  }
  if (look.veil) {
    p.rect(4, y - 1, 8, 2, look.veil);
    if (dir === 1) p.rect(4, y, 8, 8, look.veil);
    else if (dir === 0) for (const x of [4, 11]) p.rect(x, y, 1, 8, look.veil);
    else p.rect(dir === 2 ? 8 : 4, y, 4, 7, look.veil);
    p.rect(5, y - 1, 4, 1, shade(look.veil, 30));
  }
  if (look.cap) {
    p.rect(4, y - 1, 8, 3, look.cap);
    p.rect(5, y - 1, 3, 1, shade(look.cap, 34));
  }
  if (look.band) p.rect(5, y + 1, 6, 1, look.band);
}

function drawFolk(p: Pix, frame: number, look: Folk): void {
  const dir = frame >= 12 ? 0 : Math.floor(frame / 3);
  const swing = frame >= 12 ? 0 : [0, 1, -1][frame % 3];
  const at = build(look, frame);
  lowerBody(p, look, at, dir, swing, frame);
  torso(p, look, at, dir, swing, frame);
  extras(p, look, at, dir);
  face(p, look, at.head, dir);
  headgear(p, look, at.head, dir);
}

const LOOKS = {
  sareeRed: { top: '#7a1f3a', low: '#c43c4a', wear: 'saree', drape: '#e8a13f', bun: true, skin: '#a87048' },
  sareeGreen: { top: '#d9a02c', low: '#2f7a5a', wear: 'saree', drape: '#4fae7a', bun: true, hair: '#4a4240', skin: '#9c6843' },
  sareeCardigan: { top: '#8a5a78', low: '#4a6fb0', wear: 'saree', vest: '#7a4a68', bun: true, hair: '#8b8784', skin: '#b67d54', glasses: true },
  salwar: { top: '#3fa8a0', low: '#efe6cf', wear: 'salwar', drape: '#f0c04a', longHair: true, skin: '#643d29' },
  salwarPink: { top: '#e0608a', low: '#7a3560', wear: 'salwar', drape: '#ffd6e4', longHair: true, skin: '#b67d54' },
  hijab: { top: '#4a5a8a', low: '#33405f', wear: 'saree', veil: '#8fa8d8', skin: '#7d4e33' },
  student: { top: '#f0c04a', low: '#34507a', bag: '#8a3540', longHair: true, skin: '#8f5b38' },
  coder: { top: '#6a5aa8', low: '#2b2f3a', bag: '#26242a', skin: '#643d29', glasses: true },
  clerk: { top: '#dfe6ea', low: '#4a4440', bag: '#6b4a34', skin: '#9c6843', hair: '#3a3335' },
  uncle: { top: '#f1ecdc', low: '#e4dcc8', wear: 'dhoti', hair: '#a39d95', skin: '#96623e', glasses: true },
  uncleSweater: { top: '#8a5a3a', low: '#6d6a62', cap: '#7a2f3a', skin: '#b07a52', hair: '#8b8784' },
  sardar: { top: '#dfe6ea', low: '#3a4a5a', turban: '#e8782a', beard: '#2a2220', skin: '#b67d54' },
  sardarElder: { top: '#efe9d8', low: '#e4dcc8', wear: 'dhoti', turban: '#2f4a8a', beard: '#dcd8d0', skin: '#96623e' },
  kurta: { top: '#5f8a7a', low: '#efe9d8', wear: 'dhoti', cap: '#f4f1e6', beard: '#3a302c', skin: '#a87048' },
  jogger: { top: '#e8482f', low: '#26303f', band: '#ffffff', skin: '#7d4e33' },
  joggerWoman: { top: '#2fb0c8', low: '#3a2f55', band: '#ffd06a', longHair: true, skin: '#dcb491' },
  porter: { top: '#c46a3a', low: '#5a5f52', drape: '#d9483c', skin: '#cb9a72' },
  sweeper: { top: '#4a6a8a', low: '#59493a', vest: '#ff8a2a', skin: '#cb9a72' },
  gardener: { top: '#7a8a4a', low: '#5a4a3a', cap: '#e4dcc8', skin: '#b97f56' },
  wrestler: { top: '#c08a60', low: '#d2352a', wear: 'langot', bare: true, skin: '#c08a60' },
  wrestlerBlue: { top: '#96623e', low: '#2f5ab0', wear: 'langot', bare: true, skin: '#96623e' },
  visitor: { top: '#6f8fb8', low: '#4a4440', cap: '#e8782a', skin: '#a87048' },
  visitorWoman: { top: '#a8d0b0', low: '#efe6cf', wear: 'salwar', veil: '#f0c04a', skin: '#b67d54' },
  mason: { top: '#c9b48a', low: '#5a5f52', cap: '#f0c04a', vest: '#ff8a2a', skin: '#b67d54' },
  guard: { top: '#9a8a5a', low: '#5f5434', cap: '#3a4a2a', vest: '#7a6c42', skin: '#d3a47c' },
  boy: { top: '#e8482f', low: '#3a4a6a', wear: 'shorts', kid: true, skin: '#b07a52' },
  girl: { top: '#f0c04a', low: '#e0608a', wear: 'skirt', kid: true, longHair: true, skin: '#c28a60' },
  schoolboy: { top: '#f1f1ec', low: '#2f4a7a', wear: 'shorts', kid: true, bag: '#c43c33', skin: '#a87048' },
  schoolgirl: { top: '#f1f1ec', low: '#2f4a7a', wear: 'skirt', kid: true, bag: '#3f8f5a', longHair: true, skin: '#7d4e33' },
  patkaBoy: { top: '#3f8f5a', low: '#4a4440', kid: true, turban: '#2f4a8a', skin: '#b67d54' },
} satisfies Record<string, Folk>;

export type FolkId = keyof typeof LOOKS;

export const sprite = (look: Folk): Sprite => ({ w: 16, h: 24, frames: FOLK_FRAMES, outline: true, draw: (p, frame) => drawFolk(p, frame, look) });
export const folk = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])) as Record<FolkId, Sprite>;

const UMBRELLAS = [['#26242a', '#4a4650'], ['#c43c33', '#f0786a'], ['#2f6fb0', '#7fb0e0'], ['#e8a13f', '#ffd98a'], ['#8a5ac0', '#c8a8f0']];

const SCARVES = [['#c43c33', '#8a2a2a'], ['#e8a13f', '#b06a24'], ['#4a7ba8', '#efe6cf']];
const BUNCH = [[8, 15, '#3fa8c8'], [25, 15, '#e8608a'], [16, 17, '#7fb84a'], [11, 8, '#e8482f'], [22, 8, '#f0c04a'], [17, 6, '#8a5ac0']] as const;

export const carried: Record<string, Sprite> = {
  umbrella: {
    w: 24, h: 24, frames: UMBRELLAS.length, outline: true,
    draw: (p, frame) => {
      const [cloth, light] = UMBRELLAS[frame];
      for (let y = 0; y < 8; y++) {
        const half = Math.round(Math.sqrt(1 - ((8 - y) / 9) ** 2) * 11);
        p.rect(12 - half, 1 + y, half * 2, 1, cloth);
        p.rect(12 - half + 1, 1 + y, Math.max(1, Math.round(half * 0.6)), 1, light);
      }
      for (const x of [1, 6, 11, 16]) p.rect(x, 9, 4, 1, cloth);
      p.rect(12, 9, 1, 12, '#8d959c');
    },
  },
  broom: {
    w: 14, h: 18, frames: 2, outline: true,
    draw: (p, frame) => {
      const lean = frame ? 3 : 0;
      p.line(4 + lean, 1, 7, 10, '#a87048');
      for (let i = 0; i < 6; i++) p.line(7, 10, 3 + i * 1.4 + lean, 16, i % 2 ? '#d9b76a' : '#a8843f');
    },
  },
  stick: { w: 3, h: 13, draw: (p) => { p.rect(1, 0, 1, 13, '#6b4a34'); p.rect(0, 0, 3, 1, '#a87048'); } },
  plate: { w: 8, h: 5, outline: true, draw: (p) => { p.rect(1, 2, 6, 1, '#eef2f2'); p.rect(2, 1, 4, 1, '#e08a2a'); } },
  balloons: {
    w: 34, h: 40, frames: 2, outline: true,
    draw: (p, frame) => {
      for (const [i, [x, y, color]] of BUNCH.entries()) {
        const at = y + (i % 2 === frame ? 1 : 0);
        p.line(x, at + 5, 17, 38, '#d9d4c6');
        p.oval(x, at, 4, 5, color);
        p.rect(x - 2, at - 3, 1, 2, '#ffffff');
      }
    },
  },
  scarf: {
    w: 12, h: 8, frames: SCARVES.length * 3,
    draw: (p, frame) => {
      const [wool, stripe] = SCARVES[Math.floor(frame / 3)];
      const view = frame % 3;
      p.rect(3, 0, 6, 2, wool);
      p.rect(3, 1, 6, 1, stripe);
      if (view === 1) return;
      p.rect(view ? 4 : 7, 2, 2, 5, wool);
      p.rect(view ? 4 : 7, 5, 2, 1, stripe);
    },
  },
};
