import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { INK } from './kit.ts';

type Coat = readonly [base: string, light: string, dark: string];

/** Frames: walk, walk, sitting, asleep, asleep and breathing, barking. All face right. */
function dog([base, light, dark]: Coat): Sprite {
  return {
    w: 24, h: 17, frames: 6, outline: true,
    draw: (p, frame) => {
      if (frame === 3 || frame === 4) return curledDog(p, base, light, dark, frame === 4);
      if (frame === 2) return sittingDog(p, base, light, dark);
      const stride = frame === 1 ? 1 : 0;
      for (const [x, color] of [[5, dark], [7 + stride, base], [14, dark], [16 - stride, base]] as const) p.rect(x, 11, 2, 5 - (stride && x % 2 ? 1 : 0), color);
      p.rect(4, 6, 14, 6, base);
      p.rect(5, 6, 12, 1, light);
      p.rect(6, 11, 9, 1, light);
      p.line(4, 7, 1, frame === 5 ? 2 : 3 + stride, base);
      p.dot(1, frame === 5 ? 2 : 3 + stride, light);
      const y = frame === 5 ? 1 : 3;
      dogHead(p, 16, y, base, light, dark);
      if (frame === 5) p.rect(21, y + 4, 2, 1, '#c0564a');
    },
  };
}

function dogHead(p: Pix, x: number, y: number, base: string, light: string, dark: string): void {
  p.rect(x, y, 5, 6, base);
  p.rect(x + 4, y + 2, 3, 3, light);
  p.dot(x + 6, y + 2, INK);
  p.dot(x + 3, y + 2, INK);
  p.rect(x - 1, y, 2, 4, dark);
}

function sittingDog(p: Pix, base: string, light: string, dark: string): void {
  p.oval(9, 12, 5, 4, base);
  p.rect(10, 6, 5, 8, base);
  p.rect(13, 8, 2, 8, light);
  p.rect(11, 15, 5, 1, light);
  p.rect(2, 14, 4, 1, dark);
  dogHead(p, 11, 2, base, light, dark);
}

function curledDog(p: Pix, base: string, light: string, dark: string, breath: boolean): void {
  p.oval(12, 12, 8, breath ? 4 : 3, base);
  p.oval(11, breath ? 10 : 11, 5, 1, light);
  p.rect(15, 11, 5, 4, base);
  p.rect(18, 13, 3, 2, light);
  p.rect(15, 11, 2, 2, dark);
  p.rect(17, 12, 1, 1, INK);
  p.line(4, 13, 9, 15, dark);
}

/** Frames: walk, walk, sitting, tail flick, asleep. */
function cat([base, light, dark]: Coat): Sprite {
  return {
    w: 18, h: 15, frames: 5, outline: true,
    draw: (p, frame) => {
      if (frame === 4) {
        p.oval(8, 11, 6, 2, base);
        p.oval(8, 10, 4, 1, light);
        p.rect(11, 9, 4, 4, base);
        p.dot(11, 8, dark);
        p.dot(14, 8, dark);
        p.line(2, 11, 6, 13, dark);
        return;
      }
      const sitting = frame >= 2;
      if (sitting) {
        p.oval(8, 11, 3, 3, base);
        p.rect(8, 7, 3, 7, base);
        p.rect(10, 8, 1, 6, light);
        p.line(5, 13, frame === 3 ? 1 : 2, frame === 3 ? 8 : 12, dark);
      } else {
        p.rect(4, 8, 8, 3, base);
        for (const x of [4 + frame, 6, 10 - frame, 11]) p.rect(x, 11, 1, 3, x % 2 ? dark : base);
        p.line(4, 8, 1, 4 + frame, base);
        for (const x of [6, 8]) p.rect(x, 8, 1, 2, dark);
      }
      const [x, y] = sitting ? [8, 3] : [11, 5];
      p.rect(x, y + 1, 5, 4, base);
      p.dot(x, y, dark);
      p.dot(x + 4, y, dark);
      p.dot(x + 1, y + 2, '#c9e86a');
      p.dot(x + 3, y + 2, '#c9e86a');
      p.rect(x + 2, y + 3, 1, 1, '#e8a0a8');
    },
  };
}

/** Frames: walk, walk, grazing, lying down, lying down and chewing. */
function cow([base, light, dark]: Coat, patch: string): Sprite {
  return {
    w: 40, h: 26, frames: 5, outline: true,
    draw: (p, frame) => {
      const lying = frame >= 3;
      const top = lying ? 11 : 6;
      if (!lying) for (const x of [8, 12, 23, 27]) p.rect(x + (frame === 1 && x % 3 ? 1 : 0), 16, 2, 9 - (frame === 1 && (x === 8 || x === 27) ? 1 : 0), dark);
      else p.rect(7, 21, 25, 3, dark);
      p.oval(18, top + 6, 13, 5, base);
      p.rect(7, top + 2, 22, 7, base);
      p.rect(8, top + 1, 20, 1, light);
      p.oval(22, top, 4, 2, light);
      p.rect(10, top + 3, 7, 5, patch);
      p.rect(21, top + 5, 5, 4, patch);
      p.line(5, top + 3, 3, top + 11, dark);
      p.rect(2, top + 11, 2, 3, INK);
      cowHead(p, frame === 2 ? 30 : 29, frame === 2 ? 16 : lying ? 6 : 4, base, light, frame);
      if (frame === 2) p.rect(27, 11, 5, 7, base);
    },
  };
}

function cowHead(p: Pix, x: number, y: number, base: string, light: string, frame: number): void {
  p.rect(x, y, 6, 7, base);
  p.rect(x + 1, y, 3, 2, light);
  p.rect(x + 3, y + 4, 5, 4, '#d8a894');
  p.dot(x + 6, y + 5, INK);
  if (frame === 4) p.rect(x + 4, y + 7, 4, 1, '#7a9a4a');
  p.dot(x + 4, y + 2, INK);
  p.rect(x - 2, y + 1, 2, 2, light);
  for (const dx of [1, 4]) p.rect(x + dx, y - 3, 1, 3, '#8a8377');
}

/** Frames: walk, walk, sitting, scratching, eating something of yours. */
const monkey: Sprite = {
  w: 20, h: 18, frames: 5, outline: true,
  draw: (p, frame) => {
    const [fur, dark, face] = ['#a88a62', '#7d6344', '#d98a78'];
    if (frame < 2) {
      p.line(4, 9, 1, 2 + frame, dark);
      p.rect(4, 8, 10, 4, fur);
      for (const x of [4 + frame, 7, 11 - frame, 13]) p.rect(x, 12, 1, 5, dark);
      monkeyHead(p, 13, 5, fur, face);
      return;
    }
    p.line(4, 15, 1, 11, dark);
    p.oval(8, 12, 4, 4, fur);
    p.rect(6, 15, 7, 2, dark);
    monkeyHead(p, 7, 2, fur, face);
    if (frame === 3) p.line(11, 10, 14, 5, dark);
    else p.rect(11, 10, 2, 5, dark);
    if (frame === 4) {
      p.line(11, 10, 13, 8, dark);
      p.line(13, 7, 15, 9, '#f0cd46');
    }
  },
};

function monkeyHead(p: Pix, x: number, y: number, fur: string, face: string): void {
  p.oval(x + 2, y + 2, 3, 3, fur);
  p.rect(x + 2, y + 1, 3, 4, face);
  p.dot(x + 2, y + 2, INK);
  p.dot(x + 4, y + 2, INK);
}

/** Frames: standing, pecking, wings up, wings down. */
function smallBird([base, light, dark]: Coat, beak: string, tail: number): Sprite {
  return {
    w: 13, h: 11, frames: 4,
    draw: (p, frame) => {
      if (frame < 2) {
        p.rect(4, 6, 5, 3, base);
        p.rect(4, 6, 4, 1, light);
        p.rect(3 - tail, 7, 2 + tail, 1, dark);
        const y = frame ? 7 : 4;
        p.rect(8, y, 2, 2, dark);
        p.dot(10, y + 1, beak);
        p.dot(5, 9, beak);
        p.dot(7, 9, beak);
        return;
      }
      p.rect(4, 5, 6, 2, base);
      p.rect(3 - tail, 5, 2 + tail, 1, dark);
      p.rect(9, 4, 2, 2, dark);
      p.dot(11, 5, beak);
      for (let i = 0; i < 4; i++) p.rect(5 + (i >> 1), frame === 2 ? 4 - i : 7 + i, 3, 1, i % 2 ? light : dark);
    },
  };
}

const duck: Sprite = {
  w: 14, h: 11, frames: 2, outline: true,
  draw: (p, frame) => {
    p.oval(6, 7, 4, 2, '#f4f1e6');
    p.rect(2, 5, 2, 2, '#ffffff');
    p.rect(8, 2 + frame, 3, 4, '#ffffff');
    p.rect(11, 3 + frame, 2, 1, '#f0962e');
    p.dot(9, 3 + frame, INK);
    p.rect(3, 9, 7, 1, '#bfe4ea', 0.7);
  },
};

/** The one that lives at the station and gets on trains. */
const COATS: Record<string, Coat> = {
  brown: ['#b98452', '#dcae7a', '#7a5230'], black: ['#3a3438', '#e4dcc8', '#211d20'], cream: ['#e2cfa4', '#f7ecd0', '#a88f62'],
};

/** Black kites own the sky over every open ground in the city. */
const raptor: Sprite = {
  w: 30, h: 12, frames: 2,
  draw: (p, frame) => {
    const tip = frame ? 1 : 4;
    for (let i = 0; i < 13; i++) for (const side of [-1, 1]) {
      const y = Math.round(6 - Math.sin(i / 13 * Math.PI) * 2 + (tip - 4) * (i / 13) ** 2);
      p.rect(15 + side * i, y, 1, i > 9 ? 2 : 3, i > 9 ? '#2b221f' : '#5d4635');
    }
    p.rect(13, 4, 4, 6, '#6d5340');
    p.rect(12, 9, 6, 2, '#4a382c');
    p.rect(14, 3, 2, 2, '#a88a62');
  },
};

/** Frames: walk, walk, then the reason tourists stop breathing. */
const peacock: Sprite = {
  w: 46, h: 34, frames: 4,
  draw: (p, frame) => {
    if (frame >= 2) fan(p, frame === 3);
    else for (let i = 0; i < 20; i++) {
      p.rect(19 - i, 21 + Math.floor(i / 3), 1, 4, i % 4 ? '#2f7a4a' : '#1f5a6a');
      if (i % 5 === 2) p.rect(18 - i, 22 + Math.floor(i / 3), 2, 2, '#f0c04a');
    }
    p.oval(23, 23, 5, 4, '#2a4fae');
    p.oval(22, 22, 3, 2, '#4a7be0');
    p.rect(26, 12, 3, 10, '#2a4fae');
    p.rect(26, 9, 4, 4, '#3a62cc');
    p.dot(30, 11, '#d9d4c6');
    p.dot(28, 10, '#ffffff');
    for (const x of [26, 28, 30]) p.line(27, 9, x, 5, '#4fbf9a');
    for (const x of [21 - (frame === 1 ? 1 : 0), 25 + (frame === 1 ? 1 : 0)]) p.rect(x, 27, 1, 5, '#8d6f45');
  },
};

function fan(p: Pix, quiver: boolean): void {
  for (let i = 0; i <= 14; i++) {
    const angle = Math.PI + i * Math.PI / 14;
    const far = 20 - (quiver && i % 2 ? 1 : 0);
    const [x, y] = [23 + Math.cos(angle) * far, 24 + Math.sin(angle) * far];
    p.line(23, 24, x, y, i % 2 ? '#2f7a4a' : '#3f9a5a');
    p.line(23, 24, 23 + Math.cos(angle + 0.1) * (far - 4), 24 + Math.sin(angle + 0.1) * (far - 4), '#1f5a4a');
    p.oval(x, y, 1, 1, '#f0c04a');
    p.dot(x, y, '#2a4fae');
    const inner = 12;
    p.dot(23 + Math.cos(angle) * inner, 24 + Math.sin(angle) * inner, '#7fe0c0');
  }
}

/** Three stripes, given by a god for services to bridge building. */
const squirrel: Sprite = {
  w: 13, h: 9, frames: 3, outline: true,
  draw: (p, frame) => {
    if (frame === 2) {
      p.rect(6, 2, 3, 6, '#a8906a');
      p.rect(8, 1, 3, 3, '#a8906a');
      p.dot(9, 2, INK);
      p.line(5, 7, 3, 2, '#c9b58c');
      return;
    }
    p.rect(4, 4, 6, 3, '#a8906a');
    p.rect(4, 5, 6, 1, '#4a3a2a');
    p.rect(9, 3, 3, 3, '#a8906a');
    p.dot(10, 4, INK);
    p.line(4, 5, 1, 3 - frame, '#c9b58c');
    for (const x of [4 + frame, 8 - frame]) p.rect(x, 7, 1, 1, '#5b4736');
  },
};

const KITES = [['#e8482f', '#f0c04a'], ['#2f6fb0', '#ffffff'], ['#3f8f5a', '#ffe27a'], ['#8a3fa0', '#ff9ac0'], ['#26242a', '#e8482f']];

const paperKite: Sprite = {
  w: 13, h: 17, frames: KITES.length,
  draw: (p, frame) => {
    const [top, bottom] = KITES[frame];
    for (let i = -5; i <= 5; i++) p.rect(6 - (5 - Math.abs(i)), 6 + i, (5 - Math.abs(i)) * 2 + 1, 1, i < 0 ? top : bottom);
    p.rect(6, 1, 1, 11, INK, 0.45);
    p.line(1, 6, 6, 3, INK, 0.3);
    p.line(6, 3, 11, 6, INK, 0.3);
    p.rect(5, 12, 3, 2, top);
    p.rect(4, 14, 1, 2, bottom);
    p.rect(8, 14, 1, 2, bottom);
  },
};

export const fauna: SpriteSet = {
  'dog-brown': dog(COATS.brown), 'dog-black': dog(COATS.black), 'dog-cream': dog(COATS.cream),
  cat: cat(['#e09a4a', '#ffd9a0', '#a8622a']),
  'cow-white': cow(['#ece2cc', '#fbf5e6', '#c9b99a'], '#8d6244'), 'cow-black': cow(['#4a4246', '#6d646a', '#2a2528'], '#ece2cc'),
  monkey, pigeon: smallBird(['#8d94a4', '#b9c0cc', '#565d70'], '#d98a78', 0), parakeet: smallBird(['#5fb84a', '#a8e06a', '#2f8a3a'], '#e0452f', 3),
  duck, raptor, peacock, squirrel, 'paper-kite': paperKite,
};
