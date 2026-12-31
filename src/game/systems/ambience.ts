import type { Bed } from '../audio.ts';
import { seasonOf } from '../calendar.ts';
import type { Rect } from '../map.ts';
import { overheadAt, placeAt, PLACES, stageAt } from '../places.ts';
import { openAir } from './weather/openAir.ts';
import { isSunday } from '../simulation.ts';
import type { ZoneId } from '../types.ts';
import { powerCut, skyAt } from '../weather.ts';
import type { System, World } from './world.ts';

/** Where he is and when: all that the background needs to know. */
export interface Hearing {
  day: number;
  minuteOfDay: number;
  zone: ZoneId;
  x: number;
  y: number;
}

type Mix = Partial<Record<Bed, number>>;

/** Loudest each bed may get. The recordings are not equally loud. */
const FULL = {
  rain: 0.105, wind: 0.1, crowd: 0.05, night: 0.045, traffic: 0.04, bazaar: 0.075, birds: 0.085, generator: 0.022,
} as const satisfies Mix;

/** How much of the street comes through the walls. Room 101 has a window that has never quite shut. */
const THROUGH: Record<ZoneId, number> = { street: 1, corridor: 0.4, room: 0.32, office: 0.14 };
const THROUGH_A_ROOF = 0.2;

/** People at desks: colleagues talking low, one of them about lunch. */
const MURMUR = 0.4;

const share = (value: number): number => Math.max(0, Math.min(1, value));
const during = (hour: number, from: number, to: number, ramp = 1): number => share(Math.min((hour - from) / ramp, (to - hour) / ramp));

/** 1 inside a rectangle, fading out over `reach` pixels around it. */
function nearness([left, top, w, h]: Rect, x: number, y: number, reach: number): number {
  const dx = Math.max(left - x, 0, x - left - w);
  const dy = Math.max(top - y, 0, y - top - h);
  return share(1 - Math.hypot(dx, dy) / reach);
}

const MARKET: Rect = [380, 290, 1240, 150];
const MAIN_ROAD: Rect = [0, 330, 2240, 90];
const RING_ROADS: Rect = [366, 590, 1476, 1476];

/** Volumes between 0 and 1 before the walls and the recordings are taken into account. */
function street({ day, minuteOfDay, x, y }: Hearing): Record<keyof typeof FULL, number> {
  const hour = minuteOfDay / 60;
  const sky = skyAt(day, minuteOfDay);
  const awake = during(hour, 6, 23.5, 2);
  const green = ['garden', 'park', 'maidan'].includes(placeAt(x, y, 60) ?? '') ? 1 : 0;
  const quiet = 1 - 0.7 * sky.rain;
  const away = stageAt(x, y) !== null;
  const traffic = away ? 0.35 : Math.max(nearness(MAIN_ROAD, x, y, 260), 0.5 * nearness(RING_ROADS, x, y, 200));
  const evening = placeAt(x, y, 90) === 'khau' ? during(hour, 16, 23) : 0;
  const sunday = isSunday(day) ? nearness(PLACES.bazaar.rect, x, y, 260) * during(hour, 8, 20) : 0;
  const cut = powerCut(day, minuteOfDay);
  return {
    rain: sky.rain ? 0.2 + 0.8 * sky.rain : 0,
    wind: share(Math.abs(sky.wind) / 170 - 0.1) + (away ? 0.12 : 0),
    crowd: Math.max(nearness(MARKET, x, y, 140) * during(hour, 8.5, 21) * 0.7, evening) * quiet,
    night: during((hour + 12) % 24, 7.5, 17.5, 1.5) * (0.5 + 0.5 * green + (seasonOf(day).id === 'monsoon' ? 0.3 : 0)) * quiet,
    traffic: traffic * (0.18 + 0.82 * awake) * (cut ? 0.6 : 1),
    bazaar: sunday * quiet,
    birds: Math.max(during(hour, 5, 8.2, 0.8), 0.45 * green * during(hour, 6, 18)) * (sky.rain > 0.1 ? 0 : 1) * (1 - 0.6 * sky.fog),
    generator: cut ? 0.35 + 0.65 * nearness(MARKET, x, y, 300) : 0,
  };
}

/** What plays under everything else, for a place, an hour and a sky. */
export function mix(hearing: Hearing): Mix {
  const { x, y, zone, day, minuteOfDay } = hearing;
  const roofed = overheadAt(x, y) === 'roof' || (zone === 'street' && !openAir(x, y));
  const wall = roofed ? THROUGH_A_ROOF : THROUGH[zone];
  const out: Mix = {};
  for (const [bed, level] of Object.entries(street(hearing)) as [keyof typeof FULL, number][]) out[bed] = share(level) * FULL[bed] * wall;
  if (zone === 'office' && !isSunday(day)) out.crowd = Math.max(out.crowd!, during(minuteOfDay / 60, 9, 18.5, 0.5) * MURMUR * FULL.crowd);
  return out;
}

const EVERY = 0.3;

export function createAmbience(world: World): System {
  let wait = 0;
  let abroad = false;

  /** Other countries have sounds of their own, so there Delhi fades out once and then keeps quiet. */
  function leave(): void {
    if (!abroad) for (const bed of Object.keys(FULL) as Bed[]) world.audio.bed(bed, 0);
    abroad = true;
  }

  return {
    update(dt): void {
      wait -= dt;
      if (wait > 0) return;
      wait = EVERY;
      const { state: { day, minuteOfDay, zone, phase }, player: { x, y }, audio } = world;
      if (overheadAt(x, y) === 'elsewhere') return leave();
      abroad = false;
      const asleep = phase === 'sleeping' ? 0.5 : 1;
      for (const [bed, volume] of Object.entries(mix({ day, minuteOfDay, zone, x, y }))) audio.bed(bed as Bed, volume * asleep);
    },
  };
}
