import type Phaser from 'phaser';
import { LANE, PAVEMENT, place } from '../../art/gali/plan.ts';
import { vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import { registerTurntable } from '../../textures.ts';
import type { World } from '../world.ts';

const HEADINGS = 32;
const OFF = 70;
/** Everybody keeps left, so the near side goes east. */
const SIDES = [{ way: 1, y: PAVEMENT + 48 }, { way: -1, y: PAVEMENT + 86 }] as const;
const KINDS = [
  { key: 'vehicle-auto-0', pace: 140 }, { key: 'vehicle-car-1', pace: 190 }, { key: 'vehicle-motorbike-0', pace: 205 }, { key: 'vehicle-rickshaw-0', pace: 92 },
  { key: 'vehicle-car-3', pace: 175 }, { key: 'vehicle-auto-1', pace: 150 }, { key: 'vehicle-bicycle-0', pace: 74 }, { key: 'vehicle-bus-1', pace: 125 },
] as const satisfies ReadonlyArray<{ key: keyof typeof vehicles; pace: number }>;

interface Passing { image: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; x: number; pace: number; way: 1 | -1; wait: number }

/** What goes by at the end of the turning, one each way. It is a picture of traffic, and nobody can walk into a picture. */
export class PassingBy {
  private readonly all: Passing[];
  private next = 0;

  constructor(private readonly world: World) {
    this.all = SIDES.map(({ way, y }, i) => {
      const at = place({ x: -OFF, y });
      // In front of the houses on the near side of the road, whatever stands there.
      const image = world.scene.add.image(at.x, at.y, '__DEFAULT').setVisible(false).setDepth(at.y + LANE.h);
      return { image, lamp: world.glow(at.x, at.y, 0.5, { tint: 0xffe2a8, always: true }).setAlpha(0), x: 0, pace: 0, way, wait: 0.5 + i * 2 };
    });
  }

  private send(one: Passing): void {
    const { scene } = this.world;
    const { key, pace } = KINDS[this.next++ % KINDS.length];
    if (!scene.textures.exists(key)) registerTurntable(scene, key, vehicles[key]);
    one.image.setTexture(key, headingFrame(one.way > 0 ? 0 : Math.PI, HEADINGS)).setVisible(true);
    Object.assign(one, { pace: pace * (0.9 + Math.random() * 0.2), x: one.way > 0 ? -OFF : LANE.w + OFF });
  }

  update(dt: number, dark: number): void {
    const [left] = [place({ x: 0, y: 0 }).x];
    for (const one of this.all) {
      if (one.wait > 0 && (one.wait -= dt) <= 0) this.send(one);
      if (one.wait > 0) continue;
      one.x += one.way * one.pace * dt;
      one.image.setX(left + one.x);
      one.lamp.setPosition(left + one.x + one.way * 26, one.image.y - 8).setAlpha(dark * 0.8);
      if (one.x < -OFF - 1 || one.x > LANE.w + OFF + 1) this.rest(one);
    }
  }

  /** Quieter at night, and never quite quiet. */
  private rest(one: Passing): void {
    const { minuteOfDay } = this.world.state;
    one.image.setVisible(false);
    one.lamp.setAlpha(0);
    one.wait = (1.5 + Math.random() * 4) * (minuteOfDay < 330 || minuteOfDay > 1350 ? 5 : 1);
  }
}
