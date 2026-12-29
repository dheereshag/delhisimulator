import type { SimState } from '../types.ts';
import { OUTFITS } from '../config.ts';
import type { Pix, Sprite, SpriteSet } from './pix.ts';

interface Look {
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
  commuter?: boolean;
}

/** Darkens (amount < 0) or lightens a colour. */
function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const channel = (shift: number): string =>
    Math.max(0, Math.min(255, ((n >> shift) & 255) + amount)).toString(16).padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

/** Frames per person: three each for down, up, left and right, then two seated from behind. */
export const PERSON_FRAMES = 14;

function drawPerson(p: Pix, frame: number, look: Look): void {
  const dir = frame >= 12 ? 1 : Math.floor(frame / 3);
  const step = frame >= 12 ? 0 : frame % 3;
  const y = step === 0 ? 1 : 0;
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (dir < 2) drawTorso(p, look, frame, dir, y, swing);
  else drawProfile(p, look, dir, y, swing);
  if (look.commuter && frame < 12) commuterBag(p, dir, y);
  drawHead(p, look, dir, y);
}

function satchel(p: Pix, x: number, y: number, w: number): void {
  p.box(x, y, w, 6, '#9a4027', '#ffb43d', '#48212b');
  p.rect(x, y + 1, w - 1, 2, '#db6527');
  p.dot(x + 1, y + 3, '#fff3a8');
  p.rect(x, y + 1, 1, 4, '#ff9931');
}

function commuterBag(p: Pix, dir: number, y: number): void {
  if (dir === 0) {
    p.line(10, 8 + y, 4, 14 + y, '#492133');
    p.line(9, 8 + y, 4, 13 + y, '#e28132');
    satchel(p, 2, 12 + y, 4);
  } else if (dir === 1) {
    p.line(5, 8 + y, 10, 13 + y, '#52242a');
    satchel(p, 7, 11 + y, 6);
  } else {
    satchel(p, dir === 2 ? 10 : 2, 9 + y, 4);
  }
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
  const skinDark = shade(skin, -32);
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
  const skinDark = shade(skin, -32);
  // Head
  p.rect(5, 1 + y, 6, 5, skin);
  p.rect(6, 6 + y, 4, 1, skinDark);
  p.rect(10, 2 + y, 1, 4, skinDark);
  p.dot(5, 4 + y, shade(skin, 25));
  p.rect(5, 0 + y, 6, 2, hair);
  p.rect(6, 0 + y, 3, 1, shade(hair, 26));
  if (dir === 0) {
    p.rect(4, 1 + y, 1, longHair ? 7 : 2, hair);
    p.rect(11, 1 + y, 1, longHair ? 7 : 2, hair);
    p.rect(5, 2 + y, 2, 1, shade(skin, 24));
    p.dot(8, 4 + y, skinDark);
    if (look.commuter) {
      p.dot(7, 2 + y, hair);
      p.rect(4, y, 2, 1, '#503032');
      p.dot(10, y, '#956442');
    }
    p.dot(6, 3 + y, '#1d1719');
    p.dot(9, 3 + y, '#1d1719');
    if (glasses) p.rect(5, 3 + y, 6, 1, '#1d1719');
    if (moustache) p.rect(6, 5 + y, 4, 1, '#1d1719');
  } else if (dir === 1) {
    p.rect(5, 1 + y, 6, longHair ? 8 : 4, hair);
    if (longHair) p.rect(4, 2 + y, 8, 5, hair);
  } else {
    p.rect(dir === 2 ? 8 : 5, 1 + y, 3, longHair ? 7 : 3, hair);
    p.dot(dir === 2 ? 6 : 9, 3 + y, '#1d1719');
    if (glasses) p.rect(dir === 2 ? 5 : 8, 3 + y, 3, 1, '#1d1719');
    if (moustache) p.rect(dir === 2 ? 5 : 8, 5 + y, 3, 1, '#1d1719');
  }
  if (cap) {
    p.rect(4, 0 + y, 8, 2, cap);
    p.rect(4, 1 + y, 8, 1, '#2c3a66');
  }
}

const person = (look: Look): Sprite => ({
  w: 16,
  h: 24,
  frames: look.commuter ? PERSON_FRAMES + 2 : PERSON_FRAMES,
  outline: true,
  draw: (p, frame) => frame < PERSON_FRAMES ? drawPerson(p, frame, look) : drawKneeling(p, look, frame === PERSON_FRAMES),
});

function drawKneeling(p: Pix, look: Look, low: boolean): void {
  const y = low ? 8 : 5;
  p.rect(2, 20, 6, 2, shade(look.pants, -20));
  p.rect(5, y + 12, 3, 10 - y, look.pants);
  p.rect(7, y + 11, 6, 3, look.pants);
  p.rect(11, y + 12, 2, 10 - y, look.pants);
  p.rect(11, 21, 4, 2, '#2a2020');
  p.rect(5, y + 6, 6, 7, look.shirt);
  p.line(9, y + 7, 13, low ? 21 : 16, shade(look.shirt, -25));
  p.rect(13, low ? 21 : 16, 2, 2, '#b97f56');
  satchel(p, 2, y + 8, 4);
  drawHead(p, look, 3, y);
}

function drawBareHead(p: Pix, x: number, y: number): void {
  p.rect(x, y + 1, 6, 5, '#b97f56');
  p.rect(x, y, 6, 2, '#211b1a');
  p.rect(x, y + 2, 3, 2, '#211b1a');
  p.rect(x + 2, y, 3, 1, '#3b3534');
  p.dot(x + 4, y + 3, '#1d1719');
}

function drawRiderLegs(p: Pix, frame: number, y: number, pants: string): void {
  if (frame < 2) {
    p.rect(9, 16, 6, 3, pants);
    p.rect(13, 18, 2, 4, shade(pants, -22));
    p.rect(13, 22, 4, 1, '#2a2020');
  } else {
    // One foot on the footboard, the other on the lever
    p.rect(10, y + 14, 3, 22 - y - 14, pants);
    p.rect(10, 22, 4, 1, '#2a2020');
    const foot = frame === 2 ? 17 : 24;
    p.line(8, y + 14, 5, foot - 1, shade(pants, -22));
    p.line(9, y + 14, 6, foot - 1, shade(pants, -22));
    p.rect(4, foot, 4, 1, '#2a2020');
  }
}

type Damage = Pick<SimState, 'brokenLamp' | 'brokenBelt' | 'brokenMirror'>;

export function scooterArt(state: SimState, pose: 'parked' | 'riding' | 'pushing'): Sprite {
  const look = OUTFITS[state.outfit];
  if (pose === 'riding') return rider(look, state.helmet, state);
  if (pose === 'pushing') return pusher(look, state);
  return { w: 26, h: 17, outline: true, draw: (p) => drawScooter(p, 1, 1, 0, state) };
}

/** Two riding frames followed by raising and stamping the kick lever. */
const rider = (look: Look, helmet: boolean, damage?: Damage): Sprite => ({
  w: 28,
  h: 28,
  frames: 4,
  outline: true,
  draw: (p, frame) => {
    drawScooter(p, 2, 12, frame === 1 ? 1 : 0, damage);
    const y = frame === 2 ? 0 : frame === 3 ? 4 : 3;
    p.rect(7, y + 6, 6, 8, look.shirt);
    p.rect(7, y + 6, 6, 1, shade(look.shirt, 18));
    p.rect(7, y + 7, 2, 7, shade(look.shirt, -30));
    p.line(11, y + 8, 17, 13, shade(look.shirt, -30));
    p.line(11, y + 9, 16, 13, shade(look.shirt, -30));
    p.rect(17, 13, 2, 1, '#b97f56');
    satchel(p, 4, y + 7, 4);
    drawRiderLegs(p, frame, y, look.pants);
    if (!helmet) return drawBareHead(p, 8, y);
    p.rect(7, y, 7, 6, '#c8452e');
    p.rect(8, y, 5, 1, '#f0957a');
    p.rect(11, y + 2, 3, 2, '#26303a');
    p.dot(12, y + 2, '#7f97a8');
  },
});

/** Aman behind a dead scooter, leaning into it with both hands on the seat. */
const pusher = (look: Look, damage?: Damage): Sprite => ({
  w: 38,
  h: 28,
  frames: 2,
  outline: true,
  draw: (p, frame) => {
    const dark = shade(look.pants, -22);
    drawScooter(p, 13, 12, frame, damage);
    // One leg stretched back, the other stepping forward
    const [near, far] = frame === 0 ? [look.pants, dark] : [dark, look.pants];
    for (const i of [0, 1, 2]) {
      p.line(5 + i, 18, 1 + i, 25, far);
      p.line(5 + i, 18, 7 + i, 25, near);
    }
    p.rect(1, 26, 4, 1, '#2a2020');
    p.rect(7, 26, 4, 1, '#2a2020');
    for (let y = 0; y < 8; y++) p.rect(7 - Math.floor(y / 3), 11 + y, 5, 1, y === 0 ? shade(look.shirt, 18) : look.shirt);
    p.line(10, 13, 14, 14, shade(look.shirt, -30));
    p.line(10, 14, 14, 15, shade(look.shirt, -30));
    p.rect(15, 14, 2, 1, '#b97f56');
    satchel(p, 3, 11, 4);
    drawBareHead(p, 8, 5);
  },
});

/** A classic step-through scooter, 1.8 m long, facing right. */
export function drawScooter(p: Pix, x: number, y: number, frame = 0, damage?: Damage): void {
  const body = '#139a99';
  const light = '#91ede1';
  const dark = '#33605e';
  for (const wx of [x + 4, x + 19]) {
    p.oval(wx, y + 12, 3, 3, '#231f20');
    p.oval(wx, y + 12, 1, 1, '#8d9196');
    p.dot(wx + (frame ? 1 : -1), y + 12, '#4a4d52');
  }
  p.rect(x + 1, y + 5, 10, 6, body);
  p.rect(x + 1, y + 5, 10, 1, light);
  p.rect(x + 1, y + 9, 10, 2, dark);
  p.rect(x, y + 6, 1, 2, '#d2453a');
  p.rect(x + 1, y + 3, 10, 2, '#2c2422');
  p.rect(x + 2, y + 3, 7, 1, '#4b3c37');
  p.rect(x + 11, y + 10, 5, 1, dark);
  p.rect(x + 15, y + 2, 2, 9, body);
  p.rect(x + 17, y + 3, 1, 7, light);
  p.rect(x + 16, y + 8, 5, 2, body);
  p.rect(x + 14, y + 1, 5, 1, '#33302f');
  if (!damage?.brokenMirror) {
    p.line(x + 15, y + 1, x + 13, y, '#343033');
    p.rect(x + 11, y, 3, 2, '#c6f6fa');
  }
  p.rect(x + 18, y + 2, 2, 2, damage?.brokenLamp ? '#35242a' : '#f3dd9a');
  if (damage?.brokenBelt) {
    p.line(x + 6, y + 10, x + 9, y + 13, '#261918');
    p.line(x + 9, y + 13, x + 11, y + 10, '#261918');
  }
  p.rect(x + 3, y + 7, 6, 1, '#ffe697');
  p.dot(x + 2, y + 8, '#dd8438');
  p.rect(x + 16, y + 5, 1, 3, '#bceee3');
  p.rect(x + 17, y + 8, 4, 1, '#9ed4cb');
  p.rect(x + 7, y + 11, 4, 1, '#77797d');
}

const FORMAL = '#e8e6df';
export const people: SpriteSet = {
  ...Object.fromEntries(
    Object.entries(OUTFITS).flatMap(([id, look]) => [
      [`aman-${id}`, person({ ...look, commuter: true })],
      [`ride-${id}`, rider(look, true)],
      [`ride-${id}-bare`, rider(look, false)],
      [`push-${id}`, pusher(look)],
    ])
  ),
  'person-boss': person({ shirt: FORMAL, pants: '#23262f', jacket: '#2b3145', tie: '#a5382f', hair: '#8b8784', glasses: true, skin: '#c18f68' }),
  'person-priya': person({ shirt: '#b54a63', pants: '#2e2a38', longHair: true, skin: '#c28a60' }),
  'person-rohit': person({ shirt: '#7ea3c9', pants: '#3a3a42', glasses: true, skin: '#a87048' }),
  'person-neha': person({ shirt: '#4f9a7c', pants: '#2b2f3a', longHair: true, hair: '#3b2520', skin: '#cb9a72' }),
  'person-imran': person({ shirt: '#d6c9a8', pants: '#44403c', skin: '#b67d54' }),
  'person-kavya': person({ shirt: '#6a5aa8', pants: '#26242f', longHair: true, skin: '#bd865d' }),
  'person-uncle': person({ shirt: '#efe6cf', pants: '#d9d2bd', hair: '#77726d', skin: '#9c6843' }),
  'person-aunty': person({ shirt: '#d2743c', pants: '#8e3550', longHair: true, skin: '#a87048' }),
  'person-worker': person({ shirt: '#5d7a4f', pants: '#59493a', skin: '#8f5b38' }),
  'person-lady': person({ shirt: '#3f8f9a', pants: '#d8a13f', longHair: true, skin: '#b67d54' }),
  'person-student': person({ shirt: '#e0c04a', pants: '#34507a', skin: '#c28a60' }),
  'person-receptionist': person({ shirt: '#f1efe8', pants: '#23262f', jacket: '#7a3550', longHair: true, skin: '#c9966c' }),
  'person-vendor': person({ shirt: '#8a9a5e', pants: '#4d4a44', skin: '#96623e' }),
  'person-police': person({ shirt: '#f1f1ec', pants: '#2c3a66', cap: '#f7f7f2', moustache: true, skin: '#9c6843' }),
  'person-attendant': person({ shirt: '#c43c33', pants: '#2c3354', skin: '#9c6843' }),
};
