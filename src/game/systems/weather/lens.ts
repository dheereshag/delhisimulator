import { mixColor, toRgb, type Rgb } from '../../light.ts';
import type { World } from '../world.ts';
import { addAir, type AirFilter } from './air.ts';
import type { Climate, Part } from './climate.ts';

const WHITE_FOG = 0xccd3d8;
const NIGHT_FOG = 0x5b6180;
const SMOKE = 0xc2a57a;
const NIGHT_SMOKE = 0x4c4250;
const DUST = 0xc98f4e;
const LANTERN = 0.38;
const GOLD: Rgb = [1, 0.62, 0.28];
const DAWN: Rgb = [1, 0.72, 0.52];

export interface Murk { color: number; density: number; sight: number; clearing: number; patchy: number }

/** Fog, smoke and dust share one layer, so the thickest of them decides how it looks. */
export function murk({ sky, light }: Climate): Murk {
  const day = light.day;
  const fog = { color: mixColor(NIGHT_FOG, WHITE_FOG, day), density: sky.fog * 0.95, sight: 70, clearing: 0.72, patchy: 0.55 };
  const smoke = { color: mixColor(NIGHT_SMOKE, SMOKE, day), density: sky.smog * 0.42, sight: 80, clearing: 0.6, patchy: 0.6 };
  const dust = { color: mixColor(NIGHT_SMOKE, DUST, day), density: sky.dust * 0.8, sight: 85, clearing: 0.5, patchy: 0.8 };
  const rain = { color: mixColor(0x2c3352, 0x8d99a6, day), density: sky.rain * 0.26, sight: 90, clearing: 0.8, patchy: 0.5 };
  return [fog, smoke, dust, rain].reduce((most, other) => other.density > most.density ? other : most);
}

/** Hands the weather to the shader that colours the whole picture. */
export class Lens implements Part {
  /** Null on Canvas, where Veil does what it can. */
  readonly air: AirFilter | null;
  private readonly world: World;
  /** Set by the lightning. */
  flash = 0;

  constructor(world: World) {
    this.world = world;
    this.air = addAir(world.scene);
  }

  update(_dt: number, climate: Climate): void {
    const { air } = this;
    if (!air) return;
    const { view, sky, light, outside } = climate;
    air.view = [view.w, view.h];
    air.scroll = [Math.floor(view.x), Math.floor(view.y)];
    air.time = this.world.scene.time.now / 1000 % 4096;
    air.drift = climate.drift % 65536;
    this.colour(air, climate);
    this.fog(air, climate);
    this.sunlight(air, climate);
    air.clouds = sky.clouds * light.sun * outside;
    air.heat = sky.heat * outside;
    air.wetSky = toRgb(light.sky);
    air.wet = Math.min(1, sky.puddles * 1.2) * outside * (0.35 + 0.65 * light.lamps);
    air.rain = sky.rain * outside;
    air.flash = this.flash * (0.3 + 0.7 * outside);
    air.fade = this.fade();
  }

  /** How black the camera has made the picture, 0 to 1. */
  private fade(): number {
    const { isRunning, isComplete, direction, progress } = this.world.scene.cameras.main.fadeEffect;
    if (!isRunning && !isComplete) return 0;
    return direction ? progress : 1 - progress;
  }

  /** Rooms keep half of the outdoor mood, so that a grey day still feels grey in bed. */
  private colour(air: AirFilter, { light: { grade, day }, outside }: Climate): void {
    const share = 0.45 + 0.55 * outside;
    const towards = (value: number, neutral: number): number => neutral + (value - neutral) * share;
    air.gain = grade.gain.map(value => towards(value, 1)) as unknown as Rgb;
    air.lift = grade.lift.map(value => value * share) as unknown as Rgb;
    air.tone = [towards(grade.saturation, 1), towards(grade.contrast, 1), (1 - day) * outside * LANTERN];
  }

  private fog(air: AirFilter, climate: Climate): void {
    const { color, density, sight, clearing, patchy } = murk(climate);
    const { player } = this.world;
    air.fog = toRgb(color);
    air.fogDensity = density * climate.outside;
    air.hole = [player.x - climate.view.x, player.y - 12 - climate.view.y];
    air.sight = sight;
    air.clearing = clearing;
    air.patchy = patchy;
  }

  private sunlight(air: AirFilter, { light, sky, view, outside }: Climate): void {
    const minute = this.world.state.minuteOfDay;
    const morning = minute < 720;
    const crossed = Math.max(0, Math.min(1, (minute - 345) / 760));
    air.gold = morning ? DAWN : GOLD;
    air.goldStrength = light.gold * outside;
    air.side = morning ? 1 : -1;
    air.sun = [Math.round(view.w * (0.8 - 0.6 * crossed)), Math.round(5 - 5 * Math.sin(Math.PI * crossed))];
    air.coin = Math.max(0, Math.max(sky.smog, sky.dust, sky.fog * 0.6) - 0.35) * light.day * outside;
  }
}
