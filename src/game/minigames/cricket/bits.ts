import type Phaser from 'phaser';
import { project, type Vec } from './field.ts';

/** Small things that fly about for a second. Sizes are metres. */
export const BITS = {
  dust: { colors: [0xe6d2a8, 0xd8c094, 0xc9ad7c], size: 0.11, life: 0.55, fall: 0.6, drag: 4, up: 1 },
  chalk: { colors: [0xfbf6e6, 0xffffff], size: 0.07, life: 0.5, fall: 1.5, drag: 3, up: 1.2 },
  grass: { colors: [0x8b9854, 0x6f7f3f, 0xa9ac68], size: 0.07, life: 0.6, fall: 6, drag: 1, up: 2 },
  glass: { colors: [0xe8f4f8, 0x9fc0ca, 0xffffff], size: 0.16, life: 1.3, fall: 7, drag: 0.4, up: 2 },
  leaf: { colors: [0x467f42, 0x6fa552, 0xa3c76a, 0xc4703a], size: 0.13, life: 1.9, fall: 1.1, drag: 2, up: 0.4 },
  spark: { colors: [0xfff3b0, 0xffd24a, 0xff9a4a], size: 0.09, life: 0.35, fall: 2, drag: 2, up: 1 },
  splash: { colors: [0x5f7a70, 0x8fa89c, 0x374a45], size: 0.12, life: 0.7, fall: 9, drag: 0.5, up: 4 },
  confetti: { colors: [0xe0452f, 0xf0c04a, 0x3f8f5a, 0x3f6fb0, 0xe0608a], size: 0.12, life: 2.6, fall: 1.4, drag: 1.6, up: 5 },
  smoke: { colors: [0xb9b2a6, 0xcfc8ba, 0x9a9388], size: 0.2, life: 1.2, fall: -0.6, drag: 2, up: 0.6 },
} as const;

export type BitId = keyof typeof BITS;
interface Bit { kind: BitId; p: Vec; v: Vec; left: number; color: number }
const MOST = 220;

/** Dust, glass, leaves and paper, all drawn with one brush. */
export class Bits {
  private readonly brush: Phaser.GameObjects.Graphics;
  private readonly bits: Bit[] = [];

  constructor(scene: Phaser.Scene) {
    this.brush = scene.add.graphics().setDepth(1100);
  }

  burst(kind: BitId, at: Vec, count: number, speed: number, push: Partial<Vec> = {}): void {
    const { colors, life, up } = BITS[kind];
    const any = (): number => (Math.random() - 0.5) * 2;
    for (let i = 0; i < count && this.bits.length < MOST; i++) {
      const v = { x: any() * speed + (push.x ?? 0), y: Math.random() * up * speed * 0.6 + (push.y ?? 0), z: any() * speed + (push.z ?? 0) };
      this.bits.push({ kind, p: { ...at }, v, left: life * (0.6 + Math.random() * 0.6), color: colors[Math.floor(Math.random() * colors.length)] });
    }
  }

  update(dt: number): void {
    this.brush.clear();
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const bit = this.bits[i];
      bit.left -= dt;
      if (bit.left <= 0) this.bits.splice(i, 1);
      else this.move(bit, dt);
    }
  }

  private move({ kind, p, v, left, color }: Bit, dt: number): void {
    const { fall, drag, size, life } = BITS[kind];
    const keep = Math.exp(-drag * dt);
    v.x *= keep;
    v.z *= keep;
    v.y = v.y * keep - fall * dt;
    p.x += v.x * dt;
    p.y = Math.max(0.02, p.y + v.y * dt);
    p.z += v.z * dt;
    const at = project(p);
    const pixels = Math.max(1, Math.round(size * at.scale));
    this.brush.fillStyle(color, Math.min(1, left / life * 1.6)).fillRect(Math.round(at.x - pixels / 2), Math.round(at.y - pixels), pixels, pixels);
  }
}
