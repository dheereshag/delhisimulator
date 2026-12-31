import type Phaser from 'phaser';
import { little, littleKey } from '../../art/dating/little.ts';
import { clothesFor } from '../../art/dating/wardrobe.ts';
import { companionOf, eveningFor, remarked, remarkOn, spendEvening } from '../../life/abroad/company.ts';
import { isLand } from '../../life/abroad.ts';
import { nameOf } from '../../life/dating/people.ts';
import type { WomanId } from '../../life/dating/state.ts';
import { flightsOf } from '../../life/flights/state.ts';
import { stageAt } from '../../places.ts';
import { registerSprite } from '../../textures.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { pass } from '../trips/pass.ts';
import { Teller } from '../trips/teller.ts';
import type { Point, Spot, World } from '../world.ts';

/** She walks where he has walked: a crumb every few pixels, and so many of them between the two. */
const CRUMB = 5;
const BEHIND = 4;
/** Further than this he has not walked, but gone through a door. */
const LOST = 90;
const BESIDE = 17;
const PACE = { least: 40, catchUp: 4.5 } as const;
/** Seconds in which nobody has moved or spoken before she says something. */
const PAUSE = 1.6;
const REACH = 34;

export const drawHer = (world: World, who: WomanId): string => {
  const clothes = clothesFor(who, 'out', world.state.day);
  const key = littleKey(who, clothes);
  registerSprite(world.scene, key, little(who, clothes));
  return key;
};

/** Whoever has come along, two steps behind him through airports and abroad, with thoughts of her own. */
export class Companion {
  private her: { who: WomanId; image: Phaser.GameObjects.Image; spot: Spot } | null = null;
  private readonly teller: Teller;
  private trail: Point[] = [];
  private walked = 0;
  private still = 0;

  constructor(private readonly world: World) {
    this.teller = new Teller(world);
  }

  private get place(): string {
    const { state, player } = this.world;
    const stage = stageAt(player.x, player.y);
    return stage === 'airport' ? flightsOf(state).step : stage && isLand(stage) ? stage : '';
  }

  update(dt: number): void {
    const { place, her } = this;
    const who = place && this.world.player.visible ? companionOf(this.world.state) : null;
    if (who !== (her?.who ?? null)) this.change(who);
    if (!this.her) return;
    this.follow(this.her.image, dt);
    this.think(place, dt);
  }

  private change(who: WomanId | null): void {
    this.leave();
    if (!who) return;
    const { world } = this;
    const { x, y } = world.player;
    const image = world.scene.add.image(x - BESIDE, y, drawHer(world, who), 0).setOrigin(0.5, 1).setDepth(y).setName('companion');
    world.shadow(image, true);
    const spot = world.addSpot({ id: 'companion', at: image, radius: REACH, prompt: () => this.offer, speaker: nameOf(who), use: () => this.evening() });
    this.her = { who, image, spot };
  }

  // --- Two steps behind ---

  private follow(image: Phaser.GameObjects.Image, dt: number): void {
    const { player } = this.world;
    if (Math.hypot(player.x - image.x, player.y - image.y) > LOST) return this.join(image);
    const last = this.trail.at(-1);
    if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= CRUMB) this.trail.push({ x: player.x, y: player.y });
    if (this.trail.length <= BEHIND) return this.rest(image);
    this.step(image, this.trail[0], dt);
  }

  private step(image: Phaser.GameObjects.Image, to: Point, dt: number): void {
    const [dx, dy] = [to.x - image.x, to.y - image.y];
    const left = Math.hypot(dx, dy);
    const pace = Math.max(PACE.least, this.trail.length * CRUMB * PACE.catchUp);
    const share = left > 0 ? Math.min(1, pace * dt / left) : 1;
    this.walked += dt;
    image.setPosition(image.x + dx * share, image.y + dy * share).setDepth(image.y);
    if (left > 0.5) image.setFrame(personFrame(directionOf(dx, dy), this.walked));
    if (share === 1) this.trail.shift();
  }

  private join(image: Phaser.GameObjects.Image): void {
    const { x, y } = this.world.player;
    this.trail = [];
    image.setPosition(x - BESIDE, y).setDepth(y);
  }

  private rest(image: Phaser.GameObjects.Image): void {
    const { player } = this.world;
    this.walked = 0;
    image.setFrame(personFrame(directionOf(player.x - image.x, player.y - image.y), 0));
  }

  // --- What she thinks of it ---

  private think(place: string, dt: number): void {
    const { world, her } = this;
    const quiet = world.free && !world.state.speech && world.player.body!.velocity.length() < 4;
    this.still = quiet ? this.still + dt : 0;
    if (this.still < PAUSE || !her) return;
    const words = remarkOn(world.state, place);
    if (!words) return;
    this.still = 0;
    world.apply(state => remarked(state, place));
    world.shout(words, her.image, nameOf(her.who), 2200 + words.length * 48);
  }

  private get offer(): string | null {
    return eveningFor(this.world.state)?.title ?? null;
  }

  private evening(): void {
    const { world, her, teller } = this;
    const evening = eveningFor(world.state);
    if (!evening || !her) return;
    const voice = { name: nameOf(her.who), at: her.image };
    teller.tell(evening.before, voice, () => pass(world, spendEvening, () => teller.tell(evening.after, voice, () => {
      world.toast(`An evening with ${voice.name}`, { icon: 'heart', tone: 'gold', text: 'It is not in the guide, and there is no photograph.' });
    })));
  }

  private leave(): void {
    if (!this.her) return;
    this.world.removeSpot(this.her.spot);
    this.her.image.destroy();
    this.her = null;
    this.trail = [];
  }

  destroy(): void {
    this.teller.destroy();
    this.leave();
  }
}
