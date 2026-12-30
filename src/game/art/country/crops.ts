import type { SeasonId } from '../../calendar.ts';
import type { Rect } from '../../map.ts';
import { chance } from '../gali/masonry.ts';
import type { Pix, Sprite } from '../pix.ts';

/** What can stand in a field. The first five are his to sow. */
export type Plant = 'mustard' | 'wheat' | 'carrots' | 'okra' | 'marigold' | 'sunflower' | 'paddy' | 'cane';
/** 0 just up, 1 knee high, 2 full of itself, 3 ready. */
export type Stage = 0 | 1 | 2 | 3;

/** Pictures of the same row leaning left, upright and right. */
export const SWAYS = 3;
export const TUFT = 16;
export const SEGMENT = 64;

type Leaf = readonly [dark: string, mid: string, light: string];
interface Habit { tall: readonly [number, number, number, number]; stalk: readonly Leaf[]; head: (p: Pix, x: number, y: number, stage: Stage, seed: number) => void }

const GREEN: Leaf = ['#3f6b34', '#5d9142', '#8cb95a'];
const DEEP: Leaf = ['#2f5a34', '#4a7c3c', '#75a550'];
const GOLD: Leaf = ['#a87c34', '#d0a548', '#f0d27c'];
const PALE: Leaf = ['#6d8f3c', '#93b04e', '#c3cf70'];

const HABITS: Record<Plant, Habit> = {
  mustard: {
    tall: [5, 13, 23, 25], stalk: [GREEN, GREEN, DEEP, PALE],
    head: (p, x, y, stage, seed) => {
      if (stage < 2) return;
      const [low, high] = stage === 2 ? ['#d8a81f', '#ffdf4a'] : ['#b9953a', '#dcc06a'];
      p.rect(x - 1, y, 3, 3, low);
      p.rect(x - 1 + seed % 2, y - 1, 2, 2, high);
      p.dot(x + 2, y + 3, high);
    },
  },
  wheat: {
    tall: [5, 11, 18, 20], stalk: [GREEN, GREEN, PALE, GOLD],
    head: (p, x, y, stage) => {
      if (stage < 2) return;
      p.rect(x, y - 2, 2, 5, stage === 3 ? '#e2b75a' : '#b4c464');
      p.rect(x, y - 2, 1, 4, stage === 3 ? '#ffe8a0' : '#dbe08e');
      p.dot(x + 1, y - 4, stage === 3 ? '#f4d58a' : '#cfd67e');
    },
  },
  carrots: { tall: [4, 7, 10, 11], stalk: [GREEN, GREEN, DEEP, DEEP], head: (p, x, y, stage) => { if (stage) p.rect(x - 1, y, 3, 1, '#a5cc6e'); } },
  okra: {
    tall: [5, 13, 21, 23], stalk: [DEEP, DEEP, GREEN, GREEN],
    head: (p, x, y, stage, seed) => {
      p.rect(x - 2, y + 2, 5, 2, '#6fa552');
      if (stage === 2 && seed % 3 === 0) p.oval(x, y, 1, 1, '#fff0a8');
      if (stage === 3) p.rect(x + (seed % 2 ? 2 : -2), y + 1, 1, 5, '#b8dc84');
    },
  },
  marigold: {
    tall: [4, 8, 13, 14], stalk: [GREEN, DEEP, DEEP, DEEP],
    head: (p, x, y, stage, seed) => {
      if (stage < 2) return;
      const wide = stage === 3 ? 2 : 1;
      p.oval(x, y, wide, wide, seed % 3 ? '#e8791b' : '#e8a51f');
      p.rect(x - 1, y - wide, 2, 1, seed % 3 ? '#ffb04a' : '#ffe07a');
    },
  },
  sunflower: {
    tall: [6, 16, 30, 32], stalk: [DEEP, DEEP, GREEN, GREEN],
    head: (p, x, y, stage, seed) => {
      if (stage < 2 || seed % 2) return;
      p.oval(x, y, 4, 4, '#e09a1a');
      p.oval(x - 1, y - 1, 3, 3, '#ffcf3a');
      p.oval(x, y, 2, 2, '#5b3822');
      p.dot(x - 1, y - 1, '#8a5a34');
    },
  },
  paddy: { tall: [5, 9, 13, 14], stalk: [PALE, GREEN, GREEN, GOLD], head: (p, x, y, stage) => { if (stage === 3) p.rect(x, y, 1, 3, '#f0d27c'); } },
  cane: { tall: [8, 26, 44, 48], stalk: [GREEN, GREEN, PALE, PALE], head: (p, x, y) => { p.line(x, y, x - 4, y + 7, '#8cb95a'); p.line(x, y, x + 4, y + 6, '#6d9a48'); } },
};

/** One plant's width of a row. */
function tuft(p: Pix, x: number, base: number, plant: Plant, stage: Stage, lean: number, seed: number): void {
  const { tall, stalk, head } = HABITS[plant];
  const leaf = stalk[stage];
  const gap = plant === 'cane' ? 4 : plant === 'sunflower' || plant === 'okra' ? 5 : 3;
  for (let i = 1; i < TUFT; i += gap) {
    const luck = chance(seed + i, stage, plant.length);
    const height = Math.round(tall[stage] * (0.78 + luck * 0.22));
    const top = lean * Math.min(3, height / 8);
    for (let j = 0; j < height; j++) p.dot(x + i + top * (j / height) ** 2, base - 1 - j, leaf[j < height * 0.4 ? 0 : (i + j) % 5 ? 1 : 2]);
    for (let j = 3; j < height - 2; j += 4) p.rect(x + i + ((j >> 2) + i) % 2 * 2 - 1, base - j, 2, 1, leaf[j > height / 2 ? 2 : 1]);
    head(p, Math.round(x + i + top), base - height, stage, Math.floor(luck * 97) + i);
  }
}

const roomFor = (plant: Plant, stage: Stage): number => HABITS[plant].tall[stage] + 7;

const row = (plant: Plant, stage: Stage, w: number, seed = 0): Sprite => ({
  w, h: roomFor(plant, stage), frames: SWAYS,
  draw: (p, frame) => { for (let x = 0; x < w; x += TUFT) tuft(p, x, roomFor(plant, stage), plant, stage, frame - 1, seed + x * 3); },
});

/** What is left when a field has been cut. */
const stubble: Sprite = {
  w: SEGMENT, h: 7, frames: 1,
  draw: p => { for (let x = 1; x < SEGMENT; x += 3) p.rect(x, 7 - 3 - Math.floor(chance(x, 5) * 3), 1, 5, x % 2 ? '#d9b968' : '#b08d44'); },
};

const HIS: readonly Plant[] = ['mustard', 'wheat', 'carrots', 'okra', 'marigold'];
const THEIRS: ReadonlyArray<readonly [Plant, Stage]> = [
  ['mustard', 1], ['mustard', 2], ['wheat', 1], ['wheat', 2], ['wheat', 3], ['sunflower', 1], ['sunflower', 2], ['paddy', 0], ['paddy', 2], ['paddy', 3], ['cane', 1], ['cane', 2], ['marigold', 2],
];
const STAGES: readonly Stage[] = [0, 1, 2, 3];

/** `row-<plant>-<stage>` is a stretch of somebody's field; `tuft-<plant>-<stage>` is one step of his own. */
export const crops: Record<string, Sprite> = {
  'row-stubble': stubble,
  ...Object.fromEntries(THEIRS.map(([plant, stage]) => [`row-${plant}-${stage}`, row(plant, stage, SEGMENT)])),
  ...Object.fromEntries(HIS.flatMap(plant => STAGES.map(stage => [`tuft-${plant}-${stage}`, row(plant, stage, TUFT, 7)]))),
};

// --- Whose field is what, when ---

type Standing = readonly [plant: Plant, stage: Stage] | 'stubble' | 'ploughed' | 'flooded';
const YEARS = {
  mustard: { smog: ['mustard', 1], winter: ['mustard', 2], spring: 'stubble', summer: 'ploughed', monsoon: ['paddy', 2] },
  wheat: { smog: 'ploughed', winter: ['wheat', 1], spring: ['wheat', 3], summer: 'stubble', monsoon: ['paddy', 0] },
  green: { smog: ['wheat', 1], winter: ['wheat', 2], spring: ['wheat', 3], summer: 'ploughed', monsoon: 'flooded' },
  sun: { smog: 'ploughed', winter: ['sunflower', 1], spring: ['sunflower', 2], summer: ['sunflower', 2], monsoon: 'flooded' },
  cane: { smog: ['cane', 2], winter: ['cane', 2], spring: 'stubble', summer: ['cane', 1], monsoon: ['cane', 1] },
  paddy: { smog: ['paddy', 3], winter: ['mustard', 2], spring: 'stubble', summer: ['paddy', 0], monsoon: ['paddy', 2] },
  flowers: { smog: ['marigold', 2], winter: ['mustard', 2], spring: ['marigold', 2], summer: 'ploughed', monsoon: 'ploughed' },
} as const satisfies Record<string, Record<SeasonId, Standing>>;

export interface Field { rect: Rect; year: keyof typeof YEARS }

const LAND_BOOK: readonly Field[] = [
  { rect: [16, 22, 208, 58], year: 'green' }, { rect: [240, 22, 272, 58], year: 'mustard' }, { rect: [528, 22, 240, 58], year: 'wheat' }, { rect: [944, 22, 256, 58], year: 'sun' }, { rect: [1216, 22, 256, 58], year: 'mustard' }, { rect: [1872, 22, 320, 58], year: 'green' },
  { rect: [16, 192, 272, 96], year: 'mustard' }, { rect: [720, 192, 256, 96], year: 'green' }, { rect: [1208, 192, 384, 96], year: 'sun' }, { rect: [1608, 192, 416, 96], year: 'mustard' }, { rect: [2142, 362, 64, 110], year: 'cane' },
  { rect: [16, 364, 256, 86], year: 'wheat' }, { rect: [288, 364, 320, 86], year: 'mustard' }, { rect: [624, 364, 256, 86], year: 'cane' }, { rect: [896, 364, 368, 86], year: 'sun' },
  { rect: [16, 466, 416, 104], year: 'paddy' }, { rect: [448, 466, 400, 62], year: 'green' }, { rect: [864, 466, 400, 62], year: 'mustard' },
  { rect: [1384, 364, 320, 60], year: 'green' }, { rect: [1720, 364, 304, 60], year: 'mustard' },
  { rect: [1384, 532, 320, 30], year: 'wheat' }, { rect: [1840, 532, 272, 30], year: 'flowers' },
  { rect: [528, 942, 432, 50], year: 'paddy' }, { rect: [976, 942, 352, 50], year: 'green' }, { rect: [1424, 942, 336, 50], year: 'mustard' }, { rect: [1776, 910, 416, 82], year: 'wheat' },
  { rect: [1290, 744, 192, 50], year: 'flowers' }, { rect: [1310, 822, 288, 62], year: 'green' },
  { rect: [8, 610, 64, 320], year: 'wheat' },
];

/** Fields are as wide as their rows. */
export const FIELDS: readonly Field[] = LAND_BOOK.map(({ rect: [x, y, w, h], year }) => ({ rect: [x, y, Math.max(1, Math.floor(w / SEGMENT)) * SEGMENT, h], year }));

export const standing = ({ year }: Field, season: SeasonId): Standing => YEARS[year][season];
/** Space between two rows in somebody's field. */
export const ROW_GAP = 15;
