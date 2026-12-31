import { sprite, type Folk } from '../landmarks/folk.ts';
import type { Sprite, SpriteSet } from '../pix.ts';
import { BRASS, CLAY, headPot } from './wells.ts';

/** Whoever fetches the water, which is everybody, twice a day. */
const LOOKS = {
  rose: { top: '#c43c6a', low: '#e8a13f', wear: 'saree', drape: '#f6c4d4', bun: true, skin: '#8f5b38' },
  teal: { top: '#e8c04a', low: '#1f7a7a', wear: 'saree', drape: '#3fb0a4', bun: true, skin: '#a87048' },
  lilac: { top: '#5a3f8a', low: '#efe6cf', wear: 'salwar', veil: '#c4a4e8', skin: '#96623e' },
  child: { top: '#f07a3a', low: '#3f6fb0', wear: 'skirt', kid: true, longHair: true, band: '#ffe08a', skin: '#8f5b38' },
  imp: { top: '#6fb4d8', low: '#8a5a3a', wear: 'shorts', kid: true, skin: '#a87048' },
} satisfies Record<string, Folk>;
export type CarrierId = keyof typeof LOOKS;

/** Room above the head for a pot. */
const LIFT = 14;

/** The same person with a full pot on top, who walks as if it were not there. */
function laden(look: Folk): Sprite {
  const bare = sprite(look);
  const brass = 'kid' in look || look.wear === 'salwar';
  return {
    ...bare, h: bare.h + LIFT,
    draw: (p, frame) => {
      p.offset(frame * bare.w, LIFT);
      bare.draw(p, frame);
      headPot(p, 8, (look.kid ? 6 : 0) + (frame % 3 === 0 ? 1 : 0) - 1, brass ? BRASS : CLAY, look.kid ? 3 : 4);
      p.offset(frame * bare.w);
    },
  };
}

/** Pecking, looking up, and two of flying off. */
const sparrow: Sprite = {
  w: 9, h: 8, frames: 4, outline: true,
  draw: (p, frame) => {
    if (frame > 1) {
      p.rect(3, 4, 4, 2, '#8a6242');
      p.rect(frame === 2 ? 2 : 3, frame === 2 ? 1 : 5, 3, 2, '#b98d62');
      return p.dot(7, 4, '#e8d8b8');
    }
    p.rect(2, 4, 4, 2, '#8a6242');
    p.rect(2, 4, 3, 1, '#b98d62');
    p.rect(1, 3, 2, 1, '#5b3f2c');
    p.rect(3, 6, 2, 1, '#e8d8b8');
    const y = frame ? 2 : 5;
    p.rect(5, y, 2, 2, '#6b4630');
    p.dot(7, y + 1, '#3a302c');
  },
};

export const carriers: SpriteSet = {
  ...Object.fromEntries(Object.entries(LOOKS).flatMap(([id, look]) => [['water-' + id, sprite(look)], [`water-${id}-pot`, laden(look)]])),
  sparrow,
};
