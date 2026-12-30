import { lightAt, toColor, toRgb, type Grade, type Light, type Rgb } from '../../light.ts';
import { airAt, overheadAt, stageAt, type Overhead, type StageId } from '../../places.ts';
import { skyAround } from '../../life/abroad/sky.ts';
import type { Sky } from '../../weather.ts';
import type { World } from '../world.ts';
import { openAir } from './openAir.ts';

/** Seconds the sky takes to follow the clock, so that nothing jumps from minute to minute. */
const EASE = 0.9;

const ease = (from: number, to: number, share: number): number => from + (to - from) * share;
const easeRgb = (from: Rgb, to: Rgb, share: number): Rgb => [ease(from[0], to[0], share), ease(from[1], to[1], share), ease(from[2], to[2], share)];

/** The weather over him right now, eased from minute to minute. Every part of the show reads it and none of them change it. */
export class Climate {
  sky: Sky;
  light: Light;
  /** 1 under the open sky, 0 in a room, a corridor, an office or a stage with a roof. */
  outside = 1;
  place: Overhead = 'sky';
  /** The terrace, the lane or a day trip, or null in the neighbourhood. */
  stage: StageId | null = null;
  /** Pixels the wind has carried things since the scene began. */
  drift = 0;
  /** What the camera shows, in world pixels. */
  readonly view = { x: 0, y: 0, w: 1, h: 1 };
  private readonly world: World;
  private targetSky: Sky;
  private targetLight: Light;

  constructor(world: World) {
    this.world = world;
    this.locate();
    const { player, state: { day, minuteOfDay } } = world;
    this.sky = this.targetSky = skyAround(this.stage, this.place, day, minuteOfDay, airAt(player.x, player.y));
    this.light = this.targetLight = lightAt(day, minuteOfDay, this.sky);
    this.outside = Number(this.place !== 'roof');
    this.look();
  }

  /** Under Delhi's own sky, where things fall, blow and fly. */
  get outdoors(): boolean {
    return this.place === 'sky';
  }

  /** Under any sky at all: rain falls in other countries as well. */
  get open(): boolean {
    return this.place !== 'roof';
  }

  private locate(): void {
    const { state, player: { x, y } } = this.world;
    this.stage = stageAt(x, y);
    this.place = state.zone === 'street' && openAir(x, y) ? overheadAt(x, y) : 'roof';
  }

  /** Reads the clock again. `jump` skips the easing after a fade or a long wait. */
  refresh(jump: boolean): void {
    const { player, state: { day, minuteOfDay } } = this.world;
    this.targetSky = skyAround(this.stage, this.place, day, minuteOfDay, airAt(player.x, player.y));
    this.targetLight = lightAt(day, minuteOfDay, this.targetSky);
    if (jump) this.follow(1);
  }

  update(dt: number): void {
    const { stage } = this;
    this.locate();
    if (stage !== this.stage) this.refresh(true);
    this.follow(Math.min(1, dt / EASE));
    this.outside = ease(this.outside, Number(this.place !== 'roof'), Math.min(1, dt * 4));
    this.drift += this.sky.wind * dt;
    this.look();
  }

  private look(): void {
    const { worldView } = this.world.scene.cameras.main;
    Object.assign(this.view, { x: worldView.x, y: worldView.y, w: worldView.width, h: worldView.height });
  }

  private follow(share: number): void {
    const { targetSky, targetLight } = this;
    const sky = { ...targetSky };
    for (const [name, value] of Object.entries(targetSky)) {
      if (typeof value === 'number') Object.assign(sky, { [name]: ease(this.sky[name as keyof Sky] as number, value, share) });
    }
    this.sky = sky;
    this.light = {
      day: ease(this.light.day, targetLight.day, share),
      lamps: ease(this.light.lamps, targetLight.lamps, share),
      sun: ease(this.light.sun, targetLight.sun, share),
      gold: ease(this.light.gold, targetLight.gold, share),
      sky: toColor(easeRgb(toRgb(this.light.sky), toRgb(targetLight.sky), share)),
      grade: easeGrade(this.light.grade, targetLight.grade, share),
    };
  }
}

function easeGrade(from: Grade, to: Grade, share: number): Grade {
  return {
    gain: easeRgb(from.gain, to.gain, share),
    lift: easeRgb(from.lift, to.lift, share),
    saturation: ease(from.saturation, to.saturation, share),
    contrast: ease(from.contrast, to.contrast, share),
  };
}

/** One thing the weather system draws or plays. */
export interface Part {
  update(dt: number, climate: Climate): void;
  destroy?(): void;
}
