import type Phaser from 'phaser';
import { LAYOUT, place, type Spot2 } from '../../art/gym/plan.ts';
import { PEOPLE } from '../../life/gym/people.ts';
import type { HouseId } from '../../life/gym.ts';
import type { StationId } from '../../life/gym/training.ts';
import { facingOf, type Facing } from '../gali/actor.ts';
import type { Point, Spot, World } from '../world.ts';
import { GYM_ATLAS, Room } from './room.ts';
import { present, type Post } from './rota.ts';

const ROW: Record<Facing, number> = { down: 0, up: 3, left: 6, right: 9 };
const GAIT = [0, 1, 0, 2];
const SPEED = 26;
const STEP = 9;
/** Seconds a trainer looks at one thing before looking at another. */
const PAUSE = 7;
const PERSONAL_SPACE = 15;
const NEAR = 60;

interface Somebody {
  post: Post;
  image: Phaser.GameObjects.Image;
  spot: Spot;
  facing: Facing;
  walked: number;
  wait: number;
  next: number;
}

/** Whoever is in. Some stand, some walk about and look at people's knees, some are on a machine. */
export class People {
  private all: Somebody[] = [];
  private clock = 0;

  constructor(private readonly world: World, private readonly room: Room, private readonly talk: (who: Post['who'], at: Point) => void) {
    this.settle();
  }

  private get house(): HouseId { return this.room.house; }

  /** Who the time of day has brought in, and who has gone home. */
  settle(): void {
    const due = present(this.world.state, this.house);
    for (const one of this.all.filter(({ post }) => !due.includes(post))) this.leave(one);
    for (const post of due) if (!this.all.some(one => one.post === post)) this.arrive(post);
  }

  private arrive(post: Post): void {
    const { world } = this;
    const { who, on, at, facing = 'down' } = post;
    let image: Phaser.GameObjects.Image;
    if (on) image = this.room.occupy(on.station, who);
    else {
      const { x, y } = place(at![0]);
      image = world.scene.add.image(x, y, GYM_ATLAS, `${who}:${ROW[facing]}`).setOrigin(0.5, 1).setDepth(y);
      world.shadow(image, true);
    }
    const spot = world.addSpot({ id: `gym:${who}`, prompt: `Talk to ${PEOPLE[who]}`, radius: on ? 24 : 30, at: on ? this.beside(on.station) : image, speaker: PEOPLE[who], use: () => this.talk(who, image) });
    this.all.push({ post, image, spot, facing, walked: 0, wait: PAUSE, next: 0 });
  }

  /** Next to the machine, so that the machine itself can still be asked about from the front. */
  private beside(station: StationId): Point {
    const { x, y }: Spot2 = LAYOUT[this.house][station]!;
    return place({ x: x - 24, y: y + 4 });
  }

  private leave({ post, image, spot }: Somebody): void {
    this.world.removeSpot(spot);
    if (post.on) this.room.occupy(post.on.station, null);
    else image.destroy();
    this.all = this.all.filter(one => one.post !== post);
  }

  /** Who is on it, if anybody is. */
  on(station: StationId): Post['who'] | null {
    return this.all.find(({ post }) => post.on?.station === station)?.post.who ?? null;
  }

  where(who: Post['who']): Point | null {
    return this.all.find(({ post }) => post.who === who)?.image ?? null;
  }

  update(dt: number): void {
    this.clock += dt;
    for (const one of this.all) {
      const { post, image } = one;
      if (post.on) this.exercise(image, post.on.station, post.who);
      else this.stroll(one, dt);
    }
  }

  private exercise(image: Phaser.GameObjects.Image, station: StationId, who: string): void {
    const frame = Room.moment(station, who, this.clock);
    if (image.frame.name !== frame) image.setFrame(frame);
  }

  private stroll(one: Somebody, dt: number): void {
    const { post: { at }, image } = one;
    const { player, free } = this.world;
    const [dx, dy] = [player.x - image.x, player.y - image.y];
    const near = Math.hypot(dx, dy);
    if (near < PERSONAL_SPACE || !free) return this.stand(one, near < NEAR ? facingOf(dx, dy) : one.facing);
    if (at!.length < 2) return this.stand(one, near < NEAR ? facingOf(dx, dy) : one.post.facing ?? 'down');
    one.wait -= dt;
    if (one.wait > 0) return this.stand(one, near < NEAR ? facingOf(dx, dy) : one.facing);
    this.walk(one, dt);
  }

  private walk(one: Somebody, dt: number): void {
    const { post: { at }, image } = one;
    const goal = place(at![(one.next + 1) % at!.length]);
    const [dx, dy] = [goal.x - image.x, goal.y - image.y];
    const left = Math.hypot(dx, dy);
    if (left < 1) {
      one.next++;
      one.wait = PAUSE + (one.next % 3) * 2;
      return;
    }
    const step = Math.min(left, SPEED * dt);
    one.walked += step;
    one.facing = facingOf(dx, dy);
    image.setPosition(image.x + dx / left * step, image.y + dy / left * step).setDepth(image.y);
    this.show(one, ROW[one.facing] + GAIT[Math.floor(one.walked / STEP) % 4]);
  }

  private stand(one: Somebody, facing: Facing): void {
    one.facing = facing;
    this.show(one, ROW[facing]);
  }

  private show({ post, image }: Somebody, frame: number): void {
    const name = `${post.who}:${frame}`;
    if (image.frame.name !== name) image.setFrame(name).setOrigin(0.5, 1);
  }

  destroy(): void {
    for (const one of [...this.all]) this.leave(one);
  }
}
