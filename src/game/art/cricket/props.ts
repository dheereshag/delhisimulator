import { INK, leaves } from '../landmarks/kit.ts';
import type { Sprite } from '../pix.ts';

/** Everything on the ground that is not a person. Sizes are for where each thing stands in the picture. */

/** A neem at deep cover, eleven pixels to a metre. The second frame is a ball going through it. */
const tree: Sprite = {
  w: 74, h: 84, frames: 2, outline: true,
  draw: (p, frame) => {
    const sway = frame ? 2 : 0;
    p.rect(33, 46, 7, 36, '#6b4a34');
    p.rect(33, 46, 2, 36, '#8f6546');
    p.rect(38, 46, 2, 36, '#4b2f22');
    p.rect(31, 79, 11, 3, '#5a3d2c');
    p.line(36, 52, 22, 38, '#6b4a34');
    p.line(37, 50, 52, 36, '#5a3d2c');
    p.rect(33, 66, 7, 5, '#f3efe2');
    p.rect(33, 71, 7, 2, '#b0483a');
    const tones = ['#2f5a33', '#467f42', '#6fa552', '#a3c76a'] as const;
    leaves(p, 20 + sway, 36, 17, 13, tones, 3);
    leaves(p, 53 - sway, 33, 18, 14, tones, 8);
    leaves(p, 36 + sway, 20, 25, 18, tones, 5);
  },
};

/** Somebody's pride, 34 pixels long, parked at long off in spite of everything. Frame 1 has its lamps on. */
const car: Sprite = {
  w: 40, h: 18, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(2, 8, 36, 6, '#e8e6df');
    p.rect(2, 8, 36, 1, '#ffffff');
    p.rect(2, 13, 36, 2, '#b9b6ae');
    p.rect(10, 2, 19, 6, '#dedbd2');
    p.rect(11, 3, 8, 5, '#4b6674');
    p.rect(20, 3, 8, 5, '#4b6674');
    p.rect(12, 3, 2, 4, '#9fc0ca');
    p.rect(21, 3, 2, 4, '#9fc0ca');
    p.rect(9, 1, 20, 1, '#ffffff');
    for (const x of [9, 30]) {
      p.oval(x, 14, 3, 3, '#26242a');
      p.oval(x, 14, 1, 1, '#a9adb5');
    }
    for (const x of [2, 36]) p.rect(x, 9, 2, 2, frame ? '#ffb030' : x === 2 ? '#d2453a' : '#fff3b0');
    p.rect(19, 9, 1, 4, '#b9b6ae');
  },
};

const SHEETS = [['#e8e2d4', '#ffffff', '#b9b2a2'], ['#d2743c', '#eb9a62', '#a04f22'], ['#7fa8c9', '#a9cbe4', '#567fa3'], ['#c8506a', '#e67f94', '#93324a']] as const;

/** Monday's washing at midwicket: four sheets between two poles. Later frames are the wind, the last one a direct hit. */
const washing: Sprite = {
  w: 80, h: 27, frames: 4, outline: true,
  draw: (p, frame) => {
    for (const x of [1, 77]) p.rect(x, 2, 2, 24, '#7d5a3c');
    p.line(2, 4, 40, 6, '#e8e2d4');
    p.line(40, 6, 78, 4, '#e8e2d4');
    for (const [i, [color, light, dark]] of SHEETS.entries()) {
      const left = 5 + i * 18;
      for (let x = 0; x < 16; x++) {
        const wave = Math.sin(x * 0.7 + frame * 1.9 + i) * (frame === 3 ? 3 : 1.2);
        const long = [15, 13, 16, 12][i] + Math.round(wave);
        p.rect(left + x, 6, 1, long, wave > 0.5 ? light : wave < -0.5 ? dark : color);
      }
      p.rect(left + 1, 4, 1, 3, '#c43c33');
      p.rect(left + 14, 4, 1, 3, '#c43c33');
    }
  },
};

const WOOD = ['#e6c48a', '#f6dfb0', '#a0703f'] as const;

/** Three stumps from the carpenter behind the batter, thin enough to see the ball between them. */
const stumps: Sprite = {
  w: 15, h: 27,
  draw: (p) => {
    for (const x of [1, 6, 11]) {
      p.rect(x, 2, 3, 24, WOOD[2]);
      p.rect(x, 2, 2, 24, WOOD[0]);
      p.rect(x, 2, 1, 24, WOOD[1]);
      p.rect(x + 2, 24, 1, 2, INK);
    }
    p.rect(1, 0, 13, 2, WOOD[1]);
    p.rect(1, 1, 13, 1, WOOD[2]);
  },
};

/** One stump on its way out, in eight directions. */
const flyingStump: Sprite = {
  w: 32, h: 32, frames: 8, outline: true,
  draw: (p, frame) => {
    const angle = frame * Math.PI / 8;
    const [dx, dy] = [Math.sin(angle) * 12, -Math.cos(angle) * 12];
    for (const [ox, oy, color] of [[1, 1, WOOD[2]], [0, 0, WOOD[0]], [-1, 0, WOOD[1]]] as const) p.line(16 - dx + ox, 16 - dy + oy, 16 + dx + ox, 16 + dy + oy, color);
  },
};

/** The bowler's end: five bricks and good faith. The second frame is what is left of them. */
const bricks: Sprite = {
  w: 14, h: 15, frames: 2, outline: true,
  draw: (p, frame) => {
    if (frame) {
      for (const [x, y] of [[1, 11], [7, 12], [4, 9]]) p.box(x, y, 6, 2, '#a7533c', '#c97a5c', '#74352a');
      return;
    }
    for (let i = 0; i < 4; i++) p.box(3 + i % 2, 1 + i * 3, 7, 3, '#a7533c', '#c97a5c', '#74352a');
  },
};

/** The ball, a tennis ball under red tape, from five pixels across down to two. Two frames of seam. */
const BALLS = [9, 7, 6, 5, 4, 3, 2] as const;
const balls = Object.fromEntries(BALLS.map((size): [string, Sprite] => ['ball-' + size, {
  w: size + 2, h: size + 2, frames: 4, outline: size > 3,
  draw: (p, frame) => {
    const r = size / 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [dx, dy] = [x + 0.5 - r, y + 0.5 - r];
      if (dx * dx + dy * dy > r * r + 0.3) continue;
      const lit = -dx - dy;
      p.dot(x + 1, y + 1, lit > r * 0.8 ? '#ff9a7a' : lit < -r * 0.8 ? '#9a1f1a' : '#e2362c');
    }
    if (size < 5) return;
    const turn = frame * Math.PI / 4;
    for (let t = -r + 1; t < r - 0.5; t++) p.dot(1 + r + Math.cos(turn) * t - 0.5, 1 + r + Math.sin(turn) * t - 0.5, '#fff1d6');
  },
}]));

export const ballSize = (pixels: number): number => BALLS.find(size => pixels >= size - 0.5) ?? 2;

/** Third Man, who fields there. Frames: run, run, sitting, asleep, barking, all with or without a ball. */
const dog: Sprite = {
  w: 26, h: 18, frames: 10, outline: true,
  draw: (p, frame) => {
    const act = frame % 5;
    const [coat, light, dark] = ['#c98f4e', '#ecc58c', '#8a5a2c'];
    if (act === 3) {
      p.oval(12, 13, 8, 3, coat);
      p.oval(11, 12, 5, 1, light);
      p.rect(16, 12, 5, 4, coat);
      p.rect(16, 12, 2, 2, dark);
      return;
    }
    if (act === 2) {
      p.oval(9, 13, 5, 3, coat);
      p.rect(10, 7, 5, 9, coat);
      p.rect(13, 9, 2, 7, light);
      p.line(4, 14, 1, 11, dark);
    } else {
      const reach = act === 1 ? 3 : 0;
      for (const [x, color] of [[4 - reach, dark], [7 + reach / 3, coat], [14 - reach / 3, dark], [17 + reach, coat]] as const) p.rect(Math.max(1, x), 12, 2, act === 1 ? 3 : 5, color);
      p.rect(4, 7, 14, 6, coat);
      p.rect(5, 7, 12, 1, light);
      p.line(4, 8, 1, act === 4 ? 2 : 4, coat);
    }
    const [x, y] = act === 2 ? [11, 2] : [16, act === 4 ? 2 : 4];
    p.rect(x, y, 5, 6, coat);
    p.rect(x + 4, y + 2, 3, 3, light);
    p.dot(x + 6, y + 2, INK);
    p.dot(x + 3, y + 2, INK);
    p.rect(x - 1, y, 2, 4, dark);
    if (frame >= 5) p.oval(x + 6, y + 5, 1, 1, '#e2362c');
  },
};

/** What a new pane looks like by Tuesday. */
const brokenGlass: Sprite = {
  w: 27, h: 18,
  draw: (p) => {
    p.rect(8, 2, 12, 13, '#1d2a33');
    for (const [x, y] of [[7, 1], [19, 3], [8, 13], [18, 14], [12, 0], [20, 9], [6, 8]]) p.line(13, 8, x, y, '#e8f4f8');
    for (const [x, y] of [[9, 3], [17, 4], [10, 12], [17, 12]]) p.rect(x, y, 2, 2, '#9fc0ca');
  },
};

/** Bunting for the final. */
const bunting: Sprite = {
  w: 126, h: 16,
  draw: (p) => {
    for (let x = 0; x < 126; x++) p.dot(x, 1 + Math.sin(x / 63 * Math.PI) ** 2 * 5, '#5b4736');
    for (let x = 3; x < 122; x += 8) {
      const y = 2 + Math.round(Math.sin((x + 2) / 63 * Math.PI) ** 2 * 5);
      for (let i = 0; i < 5; i++) p.rect(x + Math.floor(i / 2), y + i, 5 - i, 1, ['#e0452f', '#f0c04a', '#3f8f5a', '#3f6fb0', '#e58c2f'][(x >> 3) % 5]);
    }
  },
};

/** A string of bulbs over the pitch for evenings. */
const bulbs: Sprite = {
  w: 200, h: 26,
  draw: (p) => {
    for (let x = 0; x < 200; x++) p.dot(x, 2 + Math.sin(x / 200 * Math.PI) * 14, '#2a2326');
    for (let x = 12; x < 196; x += 22) {
      const y = 3 + Math.round(Math.sin(x / 200 * Math.PI) * 14);
      p.rect(x, y, 3, 2, '#3a3335');
      p.rect(x, y + 2, 3, 3, '#fff0b8');
    }
  },
};

const kite = (color: string, tail: string): Sprite => ({
  w: 11, h: 17, frames: 2,
  draw: (p, frame) => {
    for (let i = 0; i < 9; i++) p.rect(5 - Math.min(i, 8 - i), i, Math.min(i, 8 - i) * 2 + 1, 1, i < 4 ? color : tail);
    p.rect(5, 0, 1, 9, '#f7efd8');
    for (let i = 0; i < 7; i++) p.dot(5 + Math.round(Math.sin(i + frame * 2)), 9 + i, tail);
  },
});

export const cricketProps = {
  tree, car, washing, stumps, 'flying-stump': flyingStump, bricks, dog, 'broken-glass': brokenGlass, bunting, bulbs, ...balls,
  'kite-red': kite('#e0452f', '#f0c04a'), 'kite-green': kite('#3f8f5a', '#fff1cf'), 'kite-pink': kite('#e0608a', '#4a6fb0'),
} satisfies Record<string, Sprite>;
