import type Phaser from 'phaser';
import { CAST, type CastId } from '../../art/gig/cast.ts';
import { bagSheet, jacketSheet, overlayFrame, pillionSheet, vestSprite } from '../../art/gig/pillion.ts';
import type { Sprite } from '../../art/pix.ts';
import { figureOf } from '../../life/body.ts';
import { owns } from '../../life/flat.ts';
import { inCar, kickStarted } from '../../life/garage.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, World } from '../world.ts';
import { BELONGINGS, Bystander } from './bystander.ts';

const GOLD = 2;
const EARSHOT = 90;

interface Layer { key: string; art: () => Sprite; shown: () => boolean }

/** What he carries and wears for work, drawn over him wherever he goes: jacket, bag and whoever sits behind. */
export class Rig {
  /** Who is on the back seat. */
  passenger: CastId | null = null;
  /** Has something in the bag. */
  loaded = false;
  private readonly world: World;
  private readonly riding: Phaser.GameObjects.Image[];
  private readonly walking: Phaser.GameObjects.Image;
  private readonly packet: Phaser.GameObjects.Image;
  /** The passenger, on their feet while he is off the scooter. */
  private standing: Bystander | null = null;

  constructor(world: World) {
    this.world = world;
    this.riding = this.layers().map(() => world.scene.add.image(0, 0, 'zaldi-packet', 0).setVisible(false));
    this.walking = world.scene.add.image(0, 0, 'zaldi-packet', 0).setVisible(false);
    this.packet = world.scene.add.image(0, 0, 'zaldi-packet', 0).setOrigin(0.5, 1).setVisible(false);
    world.scene.events.on('postupdate', this.follow, this);
  }

  /** From the skin outwards. */
  private layers(): Layer[] {
    const { passenger } = this;
    // It is bolted on to the old scooter. On anything newer he carries the bag.
    const box = owns(this.world.state, 'box') && kickStarted(this.world.state);
    const figure = figureOf(this.world.state);
    return [
      { key: `zaldi-jacket-${figure.build}-${figure.look.height}${box ? '-box' : ''}`, art: () => jacketSheet(box, figure), shown: () => this.jacket },
      { key: 'zaldi-bag', art: bagSheet, shown: () => this.loaded && !passenger && !box },
      { key: 'zaldi-pillion-' + passenger, art: () => pillionSheet(CAST[passenger!], passenger === 'gopal'), shown: () => !!passenger },
    ];
  }

  private get jacket(): boolean {
    return this.world.state.life.gig.tier >= GOLD;
  }

  /** Whether whoever paid for the ride is close enough to be told that this is it. */
  get together(): boolean {
    const { world: { state, player }, standing } = this;
    return state.riding || (!!standing && Math.hypot(player.x - standing.sprite.x, player.y - standing.sprite.y) < EARSHOT);
  }

  /** Where the passenger stands, or would after getting off. */
  get kerb(): Point {
    const { world: { player }, standing } = this;
    return standing ? { x: standing.sprite.x, y: standing.sprite.y } : { x: player.x - 22, y: player.y + 6 };
  }

  update(dt: number): void {
    const { passenger, world: { state, scooter, player } } = this;
    this.standing?.update(dt);
    if (state.pushing) this.standing?.follow(player, dt);
    if (!!this.standing === (!!passenger && !state.riding)) return;
    this.standing?.destroy();
    this.standing = this.standing ? null : new Bystander(this.world, passenger!, { x: scooter.x - 24, y: scooter.y + 3 }, { mood: 'waiting', set: BELONGINGS[passenger!] });
  }

  private follow(): void {
    const { player, state } = this.world;
    const riding = state.riding && player.visible && !inCar(state);
    this.layers().forEach((layer, i) => this.wear(this.riding[i], layer, riding));
    this.dress(player.visible && !state.riding && !state.pushing && state.zone === 'street');
  }

  private wear(image: Phaser.GameObjects.Image, { key, art, shown }: Layer, riding: boolean): void {
    const { player, scene } = this.world;
    const frame = Number(player.frame.name);
    image.setVisible(riding && shown());
    if (!image.visible) return;
    if (!scene.textures.exists(key)) registerSprite(scene, key, art());
    image.setTexture(key, overlayFrame(frame)).setOrigin(player.originX, player.originY).setPosition(player.x, player.y).setDepth(player.depth + 0.1);
  }

  /** On foot: the jacket over his shirt, and the packet in his hand. */
  private dress(shown: boolean): void {
    const { player } = this.world;
    const frame = Number(player.frame.name);
    const dir = Math.floor(frame / 3);
    this.walking.setVisible(shown && this.jacket && frame < 12);
    if (this.walking.visible) this.walking.setTexture(this.vest(), frame).setOrigin(player.originX, player.originY).setPosition(player.x, player.y).setDepth(player.depth + 0.1);
    this.packet.setVisible(shown && this.loaded);
    if (this.packet.visible) this.packet.setPosition(player.x + ([7, -7, -6, 6][dir] ?? 7), player.y - 3 - (frame % 3 ? 1 : 0)).setDepth(player.depth + (dir === 1 ? -0.1 : 0.2));
  }

  private vest(): string {
    const { scene, state } = this.world;
    const figure = figureOf(state);
    const key = `zaldi-vest-${figure.build}-${figure.look.height}`;
    if (!scene.textures.exists(key)) registerSprite(scene, key, vestSprite(figure));
    return key;
  }

  destroy(): void {
    this.world.scene.events.off('postupdate', this.follow, this);
    this.standing?.destroy();
    for (const image of [...this.riding, this.walking, this.packet]) image.destroy();
  }
}
