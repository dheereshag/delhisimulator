import { office } from './office.ts';
import type { Pix } from './pix.ts';

const sites = {
  chai: { name: 'CHAI CART', wall: '#dfa973', floor: '#c48d63', brand: '#863a28', trim: '#f8b544' },
  metro: { name: 'METRO METRICS', wall: '#698da2', floor: '#7995a1', brand: '#153956', trim: '#59e3d8' },
  sector: { name: 'SECTOR 9 LOGISTICS', wall: '#a29983', floor: '#9f9991', brand: '#313544', trim: '#ffb22e' },
  bharat: { name: 'BHARAT DISPATCH', wall: '#dfc8a0', floor: '#bdaf94', brand: '#932837', trim: '#ffe56d' },
};
type Site = keyof typeof sites;
const ink = '#272335';
const cream = '#fff2ce';

function prop(p: Pix, name: string, x: number, y: number): void {
  p.offset(x, y);
  office[name].draw(p, 0);
  p.offset(0);
}

function shell(p: Pix, site: Site): void {
  const { wall, floor, trim, brand } = sites[site];
  p.box(0, 0, 320, 160, ink, '#766576', '#191c2d');
  p.box(5, 6, 310, 48, wall, cream, ink);
  p.rect(5, 40, 310, 12, brand);
  p.rect(5, 41, 310, 2, trim);
  p.rect(10, 54, 300, 94, floor);
  p.specks(10, 54, 300, 94, [cream, ink], 1300, 64, 0.13);
  for (const x of [2, 310]) {
    p.box(x, 2, 8, 147, brand, trim, ink);
    p.rect(x + 1, 4, 1, 142, cream, 0.25);
    for (const y of [4, 51, 95, 143]) p.box(x, y, 8, 5, '#7b736a', '#ccb69a', ink);
  }
  for (const x of [22, 257]) {
    p.rect(x - 2, 16, 44, 30, ink, 0.35);
    prop(p, 'office-window', x, 18);
    p.box(x - 2, 42, 44, 3, '#b2a79a', cream, ink);
    for (let i = 0; i < 28; i++) p.rect(x - i / 2, 54 + i, 40, 1, cream, 0.2 - i / 140);
  }
  for (let i = 0; i < 7; i++) {
    p.rect(10 + i, 54 + i, 300 - i, 1, ink, 0.4 - i * 0.05);
    p.rect(10 + i, 55 + i, 1, 93 - i, ink, 0.3 - i * 0.04);
  }
}

function chai(p: Pix): void {
  for (let y = 60; y < 148; y += 7) {
    p.rect(11, y, 299, 1, '#794431', 0.32);
    for (let x = 21 + y % 41; x < 309; x += 42) p.rect(x, y - 6, 1, 6, ink, 0.2);
  }
  p.box(95, 12, 130, 33, '#354643', '#ffeeaa', ink);
  p.oval(116, 31, 9, 6, cream);
  p.oval(124, 30, 4, 3, cream);
  p.oval(124, 30, 2, 2, '#354643');
  p.oval(116, 26, 9, 2, cream);
  p.oval(116, 26, 8, 1, '#bd6732');
  for (const x of [112, 116, 120]) {
    p.line(x, 23, x + 2, 20, cream, 0.7);
    p.line(x + 2, 20, x, 17, cream, 0.7);
  }
  p.text(140, 21, 'MASALA CHAI    RS 15', '#ffcc5f');
  p.text(140, 32, 'UNPAID OT      FREE', cream);
  for (const x of [73, 87, 232, 246]) {
    p.rect(x, 6, 1, x % 3 + 14, ink);
    p.oval(x, 22, 6, 6, '#ffe76c', 0.24);
    p.oval(x, 22, 2, 3, '#fff1ae');
    p.oval(x, 19, 4, 2, '#9f3f22');
  }
  prop(p, 'pantry', 26, 39);
  prop(p, 'pantry', 64, 39);
  prop(p, 'sofa', 261, 47);
  prop(p, 'plant', 290, 39);
}

function metro(p: Pix): void {
  for (let x = 12; x < 298; x += 15) {
    for (let y = 56; y < 148; y += 15) {
      if ((x + y) % 30 === 8) p.rect(x, y, 15, 15, '#345771', 0.2);
    }
  }
  p.box(82, 10, 156, 36, '#102641', '#b7f8fa', ink);
  for (let x = 86; x < 235; x += 6) p.rect(x, 13, 1, 30, '#254352');
  const lines = ['#ed6d9d', '#50ddc2', '#ffce60'];
  for (const [i, color] of lines.entries()) {
    const y = 16 + i * 10;
    const join = 126 + i * 26;
    p.rect(87, y, join - 87, 2, color);
    p.line(join, y, join + 11, 42 - y + 14, color);
    p.rect(join + 11, 56 - y, 223 - join, 2, color);
    for (let x = 92; x < join; x += 14) p.oval(x, y, 1, 1, cream);
  }
  for (const x of [18, 35, 268, 285]) {
    p.box(x, 33, 16, 28, '#152737', '#89c8de', ink);
    for (let y = 36; y < 59; y += 4) {
      p.rect(x + 1, y, 14, 2, '#3e5764');
      p.dot(x + 3, y, y % 3 ? '#60eab4' : '#ed874c');
      p.rect(x + 9, y, 4, 1, ink);
    }
  }
  for (const x of [59, 246]) prop(p, 'plant', x, 40);
}

function parcel(p: Pix, x: number, y: number): void {
  p.box(x, y, 14, 10, '#ad7142', '#ffcf84', '#593430');
  p.rect(x + 1, y + 1, 12, 2, '#d39554');
  p.rect(x + 5, y, 3, 8, '#f7cf86');
  p.rect(x + 9, y + 5, 4, 3, cream);
  p.rect(x + 10, y + 6, 2, 1, ink);
}

function sector(p: Pix): void {
  for (const x of [43, 140, 180, 277]) {
    p.rect(x, 55, 2, 93, '#ffcd69');
    for (let y = 58; y < 146; y += 9) p.line(x, y, x + 5, y + 5, ink, 0.62);
  }
  for (const x of [82, 181]) {
    p.box(x, 10, 57, 44, ink, '#d9c9b6', ink);
    for (let y = 14; y < 53; y += 4) p.box(x + 3, y, 51, 4, '#727273', '#9f9991', '#4c4d59');
    p.box(x + 11, 21, 35, 12, '#292b35', '#ffb22e', ink);
    p.text(x + 17, 25, x === 82 ? 'BAY 01' : 'BAY 02', '#ffb22e');
  }
  for (const x of [18, 246]) {
    for (let j = 0; j < 4; j++) {
      parcel(p, x + j * 14, 52);
      if (j !== 2) parcel(p, x + j * 14, 42);
    }
    parcel(p, x, 32);
  }
  prop(p, 'whiteboard', 148, 20);
}

function bharat(p: Pix): void {
  for (let y = 55; y < 148; y += 12) {
    p.rect(11, y, 299, 1, cream, 0.32);
    for (let x = 24; x < 308; x += 14) p.rect(x, y, 1, 9, cream, 0.32);
  }
  for (const [i, city] of ['DELHI', 'MUMBAI', 'KOLKATA', 'CHENNAI'].entries()) {
    const x = 97 + i * 42;
    p.oval(x, 22, 10, 10, ink);
    p.oval(x, 22, 8, 8, cream);
    p.rect(x - 4, 22, 5, 1, '#942433');
    p.rect(x, 16, 1, 7, ink);
    p.text(x - city.length * 2, 34, city, ink);
  }
  for (const x of [16, 250]) {
    p.box(x, 37, 54, 25, '#672731', '#e78f63', ink);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++) {
        const left = x + 2 + 10 * i;
        const top = 39 + 7 * j;
        p.rect(left, top, 9, 6, ink);
        p.rect(left + 1, top + 1 + i % 2, 7, 4, (i + j) % 2 ? '#ded4b7' : '#ca8951');
        p.rect(left + 2, top + 3, 5, 1, '#a34b43');
      }
    }
  }
  for (let i = 0; i < 6; i++) parcel(p, 120 + 14 * i, 51);
}

function workstations(p: Pix, site: Site): void {
  const { brand, trim } = sites[site];
  p.rect(58, 98, 57, 9, ink, 0.36);
  p.box(58, 91, 56, 13, brand, cream, ink);
  p.rect(59, 92, 54, 3, '#d1ad87');
  p.rect(61, 86, 9, 7, ink);
  p.rect(62, 87, 7, 4, '#65949c');
  p.text(77, 97, 'LOBBY', cream);
  prop(p, 'plant', 102, 73);

  p.rect(191, 75, 58, 34, brand, 0.34);
  p.rect(195, 84, 51, 11, ink, 0.47);
  p.box(195, 72, 50, 20, brand, trim, ink);
  p.box(196, 78, 48, 6, '#cb9866', '#fedd9e', ink);
  for (const x of [206, 220]) {
    p.rect(x, 69, 13, 10, ink);
    p.rect(x + 1, 70, 11, 7, '#1e4960');
    for (let i = 0; i < 3; i++) p.rect(x + 2 + i, 71 + i * 2, 8 - i * 2, 1, i === 1 ? '#ffbb67' : '#7ceada');
  }
  p.rect(213, 80, 12, 2, ink);
  p.rect(228, 80, 2, 2, cream);
  p.text(209, 85, 'DESK 7', cream);
  if (site === 'sector' || site === 'bharat') parcel(p, 192, 71);
  else prop(p, 'water-cooler', 196, 63);
}

function entrance(p: Pix, site: Site): void {
  const { brand, trim, name } = sites[site];
  p.box(142, 130, 36, 19, brand, trim, ink);
  for (const y of [135, 140]) {
    p.line(154, y + 3, 160, y, trim);
    p.line(166, y + 3, 160, y, trim);
  }
  for (const x of [0, 176]) {
    p.box(x, 148, 144, 12, brand, trim, ink);
    for (let i = 2; i < 139; i += 14) {
      p.rect(x + i, 150, 13, 8, '#5393a4');
      p.line(x + i + 2, 156, x + i + 6, 151, '#c6eee9');
      p.rect(x + i, 156, 13, 2, ink, 0.36);
    }
  }
  p.box(184, 146, 88, 14, brand, trim, ink);
  p.text(228 - name.length * 2, 151, name, cream);
  for (const x of [113, 276]) prop(p, 'planter', x, 151);
  for (let y = 149; y < 162; y += 4) p.box(144, y, 32, 4, '#b0a493', '#ede4cd', '#74685d');
}

function forecourt(p: Pix): void {
  p.rect(0, 160, 320, 64, '#6e676a');
  for (let y = 160; y < 224; y += 8) {
    for (let x = 108; x < 320; x += 12) {
      p.rect(x, y, Math.min(11, 320 - x), 7, '#aa9582');
      p.rect(x, y, Math.min(11, 320 - x), 1, '#cdba98');
    }
  }
  p.rect(10, 162, 98, 60, '#415461');
  for (const x of [10, 42, 74, 106]) p.rect(x, 173, 2, 49, '#eed5a1');
  for (const y of [173, 197]) p.rect(10, y, 98, 2, '#eed5a1');
  for (const x of [26, 58, 90]) {
    for (const y of [185, 209]) {
      p.oval(x, y, 7, 7, '#26669a');
      p.text(x - 1, y - 2, 'P', cream);
    }
  }
  p.box(10, 161, 98, 12, '#1d466d', '#83c8ec', ink);
  p.text(30, 165, 'SCOOTER PARKING', cream);
  p.specks(0, 160, 320, 64, [ink, cream], 1500, 92, 0.22);
  p.box(128, 190, 64, 13, '#873d32', '#ffdf86', '#642e32');
  p.text(140, 194, 'NO PARKING', cream);
  for (let x = 112; x < 320; x += 8) p.rect(x, 220, 8, 4, x % 16 ? '#ffce55' : ink);
}

/** Each site is baked once. Keep the approach to the lobby and desk clear. */
export function paintOffice(p: Pix, id: Site): void {
  shell(p, id);
  const backWall = { chai, metro, sector, bharat };
  backWall[id](p);
  workstations(p, id);
  forecourt(p);
  entrance(p, id);
}

export function paintLaptop(p: Pix): void {
  p.oval(19, 28, 17, 2, ink, 0.38);
  for (const x of [3, 32]) p.box(x, 17, 3, 11, '#754431', '#bc8652', ink);
  p.box(3, 18, 32, 6, '#753e2b', '#af7549', ink);
  p.box(1, 12, 36, 8, '#bf8051', '#ffda94', '#482838');
  p.rect(9, 4, 18, 11, ink);
  p.rect(10, 5, 16, 9, '#18546a');
  p.rect(11, 6, 3, 7, '#438598');
  for (let i = 0; i < 3; i++) p.rect(15 + i, 7 + i * 2, 8 - i * 2, 1, i === 1 ? '#ffca6f' : '#b0ffee');
  p.box(8, 15, 20, 4, '#b4c1bd', '#f8edcf', ink);
  p.rect(11, 16, 14, 1, '#474356');
  p.rect(17, 17, 3, 1, '#859b9e');
  for (const [i, color] of ['#6f3435', '#276968', '#ce8438'].entries()) {
    p.box(28 + i % 2, 14 - i * 2, 8, 3, cream, color, color);
  }
  p.box(3, 10, 4, 5, '#ffdd89', '#59271c', '#ad512d');
  p.rect(2, 11, 1, 2, cream);
  p.line(5, 9, 4, 6, cream, 0.6);
}
