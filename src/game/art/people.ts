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
  const { shirt, pants, skin = '#b97f56', hair = '#211b1a', longHair, jacket, tie, glasses } = look;
  const top = jacket ?? shirt;
  const seated = frame >= 12;
  const dir = seated ? 1 : Math.floor(frame / 3);
  const step = seated ? 0 : frame % 3;
  const y = step === 0 ? 1 : 0;
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  const skinDark = shade(skin, -32);
  const topDark = shade(top, -30);
  const topLight = shade(top, 18);
  const pantsDark = shade(pants, -22);

  if (dir < 2) {
    if (!seated) {
      p.rect(5, 17, 3, 5 - (swing > 0 ? 1 : 0), pants);
      p.rect(8, 17, 3, 5 - (swing < 0 ? 1 : 0), pantsDark);
      p.rect(5, 21 - (swing > 0 ? 1 : 0), 3, 1, '#2a2020');
      p.rect(8, 21 - (swing < 0 ? 1 : 0), 3, 1, '#2a2020');
    }
    // Arms, then body
    const reach = frame === 13 ? 1 : 0;
    p.rect(3, 10 + y, 2, 5 - reach, topDark);
    p.rect(11, 10 + y, 2, 5 - (frame === 12 ? 1 : 0), topDark);
    if (!seated) {
      p.rect(3, 15 + y + (swing > 0 ? 0 : -1), 2, 2, skin);
      p.rect(11, 15 + y + (swing < 0 ? 0 : -1), 2, 2, skinDark);
    }
    p.rect(4, 9 + y, 8, 8 - (seated ? 0 : y), top);
    p.rect(4, 9 + y, 8, 1, topLight);
    p.rect(10, 10 + y, 2, 6, topDark);
    if (dir === 0) {
      if (jacket) p.rect(7, 9 + y, 2, 7 - y, shirt);
      if (tie) p.rect(7, 10 + y, 2, 5, tie);
      p.rect(7, 9 + y, 2, 1, skinDark);
    }
  } else {
    const flip = dir === 2 ? 1 : -1;
    p.rect(6 + swing * 2, 17, 3, 4, pants);
    p.rect(7 - swing * 2, 17, 3, 4, pantsDark);
    p.rect(6 + swing * 2 - (flip > 0 ? 1 : 0), 21, 4, 1, '#2a2020');
    p.rect(7 - swing * 2 - (flip > 0 ? 1 : 0), 21, 4, 1, '#1d1719');
    p.rect(5, 9 + y, 6, 8 - y, top);
    p.rect(5, 9 + y, 6, 1, topLight);
    p.rect(flip > 0 ? 10 : 5, 10 + y, 1, 6, topDark);
    p.rect(7 - swing * flip, 10 + y, 2, 5, topDark);
    p.rect(7 - swing * 2 * flip, 15 + y - 1, 2, 2, skin);
  }

  // Head
  p.rect(4, 2 + y, 8, 7, skin);
  p.rect(5, 8 + y, 6, 1, skinDark);
  p.rect(4, 0 + y, 8, 3, hair);
  p.rect(3, 1 + y, 10, 2, hair);
  p.rect(6, 0 + y, 4, 1, shade(hair, 26));
  if (dir === 0) {
    p.rect(3, 3 + y, 1, longHair ? 7 : 2, hair);
    p.rect(12, 3 + y, 1, longHair ? 7 : 2, hair);
    p.rect(6, 5 + y, 1, 2, '#1d1719');
    p.rect(9, 5 + y, 1, 2, '#1d1719');
    if (glasses) p.rect(5, 5 + y, 6, 1, '#1d1719');
    p.rect(7, 7 + y, 2, 1, skinDark);
  } else if (dir === 1) {
    p.rect(3, 2 + y, 10, longHair ? 9 : 5, hair);
  } else {
    const back = dir === 2 ? 9 : 4;
    p.rect(back, 2 + y, 3, longHair ? 9 : 4, hair);
    p.rect(dir === 2 ? 12 : 3, 2 + y, 1, longHair ? 8 : 3, hair);
    p.rect(dir === 2 ? 5 : 10, 5 + y, 1, 2, '#1d1719');
    if (glasses) p.rect(dir === 2 ? 5 : 8, 5 + y, 3, 1, '#1d1719');
  }
}

const person = (look: Look): Sprite => ({
  w: 16,
  h: 24,
  frames: PERSON_FRAMES,
  outline: true,
  draw: (p, frame) => drawPerson(p, frame, look),
});

/** Aman on the scooter, facing right: two riding frames, then rising onto the kick lever and stamping it down. */
const rider = (look: Look): Sprite => ({
  w: 28,
  h: 28,
  frames: 4,
  outline: true,
  draw: (p, frame) => {
    drawScooter(p, 2, 12, frame === 1 ? 1 : 0);
    const y = frame === 2 ? 0 : frame === 3 ? 4 : 3;
    p.rect(7, y + 7, 7, 7, look.shirt);
    p.rect(7, y + 7, 7, 1, shade(look.shirt, 18));
    p.rect(7, y + 8, 2, 6, shade(look.shirt, -30));
    p.line(12, y + 9, 17, 13, shade(look.shirt, -30));
    p.rect(17, 13, 2, 1, '#b97f56');
    if (frame < 2) {
      p.rect(9, 16, 6, 3, look.pants);
      p.rect(13, 18, 2, 4, shade(look.pants, -22));
      p.rect(13, 22, 4, 1, '#2a2020');
    } else {
      // One foot on the footboard, the other on the lever
      p.rect(11, y + 14, 3, 22 - y - 14, look.pants);
      p.rect(11, 22, 4, 1, '#2a2020');
      const foot = frame === 2 ? 17 : 24;
      p.line(8, y + 14, 5, foot - 1, shade(look.pants, -22));
      p.line(9, y + 14, 6, foot - 1, shade(look.pants, -22));
      p.rect(4, foot, 4, 1, '#2a2020');
    }
    // Helmet with a clear visor
    p.rect(6, y, 9, 7, '#c8452e');
    p.rect(7, y, 7, 1, '#f0957a');
    p.rect(11, y + 2, 4, 3, '#26303a');
    p.rect(12, y + 2, 2, 1, '#7f97a8');
  },
});

/** A classic step-through scooter, 1.8 m long, facing right. */
export function drawScooter(p: Pix, x: number, y: number, frame = 0): void {
  const body = '#4e8a86';
  const light = '#79b3ad';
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
  p.rect(x + 18, y + 2, 2, 2, '#f3dd9a');
  p.rect(x + 7, y + 11, 4, 1, '#77797d');
}

const FORMAL = '#e8e6df';
export const people: SpriteSet = {
  ...Object.fromEntries(
    Object.entries(OUTFITS).flatMap(([id, look]) => [
      [`aman-${id}`, person(look)],
      [`ride-${id}`, rider(look)],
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
  'person-attendant': person({ shirt: '#c43c33', pants: '#2c3354', skin: '#9c6843' }),
};
