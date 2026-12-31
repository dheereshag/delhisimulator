import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import type { TripId } from '../../life/outings/places.ts';
import type { Point } from '../world.ts';

/** From a point on the picture to one on the map, and back. */
export const onMap = (place: TripId, { x, y }: Point): Point => ({ x: STAGES[place].rect[0] + x, y: STAGES[place].rect[1] + y });
export const onStage = (place: TripId, { x, y }: Point): Point => ({ x: x - STAGES[place].rect[0], y: y - STAGES[place].rect[1] });

/** In front of the ticket hall of his own station. */
export const GATE_MARK: Point = { x: 930, y: 559 };

/** Where the stairs come up. */
export const ARRIVAL: Readonly<Record<TripId, Point>> = {
  chandni: { x: 84, y: 188 }, indiagate: { x: 86, y: 230 }, cp: { x: 90, y: 196 }, hauzkhas: { x: 88, y: 216 }, dillihaat: { x: 64, y: 206 },
};
export const STAIRS: Readonly<Record<TripId, Point>> = {
  chandni: { x: 58, y: 178 }, indiagate: { x: 56, y: 204 }, cp: { x: 58, y: 184 }, hauzkhas: { x: 56, y: 196 }, dillihaat: { x: 52, y: 190 },
};

/** What cannot be walked on, besides whatever stands about: walls, water and the edges of the picture. */
export const SOLID: Readonly<Record<TripId, readonly Rect[]>> = {
  chandni: [[0, 0, 1040, 160]],
  indiagate: [[0, 0, 1040, 199]],
  cp: [[0, 0, 1040, 166]],
  hauzkhas: [[362, 0, 36, 172], [0, 0, 362, 196], [398, 0, 190, 196], [588, 0, 272, 184], [860, 0, 180, 194]],
  dillihaat: [[0, 0, 1040, 166]],
};
export const EDGES: readonly Rect[] = [[-10, 0, 16, 300], [1034, 0, 16, 300], [0, 295, 1040, 10]];

export interface Seat extends Point {
  /** What one looks at from there. */
  view: string;
}

/** Benches, walls and steps. Dates and friends can sit on them too. */
export const SEATS: Readonly<Record<TripId, readonly Seat[]>> = {
  chandni: [{ x: 960, y: 172, view: 'Pigeons in front, an empire behind them, and between the two a man selling phone covers.' }],
  indiagate: [
    { x: 290, y: 216, view: 'Ice cream to the left, history straight ahead. The queue is on the left.' },
    { x: 582, y: 216, view: 'Everybody walks up to it, looks up, and stops talking for about four seconds. Then: selfie.' },
    { x: 980, y: 216, view: 'Swans, going round. They have been going round since I came. So have I, really.' },
  ],
  cp: [
    { x: 330, y: 206, view: 'White columns, all the way round. If you sat here long enough, everybody in Delhi would pass. Then they would pass again.' },
    { x: 524, y: 206, view: 'The flag moves as if it were under water. Nobody else here is moving that slowly.' },
    { x: 978, y: 200, view: 'You can hear the two of them whisper from here, if you know where to put your ear.' },
  ],
  hauzkhas: [
    { x: 250, y: 212, view: 'The lake is doing the fort again, upside down, from memory.' },
    { x: 470, y: 212, view: 'A duck lands. That was the event. There will be another one.' },
    { x: 826, y: 212, view: 'Six hundred years of people have sat here and not answered their messages.' },
  ],
  dillihaat: [
    { x: 420, y: 204, view: 'Somebody is learning to dance. Somebody else is filming it. Both of them will remember it differently.' },
    { x: 650, y: 204, view: 'I can smell four states from here. My stomach wants to know which way we voted.' },
    { x: 848, y: 268, view: 'Under the banyan it is ten degrees cooler and about ten years earlier.' },
  ],
};
