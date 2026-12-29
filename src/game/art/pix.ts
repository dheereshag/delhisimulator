/** A small RGBA pixel buffer. Everything is drawn at one scale: about 14 pixels to a metre. */
export class Pix {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  private ox = 0;
  private oy = 0;
  private lastColor = '';
  private rgb = 0;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  /** Places subsequent drawing at a frame or scene origin. */
  offset(x: number, y = 0): void {
    this.oy = y;
    this.ox = x;
  }

  dot(x: number, y: number, color: string, alpha = 1): void {
    x = Math.round(x) + this.ox;
    y = Math.round(y) + this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    if (color !== this.lastColor) {
      this.rgb = parseInt(color.slice(1), 16);
      this.lastColor = color;
    }
    const r = this.rgb >> 16;
    const g = (this.rgb >> 8) & 255;
    const b = this.rgb & 255;
    const data = this.data;
    if (alpha === 1) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
      return;
    }
    const under = (data[i + 3] / 255) * (1 - alpha);
    const out = alpha + under;
    data[i] = (r * alpha + data[i] * under) / out;
    data[i + 1] = (g * alpha + data[i + 1] * under) / out;
    data[i + 2] = (b * alpha + data[i + 2] * under) / out;
    data[i + 3] = out * 255;
  }

  rect(x: number, y: number, w: number, h: number, color: string, alpha = 1): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, color, alpha);
  }

  clear(x: number, y: number, w: number, h: number): void {
    for (let j = y + this.oy; j < y + this.oy + h; j++) this.data.fill(0, (j * this.w + x + this.ox) * 4, (j * this.w + x + this.ox + w) * 4);
  }

  oval(cx: number, cy: number, rx: number, ry: number, color: string, alpha = 1): void {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++)
        if ((x / (rx + 0.3)) ** 2 + (y / (ry + 0.3)) ** 2 <= 1) this.dot(cx + x, cy + y, color, alpha);
  }

  line(x1: number, y1: number, x2: number, y2: number, color: string, alpha = 1): void {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) this.dot(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, color, alpha);
  }

  /** Box with a light top edge and a dark bottom edge. */
  box(x: number, y: number, w: number, h: number, color: string, light: string, dark: string): void {
    this.rect(x, y, w, h, color);
    this.rect(x, y, w, 1, light);
    this.rect(x, y + h - 1, w, 1, dark);
  }

  /** Repeatable random specks. */
  specks(x: number, y: number, w: number, h: number, colors: string[], count: number, seed = 1, alpha = 1): void {
    let s = seed * 7919 + 17;
    const next = (n: number): number => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n;
    for (let i = 0; i < count; i++) this.dot(x + (next(9973) % w), y + (next(9967) % h), colors[next(97) % colors.length], alpha);
  }

  /** Draws a dark edge around everything opaque inside the current frame. */
  outline(frameW = this.w, color = '#1d1719'): void {
    const solid = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < frameW && y + this.oy < this.h && this.data[((y + this.oy) * this.w + x + this.ox) * 4 + 3] > 200;
    const edge: Array<[number, number]> = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < frameW; x++)
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.dot(x, y, color);
  }

  /** Writes capitals and digits in a 3x5 font. */
  text(x: number, y: number, message: string, color: string): void {
    for (const char of message) {
      const rows = FONT[char];
      if (rows) [...rows].forEach((bits, r) => [4, 2, 1].forEach((bit, c) => +bits & bit && this.dot(x + c, y + r, color)));
      x += 4;
    }
  }
}

// Each digit is one row of a letter, as three bits.
const FONT: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227',
  J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655',
  S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
};

export interface Sprite {
  w: number;
  h: number;
  /** Frames sit side by side; w is the width of one. */
  frames?: number;
  outline?: boolean;
  draw: (p: Pix, frame: number) => void;
}

export type SpriteSet = Record<string, Sprite>;

export function render(sprite: Sprite): Pix {
  const frames = sprite.frames ?? 1;
  const pix = new Pix(sprite.w * frames, sprite.h);
  for (let f = 0; f < frames; f++) {
    pix.offset(f * sprite.w);
    sprite.draw(pix, f);
    if (sprite.outline) pix.outline(sprite.w);
  }
  return pix;
}
