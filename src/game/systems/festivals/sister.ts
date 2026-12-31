import Phaser from 'phaser';
import { family } from '../../art/friends.ts';
import { overlayFrame, pillionSheet } from '../../art/gig/pillion.ts';
import { inCar } from '../../life/garage.ts';
import { registerSprite } from '../../textures.ts';
import type { FacingDir } from '../../types.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { Trail } from '../social/trail.ts';
import type { Point, World } from '../world.ts';

const [WALKS, RIDES] = ['festival-guddi', 'festival-guddi-pillion'];
/** She stays this far behind him, and runs when it is much more. */
const ELBOW = 22;
const PACE = { stroll: 60, run: 96 } as const;

/** Guddi, for one day: at the station with a suitcase, at his elbow, or on the back seat, pointing at things. */
export class Sister implements Point {
  private readonly world: World;
  private readonly body: Phaser.GameObjects.Sprite;
  private readonly seated: Phaser.GameObjects.Image;
  private trail: Trail | null = null;
  private facing: FacingDir = 'down';
  private walked = 0;
  here = false;

  constructor(world: World, readonly station: Point) {
    this.world = world;
    registerSprite(world.scene, WALKS, family.guddi);
    if (!world.scene.textures.exists(RIDES)) registerSprite(world.scene, RIDES, pillionSheet({ shirt: '#f0c04a', pants: '#34507a', skin: '#a87048' }));
    this.body = world.scene.add.sprite(station.x, station.y, WALKS, 0).setOrigin(0.5, 1).setDepth(station.y).setVisible(false);
    this.seated = world.scene.add.image(0, 0, RIDES, 0).setVisible(false);
    world.shadow(this.body, true);
    world.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.ride, this);
  }

  get x(): number { return this.body.x; }
  get y(): number { return this.body.y; }
  /** Where her words hang. */
  get head(): Point { return this.world.state.riding ? { x: this.world.player.x, y: this.world.player.y - 36 } : { x: this.x, y: this.y - 26 }; }

  /** At his elbow from now on. */
  follow(): void {
    this.trail = new Trail(this);
  }

  say(words: string, ms = 4200): void {
    this.world.shout(words, this.head, 'Guddi', ms);
  }

  update(dt: number): void {
    const { player, state } = this.world;
    this.body.setVisible(this.here && !state.riding && state.zone !== 'office');
    if (!this.here) return;
    const moved = this.trail ? this.walk(this.trail, dt) : null;
    const [dx, dy] = moved ? [moved.x, moved.y] : [player.x - this.x, player.y - this.y];
    this.walked = moved ? this.walked + dt : 0;
    if (moved || Math.hypot(dx, dy) > 4) this.facing = directionOf(dx, dy);
    this.body.setDepth(this.y).setFrame(personFrame(this.facing, this.walked));
  }

  private walk(trail: Trail, dt: number): Point | null {
    const { player } = this.world;
    if (!trail.lead(player)) trail.jump({ x: player.x - 12, y: player.y + 2 });
    const slack = Math.max(0, trail.behind - ELBOW);
    const step = trail.advance(Math.min(slack, (slack > 26 ? PACE.run : PACE.stroll) * dt));
    this.body.setPosition(trail.x, trail.y);
    return Math.hypot(step.x, step.y) > 0.05 ? step : null;
  }

  private ride(): void {
    const { state, player } = this.world;
    this.seated.setVisible(this.here && !!this.trail && state.riding && player.visible && !inCar(state));
    if (!this.seated.visible) return;
    this.seated.setFrame(overlayFrame(Number(player.frame.name))).setOrigin(player.originX, player.originY).setPosition(player.x, player.y).setDepth(player.depth + 0.1);
  }

  destroy(): void {
    this.world.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.ride, this);
    this.body.destroy();
    this.seated.destroy();
  }
}
