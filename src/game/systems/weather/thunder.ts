import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between } from './flock.ts';
import type { Lens } from './lens.ts';

/** Brightness over seconds since the strike: two quick strokes and an afterglow. */
const STROKES = [[0, 0.9], [0.06, 0.2], [0.11, 0.75], [0.18, 0.3], [0.45, 0]] as const;
const SECONDS_PER_KM = 1.6;
const FARTHEST = 4;

function brightness(age: number): number {
  const next = STROKES.findIndex(([at]) => at > age);
  if (next <= 0) return 0;
  const [from, bright] = STROKES[next - 1];
  const [to, later] = STROKES[next];
  return bright + (later - bright) * (age - from) / (to - from);
}

/** Lightning now, thunder later. The gap says how far away it was. */
export class Thunder implements Part {
  private readonly world: World;
  private readonly lens: Lens;
  private readonly gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private strikeIn = 1.5;
  private age = 9;
  private km = 0.5;
  private rumbleIn = Infinity;

  constructor(world: World, lens: Lens) {
    this.world = world;
    this.lens = lens;
  }

  update(dt: number, { sky, outdoors }: Climate): void {
    this.age += dt;
    const near = 1 - this.km / (FARTHEST + 1);
    this.lens.flash = brightness(this.age) * near * (this.gentle ? 0.15 : 0.7);
    this.rumbleIn -= dt;
    if (this.rumbleIn <= 0) this.rumble(near, outdoors);
    if (!sky.thunder) return;
    this.strikeIn -= dt;
    if (this.strikeIn <= 0) this.strike();
  }

  private strike(): void {
    this.age = 0;
    this.km = between(0.2, FARTHEST);
    this.rumbleIn = this.km * SECONDS_PER_KM;
    this.strikeIn = this.rumbleIn + between(5, 15);
  }

  private rumble(near: number, outdoors: boolean): void {
    this.rumbleIn = Infinity;
    const { audio, scene } = this.world;
    audio.cue('thunder', { volume: (0.05 + 0.3 * near ** 2) * (outdoors ? 1 : 0.55), rate: 0.7 + 0.35 * near });
    if (this.km > 0.9) return;
    if (!this.gentle) scene.cameras.main.shake(320, 0.0022);
    if (Math.random() < 0.5) scene.time.delayedCall(900, () => audio.cue('bark', { volume: 0.05 }));
  }
}
