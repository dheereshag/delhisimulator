import type { CatPose } from '../../art/cats.ts';
import { catKnown, type CatId } from '../../life/cats.ts';
import { speedOf } from '../../riding.ts';
import { skyAt } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import { Cat } from './cat.ts';
import { apart, clearPath } from './ground.ts';
import { postNow, type Post } from './posts.ts';

const DOG = 46;
const SCOOTER = 40;
const FLIGHT = 78;
/** Seconds of standing sideways before the running starts. */
const BLUFF = 0.8;
/** How long it goes along with him, and how far from its own place. */
const FRIENDLY = 26;
const LEASH = 230;

const ON_TOP: readonly CatPose[] = ['sleep', 'sleep', 'loaf', 'sleep', 'wash', 'sit'];
const BELOW: readonly CatPose[] = ['loaf', 'sit', 'wash', 'stretch', 'blink', 'loaf'];

/** A cat with an address, an opinion about the weather, and nobody to answer to. */
export class Stray {
  readonly cat: Cat;
  private post: Post;
  private left = 3 + Math.random() * 6;
  private bluff = 0;
  private escort = 0;
  private busy = false;

  constructor(private readonly world: World, readonly id: CatId) {
    this.cat = new Cat(id, world);
    this.post = this.wanted();
    this.settle();
  }

  private wanted(): Post {
    const { day, minuteOfDay } = this.world.state;
    return postNow(this.id, day, minuteOfDay, skyAt(day, minuteOfDay).rain);
  }

  private settle(): void {
    this.cat.put(this.post, this.post.lift || this.post.roof ? 'loaf' : 'sit');
  }

  /** Something is going on with him, such as a saucer. */
  hold(busy: boolean): void { this.busy = busy; }
  get held(): boolean { return this.busy; }

  /** `seen` is whether anybody could be watching, and `dog` the nearest one. */
  update(dt: number, seen: boolean, dog: Point | null): void {
    const { cat } = this;
    cat.show(seen);
    const wanted = this.wanted();
    if (!seen) {
      if (wanted !== this.post || cat.moving) [this.post, this.escort] = [wanted, 0];
      return this.settle();
    }
    if (wanted !== this.post && !this.busy && !this.escort) this.move(wanted);
    if (!this.busy) this.live(dt, dog);
    cat.update(dt);
  }

  /** From here to there on foot when there is a way, and otherwise the next time nobody is looking. */
  private move(to: Post): void {
    if (!clearPath(this.world, this.cat, to)) return;
    this.post = to;
    this.cat.go(to, { lift: to.lift, run: !!to.roof, then: () => { this.cat.under = !!to.under; this.cat.hold('loaf'); } });
  }

  private live(dt: number, dog: Point | null): void {
    const { cat, world } = this;
    if (this.bluff > 0) return this.frightened(dt, dog);
    if (cat.moving) return;
    if (cat.lift === 0 && !cat.under && dog && apart(dog, cat) < DOG) return this.startle(dog);
    if (cat.lift === 0 && world.state.riding && speedOf(world.motion) > 50 && apart(world.player, cat) < SCOOTER) return this.flee(world.player);
    if (this.escort > 0) return this.accompany(dt);
    this.left -= dt;
    if (this.left > 0) return;
    this.left = 4 + Math.random() * 9;
    this.idle();
  }

  private idle(): void {
    const { cat, post } = this;
    if (cat.lift > 0 || cat.under) return cat.hold(ON_TOP[Math.floor(Math.random() * ON_TOP.length)]);
    if (apart(cat, post) > 40) return this.home();
    if (Math.random() < 0.35 && !post.roof) return this.stroll();
    cat.hold(BELOW[Math.floor(Math.random() * BELOW.length)]);
  }

  private stroll(): void {
    const { cat, post, world } = this;
    const to = { x: post.x + Math.random() * 56 - 28, y: post.y + Math.random() * 10 - 5 };
    if (clearPath(world, cat, to)) cat.go(to);
  }

  private home(): void {
    const { cat, post } = this;
    if (clearPath(this.world, cat, post)) cat.go(post, { lift: post.lift });
  }

  // --- Dogs, and other things in a hurry ---

  private startle(dog: Point): void {
    this.bluff = BLUFF;
    this.cat.look(dog);
    this.cat.hold('arch');
  }

  private frightened(dt: number, dog: Point | null): void {
    this.bluff -= dt;
    if (this.bluff <= 0) this.flee(dog ?? this.world.player);
  }

  private flee(from: Point): void {
    const { cat, world } = this;
    const away = Math.atan2(cat.y - from.y, cat.x - from.x);
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const to = { x: cat.x + Math.cos(away + turn) * FLIGHT, y: cat.y + Math.sin(away + turn) * FLIGHT };
      if (clearPath(world, cat, to)) return cat.go(to, { run: true });
    }
    this.left = 2;
  }

  // --- Along with him ---

  /** It goes with him for a little, if it knows him. */
  befriend(): void {
    if (catKnown(this.world.state, this.id).trust > 2) this.escort = FRIENDLY;
  }

  private accompany(dt: number): void {
    const { cat, world: { player, state } } = this;
    this.escort -= dt;
    const far = apart(cat, player);
    if (state.riding || !player.visible || far > 130 || apart(cat, this.post) > LEASH) this.escort = 0;
    else if (far > 26 && clearPath(this.world, cat, player)) {
      const step = Math.min(26, far - 18) / far;
      cat.go({ x: cat.x + (player.x - cat.x) * step, y: cat.y + (player.y + 1 - cat.y) * step }, { run: far > 60 });
    } else cat.hold(far < 24 ? 'rub' : 'sit');
  }

  destroy(): void { this.cat.destroy(); }
}
