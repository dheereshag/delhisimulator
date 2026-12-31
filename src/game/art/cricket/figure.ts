import { INK } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';
import type { Pose, Spot, View } from './poses.ts';

/** How somebody is dressed for the match. */
export interface Kit {
  shirt: string;
  pants: string;
  skin?: string;
  hair?: string;
  /** Heights and widths are shares of a grown man's. */
  tall?: number;
  wide?: number;
  wear?: 'trousers' | 'shorts' | 'kurta';
  /** Collar, cuffs and epaulettes. */
  trim?: string;
  vest?: string;
  cap?: string;
  helmet?: string;
  turban?: string;
  /** A knitted cap that comes down over the ears. */
  monkeyCap?: string;
  beard?: string;
  moustache?: boolean;
  glasses?: boolean;
  longHair?: boolean;
  number?: string;
}

export function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const part = (shift: number): string => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount)).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

type Tones = readonly [dark: string, base: string, light: string];
const tones = (color: string): Tones => [shade(color, -34), color, shade(color, 24)];

/** Draws one person at one size. Distances in poses become pixels here. */
class Body {
  private readonly p: Pix;
  private readonly kit: Required<Pick<Kit, 'skin' | 'hair' | 'wide'>> & Kit;
  private readonly pose: Pose;
  private readonly x: number;
  private readonly y: number;
  /** Pixels for the height of a grown man, and for this person. */
  private readonly big: number;
  private readonly h: number;
  private readonly far: number;

  constructor(p: Pix, x: number, y: number, h: number, kit: Kit, pose: Pose) {
    this.p = p;
    this.kit = { skin: '#b07a52', hair: '#211b1a', wide: 1, ...kit };
    this.pose = pose;
    this.x = x;
    this.y = y;
    this.big = h;
    this.h = h * (kit.tall ?? 1);
    this.far = h > 30 ? -14 : -10;
  }

  private at([x, y]: Spot): [number, number] {
    return [this.x + x * this.h, this.y - y * this.h];
  }

  /** A limb with round ends, lit from the top left. */
  private limb([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], ra: number, rb: number, color: string): void {
    const [dark, base, light] = tones(color);
    const reach = Math.max(ra, rb) + 1;
    const [dx, dy] = [bx - ax, by - ay];
    const length = dx * dx + dy * dy || 1;
    const fine = Math.min(ra, rb) >= 1.6;
    for (let y = Math.floor(Math.min(ay, by) - reach); y <= Math.max(ay, by) + reach; y++) {
      for (let x = Math.floor(Math.min(ax, bx) - reach); x <= Math.max(ax, bx) + reach; x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length));
        const [ox, oy] = [x - ax - dx * t, y - ay - dy * t];
        const r = ra + (rb - ra) * t;
        if (ox * ox + oy * oy > r * r) continue;
        const lit = (ox * -0.75 + oy * -0.65) / r;
        this.p.dot(x, y, lit < -0.42 ? dark : fine && lit > 0.5 ? light : base);
      }
    }
  }

  /** Two bones between a joint and a hand or a foot. Returns the elbow or knee and where the end really gets to. */
  private bend(from: Spot, to: Spot, bone: number, way: number): readonly [Spot, Spot] {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.hypot(dx, dy) || 0.001;
    const span = Math.min(length, bone * 1.98);
    const [ux, uy] = [dx / length, dy / length];
    const out = Math.sqrt(Math.max(0, bone * bone - span * span / 4)) * way;
    return [
      [from[0] + ux * span / 2 - uy * out, from[1] + uy * span / 2 + ux * out],
      [from[0] + ux * span, from[1] + uy * span],
    ];
  }

  private get shoulders(): readonly [Spot, Spot] {
    const { neck, view } = this.pose;
    const half = view === 'side' ? 0.02 : 0.135 * this.kit.wide;
    return [[neck[0] - half * (view === 'side' ? -1 : 1), neck[1] - 0.05], [neck[0] + half * (view === 'side' ? -1 : 1), neck[1] - 0.05]];
  }

  private leg(i: 0 | 1): void {
    const { hip, feet, knees = [0, 0], view } = this.pose;
    const { pants, wear = 'trousers', skin } = this.kit;
    const side = view === 'side' ? (i ? -0.015 : 0.025) : i ? 0.07 : -0.07;
    const [knee, foot] = this.bend([hip[0] + side, hip[1]], feet[i], 0.2, knees[i]);
    const behind = i === 0 && view === 'side' ? this.far : 0;
    const color = shade(pants, behind);
    const r = 0.066 * this.h * (0.8 + 0.2 * this.kit.wide);
    const [a, b, c] = [this.at([hip[0] + side, hip[1]]), this.at(knee), this.at(foot)];
    this.limb(b, c, r * 0.82, r * 0.62, wear === 'shorts' ? shade(skin, behind) : color);
    this.limb(a, b, r * (wear === 'kurta' ? 0.95 : 1.08), r * (wear === 'shorts' ? 1 : 0.86), color);
    this.shoe(c, r, view);
  }

  private shoe([x, y]: readonly [number, number], r: number, view: View): void {
    const w = Math.max(2, Math.round(r * (view === 'side' ? 2.4 : 1.8)));
    const h = Math.max(1, Math.round(r * 0.85));
    const left = Math.round(x - (view === 'side' ? w * 0.36 : w / 2));
    const top = Math.round(y - h + 1);
    this.p.rect(left, top, w, h, '#2a2020');
    if (h > 1) this.p.rect(left, top + h - 1, w, 1, '#e8e2d4');
  }

  private arm(i: 0 | 1): void {
    const { hands, elbows = [0, 0], view } = this.pose;
    const { shirt, vest, skin } = this.kit;
    const from = this.shoulders[i];
    const [elbow, hand] = this.bend(from, hands[i], 0.175, elbows[i]);
    const behind = i === 0 && view === 'side' ? this.far : 0;
    const r = Math.max(0.95, 0.05 * this.h);
    const cloth = shade(shirt, behind + (vest ? 0 : -6));
    const [a, b, c] = [this.at(from), this.at(elbow), this.at(hand)];
    this.limb(b, c, r * 0.86, r * 0.78, shade(skin, behind));
    this.limb(a, b, r * 1.22, r * 1.05, cloth);
    if (this.h > 30) this.p.oval(Math.round(c[0]), Math.round(c[1]), Math.round(r * 0.85), Math.round(r * 0.8), shade(skin, behind + 8));
  }

  /** Chest and belly: a block that leans with the back. */
  private torso(): void {
    const { hip, neck, view } = this.pose;
    const { shirt, vest, wide, wear } = this.kit;
    const tail = wear === 'kurta' ? 0.13 : 0.03;
    const [nx, ny] = this.at(neck);
    const [hx, hy] = this.at([hip[0] - (neck[0] - hip[0]) * tail, hip[1] - tail]);
    const length = Math.hypot(hx - nx, hy - ny);
    const [ux, uy] = [(hx - nx) / length, (hy - ny) / length];
    const top = (view === 'side' ? 0.115 : 0.165) * this.h * wide;
    const low = (view === 'side' ? 0.115 : 0.135) * this.h * (wide * 1.35 - 0.35) * (wear === 'kurta' ? 1.12 : 1);
    const [dark, base, light] = tones(vest ?? shirt);
    const reach = Math.ceil(Math.max(top, low, length)) + 2;
    for (let y = Math.floor(ny - reach); y <= ny + reach; y++) {
      for (let x = Math.floor(nx - reach); x <= nx + reach; x++) {
        const along = (x - nx) * ux + (y - ny) * uy;
        const across = (y - ny) * ux - (x - nx) * uy;
        const t = along / length;
        if (t < 0 || t > 1) continue;
        const half = (top + (low - top) * t) * Math.min(1, 0.72 + t * 2.4);
        if (Math.abs(across) > half) continue;
        const lit = (x - nx - (hx - nx) * t) / half;
        this.p.dot(x, y, lit > 0.5 ? dark : lit < -0.55 || t < 0.07 ? light : base);
      }
    }
  }

  private details(): void {
    const { neck, hip, view } = this.pose;
    const { trim, number, pants, wear, vest, shirt } = this.kit;
    const [nx, ny] = this.at(neck).map(Math.round);
    const [hx, hy] = this.at(hip).map(Math.round);
    const half = Math.max(1, Math.round(0.05 * this.h));
    if (view === 'front') this.p.rect(nx - half, ny, half * 2, Math.max(1, Math.round(half * 0.7)), trim ?? shade(this.kit.skin, -24));
    else if (trim) this.p.rect(nx - half * 2, ny, half * 4, 1, trim);
    if (vest && view === 'front') for (let i = 0; i < half * 2; i++) this.p.rect(nx - half + Math.floor(i / 2), ny + i, Math.max(1, half * 2 - i), 1, shirt);
    if (wear !== 'kurta' && this.h > 26 && view !== 'side') this.p.rect(hx - Math.round(0.12 * this.h), hy + 1, Math.round(0.24 * this.h), Math.max(1, Math.round(0.02 * this.h)), shade(pants, -30));
    if (number && view === 'back' && this.h > 19) this.digits(number, nx, ny + Math.round(0.1 * this.h));
  }

  private digits(text: string, cx: number, y: number): void {
    const size = Math.max(1, Math.round(this.h / 34));
    const small = new Pix(text.length * 4, 5);
    small.text(0, 0, text, '#ffffff');
    const left = cx - Math.floor((text.length * 4 - 1) * size / 2);
    for (let i = 0; i < small.w * small.h; i++) {
      if (small.data[i * 4 + 3]) this.p.rect(left + i % small.w * size, y + Math.floor(i / small.w) * size, size, size, this.kit.trim ?? '#f7f3e6');
    }
  }

  // --- The head keeps the proportions of the people in the street: large, and full of character. ---

  private head(): void {
    const { neck, nod = [0, 0], view, gaze = view } = this.pose;
    const child = (this.kit.tall ?? 1) < 0.85;
    const size = Math.max(4, this.big * (child ? 0.255 : 0.27) * (this.big > 40 ? 0.9 : 1));
    const w = Math.max(4, Math.round(size));
    const h = Math.max(4, Math.round(size * 1.06));
    const [cx, base] = this.at([neck[0] + nod[0], neck[1] + nod[1]]);
    const x = Math.round(cx - w / 2);
    const y = Math.round(base - h + size * 0.08);
    this.neckline(cx, base);
    this.skull(x, y, w, h, gaze);
    this.hairdo(x, y, w, h, gaze);
    if (gaze !== 'back') this.face(x, y, w, h, gaze);
    this.hat(x, y, w, h, gaze);
  }

  private neckline(cx: number, base: number): void {
    const w = Math.max(2, Math.round(this.h * 0.1));
    this.p.rect(Math.round(cx - w / 2), Math.round(base - 1), w, Math.max(1, Math.round(this.h * 0.03)) + 1, shade(this.kit.skin, -30));
  }

  /** Filled with the corners taken off. */
  private round(x: number, y: number, w: number, h: number, color: string, cut = Math.max(1, Math.round(w * 0.16))): void {
    for (let j = 0; j < h; j++) {
      const edge = Math.min(j, h - 1 - j);
      const inset = edge < cut ? cut - edge : 0;
      this.p.rect(x + inset, y + j, w - inset * 2, 1, color);
    }
  }

  private skull(x: number, y: number, w: number, h: number, gaze: View): void {
    const { skin } = this.kit;
    this.round(x, y, w, h, skin);
    this.p.rect(x + w - 1, y + Math.round(h * 0.3), 1, Math.round(h * 0.45), shade(skin, -30));
    if (w < 8) return;
    this.p.rect(x + w - 2, y + Math.round(h * 0.3), 1, Math.round(h * 0.5), shade(skin, -18));
    if (gaze !== 'back') this.p.rect(x + 2, y + Math.round(h * 0.42), Math.round(w * 0.18), 1, shade(skin, 20));
  }

  private hairdo(x: number, y: number, w: number, h: number, gaze: View): void {
    const { hair, longHair } = this.kit;
    const top = Math.max(1, Math.round(h * 0.3));
    const drop = longHair ? h + Math.round(h * 0.25) : 0;
    if (gaze === 'back') {
      this.round(x, y, w, drop || Math.round(h * 0.74), hair);
      if (w > 7) for (const side of [x - 1, x + w]) this.p.rect(side, y + Math.round(h * 0.42), 1, Math.round(h * 0.2), this.kit.skin);
    } else {
      this.round(x, y, w, top + 1, hair);
      this.p.rect(x, y + top, w, 1, hair);
      const side = Math.max(1, Math.round(w * 0.13));
      if (gaze === 'front') for (const left of [x, x + w - side]) this.p.rect(left, y + top, side, drop || Math.round(h * 0.2), hair);
      else this.p.rect(x, y + 1, Math.round(w * 0.45), drop || Math.round(h * 0.58), hair);
    }
    this.p.rect(x + Math.round(w * 0.2), y, Math.round(w * 0.4), Math.max(1, Math.round(h * 0.07)), shade(hair, 34));
  }

  private face(x: number, y: number, w: number, h: number, gaze: View): void {
    const { beard, moustache, glasses, skin } = this.kit;
    const eye = Math.max(1, Math.round(w * 0.11));
    const level = y + Math.round(h * 0.48);
    const eyes = gaze === 'front' ? [x + Math.round(w * 0.24), x + w - eye - Math.round(w * 0.24)] : [x + w - eye - Math.max(1, Math.round(w * 0.14))];
    for (const left of eyes) this.p.rect(left, level, eye, Math.max(1, Math.round(eye * 1.4)), INK);
    if (gaze === 'side') this.p.rect(x + w, level + eye, 1, Math.max(1, eye), skin);
    const mouth = y + Math.round(h * 0.74);
    const wide = Math.round(w * (gaze === 'front' ? 0.5 : 0.4));
    const left = gaze === 'front' ? x + Math.round((w - wide) / 2) : x + w - wide;
    if (beard) this.p.rect(gaze === 'front' ? x + 1 : x + Math.round(w * 0.4), mouth - 1, gaze === 'front' ? w - 2 : Math.round(w * 0.6), y + h - mouth + 1, beard);
    if (moustache || beard) this.p.rect(left, mouth - 1, wide, Math.max(1, Math.round(h * 0.08)), beard ?? INK);
    else if (w > 8) this.p.rect(left + 1, mouth + 1, wide - 2, 1, shade(skin, -52));
    if (glasses) this.p.rect(gaze === 'front' ? x + 1 : x + Math.round(w * 0.5), level - (w > 8 ? 1 : 0), gaze === 'front' ? w - 2 : Math.round(w * 0.5), 1, INK);
  }

  private hat(x: number, y: number, w: number, h: number, gaze: View): void {
    const { cap, helmet, turban, monkeyCap } = this.kit;
    const color = helmet ?? turban ?? monkeyCap ?? cap;
    if (!color) return;
    const deep = Math.round(h * (helmet || monkeyCap ? 0.6 : turban ? 0.4 : 0.32));
    const grow = helmet || turban ? 1 : 0;
    if (monkeyCap) {
      this.round(x - 1, y - 1, w + 2, h + 2, color);
      if (gaze !== 'back') {
        const face = gaze === 'front' ? [x + 2, w - 4] : [x + Math.round(w * 0.5), Math.round(w * 0.5)];
        this.p.rect(face[0], y + Math.round(h * 0.34), face[1], Math.max(2, Math.round(h * 0.5)), this.kit.skin);
        this.face(x, y, w, h, gaze);
      }
      this.p.rect(x + Math.round(w / 2) - 1, y - 2, 2, 2, shade(color, 40));
      return;
    }
    this.round(x - grow, y - 1 - grow, w + grow * 2, deep + 1 + grow, color);
    this.p.rect(x + 1, y - grow, Math.round(w * 0.4), 1, shade(color, 44));
    this.p.rect(x + w - 1 + grow, y + 1, 1, Math.max(1, deep - 2), shade(color, -40));
    if (cap && gaze === 'side') this.p.rect(x + w - 1, y + deep - 1, Math.max(2, Math.round(w * 0.35)), 1, shade(cap, -30));
    if (cap && gaze === 'front') this.p.rect(x + 1, y + deep, w - 2, 1, shade(cap, -36));
    if (helmet && gaze !== 'back') this.p.rect(gaze === 'front' ? x + 1 : x + Math.round(w * 0.55), y + Math.round(h * 0.42), gaze === 'front' ? w - 2 : Math.round(w * 0.5), Math.max(1, Math.round(h * 0.2)), '#26303a');
    if (turban) this.p.line(x, y + deep - 2, x + w - 1, y - 1, shade(turban, -34));
  }

  private bat(): void {
    const { bat, hands } = this.pose;
    if (!bat) return;
    const [angle, seen] = bat;
    const turn = angle * Math.PI / 180;
    const [ux, uy] = [Math.sin(turn), -Math.cos(turn)];
    const [x, y] = this.at(hands[1]);
    const go = (t: number): [number, number] => [x + ux * t * this.big * seen, y + uy * t * this.big * seen];
    const r = Math.max(1, this.big * 0.04);
    this.limb(go(-0.06), go(0.1), Math.max(0.7, r * 0.5), Math.max(0.7, r * 0.5), '#3a3335');
    this.limb(go(0.12), go(0.47), r, r * 1.12, '#dfbb7c');
    if (this.big > 40) {
      const [a, b] = [go(0.16), go(0.3)];
      this.limb(a, b, 1, 1, '#c43c33');
    }
  }

  draw(): void {
    const { view, gaze = view, tucked } = this.pose;
    const facingAway = view === 'back' || tucked;
    this.leg(0);
    if (facingAway) {
      this.bat();
      this.arm(0);
      this.arm(1);
    } else if (view === 'side') this.arm(0);
    this.leg(1);
    this.torso();
    this.details();
    if (gaze === 'back' && !facingAway) this.head();
    if (!facingAway) {
      if (view === 'front') this.arm(0);
      this.bat();
      this.arm(1);
    }
    if (gaze !== 'back' || facingAway) this.head();
  }
}

/** Room around the feet for a raised bat and a full dive. */
export const ROOM = { side: 1, top: 1.5, below: 0.12 } as const;

/** One frame of somebody `height` pixels tall. The feet stand at the bottom centre, `below` up from the edge. */
export function figure(kit: Kit, pose: Pose, height: number): Sprite {
  const w = Math.round(height * ROOM.side) * 2 + 2;
  const below = Math.round(height * ROOM.below) + 1;
  const h = Math.round(height * ROOM.top) + below;
  return { w, h, outline: true, draw: (p) => new Body(p, w / 2, h - below, height, kit, pose).draw() };
}
