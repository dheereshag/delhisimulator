import type Phaser from 'phaser';
import type { Kit } from '../../art/cricket/figure.ts';
import type { Act } from '../../art/cricket/poses.ts';
import { Actor, depthOf, type Wardrobe } from './cast.ts';
import type { Vec } from './field.ts';

interface Watcher { actor: Actor; idle: Act; at: Vec; phase: number }

const MRS_KHANNA: Kit = { shirt: '#b03a5a', pants: '#8a2f4a', skin: '#b97f56', hair: '#4a4346', longHair: true, wear: 'kurta', trim: '#e8c34a', wide: 1.1 };
const UPSTAIRS: Kit = { shirt: '#3f8f7a', pants: '#2f6a5a', skin: '#a8734c', hair: '#8d8a88', longHair: true, wear: 'kurta', glasses: true };

/** Where the usual people watch from: what they wear, what they do and where. */
const REGULARS: readonly (readonly [Kit, Act, x: number, y: number, z: number])[] = [
  [UPSTAIRS, 'stand', 10.8, 4.3, 29.9],
  [{ shirt: '#e8c34a', pants: '#3a4a6a', wear: 'shorts', tall: 0.75 }, 'stand', -4.6, 1.9, 30],
  [{ shirt: '#4a8f5a', pants: '#5a4a3a', wear: 'shorts', tall: 0.7, skin: '#a8734c' }, 'ready', -3.4, 1.9, 30],
  [{ shirt: '#d0707a', pants: '#4a3a5a', tall: 0.78, longHair: true, skin: '#c99468' }, 'clap', 7.6, 1.9, 30],
  [{ shirt: '#e8e2d4', pants: '#8c8478', vest: '#5a6a8a', wide: 1.15, moustache: true, hair: '#b9b5ae' }, 'stand', 17, 0, 24],
  [{ shirt: '#c9b48a', pants: '#6d5a4a', turban: '#7a3b8f', beard: '#d8d4cc' }, 'stand', -18, 0, 12],
];

const SHIRTS = ['#e0452f', '#f0c04a', '#3f8f5a', '#3f6fb0', '#e0608a', '#f1ecdc', '#7a5aa0', '#e58c2f'];
const SKINS = ['#b07a52', '#8f5f3f', '#c99468', '#a8734c'];

/** The whole neighbourhood, along the wall and on both roofs. */
function finalists(): (readonly [Kit, Act, number, number, number])[] {
  const someone = (i: number): Kit => ({
    shirt: SHIRTS[i % 8], pants: i % 2 ? '#3b4252' : '#6d5a4a', skin: SKINS[i % 4], longHair: i % 3 === 0, tall: 0.85 + (i * 7 % 5) * 0.04,
    turban: i % 11 === 5 ? SHIRTS[(i + 3) % 8] : undefined, cap: i % 7 === 2 ? '#26303f' : undefined,
  });
  const acts: Act[] = ['clap', 'stand', 'joy', 'clap', 'stand'];
  const wall = Array.from({ length: 13 }, (_, i) => [someone(i), acts[i % 5], -6.1 + i * 1.12, 1.9, 30.1] as const).filter(([, , x]) => x < 2.2 || x > 7.6);
  const roofs = Array.from({ length: 15 }, (_, i) => [someone(i + 20), acts[(i + 1) % 5], i < 9 ? -17.2 + i * 1.2 : 9.4 + (i - 9) * 1.5, i < 9 ? 10.4 : 8.4, 30.05] as const);
  return [...wall, ...roofs];
}

/** People who came to watch, and Mrs Khanna, who did not. */
export class Crowd {
  /** Where Mrs Khanna shouts from. */
  readonly window: Vec = { x: -8.9, y: 6.6, z: 29.9 };
  readonly balcony: Vec = { x: 10.8, y: 4.3, z: 29.9 };
  private readonly watchers: Watcher[];
  private readonly khanna: Actor;
  private excited = 0;
  private gloomy = false;
  private furious = 0;
  private clock = 0;

  constructor(scene: Phaser.Scene, wardrobe: Wardrobe, tint: number, cup: boolean) {
    const people = cup ? [...REGULARS.filter(([, , , y]) => y !== 1.9), ...finalists()] : REGULARS;
    this.watchers = people.map(([kit, idle, x, y, z], i) => {
      const actor = new Actor(scene, wardrobe, kit, tint).place(x, z, y);
      return { actor, idle, at: { x, y, z }, phase: i * 0.37 };
    });
    this.khanna = new Actor(scene, wardrobe, MRS_KHANNA, tint).place(this.window.x, this.window.z, this.window.y);
    this.khanna.image.setVisible(false);
  }

  cheer(seconds: number): void {
    this.excited = seconds;
    this.gloomy = false;
  }

  groan(seconds: number): void {
    this.excited = seconds;
    this.gloomy = true;
  }

  /** She was having her tea. */
  rouse(): void {
    this.furious = 6;
    this.khanna.image.setVisible(true);
  }

  update(dt: number): void {
    this.clock += dt;
    this.excited -= dt;
    this.furious -= dt;
    for (const { actor, idle, phase } of this.watchers) {
      if (this.excited > phase % 0.5) actor.loop(this.gloomy ? 'despair' : 'joy', 5 + phase % 2);
      else actor.loop(idle, idle === 'clap' ? 4 : idle === 'joy' ? 2.5 : 0.35);
      actor.update(dt);
    }
    if (this.furious <= 0) this.khanna.image.setVisible(false);
    else this.khanna.loop(this.furious % 1.4 > 0.7 ? 'appeal' : 'point', 6).update(dt);
    this.khanna.image.setDepth(depthOf(29.8));
  }
}
