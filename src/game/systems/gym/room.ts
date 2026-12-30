import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { dressing } from '../../art/gym/dressing.ts';
import { furniture, members, small } from '../../art/gym/folk.ts';
import { empty, MINI, ROUTINES, strip } from '../../art/gym/mini.ts';
import { FURNITURE, LAYOUT, place, placeRect, ROOM, SOLID, STANDING, type Spot2 } from '../../art/gym/plan.ts';
import { regular, type RegularId } from '../../art/gym/regulars.ts';
import { paintRoom } from '../../art/gym/rooms.ts';
import type { HouseId } from '../../life/gym.ts';
import { bestLines } from '../../life/gym/marks.ts';
import { firstLoad, type StationId } from '../../life/gym/training.ts';
import type { Rect } from '../../map.ts';
import type { World } from '../world.ts';
import { ROTA } from './rota.ts';

type Image = Phaser.GameObjects.Image;

export const GYM_ATLAS = 'gym-life';
export const machineAtlas = (house: HouseId): string => `gym-machines-${house}`;
export const FEET = { x: MINI.foot[0] / MINI.w, y: MINI.foot[1] / MINI.h } as const;
/** The walls at both ends, the back wall, and the edge he cannot fall off. */
const EDGES: readonly Rect[] = [[0, 0, ROOM.w, ROOM.wall], [-16, 0, 20, ROOM.h], [ROOM.w - 4, 0, 20, ROOM.h], [0, ROOM.h - 14, ROOM.w, 24]];

/** One gym's walls, floor and iron. */
export class Room {
  readonly machines = new Map<StationId, Image>();
  private readonly scene: Phaser.Scene;
  private readonly images: Image[] = [];
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private night: Image | null = null;
  private walls: Image[] = [];

  constructor(private readonly world: World, readonly house: HouseId, day: number) {
    this.scene = world.scene;
    registerAtlas(this.scene, GYM_ATLAS, { ...members, ...furniture, ...small, ...dressing });
    this.register();
    this.paint(day);
    for (const [id, at] of Object.entries(LAYOUT[house])) this.machine(id as StationId, at);
    for (const { thing, x, y } of STANDING[house]) this.stand(thing, { x, y });
    for (const rect of [...EDGES, ...FURNITURE[house]]) this.wall(rect);
  }

  /** Every machine here with nobody on it, and everybody who is ever on one of them. */
  private register(): void {
    const { house, world: { state } } = this;
    const alone = Object.keys(LAYOUT[house]).map(id => [id, empty(house, id as StationId, firstLoad(state, id as StationId))]);
    const used = ROTA.filter(post => post.house === house && post.on).map(({ who, on }) => [`${who}-${on!.station}`, strip(house, on!.station, on!.load, regular(who as RegularId))]);
    registerAtlas(this.scene, machineAtlas(house), Object.fromEntries([...alone, ...used]));
  }

  /** Popular has a sky, so it is painted twice. The others have never heard of the time. */
  paint(day: number): void {
    for (const image of this.walls) image.destroy();
    const { house } = this;
    const back = this.backdrop(`gym-${house}`, 1);
    this.night = house === 'popular' ? this.backdrop(`gym-${house}-night`, 0).setAlpha(1 - day) : null;
    this.walls = this.night ? [back, this.night] : [back];
  }

  private backdrop(key: string, day: number): Image {
    const { state } = this.world;
    const { data, w, h } = paintRoom(this.house, day, state.life.gym.read, bestLines(state, this.house));
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const texture = this.scene.textures.createCanvas(key, w, h)!;
    texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
    texture.refresh();
    const { x, y } = place({ x: 0, y: 0 });
    return this.scene.add.image(x, y, key).setOrigin(0).setDepth(1);
  }

  private machine(id: StationId, at: Spot2): void {
    const { x, y } = place(at);
    const image = this.scene.add.image(x, y, machineAtlas(this.house), id + ':0').setOrigin(FEET.x, FEET.y).setDepth(SOLID[id] ? y : 2);
    this.machines.set(id, image);
    this.images.push(image);
    const solid = SOLID[id];
    if (solid) this.wall([at.x + solid[0], at.y + solid[1], solid[2], solid[3]]);
  }

  private stand(thing: string, at: Spot2): void {
    const { x, y } = place(at);
    this.images.push(this.scene.add.image(x, y, GYM_ATLAS, thing + ':0').setOrigin(0.5, 1).setDepth(y));
  }

  private wall(rect: Rect): void {
    this.bodies.push(this.world.addWall(placeRect(rect)));
  }

  /** Puts somebody on a machine, or gets them off it. Returns the picture to move. */
  occupy(station: StationId, who: string | null): Image {
    const image = this.machines.get(station)!;
    const { x } = place(LAYOUT[this.house][station]!);
    return image.setFrame(who ? `${who}-${station}:0` : `${station}:0`).setOrigin(FEET.x, FEET.y).setX(x);
  }

  static moment(station: StationId, who: string, seconds: number): string {
    const { order, pace } = ROUTINES[station]!;
    return `${who}-${station}:${order[Math.floor(seconds / pace) % order.length]}`;
  }

  light(day: number): void {
    this.night?.setAlpha(1 - day);
  }

  destroy(): void {
    for (const image of [...this.images, ...this.walls]) image.destroy();
    for (const body of this.bodies) this.world.removeWall(body);
  }
}
