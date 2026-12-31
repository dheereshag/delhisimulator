import type Phaser from 'phaser';
import { STAGE } from '../../art/trips/kit.ts';
import type { Land } from '../../life/abroad/places.ts';
import { seasonThere, snowing } from '../../life/abroad/sky.ts';
import { DEPTH_AIR, DEPTH_GLOW } from '../depth.ts';
import type { Living, Surroundings } from '../trips/life.ts';

type Kind = 'snow' | 'petal' | 'leaf' | 'firefly';
const COUNT = 110;
/** Pixels a second downwards and sideways, how much they sway, and how many there are at most. */
const WAYS: Readonly<Record<Kind, { fall: number; drift: number; sway: number; most: number; frames: number }>> = {
  snow: { fall: 24, drift: 7, sway: 7, most: COUNT, frames: 1 }, petal: { fall: 13, drift: 15, sway: 16, most: 34, frames: 2 },
  leaf: { fall: 17, drift: 10, sway: 20, most: 22, frames: 6 }, firefly: { fall: 0, drift: 2, sway: 26, most: 24, frames: 1 },
};
const PETALS: readonly Land[] = ['tokyo', 'kyoto', 'london'];

/** What comes down when it does not rain: snow, blossom, leaves. On summer nights by the river something also goes up. */
export class Falling implements Living {
  private readonly flakes: { image: Phaser.GameObjects.Image; x: number; y: number; seed: number }[];

  constructor(private readonly air: Surroundings, private readonly land: Land) {
    const { scene } = air.street.world;
    this.flakes = Array.from({ length: COUNT }, () => ({
      image: scene.add.image(0, 0, 'abroad-' + land, 'flake:0').setVisible(false), x: Math.random() * 2000, y: Math.random() * STAGE.h, seed: Math.random() * 9,
    }));
  }

  private get now(): { kind: Kind; share: number } | null {
    const { street: { world: { state: { day, minuteOfDay } }, hour, sky } } = this.air;
    const { land } = this;
    const snow = snowing(land, day, minuteOfDay);
    if (snow > 0.02) return { kind: 'snow', share: Math.min(1, snow * 1.8) };
    if (sky.rain > 0.1) return null;
    const season = seasonThere(day);
    if (season === 'spring' && PETALS.includes(land)) return { kind: 'petal', share: land === 'london' ? 0.4 : 1 };
    if (season === 'autumn' && PETALS.includes(land)) return { kind: 'leaf', share: land === 'tokyo' ? 0.4 : 1 };
    const evening = hour > 19 && hour < 23.5 && (season === 'summer' || season === 'rainy');
    return evening && land === 'kyoto' ? { kind: 'firefly', share: 1 } : null;
  }

  update(dt: number): void {
    const { now } = this;
    const shown = now ? WAYS[now.kind].most * now.share : 0;
    for (const [i, flake] of this.flakes.entries()) {
      flake.image.setVisible(i < shown);
      if (now && i < shown) this.move(flake, now.kind, dt, i);
    }
  }

  private move(flake: Falling['flakes'][number], kind: Kind, dt: number, i: number): void {
    const { fall, drift, sway, frames } = WAYS[kind];
    const { street: { now, eye, half }, origin } = this.air;
    const slow = 0.65 + (i % 5) * 0.16;
    flake.y = (flake.y + fall * slow * dt) % STAGE.h;
    flake.x += drift * slow * dt;
    const wide = half.x * 2 + 20;
    const left = eye.x - half.x - 10;
    const x = left + ((flake.x + Math.sin(now * 0.9 + flake.seed) * sway - left) % wide + wide) % wide;
    const glows = kind === 'firefly';
    const y = glows ? 180 + (flake.y % 90) + Math.sin(now * 0.7 + flake.seed * 3) * 12 : flake.y;
    const name = kind === 'snow' ? i % 3 ? 'flakeSmall:0' : 'flake:0' : `${kind}:${Math.floor(now * 3 + flake.seed) % 2 + (frames > 2 ? i % 3 * 2 : 0)}`;
    flake.image.setFrame(glows ? 'firefly:0' : name).setPosition(Math.round(x), Math.round(origin.y + y)).setDepth(glows ? DEPTH_GLOW + 0.6 : DEPTH_AIR + 1)
      .setAlpha(glows ? Math.max(0, Math.sin(now * 1.6 + flake.seed * 5)) : 0.9);
  }

  leave(): void {
    for (const { image } of this.flakes) image.destroy();
  }
}
