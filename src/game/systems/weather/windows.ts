import Phaser from 'phaser';
import { campuses } from '../../district.ts';
import type { StageId } from '../../places.ts';
import type { World } from '../world.ts';
import { mixColor } from '../../light.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock, inside, lift, type Area } from './flock.ts';
import type { Lens } from './lens.ts';

const DROPS = 44;
/** Just in front of the glass and behind the bars and curtains. */
const IN_FRONT = 0.0004;
const GLASS = ['window-view', 'office-window'];
/** Where the two windows of an office are painted into its picture. */
const CAMPUS_GLASS = [22, 257] as const;

interface Pane extends Area { depth: number }
interface Drop { x: number; y: number; ground: number; pane: Pane | null }

function panesIn(scene: Phaser.Scene): Pane[] {
  const props = scene.children.list
    .filter((child): child is Phaser.GameObjects.Image => child instanceof Phaser.GameObjects.Image && GLASS.includes(child.texture.key))
    .map(({ x, y, width, height, depth }) => ({ x: x - width / 2 + 1, y: y - height + 1, w: width - 2, h: height - 3, depth: depth + IN_FRONT }));
  const painted = campuses.flatMap(({ x, y }) => CAMPUS_GLASS.map(dx => ({ x: x + dx + 1, y: y + 19, w: 38, h: 21, depth: 1.01 })));
  return [...props, ...painted];
}

/** From indoors, the weather is something that happens in a window. A stage gets it for free by hanging up one of the GLASS props. */
export class Windows implements Part {
  private readonly scene: Phaser.Scene;
  private readonly lens: Lens;
  private readonly rain: Flock;
  private readonly mist: Phaser.GameObjects.Graphics;
  private readonly drops: Drop[] = Array.from({ length: DROPS }, () => ({ x: 0, y: 1, ground: 0, pane: null }));
  private panes: Pane[] = [];
  /** The stage the windows were last counted on. */
  private seen: StageId | null | undefined;

  constructor({ scene }: World, lens: Lens) {
    this.scene = scene;
    this.lens = lens;
    this.rain = new Flock(scene, DROPS, 0);
    this.mist = scene.add.graphics();
  }

  update(dt: number, climate: Climate): void {
    const { place, stage, sky, view } = climate;
    if (this.seen !== stage) {
      this.seen = stage;
      this.panes = panesIn(this.scene);
    }
    const near = place === 'roof' ? this.panes.filter(({ x, y }) => inside(view, x, y, 40)) : [];
    this.rain.setVisible(near.length > 0);
    this.mist.setVisible(near.length > 0);
    if (!near.length) return;
    this.rain.setDepth(near[0].depth + IN_FRONT / 2);
    lift(this.mist, near[0].depth);
    this.mist.clear();
    for (const pane of near) this.cloud(pane, climate);
    const slant = sky.wind > 25 ? 5 : sky.wind < -25 ? 3 : 4;
    this.drops.forEach((drop, i) => {
      drop.y += 190 * dt;
      if (drop.y >= drop.ground) this.restart(drop, near, sky.rain);
      if (drop.pane) this.rain.show(i, `drop0/${slant}`, drop.x, drop.y, 0.85);
      else this.rain.hide(i);
    });
  }

  private cloud({ x, y, w, h }: Pane, { sky, light }: Climate): void {
    const { flash } = this.lens;
    const [color, thick] = sky.dust > sky.fog ? [0xc98f4e, sky.dust * 0.75] : sky.fog > 0.05 ? [0xd3dade, sky.fog * 0.85] : [0xc2a57a, sky.smog * 0.45];
    const glass = mixColor(mixColor(0x1b2038, color, 0.15 + 0.85 * light.day), 0xffffff, flash);
    this.mist.fillStyle(glass, Math.max(thick, flash)).fillRect(x, y, w, h);
  }

  private restart(drop: Drop, near: Pane[], rain: number): void {
    const pane = Math.random() < rain * 1.2 ? near[Math.floor(Math.random() * near.length)] : null;
    if (!pane) return void Object.assign(drop, { pane, y: 0, ground: between(4, 24) });
    Object.assign(drop, { pane, x: between(pane.x + 3, pane.x + pane.w - 3), y: pane.y + 4, ground: pane.y + pane.h - 1 });
  }
}
