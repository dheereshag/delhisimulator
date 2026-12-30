import { mix, ramp, Solid, type Paint, type Ramp, type Ring } from '../figure/solid.ts';
import type { GuestId } from '../../minigames/rush/orders.ts';
import type { Pix, Sprite } from '../pix.ts';

const W = 58;
const H = 68;
const MIDDLE = 29;
const FEET = 67;
/** What a face can do, by frame. */
export const FACES = ['happy', 'waiting', 'worried', 'cross', 'delighted', 'blink'] as const;
export type Face = typeof FACES[number];

type HairId = 'short' | 'parted' | 'fringe' | 'long' | 'bun' | 'bald' | 'curly' | 'none';
type TopId = 'shirt' | 'tee' | 'kurta' | 'sari' | 'coat' | 'hoodie' | 'uniform' | 'shawl';
type Worn = 'glasses' | 'moustache' | 'beard' | 'headphones' | 'lanyard' | 'helmet' | 'peak' | 'cap' | 'scarf' | 'earrings' | 'dot' | 'tie' | 'strap' | 'badge' | 'watch';

interface Person {
  skin: string;
  hair: HairId;
  hairColor: string;
  top: TopId;
  color: string;
  trim: string;
  wears: readonly Worn[];
  /** Broader or narrower than most. */
  wide?: number;
}

const BLACK = '#2a2024';
const people: Record<GuestId, Person> = {
  aunty: { skin: '#b97f56', hair: 'bun', hairColor: BLACK, top: 'sari', color: '#c23b6b', trim: '#f0c04a', wears: ['dot', 'earrings'], wide: 1.06 },
  uncle: { skin: '#a87048', hair: 'bald', hairColor: '#4a3a34', top: 'shirt', color: '#e6d9b8', trim: '#b98a4a', wears: ['moustache'], wide: 1.14 },
  colonel: { skin: '#c08a62', hair: 'parted', hairColor: '#c9c4bd', top: 'coat', color: '#4a5a46', trim: '#c43c33', wears: ['moustache', 'tie'], wide: 1.04 },
  student: { skin: '#a87048', hair: 'fringe', hairColor: BLACK, top: 'tee', color: '#f0a63a', trim: '#7a4b8f', wears: ['strap'], wide: 0.92 },
  coder: { skin: '#cb9a72', hair: 'curly', hairColor: '#2f2428', top: 'hoodie', color: '#5a6fa8', trim: '#dfe6f2', wears: ['glasses', 'headphones', 'lanyard'] },
  manager: { skin: '#dcb491', hair: 'long', hairColor: '#3f281f', top: 'coat', color: '#2f4858', trim: '#f4efe4', wears: ['earrings', 'lanyard'], wide: 0.94 },
  grandma: { skin: '#96623e', hair: 'bun', hairColor: '#dcd8d2', top: 'shawl', color: '#e9e2d2', trim: '#7a5a9a', wears: ['glasses', 'dot'], wide: 0.96 },
  rider: { skin: '#96623e', hair: 'none', hairColor: BLACK, top: 'tee', color: '#e2553c', trim: '#fff3d1', wears: ['helmet', 'strap', 'beard'] },
  nurse: { skin: '#7d4e33', hair: 'bun', hairColor: BLACK, top: 'uniform', color: '#dfeef2', trim: '#2f8f9a', wears: ['watch', 'badge'], wide: 0.94 },
  driver: { skin: '#7d4e33', hair: 'short', hairColor: '#5a4f4c', top: 'uniform', color: '#b8a06a', trim: '#8a744a', wears: ['scarf', 'beard'], wide: 1.05 },
  bowler: { skin: '#a87048', hair: 'long', hairColor: '#33241f', top: 'tee', color: '#f4efe4', trim: '#3f8f5a', wears: ['cap'], wide: 0.94 },
  singer: { skin: '#b97f56', hair: 'curly', hairColor: '#6a5a55', top: 'kurta', color: '#7d3f52', trim: '#f0c98a', wears: ['beard', 'scarf'] },
  police: { skin: '#a87048', hair: 'short', hairColor: BLACK, top: 'uniform', color: '#b79a62', trim: '#8a6a3a', wears: ['peak', 'moustache', 'badge'], wide: 1.12 },
};

const rings = (rows: readonly (readonly [y: number, a: number, d: number, z?: number])[], wide = 1): Ring[] =>
  rows.map(([y, a, d, z = 0]) => ({ y, a: a * wide, d: d * wide, z }));

const HEAD = [[-60, 4, 4], [-58, 8, 8], [-54, 10.6, 11], [-48, 11.4, 12], [-42, 11, 11.6], [-36, 9.4, 10.4], [-31, 6.6, 8], [-29, 4, 5.4]] as const;
const TRUNK = [[-28, 6, 5], [-26, 9, 7], [-23, 16, 9], [-19, 20.5, 10.5], [-12, 21.5, 11], [0, 20.5, 11]] as const;

/** Hair is a second skin around the head that leaves the face free. */
const HAIRLINES: Record<Exclude<HairId, 'none'>, { grown: number; to: number; open: (x: number, y: number) => boolean }> = {
  short: { grown: 1.2, to: -44, open: (x, y) => y > -52 + Math.abs(x) * 0.1 },
  parted: { grown: 1.4, to: -43, open: (x, y) => y > -53 + (x + 5) * 0.28 },
  fringe: { grown: 2, to: -42, open: (x, y) => y > -49 + Math.abs(x - 3) * 0.2 },
  curly: { grown: 3.2, to: -41, open: (x, y) => y > -50 + Math.sin(x * 1.3) },
  long: { grown: 2.2, to: -20, open: (x, y) => y > -53 + Math.abs(x) * 0.55 },
  bun: { grown: 1.4, to: -39, open: (x, y) => y > -54 + Math.abs(x) * 0.55 },
  bald: { grown: 0.7, to: -40, open: (_x, y) => y < -47 },
};

function hair(solid: Solid, { hair: style, hairColor }: Person): void {
  if (style === 'none') return;
  const { grown, to, open } = HAIRLINES[style];
  const tone = ramp(hairColor);
  const shell = [...HEAD.filter(([y]) => y <= -42), [Math.max(-38, to), 10.4, 10], [to, to > -30 ? 9 : 9.8, 7]] as const;
  const free: Paint = (x, y, z) => z > (y > -46 ? 1.5 : -1) && open(x, y) ? null : tone;
  solid.lathe(rings(shell.map(([y, a, d]) => [y - grown * 0.7, a + grown, d + grown, -1])).sort((a, b) => a.y - b.y), 0, style === 'bald' ? (x, y, z) => open(x, y) || z > 1 ? null : tone : free);
  if (style === 'bun') solid.ball({ x: 0, y: -62, z: -5 }, 6, tone, 0.8);
  if (style === 'curly') for (const [x, y] of [[-9, -57], [-4, -62], [3, -62], [9, -57], [-11, -50], [11, -50]]) solid.ball({ x, y, z: 2 }, 3.6, tone);
}

/** Cloth with something sewn on it: a collar, a border, a zip. */
function cloth({ top, color, trim }: Person): Paint {
  const [base, edge, white] = [ramp(color), ramp(trim), ramp('#f4efe4')];
  const front = (z: number): boolean => z > 3;
  const cuts: Record<TopId, (x: number, y: number, z: number) => Ramp> = {
    shirt: (x, y, z) => front(z) && (Math.abs(x) < 1 || Math.abs(Math.abs(x) - 9) < 1 && y > -14) ? edge : base,
    tee: (x, y, z) => front(z) && (y > -15 && y < -10 || y > -8 && y < -6 && Math.abs(x) < 9) ? edge : base,
    kurta: (x, y, z) => front(z) && Math.abs(x) < 3 && y < -8 ? edge : base,
    sari: (x, y, z) => { const fold = x * 0.8 + y + 18; return front(z) && Math.abs(fold) < 1.6 ? edge : fold > 0 || !front(z) ? base : ramp(mix(color, '#ffffff', 0.35)); },
    coat: (x, y, z) => front(z) && Math.abs(x) < (-y - 6) * 0.42 ? white : base,
    hoodie: (x, y, z) => front(z) && y > -20 && (Math.abs(x - 4) < 0.7 || Math.abs(x + 4) < 0.7) && y < -10 ? edge : base,
    uniform: (x, y, z) => front(z) && (Math.abs(x) < 0.8 || y > -15 && y < -13 && Math.abs(Math.abs(x) - 9) < 4) || y < -21 && Math.abs(x) > 9 ? edge : base,
    shawl: (x, y, z) => front(z) && Math.abs(x * 0.5 - y - 14) < 1.4 ? edge : base,
  };
  return cuts[top];
}

function trunk(solid: Solid, person: Person): void {
  const { skin, top, color, wide = 1 } = person;
  solid.lathe(rings([[-33, 5, 5], [-29, 5.2, 5], [-24, 6.4, 6]]), 0, ramp(skin));
  solid.lathe(rings(TRUNK, wide), 0, cloth(person));
  if (top === 'hoodie' || top === 'shawl') solid.lathe(rings([[-31, 10, 8], [-28, 12, 9, 1], [-25, 12, 9, 1]], wide), 0, ramp(mix(color, '#1f1a3a', 0.16)));
  if (top === 'shirt' || top === 'coat' || top === 'uniform') for (const side of [-1, 1]) solid.limb([{ x: side * 2, y: -24, z: 9 }, { x: side * 7, y: -27, z: 6 }], [1.5, 2], () => ramp(top === 'coat' ? '#f4efe4' : mix(color, '#ffffff', 0.35)));
}

/** Everything worn on or around the head that has a shape of its own. */
const HATS: Partial<Record<Worn, (solid: Solid, person: Person) => void>> = {
  helmet: (solid, { color, trim }) => {
    const [shell, stripe] = [ramp(color), ramp(trim)];
    solid.lathe(rings([[-65, 6, 6], [-62, 11, 11], [-56, 14, 14], [-49, 14.6, 14], [-43, 13.6, 12]]), 0, (x, y, z) => z > 2 && y > -51 ? null : Math.abs(x) < 2 ? stripe : shell);
    solid.limb([{ x: -12, y: -45, z: 3 }, { x: -7, y: -32, z: 8 }, { x: 0, y: -29, z: 9 }], [0.9, 0.9, 0.9], () => ramp('#3a2f38'));
  },
  peak: (solid) => {
    const [khaki, band] = [ramp('#b79a62'), ramp('#7a2f2a')];
    solid.lathe(rings([[-66, 9, 9], [-63, 14.6, 13], [-60, 13, 12], [-57, 12, 12], [-54, 12, 12.4]]), 0, (_x, y) => y > -58 ? band : khaki);
    solid.lathe(rings([[-54, 9, 8, 6], [-52, 11, 9, 7]]), 0, (_x, _y, z) => z > 8 ? ramp('#2a2024') : null);
    solid.ball({ x: 0, y: -60, z: 12 }, 2, ramp('#f0c04a'));
  },
  cap: (solid, { trim }) => {
    const tone = ramp(trim);
    solid.lathe(rings([[-64, 6, 6], [-61, 11, 11], [-55, 13, 13], [-52, 13, 13]]), 0, tone);
    solid.lathe(rings([[-53, 9, 8, 7], [-51, 10, 9, 8]]), 0, (_x, _y, z) => z > 8 ? ramp(mix(trim, '#1f1a3a', 0.35)) : null);
  },
  headphones: (solid) => {
    const tone = ramp('#d2453a');
    solid.limb([{ x: -13, y: -46, z: 0 }, { x: -10, y: -60, z: 0 }, { x: 0, y: -66, z: 0 }, { x: 10, y: -60, z: 0 }, { x: 13, y: -46, z: 0 }], [1.6, 1.3, 1.3, 1.3, 1.6], () => tone);
    for (const x of [-13.5, 13.5]) solid.ball({ x, y: -44, z: 2 }, 4, tone, 1.3);
  },
  scarf: (solid, { trim }) => {
    solid.lathe(rings([[-31, 7.5, 7.5], [-28, 9.5, 9], [-25, 9, 8.5]]), 0, (x, y) => (Math.floor(x + y) % 4 ? ramp(trim) : ramp('#a8443a')));
    solid.limb([{ x: 6, y: -26, z: 9 }, { x: 8, y: -8, z: 12 }], [2.6, 3], () => ramp(trim));
  },
  strap: (solid, { trim }) => solid.limb([{ x: 13, y: -23, z: 5 }, { x: 11, y: -10, z: 11 }, { x: 11, y: 0, z: 11 }], [1.7, 1.7, 1.7], () => ramp(trim)),
  tie: (solid, { trim }) => solid.limb([{ x: 0, y: -24, z: 10 }, { x: 0, y: -9, z: 12 }], [1.2, 2.2], () => ramp(trim)),
};

function build(person: Person): Solid {
  const solid = new Solid(W, H, MIDDLE, FEET);
  trunk(solid, person);
  const skin = ramp(person.skin);
  solid.lathe(rings(HEAD), 0, skin);
  for (const x of [-11.4, 11.4]) solid.ball({ x, y: -43, z: 0 }, 2.4, skin, 1.4);
  hair(solid, person);
  for (const worn of person.wears) HATS[worn]?.(solid, person);
  solid.ball({ x: 0, y: -41, z: 11.4 }, 1.9, skin, 1.2);
  return solid;
}

// --- What the face does ---

interface Look { eyes: 'open' | 'shut' | 'smile'; brows: readonly [inner: number, outer: number]; mouth: (p: Pix, dark: string) => void }

const X = MIDDLE;
const MOUTH = FEET - 34;
const LOOKS: Record<Face, Look> = {
  happy: { eyes: 'open', brows: [0, 0], mouth: (p, dark) => { p.rect(X - 3, MOUTH, 7, 1, dark); p.dot(X - 4, MOUTH - 1, dark); p.dot(X + 4, MOUTH - 1, dark); } },
  waiting: { eyes: 'open', brows: [0, 0], mouth: (p, dark) => p.rect(X - 2, MOUTH, 5, 1, dark) },
  worried: { eyes: 'open', brows: [-1, 1], mouth: (p, dark) => { p.rect(X - 2, MOUTH, 5, 1, dark); p.dot(X - 3, MOUTH + 1, dark); p.dot(X + 3, MOUTH + 1, dark); } },
  cross: { eyes: 'open', brows: [2, -1], mouth: (p, dark) => { p.rect(X - 3, MOUTH - 1, 7, 3, dark); p.rect(X - 2, MOUTH, 5, 1, '#f4e6da'); } },
  delighted: { eyes: 'smile', brows: [-1, -1], mouth: (p, dark) => { p.rect(X - 4, MOUTH - 1, 9, 1, dark); p.rect(X - 3, MOUTH, 7, 2, dark); p.rect(X - 3, MOUTH, 7, 1, '#fff6ea'); p.rect(X - 1, MOUTH + 2, 3, 1, '#c25a52'); } },
  blink: { eyes: 'shut', brows: [0, 0], mouth: (p, dark) => p.rect(X - 2, MOUTH, 5, 1, dark) },
};

function eye(p: Pix, cx: number, kind: Look['eyes'], dark: string): void {
  const y = FEET - 44;
  if (kind === 'open') {
    p.rect(cx - 1, y, 4, 3, '#fdf6ec');
    p.rect(cx, y, 2, 3, '#2a1a1c');
    p.dot(cx, y, '#ffffff');
    p.rect(cx - 1, y - 1, 4, 1, dark);
  } else if (kind === 'shut') p.rect(cx - 1, y + 1, 4, 1, dark);
  else for (const [dx, dy] of [[-1, 1], [0, 0], [1, 0], [2, 1]]) p.dot(cx + dx, y + dy, dark);
}

function brow(p: Pix, side: 1 | -1, [inner, outer]: Look['brows'], color: string): void {
  const y = FEET - 48;
  for (let i = 0; i < 5; i++) p.dot(X + side * (3 + i), Math.round(y + inner + (outer - inner) * i / 4), color);
  for (let i = 1; i < 4; i++) p.dot(X + side * (3 + i), Math.round(y - 1 + inner + (outer - inner) * i / 4), color);
}

/** Hair and small things that lie flat on the face. */
const FLAT: Partial<Record<Worn, (p: Pix, person: Person) => void>> = {
  moustache: (p, { hairColor }) => {
    p.rect(X - 4, MOUTH - 3, 9, 2, hairColor);
    p.dot(X - 5, MOUTH - 2, hairColor);
    p.dot(X + 5, MOUTH - 2, hairColor);
  },
  beard: (p, { hairColor }) => {
    p.rect(X - 6, MOUTH + 2, 13, 2, hairColor);
    p.rect(X - 4, MOUTH + 4, 9, 1, hairColor);
    for (const x of [X - 8, X + 7]) p.rect(x, MOUTH - 4, 2, 6, hairColor);
    p.rect(X - 4, MOUTH - 2, 9, 1, hairColor);
  },
  glasses: (p) => {
    for (const x of [X - 8, X + 2]) {
      for (let i = 0; i < 7; i++) for (const y of [FEET - 46, FEET - 40]) p.dot(x + i, y, '#241a20');
      for (let i = 1; i < 6; i++) for (const dx of [0, 6]) p.dot(x + dx, FEET - 46 + i, '#241a20');
      p.rect(x + 1, FEET - 45, 2, 1, '#ffffff', 0.55);
    }
    p.rect(X - 1, FEET - 44, 3, 1, '#241a20');
  },
  earrings: (p, { trim }) => { for (const x of [X - 12, X + 12]) p.rect(x, FEET - 40, 1, 3, trim); },
  dot: p => p.rect(X, FEET - 50, 1, 2, '#c4243a'),
  lanyard: (p) => {
    p.line(X - 6, FEET - 25, X - 1, FEET - 10, '#e2701f');
    p.line(X + 6, FEET - 25, X + 1, FEET - 10, '#e2701f');
    p.rect(X - 3, FEET - 10, 7, 8, '#f4efe4');
    p.rect(X - 2, FEET - 9, 2, 3, '#8d959c');
    p.rect(X - 2, FEET - 5, 5, 1, '#8d959c');
  },
  badge: (p) => {
    p.rect(X + 7, FEET - 17, 5, 2, '#f0c04a');
    p.rect(X - 11, FEET - 17, 4, 1, '#c43c33');
  },
  watch: (p) => {
    p.rect(X - 10, FEET - 19, 1, 3, '#8d959c');
    p.oval(X - 10, FEET - 14, 2, 2, '#f0c04a');
    p.dot(X - 10, FEET - 14, '#ffffff');
  },
};

function features(p: Pix, person: Person, face: Face): void {
  const { eyes, brows, mouth } = LOOKS[face];
  const dark = mix(person.skin, '#1d1012', 0.72);
  const hairy = person.hairColor === '#dcd8d2' || person.hairColor === '#c9c4bd' ? person.hairColor : mix(person.hairColor, '#1d1012', 0.3);
  for (const worn of ['beard', 'moustache'] as const) if (person.wears.includes(worn)) FLAT[worn]!(p, person);
  eye(p, X - 6, eyes, dark);
  eye(p, X + 5, eyes, dark);
  brow(p, -1, brows, hairy);
  brow(p, 1, brows, hairy);
  mouth(p, dark);
  if (face === 'happy' || face === 'delighted') for (const x of [X - 9, X + 7]) p.rect(x, FEET - 38, 3, 2, '#e0705a', 0.3);
  if (face === 'cross') p.rect(X - 9, FEET - 46, 19, 12, '#d2352a', 0.12);
  if (face === 'worried') p.rect(X + 10, FEET - 51, 1, 3, '#bfe6f2');
  for (const worn of person.wears) if (worn !== 'beard' && worn !== 'moustache') FLAT[worn]?.(p, person);
}

function bust(person: Person): Sprite {
  let solid: Solid | null = null;
  return {
    w: W, h: H, frames: FACES.length,
    draw: (p, frame) => {
      solid ??= build(person);
      solid.onto(p, 0, 0);
      features(p, person, FACES[frame]);
    },
  };
}

/** Everybody who may stand at the counter, from the waist up. */
export const guests = Object.fromEntries(Object.entries(people).map(([id, person]) => [id, bust(person)])) as Record<GuestId, Sprite>;
