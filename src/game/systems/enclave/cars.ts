import type Phaser from 'phaser';
import { CAR_HEADINGS, carSheet } from '../../art/garage/cars.ts';
import { headingFrame } from '../../art/voxel.ts';
import { place, placeRect, ROWS } from '../../art/enclave/plan.ts';
import { paintOf, type ModelId } from '../../life/garage/catalogue.ts';
import { registerTurntable } from '../../textures.ts';
import type { Point, World } from '../world.ts';

const EAST = headingFrame(0, CAR_HEADINGS);
const WEST = headingFrame(Math.PI, CAR_HEADINGS);
const CHAUFFEUR = { skin: '#96623e', hair: '#d9d2bf', shirt: '#f4f1e8' } as const;
/** They brake for people on foot, which nobody has seen anywhere else in the city. */
const COURTESY = 74;
/** Bumper to bumper is for other parts of the city. */
const GAP = 92;
/** Seconds after which the chauffeur, who is paid by the month, mentions it. */
const PATIENCE = 6;
/** Seconds after which he drives past somebody who is only standing close, and not in the way. */
const SQUEEZE = 2;
/** What cannot be walked through, around the wheels. */
const BULK = { w: 60, h: 10 } as const;
const [CRUISE, GENTLE] = [62, 70];
/** Behind the club there is a car park with a waiter. */
const END = 1742;
const START = -70;
const HALF = 34;
const MURMURS = ['No hurry, sir. None at all. The ice cream is only in the boot.', 'Take your time, sir. We are only late.', 'Is it a protest, sir? I would like to join, but I am driving.'] as const;
/** One of these has not moved since it was bought. */
const PARKED = [['comet', 0, 236], ['salon', 1, 1088], ['salon', 2, 1432], ['envoy', 2, 1560]] as const;

function sheet(scene: Phaser.Scene, id: ModelId, paint: number, driven: boolean): string {
  const key = `enclave-${id}-${paint}${driven ? '-driven' : ''}`;
  registerTurntable(scene, key, carSheet(id, { paint: paintOf(id, paint).color, ...(driven && { driver: CHAUFFEUR }) }, ['level']));
  return key;
}

interface Drive { image: Phaser.GameObjects.Image; body: Phaser.Physics.Arcade.StaticBody; way: 1 | -1; speed: number; rest: number; waited: number }

/** Long cars, driven slowly by people who do not own them. */
export class Cars {
  private readonly drives: Drive[];
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[];

  constructor(private readonly world: World) {
    this.drives = ([['envoy', 0, 1, 300, 0], ['salon', 0, -1, 1300, 0], ['envoy', 1, -1, 700, 9]] as const).map(([id, paint, way, x, rest]) => this.drive(id, paint, way, x, rest));
    this.bodies = PARKED.map(([id, paint, x]) => this.park(id, paint, x));
  }

  private drive(id: ModelId, paint: number, way: 1 | -1, x: number, rest: number): Drive {
    const at = place({ x, y: ROWS.lanes[way > 0 ? 0 : 1] + 9 });
    const image = this.world.scene.add.image(at.x, at.y, sheet(this.world.scene, id, paint, true), way > 0 ? EAST : WEST).setDepth(at.y);
    this.world.shadow(image, true);
    return { image, body: this.world.addWall([at.x - BULK.w / 2, at.y - BULK.h, BULK.w, BULK.h]), way, speed: CRUISE, rest, waited: 0 };
  }

  private park(id: ModelId, paint: number, x: number): Phaser.Physics.Arcade.StaticBody {
    const at = place({ x, y: 221 });
    const image = this.world.scene.add.image(at.x, at.y, sheet(this.world.scene, id, paint, false), EAST).setDepth(at.y);
    this.world.shadow(image);
    return this.world.addWall(placeRect([x - 32, 210, 64, 11]));
  }

  /** Where they are, for whoever lifts the barrier. */
  get at(): readonly Phaser.GameObjects.Image[] { return this.drives.filter(({ rest }) => rest <= 0).map(({ image }) => image); }

  update(dt: number): void {
    for (const drive of this.drives) {
      this.move(drive, dt);
      drive.body.enable = drive.rest <= 0;
      drive.body.reset(drive.image.x, drive.image.y - BULK.h / 2);
    }
  }

  private move(drive: Drive, dt: number): void {
    const { image, way } = drive;
    if (drive.rest > 0) {
      drive.rest -= dt;
      image.setVisible(drive.rest <= 0);
      return;
    }
    const near = this.nearHim(drive);
    this.hint(drive, near ? dt : -drive.waited);
    const wanted = this.held(drive) || (near && (drive.waited < SQUEEZE || this.inTheWay(drive))) ? 0 : CRUISE;
    drive.speed += Math.max(-GENTLE * 2 * dt, Math.min(GENTLE * dt, wanted - drive.speed));
    image.x += drive.speed * way * dt;
    const x = image.x - place({ x: 0, y: 0 }).x;
    image.setAlpha(Math.max(0, Math.min(1, (END - x) / 26)));
    if (way > 0 ? x > END : x < START) this.turnRound(drive);
  }

  /** Nobody hoots here. The engine is allowed to clear its throat. */
  private hint(drive: Drive, dt: number): void {
    const before = drive.waited;
    drive.waited += dt;
    if (before >= PATIENCE || drive.waited < PATIENCE) return;
    this.world.audio.beep(0.9);
    this.world.shout(MURMURS[Math.floor(drive.image.x) % MURMURS.length], drive.image, 'A chauffeur');
  }

  private turnRound(drive: Drive): void {
    const { image, way } = drive;
    drive.way = way > 0 ? -1 : 1;
    drive.rest = 7 + image.y % 5;
    image.setPosition(place({ x: drive.way > 0 ? START : END, y: 0 }).x, place({ x: 0, y: ROWS.lanes[drive.way > 0 ? 0 : 1] + 9 }).y).setFrame(drive.way > 0 ? EAST : WEST).setDepth(image.y).setVisible(false);
  }

  private ahead({ image, way }: Drive, { x, y }: Point, high: number, far: number = COURTESY): boolean {
    const gap = (x - image.x) * way;
    return gap > 0 && gap < far && Math.abs(y - image.y) < high;
  }

  /** By whatever he has left in the road, or by the car in front. */
  private held(drive: Drive): boolean {
    const { scooter } = this.world;
    return (scooter.visible && this.ahead(drive, scooter, 16))
      || this.drives.some(other => other !== drive && other.way === drive.way && other.rest <= 0 && this.ahead(drive, other.image, 12, GAP));
  }

  private nearHim(drive: Drive): boolean {
    const { player } = this.world;
    return this.ahead(drive, player, 20) || Math.hypot(player.x - drive.image.x, player.y - drive.image.y) < HALF;
  }

  /** Whether driving on would mean driving over him. */
  private inTheWay({ body, way }: Drive): boolean {
    const him = this.world.player.body as Phaser.Physics.Arcade.Body;
    return him.bottom > body.top + 1 && him.top < body.bottom - 1 && (him.center.x - body.center.x) * way > 0;
  }

  destroy(): void {
    for (const body of [...this.bodies, ...this.drives.map(drive => drive.body)]) this.world.removeWall(body);
  }
}
