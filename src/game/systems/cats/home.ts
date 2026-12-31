import type Phaser from 'phaser';
import { breakables } from '../../art/flowers.ts';
import { clumsy, greeted, greetsNow, housemate, knockedOver, nextBreakable, profile, type CatId } from '../../life/cats.ts';
import { flowersOf } from '../../life/flowers.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, World } from '../world.ts';
import { Cat } from './cat.ts';
import { apart } from './ground.ts';

/** Seconds he has to be in before something goes over the edge. */
const PATIENCE = 22;
const MATTRESS = 9;
const TABLE = 9;

const DOG_LINES = [
  'They have looked at each other for a full minute, like two companies before a merger.', 'She got the sack. He got everything that is not the sack.', 'The dog has moved over. The cat has moved over too, in the same direction.',
] as const;

/** The one who lives with him: on his bed, on his table, and at the door when he comes. */
export class HomeCat {
  cat: Cat | null = null;
  private inside = false;
  private since = 0;
  private left = 6;
  private busy = false;
  private metDog = -1;

  constructor(private readonly world: World) {
    for (const [key, sprite] of Object.entries(breakables)) registerSprite(world.scene, key, sprite);
  }

  hold(busy: boolean): void { this.busy = busy; }

  private get bed(): Point { return this.world.prop('bed') ?? { x: 44, y: 129 }; }
  private get pillow(): Point { return { x: this.bed.x, y: this.bed.y - 1 }; }

  private who(): Cat | null {
    const id = housemate(this.world.state);
    if (this.cat?.id !== id) {
      this.cat?.destroy();
      this.cat = id ? new Cat(id, this.world).put({ ...this.pillow, lift: MATTRESS }, 'sleep') : null;
    }
    return this.cat;
  }

  update(dt: number): void {
    const cat = this.who();
    if (!cat) return;
    const { zone } = this.world.state;
    const here = zone === 'room';
    cat.show(here);
    if (!here) return void (this.inside = false);
    if (!this.inside) this.enter(cat);
    this.since += dt;
    if (!this.busy) this.live(dt, cat);
    cat.update(dt);
  }

  private enter(cat: Cat): void {
    [this.inside, this.since, this.busy] = [true, 0, false];
    cat.put({ ...this.pillow, lift: MATTRESS }, 'sleep');
    if (greetsNow(this.world.state) && this.world.state.phase === 'exploring') this.greet(cat);
  }

  /** Down off the bed and once round his legs, and then it was never here. */
  private greet(cat: Cat): void {
    const { world, world: { player } } = this;
    this.busy = true;
    const { name } = profile(cat.id);
    world.audio.cue('meow', { volume: 0.12 });
    cat.go({ x: player.x + (player.x > cat.x ? -9 : 9), y: player.y + 1 }, { run: true, then: () => {
      cat.look(player);
      cat.hold('rub');
      world.audio.cue('purr', { volume: 0.12 });
      world.apply(greeted);
      world.float(`${name} · Fun +5`, 'good', cat);
      world.scene.time.delayedCall(2800, () => { this.busy = false; this.left = 3; });
    } });
  }

  private live(dt: number, cat: Cat): void {
    if (cat.moving) return;
    this.left -= dt;
    const dog = this.dog();
    if (dog && this.metDog !== this.world.state.day && apart(dog, cat) < 60) return this.faceDog(cat, dog);
    if (this.since > PATIENCE && this.tempted) return this.knock(cat);
    if (this.left > 0) return;
    this.left = 7 + Math.random() * 12;
    this.idle(cat, dog);
  }

  /** Something stands on the table, and there is still an edge. Flowers are left alone. Everybody has a line. */
  private get tempted(): boolean {
    const { world } = this;
    return clumsy(world.state) && world.free && !flowersOf(world.state).glass.length && !!world.prop('side-table')?.visible;
  }

  private idle(cat: Cat, dog: Phaser.GameObjects.Image | null): void {
    const roll = Math.random();
    if (cat.lift > 0) {
      if (roll < 0.7) return cat.hold((['sleep', 'sleep', 'wash', 'loaf'] as const)[Math.floor(roll / 0.7 * 4)]);
      return this.visit(cat, dog);
    }
    if (roll < 0.45) return cat.go(this.pillow, { lift: MATTRESS, then: () => cat.hold('loaf') });
    cat.hold((['wash', 'stretch', 'loaf', 'sit'] as const)[Math.floor(roll * 4)]);
  }

  /** The floor in front of the bed, or whatever the dog thought was his. */
  private visit(cat: Cat, dog: Phaser.GameObjects.Image | null): void {
    const { player } = this.world;
    if (dog) return cat.go({ x: dog.x - 14, y: dog.y }, { then: () => cat.hold('loaf') });
    cat.go({ x: this.bed.x + 24 + Math.random() * 20, y: Math.min(this.bed.y + 8, Math.max(this.bed.y - 6, player.y)) }, { then: () => cat.hold('stretch') });
  }

  // --- The other one ---

  private dog(): Phaser.GameObjects.Image | null {
    return (this.world.scene.children.list as Phaser.GameObjects.Image[]).find(({ texture, visible }) => visible && texture?.key === 'dog-his') ?? null;
  }

  private faceDog(cat: Cat, dog: Point): void {
    const { world } = this;
    this.metDog = world.state.day;
    this.busy = true;
    cat.look(dog);
    cat.hold('arch');
    world.scene.time.delayedCall(1500, () => {
      cat.hold('sit');
      this.busy = false;
      if (world.free && !world.state.speech) world.speak(DOG_LINES[world.state.day % DOG_LINES.length], 4200);
    });
  }

  // --- Gravity ---

  private knock(cat: Cat): void {
    const { world } = this;
    const table = world.prop('side-table')!;
    this.busy = true;
    const thing = nextBreakable(world.state);
    const image = world.scene.add.image(table.x + 5, table.y - TABLE + 1, 'break-' + thing.id, 0).setOrigin(0.5, 1).setDepth(table.y + 3);
    cat.go({ x: table.x - 3, y: table.y + 1 }, { lift: TABLE, then: () => {
      cat.look(image);
      cat.hold('paw');
      world.audio.cue('tick', { volume: 0.05 });
      world.scene.time.delayedCall(1500, () => this.fall(cat, image, thing.line));
    } });
  }

  private fall(cat: Cat, image: Phaser.GameObjects.Image, line: string): void {
    const { world, world: { scene } } = this;
    scene.tweens.add({
      targets: image, x: image.x + 9, y: image.y + 19, duration: 330, ease: 'Quad.easeIn', onComplete: () => {
        image.setFrame(1);
        world.audio.cue('clank', { volume: 0.1, rate: 1.5 });
        world.apply(knockedOver);
        world.speak(line, 4200);
        cat.look(world.player);
        cat.hold('sit');
        scene.time.delayedCall(2600, () => { this.busy = false; this.left = 1; });
        scene.tweens.add({ targets: image, alpha: 0, delay: 40_000, duration: 800, onComplete: () => image.destroy() });
      },
    });
  }

  destroy(): void { this.cat?.destroy(); }

  /** Whose turn it is, for the hand that wants to stroke somebody. */
  near(at: Point, reach: number): { id: CatId; cat: Cat } | null {
    const { cat } = this;
    return cat?.image.visible && !this.busy && Math.hypot(at.x - cat.x, at.y - cat.y) < reach ? { id: cat.id, cat } : null;
  }
}
