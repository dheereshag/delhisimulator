import { backdropOf } from '../../art/abroad/index.ts';
import { moversOf } from '../../art/abroad/movers.ts';
import { peopleOf } from '../../art/abroad/people.ts';
import { CONTENT } from '../../life/abroad.ts';
import type { Land } from '../../life/abroad/places.ts';
import { seasonThere, skyThere, warmthThere } from '../../life/abroad/sky.ts';
import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import { Street } from '../crowd/street.ts';
import type { Group } from '../trips/cast.ts';
import type { Plan } from '../trips/picture.ts';
import type { Setting } from '../trips/view.ts';
import type { World } from '../world.ts';

const KEY = 'abroad';
const SCARVES = 11;

export const settingFor = (land: Land, day: number): Setting => ({
  key: KEY, atlas: `${KEY}-${land}`, rect: STAGES[land].rect, backdrop: backdropOf(land, seasonThere(day)), people: { ...peopleOf(land), ...moversOf(land) },
  sky: (when, minute) => skyThere(land, when, minute),
});

/** Every picture of every country has the same first word, so that they can all go when he does. */
export function clearOut({ scene: { textures } }: World): void {
  for (const key of textures.getTextureKeys()) if (key.startsWith(KEY + '-')) textures.remove(key);
}

/** What cannot be walked on besides whatever stands about: houses and water. */
const SOLID: Readonly<Record<Land, readonly Rect[]>> = {
  tokyo: [[0, 0, 342, 160], [342, 0, 268, 168], [610, 0, 482, 160], [1092, 0, 148, 158]],
  kyoto: [[0, 0, 1040, 160], [596, 160, 116, 28], [608, 240, 92, 60], [726, 168, 176, 56]],
  alps: [[0, 0, 398, 160], [398, 0, 88, 188], [486, 0, 26, 172], [512, 0, 96, 188], [608, 0, 76, 160], [684, 0, 60, 300], [744, 0, 296, 160]],
  singapore: [[0, 0, 566, 160], [566, 0, 214, 184], [780, 0, 260, 160]],
  dubai: [[0, 0, 432, 160], [432, 0, 262, 188], [694, 0, 346, 160]],
  london: [[0, 0, 424, 160], [424, 0, 232, 208], [656, 0, 384, 160], [882, 164, 132, 42]],
};
const edges = (w: number): Rect[] => [[-10, 0, 16, 300], [w - 6, 0, 16, 300], [0, 295, w, 10]];

/** Whoever has a story stands there with the others who have a fixed place. */
export function planFor(land: Land, day: number): Plan {
  const { people, groups } = CONTENT[land];
  const locals = people.map(({ id, look, at: [x, y], act, hours }): Group => ({ id: 'local:' + id, roof: true, hours: [hours], cast: [[look as never, x, y, act]] }));
  const others = groups.map(({ cast, ...rest }): Group => ({ ...rest, cast: cast as unknown as Group['cast'] }));
  const setting = settingFor(land, day);
  return { setting, groups: [...locals, ...others], solid: [...SOLID[land], ...edges(setting.rect[2])] };
}

/** The same street as at home, under another sky. */
export class Abroad extends Street {
  /** Not there yet while the street is being laid. */
  land?: Land;

  override look(): void {
    super.look();
    if (!this.land) return;
    const { day, minuteOfDay } = this.world.state;
    this.sky = skyThere(this.land, day, minuteOfDay);
    this.cold = warmthThere(this.land, day, minuteOfDay) < SCARVES;
  }
}
