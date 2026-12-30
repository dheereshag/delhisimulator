import { FESTIVALS } from '../../game/calendar.ts';
import { printOf } from '../../game/art/festivals/print.ts';
import type { SimState } from '../../game/types.ts';
import type { Pix, Sprite } from '../../game/art/pix.ts';
import { STAGES } from '../../game/places.ts';
import { el } from '../dom.ts';
import { sprite } from './picture.ts';
import type { Build } from './sheet.ts';

type Motif = (p: Pix) => void;
const [W, H] = [44, 30];

const sky = (p: Pix, top: string, low: string): void => { for (let y = 0; y < H; y++) p.rect(0, y, W, 1, y < 12 ? top : low); };
const towers = (color: string, tops: readonly number[]): Motif => (p) => tops.forEach((top, i) => p.rect(i * 6 + 1, top, 5, H - top - 5, color));

/** A few strokes each: what somebody remembers of a place, and not what it looks like. */
const MOTIFS: Record<string, Motif> = {
  indiagate: (p) => { sky(p, '#e8a25a', '#f4cf8f'); p.box(12, 7, 20, 17, '#d8b384', '#f0d6ae', '#8f6a48'); p.rect(18, 13, 8, 11, '#f4cf8f'); p.rect(9, 6, 26, 2, '#b98f60'); p.rect(0, 24, W, 6, '#6f9a52'); },
  hauzkhas: (p) => { sky(p, '#8fc0d8', '#d8e6d0'); p.rect(4, 10, 20, 10, '#8a7a68'); for (const x of [7, 13, 19]) p.rect(x, 14, 3, 6, '#3a3230'); p.oval(14, 9, 5, 4, '#8a7a68'); p.rect(0, 20, W, 10, '#4f8f8a'); p.rect(6, 23, 14, 1, '#8fc8c0'); },
  chandni: (p) => { sky(p, '#e8b86a', '#f0d09a'); towers('#a8583f', [12, 8, 14, 6, 10, 13, 9])(p); p.oval(22, 6, 5, 4, '#f6ead0'); p.rect(0, 24, W, 6, '#6a4a3a'); for (let x = 1; x < W; x += 5) p.dot(x, 4 + (x % 3), '#ffd75e'); },
  cp: (p) => { sky(p, '#8fb8d8', '#d8e2e6'); p.rect(2, 10, 40, 12, '#f1ece0'); for (let x = 4; x < 41; x += 5) p.rect(x, 12, 2, 10, '#c4bba8'); p.rect(2, 9, 40, 2, '#ffffff'); p.rect(0, 22, W, 8, '#5f9a52'); },
  dillihaat: (p) => { sky(p, '#e89a7a', '#f6d0a0'); for (const [x, c] of [[2, '#3f8f8a'], [16, '#c4473c'], [30, '#d8a13f']] as const) { p.rect(x, 12, 12, 3, c); p.rect(x + 1, 15, 10, 9, '#7a4a2e'); } p.rect(0, 24, W, 6, '#b98a52'); },
  tokyo: (p) => { sky(p, '#2c2a5a', '#5a3f7a'); towers('#1d1b38', [10, 6, 14, 4, 9, 12, 7])(p); for (let i = 0; i < 16; i++) p.dot((i * 13) % W, 9 + (i * 7) % 14, ['#ff6a9a', '#6fe0ff', '#ffe06a'][i % 3]); p.line(22, 2, 18, 24, '#e8563a'); p.line(22, 2, 26, 24, '#e8563a'); },
  kyoto: (p) => { sky(p, '#f4c0c0', '#f8e4d8'); for (const x of [10, 30]) p.rect(x, 8, 3, 18, '#d2452c'); p.rect(6, 6, 32, 3, '#d2452c'); p.rect(9, 12, 26, 2, '#d2452c'); p.rect(0, 25, W, 5, '#7a9a5a'); },
  alps: (p) => { sky(p, '#5fa8d8', '#a8d4ea'); for (const [cx, top] of [[12, 6], [30, 3]]) for (let y = top; y < 24; y++) p.rect(cx - (y - top), y, (y - top) * 2 + 1, 1, y < top + 6 ? '#ffffff' : '#6a7a92'); p.rect(0, 23, W, 7, '#6aa84a'); },
  singapore: (p) => { sky(p, '#6fc0d8', '#d0ecec'); for (const x of [8, 19, 30]) p.rect(x, 9, 5, 15, '#dfe8ea'); p.rect(5, 7, 34, 3, '#b8c8cc'); p.rect(0, 24, W, 6, '#3f8fb0'); },
  dubai: (p) => { sky(p, '#f0b878', '#f8dcae'); p.rect(21, 1, 2, 24, '#8fa8b8'); p.rect(19, 9, 6, 16, '#8fa8b8'); p.rect(17, 16, 10, 9, '#7a94a6'); p.rect(0, 25, W, 5, '#d8b070'); },
  london: (p) => { sky(p, '#9aa6ae', '#c4ccd0'); p.rect(26, 4, 6, 21, '#b08a52'); p.rect(27, 7, 4, 4, '#f6f1e4'); p.box(3, 15, 17, 9, '#c4322c', '#e8695a', '#8a1f1c'); for (let x = 5; x < 19; x += 4) p.rect(x, 17, 3, 2, '#cfe0e6'); p.rect(0, 25, W, 5, '#4a4e56'); },
  somewhere: (p) => { sky(p, '#7fb8d8', '#d8e8e0'); towers('#c8926a', [14, 11, 16, 9, 13, 15, 12])(p); p.oval(35, 6, 3, 3, '#fff0b8'); p.rect(0, 24, W, 6, '#7a9a5a'); },
};

/** A postcard is only an id in the save. This is the picture and the name that go with it. */
function about(id: string): { name: string; motif: string } {
  const place = Object.entries(STAGES).find(([stage]) => id === stage || id.startsWith(stage + '-') || id.endsWith('-' + stage));
  if (place) return { name: place[1].name, motif: Object.hasOwn(MOTIFS, place[0]) ? place[0] : 'somewhere' };
  const words = id.replace(/[-_:]/g, ' ');
  return { name: words[0].toUpperCase() + words.slice(1), motif: 'somewhere' };
}

/** A festival leaves a photograph in his album, and a print of it hangs here. */
function festive(state: SimState, id: string): { name: string; print: ReturnType<typeof printOf> } | null {
  const shot = state.life.festivals.album.find(({ festival, year }) => id === `festival-${festival}:${year}`);
  return shot ? { name: Object.values(FESTIVALS).find(one => one.id === shot.festival)!.name, print: printOf(state, shot) } : null;
}

const card = (motif: string): Sprite => ({ w: W + 4, h: H + 4, draw: (p) => { p.rect(0, 0, W + 4, H + 4, '#f8f4ea'); p.offset(2, 2); MOTIFS[motif](p); p.offset(0, 0); p.rect(W + 2, 0, 2, H + 4, '#f8f4ea'); p.rect(0, H + 2, W + 4, 2, '#f8f4ea'); } });

/** Everything he has pegged up, newest first. */
export const photos: Build = context => ({
  label: 'Postcards', look: 'wall', out: 'Step back',
  render: () => {
    const { postcards } = context.state().life.outings;
    const pegged = [...postcards].reverse().map((id, i) => {
      const feast = festive(context.state(), id);
      const { name, motif } = feast ? { ...feast, motif: '' } : about(id);
      const picture = feast ? sprite(feast.print.name, feast.print.draw, 2) : sprite('card-' + motif, () => card(motif), 3);
      const figure = el('figure', '', picture, el('figcaption', '', name));
      figure.style.rotate = `${[-2, 1.5, -1, 2.5][i % 4]}deg`;
      return figure;
    });
    return [el('div', 'pegged', ...pegged), !pegged.length && el('p', 'pegged-none', 'Ten pegs and nothing on them. Go somewhere, or stay for a festival, and bring back a postcard.')];
  },
});
