import { place } from '../../art/gali/plan.ts';
import type { Cue } from '../../audio.ts';
import type { World } from '../world.ts';

interface Noise { cue: Cue; x: number; y: number; from: number; to: number; every: number; volume: number; rate: number; reach: number }

/** Work that can be heard before it can be seen. */
const NOISES: readonly Noise[] = [
  { cue: 'tick', x: 192, y: 150, from: 540, to: 780, every: 2.2, volume: 0.05, rate: 1.9, reach: 90 }, { cue: 'tick', x: 192, y: 150, from: 960, to: 1260, every: 2.2, volume: 0.05, rate: 1.9, reach: 90 },
  { cue: 'sizzle', x: 634, y: 156, from: 480, to: 1140, every: 6, volume: 0.05, rate: 0.8, reach: 90 }, { cue: 'tick', x: 440, y: 160, from: 480, to: 1200, every: 1.3, volume: 0.035, rate: 2.5, reach: 70 },
  { cue: 'clank', x: 770, y: 158, from: 540, to: 1200, every: 5, volume: 0.07, rate: 0.9, reach: 120 }, { cue: 'tick', x: 951, y: 168, from: 1260, to: 1440, every: 7, volume: 0.09, rate: 0.6, reach: 260 },
  { cue: 'tick', x: 951, y: 168, from: 0, to: 330, every: 7, volume: 0.09, rate: 0.6, reach: 260 },
];
const PUMP = { x: 420, y: 204, reach: 210, volume: 0.016 } as const;
const TAP = { x: 502, y: 158, reach: 80 } as const;
const [SPLASH_EVERY, POUR_EVERY] = [0.42, 1.6];

/** Small sounds with a place of their own. The big ones belong to the whole city. */
export class Noises {
  private readonly waits = NOISES.map((_, i) => i * 0.7);
  private step = 0;
  private pour = 0;
  private hum = 0;
  private from = { x: 0, y: 0 };

  constructor(private readonly world: World) {}

  /** 1 beside it, 0 beyond its reach. */
  private near(at: { x: number; y: number; reach: number }): number {
    const { x, y } = place(at);
    const { player } = this.world;
    return Math.max(0, 1 - Math.hypot(x - player.x, y - player.y) / at.reach);
  }

  update(dt: number, flood: number, water: boolean): void {
    const { state: { minuteOfDay }, audio } = this.world;
    for (const [i, noise] of NOISES.entries()) {
      if ((this.waits[i] -= dt) > 0) continue;
      this.waits[i] = noise.every * (0.7 + Math.random() * 0.6);
      const loud = minuteOfDay >= noise.from && minuteOfDay < noise.to ? this.near(noise) : 0;
      if (loud) audio.cue(noise.cue, { volume: noise.volume * loud, rate: noise.rate * (0.95 + Math.random() * 0.1) });
    }
    this.water(dt, water);
    this.splash(dt, flood);
  }

  /** The pump, which everybody can hear, and the tap, which everybody has been waiting for. */
  private water(dt: number, on: boolean): void {
    if ((this.pour -= dt) > 0) return;
    this.pour = POUR_EVERY;
    const { audio } = this.world;
    const hum = on ? this.near(PUMP) * PUMP.volume : 0;
    if (hum || this.hum) audio.bed('generator', hum);
    this.hum = hum;
    const loud = on ? this.near(TAP) : 0;
    if (loud) audio.cue('pour', { volume: 0.05 * loud });
  }

  /** The pump is not heard from the road. */
  leave(): void {
    if (this.hum) this.world.audio.bed('generator', 0);
    this.hum = 0;
  }

  private splash(dt: number, flood: number): void {
    const { player, audio } = this.world;
    const moved = Math.hypot(player.x - this.from.x, player.y - this.from.y) > 6;
    if ((this.step -= dt) > 0 || !moved || flood < 0.12) return;
    this.step = SPLASH_EVERY;
    this.from = { x: player.x, y: player.y };
    audio.cue('splash', { volume: 0.02 + flood * 0.05, rate: 1.2 - flood * 0.4 });
  }
}
