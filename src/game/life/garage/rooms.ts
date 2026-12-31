import type { ModelId, ShopId } from './catalogue.ts';

interface Spot { x: number; y: number }

/** How one showroom is laid out, from the corner of the stage. */
export interface Room {
  width: number;
  /** Where the wall ends and the floor begins. */
  wall: number;
  door: number;
  /** Where the salesman stands when nobody has come in. */
  seller: Spot;
  desk: Spot;
  stands: readonly (Spot & { model: ModelId; heading: number })[];
}

export type RoomId = Exclude<ShopId, 'used'>;
export const ROOM_IDS = ['wheels', 'electric', 'family', 'marble'] as const satisfies readonly RoomId[];

const stand = (model: ModelId, x: number, y: number, heading: number): Room['stands'][number] => ({ model, x, y, heading });
const [EAST, SOUTH_EAST, SOUTH_WEST, WEST] = [0, Math.PI / 5, Math.PI * 4 / 5, Math.PI];

export const ROOMS: Record<RoomId, Room> = {
  wheels: {
    width: 560, wall: 104, door: 280, seller: { x: 330, y: 176 }, desk: { x: 280, y: 158 },
    stands: [
      stand('milkman', 78, 170, SOUTH_EAST), stand('button', 142, 170, SOUTH_EAST), stand('duffel', 206, 170, SOUTH_EAST),
      stand('mosquito', 360, 170, SOUTH_WEST), stand('colonel', 426, 170, SOUTH_WEST), stand('foothill', 492, 170, SOUTH_WEST),
    ],
  },
  electric: {
    width: 520, wall: 104, door: 260, seller: { x: 300, y: 182 }, desk: { x: 260, y: 156 },
    stands: [stand('hush', 80, 176, SOUTH_EAST), stand('lunchbox', 164, 176, SOUTH_EAST), stand('kettle', 356, 176, SOUTH_WEST), stand('monsoon', 440, 176, SOUTH_WEST)],
  },
  family: {
    width: 820, wall: 112, door: 410, seller: { x: 462, y: 184 }, desk: { x: 410, y: 166 },
    stands: [
      stand('sparrow', 96, 182, EAST), stand('banker', 224, 182, SOUTH_EAST), stand('tiptoe', 132, 256, EAST),
      stand('hum', 586, 182, SOUTH_WEST), stand('diplomat', 716, 182, WEST), stand('chairman', 660, 256, WEST),
    ],
  },
  marble: { width: 780, wall: 124, door: 390, seller: { x: 440, y: 196 }, desk: { x: 390, y: 172 }, stands: [stand('envoy', 150, 214, SOUTH_EAST), stand('comet', 560, 214, SOUTH_WEST), stand('salon', 688, 214, WEST)] },
};

/** Where a car waits for him: at the kerb on the other side of the mouth of the lane, since the stand is for two wheels. */
export const KERBSIDE = { x: 58, y: 328 } as const;
