import type { Land } from '../../life/abroad/places.ts';
import { POSE, sprite, type Folk } from '../landmarks/folk.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

type Extra = (p: Pix, frame: number) => void;
const FRONT = (frame: number): boolean => frame < 3 || frame >= 12;
const headOf = (frame: number): number => frame === POSE.sit ? 6 : frame === POSE.bend ? 4 : frame % 3 === 0 || frame >= 12 ? 1 : 0;

/** Things that somebody would be missed without. */
const apron = (color: string): Extra => (p, frame) => { if (FRONT(frame)) p.rect(5, headOf(frame) + 9, 6, 9, color); };
const headphones: Extra = (p, frame) => {
  const y = headOf(frame);
  p.rect(5, y - 1, 6, 1, '#2b2f3a');
  for (const x of FRONT(frame) ? [4, 11] : [7]) p.rect(x, y + 2, 1, 3, '#d8442c');
};
/** A tall white hat, a guard's cap, or a hat for the rain. */
const hat = (color: string, high: number, brim: string): Extra => (p, frame) => {
  const y = headOf(frame);
  p.rect(5, y - high, 6, high + 1, color);
  p.rect(4, y + 1, 8, 1, brim);
};
const tie = (color: string): Extra => (p, frame) => { if (FRONT(frame)) p.rect(8, headOf(frame) + 8, 1, 5, color); };
const pattern = (color: string): Extra => (p, frame) => {
  const y = headOf(frame) + 8;
  for (const [x, d] of [[5, 0], [9, 2], [6, 4], [10, 6], [5, 8], [8, 10]]) p.rect(x, y + d, 1, 1, color);
};

const LOOKS: Readonly<Record<string, readonly [Folk, Extra?]>> = {
  haruka: [{ top: '#e8b43a', low: '#2f3a55', hair: '#1c1a22', longHair: true, skin: '#edc9a6', bag: '#4a5a6a' }, headphones],
  sakamoto: [{ top: '#f4f1ea', low: '#3a3f4c', hair: '#4a4744', band: '#c8342c', skin: '#dcae86' }, apron('#26386a')],
  devika: [{ top: '#2f7a7a', low: '#26303f', longHair: true, bag: '#c8643a', skin: '#9c6843' }],
  okada: [{ top: '#5a6f8a', low: '#3f4a5a', cap: '#d8a83a', skin: '#dcae86', glasses: true }],
  balu: [{ top: '#e8dcc0', low: '#4a4440', hair: '#8b8784', beard: '#a39d95', skin: '#96623e' }, apron('#8a2a3a')],
  suitGrey: [{ top: '#6d7480', low: '#4a505c', bag: '#3a2a24', skin: '#e4bc96' }, tie('#c8342c')],
  suitDark: [{ top: '#2b2f3a', low: '#23262e', skin: '#dcae86', glasses: true }, tie('#7fa8d8')],
  coatRed: [{ top: '#c8343f', low: '#3a2f3f', longHair: true, hair: '#3a2620', skin: '#edc9a6' }],
  coatBeige: [{ top: '#cdb48a', low: '#4a3f3a', longHair: true, skin: '#e4bc96', bag: '#8a3a3a' }],
  coatBlue: [{ top: '#3a5f96', low: '#2b2f3a', hair: '#5a4030', skin: '#b87f58' }],
  gran: [{ top: '#9a6a8a', low: '#6a5a78', wear: 'saree', bun: true, hair: '#c8c4c0', skin: '#dcae86', glasses: true }],
  punk: [{ top: '#23262e', low: '#4a2f55', hair: '#e8408a', skin: '#edc9a6', bag: '#7a7f8a' }],
  schoolGirl: [{ top: '#26386a', low: '#4a5578', wear: 'skirt', longHair: true, bag: '#6b3f2a', skin: '#e4bc96' }, tie('#e8e4da')],
  schoolBoy: [{ top: '#23262e', low: '#23262e', bag: '#3a3f4c', skin: '#e4bc96' }],
  elder: [{ top: '#8a8f7a', low: '#5a5650', cap: '#6d6a62', hair: '#c8c4c0', skin: '#dcae86' }],
  setsuko: [{ top: '#5a7f9a', low: '#3a4a5a', wear: 'saree', bun: true, hair: '#d0ccc6', skin: '#dcae86' }, apron('#f0ead8')],
  ritsu: [{ top: '#3a3a4a', low: '#2b2b38', wear: 'saree', hair: '#c8a07a', drape: '#b87a3a', skin: '#dcae86' }],
  mohan: [{ top: '#c86a3a', low: '#4a4440', hair: '#5a5450', skin: '#a87048', glasses: true }, apron('#f0ead8')],
  robeBlue: [{ top: '#3f6fa8', low: '#345c90', wear: 'saree', bun: true, skin: '#edc9a6', vest: '#e8c04a' }, pattern('#cfe4f4')],
  robePink: [{ top: '#e08aa8', low: '#d0708f', wear: 'saree', bun: true, skin: '#e4bc96', vest: '#7a3a5a' }, pattern('#fff0f4')],
  regula: [{ top: '#26386a', low: '#23304f', hair: '#c8904a', longHair: true, skin: '#edc4a4' }, hat('#26386a', 2, '#c8342c')],
  annemarie: [{ top: '#a83a34', low: '#4a4f58', hair: '#d8d4cc', bun: true, skin: '#d8a27a' }, apron('#e8e0c8')],
  beat: [{ top: '#4a6a52', low: '#4a4440', cap: '#3a4a3a', beard: '#d0ccc4', skin: '#e0b48e' }],
  prakash: [{ top: '#e8a13f', low: '#3a3f4c', hair: '#4a4240', skin: '#96623e', vest: '#7a4a2a' }],
  loden: [{ top: '#4a6a4a', low: '#5a4a3a', cap: '#3a4a34', skin: '#edc4a4', hair: '#8a5a30' }],
  apron: [{ top: '#d8e0e4', low: '#5a6a8a', wear: 'skirt', bun: true, hair: '#b07a3a', skin: '#edc4a4' }, apron('#c8443a')],
  uniform: [{ top: '#3a5078', low: '#2f3f5c', cap: '#26386a', skin: '#b87f58' }],
  hiker: [{ top: '#d8642c', low: '#5a5f52', bag: '#2f6a5a', skin: '#edc4a4', hair: '#6a4028' }],
  skier: [{ top: '#d8342c', low: '#26303f', cap: '#f0c04a', skin: '#edc4a4' }, (p, frame) => { if (FRONT(frame)) p.rect(5, headOf(frame) + 3, 6, 2, '#7fc8e8'); }],
  skierBlue: [{ top: '#2f8ac8', low: '#e8ecee', cap: '#e8408a', longHair: true, skin: '#9c6843' }],
  kidSnow: [{ top: '#4ab070', low: '#7a3a8a', kid: true, cap: '#e8a13f', skin: '#edc4a4' }],
  lim: [{ top: '#d85a6a', low: '#3a3f4c', bun: true, hair: '#a8a4a0', skin: '#dcae86' }, apron('#f0e8d8')],
  faiz: [{ top: '#4a8a7a', low: '#4a4f38', cap: '#26303f', skin: '#a06f48', bag: '#23262e' }],
  joy: [{ top: '#f0d060', low: '#4a6a9a', longHair: true, skin: '#b9845a' }],
  mani: [{ top: '#f4f1ea', low: '#efe6cf', wear: 'dhoti', hair: '#8b8784', skin: '#6d4430', drape: '#b8342c' }],
  officeWhite: [{ top: '#eef2f4', low: '#3a4a6a', skin: '#e4bc96', glasses: true }],
  officeBlue: [{ top: '#8ab4dc', low: '#2b2f3a', longHair: true, skin: '#a06f48', bag: '#23262e' }],
  auntieRed: [{ top: '#d8443a', low: '#4a4f58', hair: '#4a4744', bun: true, skin: '#dcae86' }, pattern('#ffd06a')],
  auntieGreen: [{ top: '#4aa070', low: '#7a6a5a', hair: '#8b8784', skin: '#c89468' }, pattern('#eaf6c8')],
  siva: [{ top: '#f4f1ea', low: '#4a505c', hair: '#dedad2', skin: '#7a4c30', glasses: true }],
  uncleShorts: [{ top: '#f0ead8', low: '#6a7a8a', wear: 'shorts', hair: '#8b8784', skin: '#c89468' }],
  scarfPink: [{ top: '#c890c0', low: '#5a4a78', wear: 'saree', veil: '#e8b4d8', skin: '#b9845a' }],
  shanthi: [{ top: '#6ab0b8', low: '#5a9aa4', bun: true, skin: '#7d4e33', bag: '#c8643a' }],
  yusuf: [{ top: '#8a6a3a', low: '#efe6cf', wear: 'dhoti', beard: '#e4e0d8', cap: '#f4f1e6', skin: '#c08a60' }],
  salem: [{ top: '#f0ece0', low: '#e8e2d2', wear: 'saree', veil: '#e8e4da', beard: '#2a2220', skin: '#b07a52' }, (p, frame) => { if (frame < 12) p.rect(4, headOf(frame), 8, 1, '#2b2624'); }],
  kunju: [{ top: '#5a9a6a', low: '#f1ecdc', wear: 'dhoti', hair: '#4a4240', skin: '#6d4430' }, apron('#d8d2c0')],
  porterBlue: [{ top: '#3f6fa8', low: '#3a5078', cap: '#e8c04a', skin: '#8f5b38' }],
  porterGrey: [{ top: '#8a8f94', low: '#5a5f66', drape: '#d8a83a', skin: '#7d4e33' }],
  abaya: [{ top: '#2b2b38', low: '#23232e', wear: 'saree', veil: '#33334a', skin: '#c08a60', bag: '#c89a3a' }],
  thobe: [{ top: '#f4f1ea', low: '#ece6d8', wear: 'saree', veil: '#f0ece0', beard: '#3a302c', skin: '#b07a52' }],
  shirtMan: [{ top: '#d8885a', low: '#4a4440', skin: '#8f5b38' }],
  rafiq: [{ top: '#d8543a', low: '#34405a', cap: '#2f8f7a', hair: '#1e1a18', skin: '#9a6440' }],
  kurtaMan: [{ top: '#9ab8c8', low: '#e4dcc8', wear: 'dhoti', beard: '#2a2220', skin: '#a87048' }],
  kidSand: [{ top: '#e8c04a', low: '#4a6a9a', wear: 'shorts', kid: true, skin: '#a87048' }],
  gloria: [{ top: '#c83a6a', low: '#4a3a5a', wear: 'skirt', bun: true, skin: '#6d4430', hair: '#2a2220' }, apron('#f4e6c0')],
  pryce: [{ top: '#6a6248', low: '#4a4a3a', cap: '#8a7a58', hair: '#d8d4cc', skin: '#edc4a4', bag: '#5a4a38' }],
  maya: [{ top: '#23262e', low: '#4a6a9a', hair: '#2a9a9a', skin: '#b87f58' }, tie('#e8408a')],
  farrokh: [{ top: '#7a2a3a', low: '#2b2f3a', hair: '#c8c4c0', skin: '#c08a60', glasses: true }, tie('#e8c04a')],
  mac: [{ top: '#b89a68', low: '#3a3f4c', hair: '#6a4028', skin: '#edc4a4' }],
  brollyMan: [{ top: '#3a3f4c', low: '#2b2f3a', skin: '#7d4e33', bag: '#5a3a2a' }, tie('#7fa8d8')],
  cardigan: [{ top: '#8a9a6a', low: '#7a6a7a', wear: 'skirt', bun: true, hair: '#d8d4cc', skin: '#edc4a4', glasses: true }],
  flatcap: [{ top: '#7a5a3a', low: '#5a5650', cap: '#6a6048', skin: '#e0b48e' }],
  schoolKid: [{ top: '#2f5a4a', low: '#5a5f66', wear: 'skirt', longHair: true, bag: '#c8342c', skin: '#6d4430' }],
  runner: [{ top: '#e8482f', low: '#26303f', wear: 'shorts', band: '#ffffff', skin: '#c89468' }],
  kidCoat: [{ top: '#e8c04a', low: '#3a4a6a', kid: true, cap: '#c8342c', skin: '#b87f58' }],
};

/** Everybody who can be met in a place: those with a name first, then those who only pass. */
const HERE: Readonly<Record<Land, { stay: string; walk: string }>> = {
  tokyo: { stay: 'haruka sakamoto devika okada balu', walk: 'suitGrey schoolGirl schoolBoy coatRed gran punk suitDark coatBeige coatBlue elder officeWhite' },
  kyoto: { stay: 'setsuko ritsu mohan suitGrey schoolGirl', walk: 'elder robeBlue robePink coatBeige coatRed gran hiker' },
  alps: { stay: 'regula annemarie beat prakash skier skierBlue kidSnow', walk: 'loden apron uniform elder hiker cardigan coatBlue' },
  singapore: { stay: 'lim faiz joy mani siva', walk: 'officeWhite officeBlue auntieRed uncleShorts auntieGreen scarfPink runner coatBlue' },
  dubai: { stay: 'shanthi yusuf salem kunju rafiq kidSand', walk: 'porterBlue porterGrey abaya thobe shirtMan kurtaMan officeWhite' },
  london: { stay: 'gloria pryce maya farrokh schoolKid', walk: 'mac brollyMan cardigan flatcap punk runner kidCoat coatBlue scarfPink' },
};

const dressed = ([look, extra]: readonly [Folk, Extra?]): Sprite => {
  const base = sprite(look);
  return extra ? { ...base, draw: (p, frame) => { base.draw(p, frame); extra(p, frame); } } : base;
};

export const walkersOf = (land: Land): string[] => HERE[land].walk.split(' ');
export const peopleOf = (land: Land): SpriteSet =>
  Object.fromEntries(`${HERE[land].stay} ${HERE[land].walk}`.split(' ').map(name => [name, dressed(LOOKS[name])]));
