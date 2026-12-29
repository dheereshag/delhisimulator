import { WORLD_WIDTH } from '../config.ts';

type Brush = CanvasRenderingContext2D;

// Keep the scenery identical between save loads without consuming gameplay rolls.
function scatter(seed: number): (limit: number) => number {
  return (limit) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * limit);
  };
}

function asphalt(c: Brush): void {
  const pick = scatter(285);
  const tone = c.createLinearGradient(0, 336, 0, 416);
  for (const [i, color] of ['#353448', '#545465', '#484858', '#595968', '#393849'].entries()) {
    tone.addColorStop(i / 4, color);
  }
  c.fillStyle = tone;
  c.fillRect(0, 336, WORLD_WIDTH, 80);
  for (let i = 0; i < 14500; i++) {
    c.fillStyle = ['#e8cbc321', '#100d2325', '#f1d99c17'][pick(3)];
    c.fillRect(pick(WORLD_WIDTH), 336 + pick(80), i % 25 ? 1 : 3 + pick(15), 1);
  }
  for (let x = 0; x < WORLD_WIDTH; x += 32) {
    c.fillStyle = '#f2dfae';
    c.fillRect(x, 375, 17, 2);
    c.fillStyle = '#52475688';
    for (let i = 0; i < 6; i++) c.fillRect(x + pick(17), 375 + pick(2), 1, 1);
    c.fillStyle = '#ffd068';
    c.fillRect(x + 23, 375, 2, 1);
  }
  for (let x = 0; x < WORLD_WIDTH; x += 79 + pick(85)) {
    let dx = x;
    for (let y = 0; y < 14 + pick(12); y++) {
      c.fillStyle = '#24203377';
      dx += pick(4) - 1;
      c.fillRect(dx, x % 2 ? 336 + y : 415 - y, 2, 1);
    }
  }
}

function verge(c: Brush): void {
  const pick = scatter(447);
  for (let x = 0; x < WORLD_WIDTH; x += 8) {
    c.fillStyle = x % 16 ? '#504453' : '#e1cbab';
    c.fillRect(x, 416, 8, 3);
    c.fillStyle = '#f9e8b5';
    c.fillRect(x, 419, 8, 1);
    c.fillStyle = '#30203625';
    c.fillRect(x, 420, 8, pick(4));
  }
  for (let i = 0; i < 2200; i++) {
    const x = pick(WORLD_WIDTH);
    const y = 449 + pick(31);
    c.fillStyle = ['#4c582c', '#40502b', '#819649', '#c1b452'][pick(4)];
    c.fillRect(x, y, 3, 1);
    c.fillRect(x + 1, y - 1, 1, 1);
    if (i % 21 === 0) {
      c.fillStyle = i % 2 ? '#e78c37' : '#f4cc4f';
      c.fillRect(x, y - 2, 2, 2);
    }
  }
}

function forecourt(c: Brush): void {
  const light = c.createLinearGradient(0, 246, 0, 304);
  light.addColorStop(0, '#1b15388c');
  light.addColorStop(1, '#53445411');
  c.fillStyle = light;
  c.fillRect(980, 246, 168, 58);
  for (const x of [1040, 1088]) {
    c.fillStyle = '#735855';
    c.fillRect(x - 13, 274, 26, 10);
    c.fillStyle = '#e3c999';
    c.fillRect(x - 13, 273, 26, 8);
    c.fillStyle = '#674e46';
    for (let i = -12; i < 12; i += 6) c.fillRect(x + i, 281, 3, 2);
    c.fillStyle = '#efc66b';
    for (const side of [-16, 16]) c.fillRect(x + side, 267, 1, 30);
  }
}

export function paintStreet(c: Brush): void {
  asphalt(c);
  verge(c);
  forecourt(c);
}
