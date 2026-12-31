import type { Pix, Sprite, SpriteSet } from './pix.ts';

export interface Look {
  shirt: string;
  pants: string;
  skin?: string;
  hair?: string;
  longHair?: boolean;
  jacket?: string;
  tie?: string;
  glasses?: boolean;
  moustache?: boolean;
  cap?: string;
}

/** Darkens (amount < 0) or lightens a colour. */
function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const channel = (shift: number): string =>
    Math.max(0, Math.min(255, ((n >> shift) & 255) + amount)).toString(16).padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

/** Multiplies instead of adding, so that deep skin keeps its colour in the shade. */
export function tone(color: string, times: number): string {
  const n = parseInt(color.slice(1), 16);
  const part = (shift: number): string => Math.min(255, Math.round(((n >> shift) & 255) * times)).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

/** Dark eyes disappear in deep skin without a little white beside them. */
export const EYE_WHITE = '#e9dfd2';
export const deep = (skin: string): boolean => parseInt(skin.slice(1, 3), 16) < 0x9c;

/** Frames per person: three each for down, up, left and right, then two seated from behind. */
export const PERSON_FRAMES = 14;

function drawPerson(p: Pix, frame: number, look: Look): void {
  const dir = frame >= 12 ? 1 : Math.floor(frame / 3);
  const step = frame >= 12 ? 0 : frame % 3;
  const y = step === 0 ? 1 : 0;
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (dir < 2) drawTorso(p, look, frame, dir, y, swing);
  else drawProfile(p, look, dir, y, swing);
  drawHead(p, look, dir, y);
}

function drawLegs(p: Pix, pants: string, swing: number): void {
  const pantsDark = shade(pants, -22);
  p.rect(5, 14, 3, 8 - (swing > 0 ? 1 : 0), pants);
  p.rect(8, 14, 3, 8 - (swing < 0 ? 1 : 0), pantsDark);
  p.rect(5, 16, 1, 4, shade(pants, 19));
  p.rect(5, 14, 6, 1, '#392a2a');
  p.dot(7, 14, '#c3a571');
  p.rect(5, 21 - (swing > 0 ? 1 : 0), 3, 1, '#2a2020');
  p.rect(8, 21 - (swing < 0 ? 1 : 0), 3, 1, '#2a2020');
}

function drawTorso(p: Pix, look: Look, frame: number, dir: number, y: number, swing: number): void {
  const { shirt, pants, skin = '#b97f56', jacket, tie } = look;
  const seated = frame >= 12;
  const top = jacket ?? shirt;
  const skinDark = tone(skin, 0.78);
  const topDark = shade(top, -30);
  const topLight = shade(top, 18);
  if (!seated) drawLegs(p, pants, swing);
  // Arms, then body
  const reach = frame === 13 ? 1 : 0;
  p.rect(3, 8 + y, 2, 6 - reach, topDark);
  p.rect(11, 8 + y, 2, 6 - (frame === 12 ? 1 : 0), topDark);
  if (!seated) {
    p.rect(3, 13 + y + (swing > 0 ? 0 : -1), 2, 2, skin);
    p.rect(11, 13 + y + (swing < 0 ? 0 : -1), 2, 2, skinDark);
  }
  p.rect(4, 7 + y, 8, 8 + (seated ? 1 : -y), top);
  p.rect(4, 7 + y, 8, 1, topLight);
  p.rect(10, 8 + y, 2, 6, topDark);
  if (dir === 0) {
    p.rect(5, 8 + y, 1, 5, topLight);
    p.rect(7, 9 + y, 1, 4, topDark, 0.55);
    p.dot(6, 8 + y, topDark);
    p.dot(9, 8 + y, topDark);
    if (jacket) p.rect(7, 7 + y, 2, 7 - y, shirt);
    if (tie) p.rect(7, 8 + y, 2, 5, tie);
    p.rect(7, 7 + y, 2, 1, skinDark);
  }
}

function drawProfile(p: Pix, look: Look, dir: number, y: number, swing: number): void {
  const { pants, skin = '#b97f56' } = look;
  const top = look.jacket ?? look.shirt;
  const topDark = shade(top, -30);
  const topLight = shade(top, 18);
  const pantsDark = shade(pants, -22);
  const flip = dir === 2 ? 1 : -1;
  p.rect(6 + swing * 2, 14 + Math.abs(swing), 3, 7 - Math.abs(swing), pants);
  p.rect(7 - swing * 2, 14 + Math.abs(swing), 3, 7 - Math.abs(swing), pantsDark);
  p.rect(6, 14, 4, 2, pants);
  p.rect(6 + swing * 2 - (flip > 0 ? 1 : 0), 21, 4, 1, '#2a2020');
  p.rect(7 - swing * 2 - (flip > 0 ? 1 : 0), 21, 4, 1, '#1d1719');
  p.rect(5, 7 + y, 6, 8 - y, top);
  p.rect(5, 7 + y, 6, 1, topLight);
  p.rect(flip > 0 ? 10 : 5, 8 + y, 1, 6, topDark);
  p.rect(7 - swing * flip, 8 + y, 2, 5, topDark);
  p.rect(7 - swing * 2 * flip, 12 + y, 2, 2, skin);
}

function drawHead(p: Pix, look: Look, dir: number, y: number): void {
  const { skin = '#b97f56', hair = '#211b1a', longHair, glasses, moustache, cap } = look;
  const skinDark = tone(skin, 0.78);
  // Head
  p.rect(5, 1 + y, 6, 5, skin);
  p.rect(6, 6 + y, 4, 1, skinDark);
  p.rect(10, 2 + y, 1, 4, skinDark);
  p.dot(5, 4 + y, tone(skin, 1.14));
  p.rect(5, 0 + y, 6, 2, hair);
  p.rect(6, 0 + y, 3, 1, shade(hair, 26));
  if (dir === 0) {
    p.rect(4, 1 + y, 1, longHair ? 7 : 2, hair);
    p.rect(11, 1 + y, 1, longHair ? 7 : 2, hair);
    p.rect(5, 2 + y, 2, 1, tone(skin, 1.14));
    p.dot(8, 4 + y, skinDark);
    if (deep(skin)) for (const x of [5, 10]) p.dot(x, 3 + y, EYE_WHITE);
    p.dot(6, 3 + y, '#1d1719');
    p.dot(9, 3 + y, '#1d1719');
    if (glasses) p.rect(5, 3 + y, 6, 1, '#1d1719');
    if (moustache) p.rect(6, 5 + y, 4, 1, '#1d1719');
  } else if (dir === 1) {
    p.rect(5, 1 + y, 6, longHair ? 8 : 4, hair);
    if (longHair) p.rect(4, 2 + y, 8, 5, hair);
  } else {
    p.rect(dir === 2 ? 8 : 5, 1 + y, 3, longHair ? 7 : 3, hair);
    if (deep(skin)) p.dot(dir === 2 ? 7 : 8, 3 + y, EYE_WHITE);
    p.dot(dir === 2 ? 6 : 9, 3 + y, '#1d1719');
    if (glasses) p.rect(dir === 2 ? 5 : 8, 3 + y, 3, 1, '#1d1719');
    if (moustache) p.rect(dir === 2 ? 5 : 8, 5 + y, 3, 1, '#1d1719');
  }
  if (cap) {
    p.rect(4, 0 + y, 8, 2, cap);
    p.rect(4, 1 + y, 8, 1, '#2c3a66');
  }
}

export const person = (look: Look): Sprite => ({
  w: 16,
  h: 24,
  frames: PERSON_FRAMES,
  outline: true,
  draw: (p, frame) => drawPerson(p, frame, look),
});

const FORMAL = '#e8e6df';
/** Every tone from life/look.ts lives on every rung of the ladder here. Keep it that way when adding people. */
export const people: SpriteSet = {
  'person-boss': person({ shirt: FORMAL, pants: '#23262f', jacket: '#2b3145', tie: '#a5382f', hair: '#8b8784', glasses: true, skin: '#7d4e33' }),
  'person-priya': person({ shirt: '#b54a63', pants: '#2e2a38', longHair: true, skin: '#96623e' }),
  'person-rohit': person({ shirt: '#7ea3c9', pants: '#3a3a42', glasses: true, skin: '#a87048' }),
  'person-neha': person({ shirt: '#4f9a7c', pants: '#2b2f3a', longHair: true, hair: '#211b1a', skin: '#643d29' }),
  'person-imran': person({ shirt: '#d6c9a8', pants: '#44403c', skin: '#cb9a72' }),
  'person-kavya': person({ shirt: '#6a5aa8', pants: '#26242f', longHair: true, skin: '#b97f56' }),
  'person-uncle': person({ shirt: '#efe6cf', pants: '#d9d2bd', hair: '#77726d', skin: '#cb9a72' }),
  'person-aunty': person({ shirt: '#d2743c', pants: '#8e3550', longHair: true, skin: '#7d4e33' }),
  'person-worker': person({ shirt: '#5d7a4f', pants: '#59493a', skin: '#cb9a72' }),
  'person-lady': person({ shirt: '#3f8f9a', pants: '#d8a13f', longHair: true, skin: '#96623e' }),
  'person-student': person({ shirt: '#e0c04a', pants: '#34507a', skin: '#4a2d20' }),
  'person-receptionist': person({ shirt: '#f1efe8', pants: '#23262f', jacket: '#7a3550', longHair: true, skin: '#643d29' }),
  'person-vendor': person({ shirt: '#8a9a5e', pants: '#4d4a44', skin: '#b97f56' }),
  'person-police': person({ shirt: '#f1f1ec', pants: '#2c3a66', cap: '#f7f7f2', moustache: true, skin: '#a87048' }),
  'person-attendant': person({ shirt: '#c43c33', pants: '#2c3354', skin: '#dcb491' }),
};
