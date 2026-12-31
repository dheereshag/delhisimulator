import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

interface Relation { skin: string; hair: string; top: string; trim: string; tall: number; kid?: boolean; veil?: string; beard?: string; glasses?: boolean; mark?: boolean }

/** Everybody from the waist up, as the camera sees them. */
const FAMILY: Readonly<Record<string, Relation>> = {
  father: { skin: '#a87048', hair: '#2a2220', top: '#7fa0c0', trim: '#e4ecf2', tall: 6, beard: '#2a2220' },
  mother: { skin: '#c28a60', hair: '#2a2220', top: '#c8344f', trim: '#f0c04a', tall: 12, veil: '#e8607a', mark: true },
  grandmother: { skin: '#b67d54', hair: '#d8d4cc', top: '#efe9d8', trim: '#6f9a8a', tall: 20, veil: '#fbf6ea', glasses: true },
  girl: { skin: '#b07a52', hair: '#2a2220', top: '#f0c04a', trim: '#e0608a', tall: 28, kid: true },
  boy: { skin: '#a87048', hair: '#211b1a', top: '#3f8f5a', trim: '#ffd23c', tall: 34, kid: true },
};
export const RELATIONS = ['father', 'mother', 'grandmother', 'girl', 'boy'] as const;

function darker(color: string, by = 28): string {
  const n = parseInt(color.slice(1), 16);
  return '#' + [16, 8, 0].map(shift => Math.max(0, ((n >> shift) & 255) - by).toString(16).padStart(2, '0')).join('');
}

function hair(p: Pix, { hair: color, veil, kid }: Relation, y: number, r: number): void {
  if (veil) {
    p.oval(24, y + 2, r + 5, r + 6, veil);
    p.oval(24, y + 2, r + 3, r + 5, darker(veil, 18));
  } else p.oval(24, y - 1, r + 2, r + 1, color);
  if (kid && color === '#2a2220') for (const x of [24 - r - 4, 24 + r + 4]) p.oval(x, y + 4, 3, 5, color);
}

function eyes(p: Pix, y: number, mood: number, side: number): void {
  for (const x of [19, 28]) {
    if (mood === 2) p.rect(x - 1, y + 1, 4, 1, INK);
    else {
      p.rect(x - 1, y, 4, 3, '#fbf6ea');
      p.rect(x + side, y, 2, 3, INK);
      p.rect(x - 1, y - 1, 4, 1, INK, 0.5);
    }
  }
}

function smile(p: Pix, y: number): void {
  for (const x of [19, 28]) p.dot(x, y, '#7a2f2a');
  p.rect(20, y + 1, 8, 1, '#7a2f2a');
  p.rect(21, y + 2, 6, 1, '#7a2f2a', 0.45);
}

/** 0 looks at the camera, 1 somewhere else, 2 has closed the eyes. */
const bust = (who: Relation): Sprite => ({
  w: 48, h: 84, frames: 3, outline: true,
  draw: (p, mood) => {
    const r = who.kid ? 10 : 11;
    const y = who.tall + r + 3;
    const turn = mood === 1 ? 2 : 0;
    const shoulders = who.kid ? 13 : 17;
    for (let i = 0; i < 84 - y - r; i++) p.rect(24 - Math.min(shoulders, 6 + i * 2), y + r + i, Math.min(shoulders, 6 + i * 2) * 2, 1, i % 9 === 8 ? darker(who.top, 12) : who.top);
    p.rect(20, y + r - 3, 8, 6, darker(who.skin));
    p.line(17, y + r + 1, 24, y + r + 9, who.trim);
    p.line(31, y + r + 1, 24, y + r + 9, who.trim);
    hair(p, who, y, r);
    p.oval(24 + turn, y + 1, r - 1, r, who.skin);
    p.oval(20 + turn, y + 3, 3, 3, '#e8a88a', 0.25);
    if (!who.veil) p.rect(24 - r + turn, y - r, r * 2 - 1, 5, who.hair);
    p.offset(48 * mood + turn);
    eyes(p, y, mood, mood === 1 ? 2 : 0);
    p.rect(23, y + 4, 2, 1, darker(who.skin));
    if (who.mark) p.oval(24, y - 4, 1, 1, '#c8242f');
    if (who.glasses) for (const x of [17, 26]) for (let i = 0; i < 6; i++) { p.dot(x + i, y - 2, '#5a4a3a'); p.dot(x + i, y + 4, '#5a4a3a'); }
    if (who.beard) p.rect(18, y + 6, 12, 2, who.beard);
    if (mood === 0) smile(p, y + 7);
    else p.rect(21, y + 8, mood === 1 ? 5 : 4, mood === 1 ? 1 : 2, '#7a2f2a');
    p.offset(48 * mood);
  },
});

export const family: SpriteSet = Object.fromEntries(Object.entries(FAMILY).map(([name, who]) => ['family-' + name, bust(who)]));
