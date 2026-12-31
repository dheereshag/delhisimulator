import { OUTFITS } from '../config.ts';
import type { Pix } from './pix.ts';
import { abroadIcons } from './icons/abroad.ts';
import { bankIcons } from './icons/bank.ts';
import { bodyIcons } from './icons/body.ts';
import { cityIcons } from './icons/city.ts';
import { datingIcons } from './icons/dating.ts';
import { enclaveIcons } from './icons/enclave.ts';
import { farmIcons } from './icons/farm.ts';
import { festivalsIcons } from './icons/festivals.ts';
import { floraIcons } from './icons/flora.ts';
import { flightsIcons } from './icons/flights.ts';
import { flatIcons } from './icons/flat.ts';
import { garageIcons } from './icons/garage.ts';
import { gigIcons } from './icons/gig.ts';
import { gymIcons } from './icons/gym.ts';
import { missionsIcons } from './icons/missions.ts';
import { outingsIcons } from './icons/outings.ts';
import { papersIcons } from './icons/papers.ts';
import { propertyIcons } from './icons/property.ts';
import { questsIcons } from './icons/quests.ts';
import { radioIcons } from './icons/radio.ts';
import { recordsIcons } from './icons/records.ts';
import { socialIcons } from './icons/social.ts';
import { stallIcons } from './icons/stall.ts';
import { weatherIcons } from './icons/weather.ts';

function bottle(color: string, cap: string) {
  return (p: Pix): void => {
    p.rect(6, 1, 4, 3, cap);
    p.box(4, 4, 8, 11, color, '#c2eadc', '#255561');
    p.rect(5, 5, 1, 7, '#bee6dc');
    p.rect(6, 7, 5, 4, '#fff3d1');
    p.rect(7, 8, 3, 1, cap);
  };
}

/** Little pictures for the choices in popups, 16 pixels square with a dark edge. */
const drawn = {
  shower: (p: Pix) => {
    p.rect(2, 2, 2, 12, '#7c888f');
    p.rect(3, 2, 8, 2, '#bccad6');
    p.box(7, 4, 7, 3, '#8fa9b6', '#ccdfe3', '#435763');
    for (const x of [7, 10, 13]) {
      p.line(x, 8, x - 1, 10, '#66ceef');
      p.rect(x - 1, 12, 1, 2, '#479dcc');
    }
  },
  /** A brushing kit: the tube and what it goes on. */
  brush: (p: Pix) => {
    p.box(2, 2, 6, 9, '#fff6e1', '#ffffff', '#c6c6b4');
    p.rect(2, 4, 6, 4, '#dc4138');
    p.line(3, 7, 6, 4, '#fff6e1');
    p.rect(3, 11, 4, 3, '#4278af');
    p.box(10, 1, 3, 14, '#338f8c', '#75dfc7', '#225861');
    p.rect(13, 2, 2, 5, '#fff6e1');
    for (const y of [3, 5]) p.rect(13, y, 2, 1, '#bcd2da');
  },
  shampoo: bottle('#8865be', '#452e7c'),
  gel: bottle('#288aa0', '#134450'),
  perfume: (p: Pix) => {
    p.rect(6, 1, 4, 2, '#db9c3c');
    p.rect(7, 3, 2, 3, '#794658');
    p.box(3, 6, 10, 8, '#e985a3', '#ffdad5', '#993950');
    p.rect(4, 7, 1, 5, '#fff6df');
    p.oval(8, 10, 2, 1, '#f9dc8c');
    for (const [x, y] of [[11, 2], [13, 1], [14, 3]]) p.dot(x, y, '#61d9c2');
  },
  study: (p: Pix) => {
    p.rect(1, 4, 14, 10, '#1c655b');
    for (const x of [2, 8]) {
      p.box(x, 3, 6, 9, '#fff4d6', '#ffffff', '#bd9875');
      for (const y of [5, 7, 9]) p.rect(x + 1, y, 4, 1, '#a17458');
    }
    p.rect(7, 3, 1, 10, '#a67d66');
  },
  mail: (p: Pix) => {
    p.box(1, 3, 14, 10, '#ffebbc', '#fff7ec', '#b58c66');
    p.line(1, 3, 7, 9, '#ae7140');
    p.line(8, 9, 14, 3, '#ae7140');
    p.rect(10, 3, 3, 3, '#ca4141');
  },
  job: (p: Pix) => {
    p.rect(5, 2, 6, 1, '#553126');
    for (const x of [5, 10]) p.rect(x, 3, 1, 2, '#553126');
    p.box(1, 5, 14, 9, '#95462a', '#f4aa62', '#4b3226');
    p.rect(1, 8, 14, 1, '#4b3226');
    p.rect(7, 8, 2, 3, '#ffcd4d');
  },
  belt: (p: Pix) => {
    p.oval(5, 8, 4, 4, '#373640');
    p.oval(11, 8, 3, 3, '#373640');
    p.oval(5, 8, 2, 2, '#abb3bc');
    p.oval(11, 8, 1, 1, '#abb3bc');
    p.line(5, 4, 11, 5, '#202023');
    p.line(5, 12, 11, 11, '#202023');
  },
  lamp: (p: Pix) => {
    p.oval(5, 8, 4, 5, '#4a5266');
    p.oval(7, 8, 2, 4, '#ffe579');
    for (const y of [3, 8, 13]) p.line(11, 8 + Math.sign(y - 8) * 3, 14, y, '#f2ac39');
  },
  mirror: (p: Pix) => {
    p.line(4, 13, 10, 6, '#394458');
    p.rect(2, 13, 5, 2, '#394458');
    p.oval(10, 5, 4, 4, '#394458');
    p.oval(10, 5, 3, 3, '#8cd3e6');
    p.line(8, 5, 10, 3, '#ffffff');
  },
  screen: (p: Pix) => {
    p.rect(3, 1, 10, 14, '#373640');
    p.box(4, 3, 8, 9, '#5497c6', '#87dbd5', '#25567e');
    p.line(5, 7, 8, 4, '#d3f1ff');
    p.rect(7, 13, 2, 1, '#eeeeee');
  },
  medicine: (p: Pix) => {
    p.rect(5, 2, 6, 12, '#fff0cf');
    p.box(4, 1, 8, 3, '#a7c6d3', '#ffffff', '#4f7ca6');
    p.rect(5, 6, 6, 6, '#be333d');
    p.rect(7, 7, 2, 4, '#fff0cf');
    p.rect(6, 8, 4, 2, '#fff0cf');
  },
  cast: (p: Pix) => {
    p.rect(4, 1, 6, 11, '#ffefce');
    p.rect(4, 10, 10, 4, '#ffefce');
    for (const y of [4, 7, 10]) p.line(4, y, 9, y - 2, '#988972');
    p.rect(4, 13, 10, 1, '#988972');
  },
  checkup: (p: Pix) => {
    p.rect(1, 3, 14, 11, '#f2eee3');
    p.rect(6, 4, 4, 9, '#c13d39');
    p.rect(3, 7, 10, 3, '#c13d39');
  },
  service: (p: Pix) => {
    p.oval(10, 5, 4, 4, '#8794ac');
    p.clear(10, 1, 5, 5);
    for (const d of [0, 1, 2]) p.line(2 + d, 13, 8 + d, 6, '#b8cada');
    p.oval(4, 12, 2, 2, '#8794ac');
    p.dot(4, 12, '#202024');
  },
  park: (p: Pix) => {
    p.box(2, 1, 12, 14, '#2d699d', '#8ac4d9', '#1d3d64');
    p.rect(5, 3, 2, 10, '#fff6df');
    for (const y of [3, 8]) p.rect(6, y, 5, 2, '#fff6df');
    p.rect(10, 4, 2, 5, '#fff6df');
  },
  argue: (p: Pix) => {
    p.rect(1, 2, 14, 10, '#fff6e1');
    p.rect(4, 12, 2, 3, '#fff6e1');
    p.rect(7, 3, 2, 5, '#bc3329');
    p.rect(7, 9, 2, 2, '#bc3329');
  },
  crates: (p: Pix) => {
    p.box(2, 3, 12, 11, '#ca8641', '#fac478', '#733e26');
    p.line(3, 4, 12, 12, '#865235');
    p.line(12, 4, 3, 12, '#865235');
  },
  next: (p: Pix) => {
    p.rect(2, 6, 8, 4, '#31926a');
    for (let i = 0; i < 6; i++) p.rect(8 + i, 2 + i, 1, 12 - i * 2, '#49b484');
  },
  tea: (p: Pix) => {
    p.rect(4, 5, 7, 8, '#c98d4a');
    p.rect(4, 5, 7, 2, '#e9c08a');
    p.rect(4, 5, 1, 8, '#f1dfc0');
    p.rect(5, 13, 5, 1, '#8d5a2a');
    p.rect(6, 1, 1, 2, '#b9bfc6');
    p.rect(9, 2, 1, 2, '#b9bfc6');
  },
  noodles: (p: Pix) => {
    p.rect(2, 7, 12, 3, '#d2453a');
    p.rect(3, 10, 10, 2, '#b03329');
    p.rect(5, 12, 6, 2, '#8a2620');
    p.rect(3, 5, 10, 2, '#f3d47a');
    for (const x of [4, 7, 10]) p.dot(x, 5, '#d99a45');
    p.line(8, 5, 13, 1, '#8d6244');
    p.line(10, 5, 14, 2, '#8d6244');
  },
  dal_rice: (p: Pix) => {
    p.rect(1, 11, 14, 2, '#b9bfc6');
    p.rect(3, 13, 10, 1, '#8d959c');
    p.rect(2, 7, 6, 4, '#fbf8ee');
    p.rect(3, 5, 4, 2, '#fbf8ee');
    p.dot(4, 7, '#cfc8b4');
    p.dot(6, 9, '#cfc8b4');
    p.rect(9, 7, 5, 4, '#8d959c');
    p.rect(9, 6, 5, 2, '#e0a92e');
    p.dot(11, 6, '#5f8f45');
  },
  samosa: (p: Pix) => {
    for (let y = 0; y < 10; y++) p.rect(7 - Math.floor(y * 0.6), 3 + y, 2 + Math.floor(y * 0.6) * 2, 1, y > 7 ? '#a8682c' : '#d99a45');
    p.line(7, 4, 4, 11, '#f3c87a');
    p.dot(8, 8, '#a8682c');
    p.dot(10, 10, '#a8682c');
  },
  groceries: (p: Pix) => {
    p.rect(3, 6, 10, 8, '#b98a62');
    p.rect(3, 6, 10, 1, '#d8b088');
    p.rect(4, 3, 3, 3, '#5f8f45');
    p.rect(8, 2, 2, 4, '#e0b13a');
    p.rect(10, 4, 3, 2, '#d2453a');
    p.rect(6, 9, 4, 3, '#8d6244');
  },
  gas: (p: Pix) => {
    p.rect(4, 5, 8, 9, '#d2453a');
    p.rect(4, 5, 2, 9, '#e87468');
    p.rect(5, 4, 6, 1, '#b03329');
    p.rect(6, 1, 4, 3, '#8d959c');
    p.rect(5, 14, 6, 1, '#8a2620');
  },
  petrol: (p: Pix) => {
    p.rect(3, 2, 7, 12, '#c43c33');
    p.rect(4, 3, 5, 4, '#e4e8ea');
    p.rect(3, 13, 7, 1, '#8a2620');
    p.rect(11, 6, 1, 6, '#53595c');
    p.rect(12, 4, 2, 6, '#53595c');
  },
  power: (p: Pix) => {
    p.rect(8, 1, 4, 2, '#f0c04a');
    p.rect(6, 3, 4, 3, '#f0c04a');
    p.rect(4, 6, 8, 2, '#f7dc86');
    p.rect(7, 8, 3, 3, '#f0c04a');
    p.rect(6, 11, 2, 3, '#e0a92e');
  },
  cash: (p: Pix) => {
    p.rect(1, 4, 14, 8, '#7fae7a');
    p.rect(1, 4, 14, 1, '#b5d6ae');
    p.rect(1, 11, 14, 1, '#4f7d4e');
    p.oval(8, 7, 2, 2, '#e4f0dc');
    p.rect(3, 6, 2, 1, '#4f7d4e');
    p.rect(11, 9, 2, 1, '#4f7d4e');
  },
  challan: (p: Pix) => {
    p.rect(3, 1, 10, 13, '#fbf5e6');
    p.rect(3, 1, 10, 3, '#3a5c96');
    for (const y of [6, 8]) p.rect(5, y, 6, 1, '#a59d8a');
    p.oval(10, 11, 1, 1, '#d2453a');
  },
  helmet: (p: Pix) => {
    p.rect(4, 2, 8, 2, '#e06a50');
    p.rect(2, 4, 12, 7, '#c8452e');
    p.rect(3, 11, 9, 2, '#9c3220');
    p.rect(8, 6, 6, 3, '#26303a');
    p.rect(10, 6, 3, 1, '#7f97a8');
  },
  hair: (p: Pix) => {
    p.rect(4, 6, 8, 7, '#b97f56');
    p.rect(3, 3, 9, 4, '#211b1a');
    p.rect(6, 1, 7, 3, '#211b1a');
    p.rect(8, 1, 3, 1, '#5a4a46');
    p.rect(5, 8, 3, 1, '#1d1719');
    p.rect(9, 8, 3, 1, '#1d1719');
    p.rect(7, 11, 3, 1, '#fff1cf');
  },
  boot: (p: Pix) => {
    p.rect(4, 1, 5, 9, '#3b4252');
    p.rect(4, 9, 6, 2, '#8d6244');
    p.rect(4, 11, 10, 2, '#8d6244');
    p.rect(4, 13, 10, 1, '#3a2a20');
  },
  walk: (p: Pix) => {
    p.oval(8, 2, 1, 1, '#b97f56');
    p.rect(6, 5, 4, 4, '#6f97b5');
    p.line(10, 5, 13, 8, '#6f97b5');
    p.line(6, 5, 3, 8, '#6f97b5');
    p.line(7, 9, 4, 14, '#3b4252');
    p.line(9, 9, 12, 14, '#3b4252');
  },
  sun: (p: Pix) => {
    p.oval(8, 8, 3, 3, '#f0c04a');
    p.oval(7, 7, 1, 1, '#fff1cf');
    for (const [x, y] of [[8, 2], [8, 14], [2, 8], [14, 8], [4, 4], [12, 4], [4, 12], [12, 12]]) p.dot(x, y, '#e8a13f');
  },
  snooze: (p: Pix) => {
    p.text(2, 9, 'Z', '#5b8bad');
    p.text(6, 5, 'Z', '#5b8bad');
    p.text(11, 1, 'Z', '#5b8bad');
  },
  no: (p: Pix) => {
    for (const d of [0, 1]) {
      p.line(4 + d, 4, 11 + d, 11, '#c8452e');
      p.line(11 + d, 4, 4 + d, 11, '#c8452e');
    }
  },
};

const outfit = (shirt: string, pants: string) => (p: Pix): void => {
  p.rect(2, 2, 12, 4, shirt);
  p.rect(4, 2, 8, 7, shirt);
  p.rect(6, 2, 4, 1, '#b97f56');
  p.rect(5, 9, 6, 2, pants);
  p.rect(5, 11, 2, 4, pants);
  p.rect(9, 11, 2, 4, pants);
};

const features = {
  ...abroadIcons, ...bankIcons, ...bodyIcons, ...cityIcons, ...datingIcons, ...enclaveIcons, ...farmIcons, ...festivalsIcons, ...flatIcons, ...floraIcons, ...flightsIcons, ...garageIcons, ...gigIcons, ...gymIcons, ...missionsIcons, ...outingsIcons, ...papersIcons, ...propertyIcons, ...questsIcons, ...radioIcons, ...recordsIcons, ...socialIcons, ...stallIcons, ...weatherIcons,
};

export type IconId = keyof typeof drawn | keyof typeof features | keyof typeof OUTFITS;

export const icons = {
  ...drawn,
  ...features,
  ...Object.fromEntries(Object.entries(OUTFITS).map(([id, { shirt, pants }]) => [id, outfit(shirt, pants)])),
} as Record<IconId, (p: Pix) => void>;

const actionIcons: Record<string, IconId> = {
  pay: 'cash', bribe: 'cash', push: 'walk', wait: 'snooze', hangup: 'screen', orders: 'screen',
  notes: 'study', pitch: 'job', packing: 'crates', kitchen: 'dal_rice', binding: 'study', cancel: 'no',
};

export function optionIcon(id: string, icon?: IconId): IconId {
  if (icon) return icon;
  if (Object.hasOwn(icons, id)) return id as IconId;
  return Object.hasOwn(actionIcons, id) ? actionIcons[id] : 'next';
}
