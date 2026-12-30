import type Phaser from 'phaser';
import { approach, APPROACH, nameWall } from '../../art/enclave/approach.ts';
import { things } from '../../art/enclave/things.ts';
import { ARRIVE, place, within } from '../../art/enclave/plan.ts';
import { PLACES } from '../../places.ts';
import { registerSprite } from '../../textures.ts';
import { wanted } from '../gali/wanted.ts';
import type { Point, World } from '../world.ts';

/** Where the road leaves the map, on the city's side. */
const EDGE = { x: 2168, y: PLACES.enclave.door.y } as const;
const FADE = 170;
const NEAR = 420;
/** Slow enough that the pole at the gate is a bump and not a hospital. */
const CALM = 110;

/** Trees on both sides, the same distance apart, which is the first sign. */
const TREES = [1920, 1984, 2048, 2112, 2176] as const;

export class Doors {
  private moving = false;
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];

  constructor(private readonly world: World, private readonly arrive: () => void) {
    const { scene } = world;
    registerSprite(scene, 'enclave-approach', approach);
    registerSprite(scene, 'enclave-name', nameWall);
    for (const id of ['shade', 'lamp'] as const) registerSprite(scene, 'enclave-' + id, things[id]);
    scene.add.image(APPROACH.x, APPROACH.y, 'enclave-approach', 0).setOrigin(0).setDepth(0.79);
    for (const [i, x] of TREES.entries()) {
      this.stand('enclave-shade', x, APPROACH.y + 13);
      this.stand('enclave-shade', x + 20, APPROACH.y + APPROACH.h - 1);
      if (i % 2) this.lamp(x - 30);
    }
    this.stand('enclave-name', 1946, APPROACH.y + APPROACH.h + 2);
  }

  private stand(key: string, x: number, y: number): void {
    this.world.shadow(this.world.scene.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(y));
    this.bodies.push(this.world.addWall([x - 4, y - 5, 8, 5]));
  }

  private lamp(x: number): void {
    const y = EDGE.y - 46;
    this.stand('enclave-lamp', x, y);
    this.world.glow(x, y - 37, 1.1, { tint: 0xffd59a });
  }

  /** Close enough to start sweeping. */
  get near(): boolean {
    const { x, y } = this.world.player;
    return Math.hypot(x - EDGE.x, y - EDGE.y) < NEAR || within(this.world.player);
  }

  update(): void {
    const { world } = this;
    if (this.moving || !world.free) return;
    const { x, y, body } = world.player;
    const going = (body as Phaser.Physics.Arcade.Body).velocity.x || wanted(world).x;
    if (x > EDGE.x && Math.abs(y - EDGE.y) < 56 && going > 0) return this.pass(place({ x: ARRIVE.x, y: ARRIVE.y + (y - EDGE.y) * 0.5 }), this.arrive);
    if (!within(world.player)) return;
    if (x < place(ARRIVE).x - 12 && going < 0) this.pass({ x: EDGE.x - 14, y: EDGE.y - 20 });
  }

  pass({ x, y }: Point, then: () => void = () => {}): void {
    if (this.moving) return;
    this.moving = true;
    const { scene, motion } = this.world;
    const speed = Math.min(CALM, Math.hypot(motion.vx, motion.vy));
    // At full speed the edge of the map would come before the end of the fade.
    this.world.occupy(true);
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    scene.time.delayedCall(FADE + 20, () => {
      this.world.occupy(false);
      this.world.rideTo(x, y);
      if (this.world.state.riding) this.roll(speed, within({ x, y }) ? 1 : -1);
      then();
      scene.cameras.main.fadeIn(FADE, 12, 10, 8);
      this.moving = false;
    });
  }

  /** The road goes on, and so does he, but slowly: there is a barrier ahead, or the ring. */
  private roll(speed: number, way: 1 | -1): void {
    const { motion, player } = this.world;
    Object.assign(motion, { heading: way > 0 ? 0 : Math.PI, vx: way * speed });
    player.setVelocity(way * speed, 0);
  }

  destroy(): void {
    for (const body of this.bodies) this.world.removeWall(body);
  }
}
