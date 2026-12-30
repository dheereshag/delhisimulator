import Phaser from 'phaser';
import { underUmbrella, wearsMask } from '../../comfort.ts';
import { weatherProps } from '../../art/weather.ts';
import { liftOf } from '../../life/body.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { inside, lift } from './flock.ts';
import { openAir } from './openAir.ts';
import type { Shelter } from './shelter.ts';

const POOL = 16;
const CLOTHS = 5;
const INSIDE_OUT = 5;
/** Walking frames come first in every person's sheet: three for each direction. */
const WALKING = 12;
/** One in this many people forgot theirs at home. */
const FORGETFUL = 4;

const hash = (text: string): number => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

type Actor = Phaser.GameObjects.Sprite;

/** Umbrellas for everyone out in the rain, and whatever he has on against the weather. */
export class Wear implements Part {
  private readonly world: World;
  private readonly shelter: Shelter;
  private readonly umbrellas: Phaser.GameObjects.Image[];
  private readonly own: Record<'umbrella' | 'mask' | 'coat' | 'cap', Phaser.GameObjects.Image>;
  private people: Actor[] = [];
  private countIn = 0;
  private flipped = 0;
  private climate: Climate | null = null;

  constructor(world: World, shelter: Shelter) {
    this.world = world;
    this.shelter = shelter;
    const { scene } = world;
    for (const [name, sprite] of Object.entries(weatherProps)) registerSprite(scene, name, sprite);
    const image = (key: string): Phaser.GameObjects.Image => scene.add.image(0, 0, key, 0).setOrigin(0.5, 1).setVisible(false);
    this.umbrellas = Array.from({ length: POOL }, () => image('umbrella'));
    this.own = { umbrella: image('umbrella'), mask: image('aman-mask'), coat: image('aman-coat'), cap: image('aman-cap') };
    // After the physics step, or everything he wears trails a pixel behind him.
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
  }

  destroy(): void {
    this.world.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
  }

  update(dt: number, climate: Climate): void {
    this.climate = climate;
    this.flipped -= dt;
    this.countIn -= dt;
    if (this.countIn > 0) return;
    this.countIn = 1.5;
    this.people = this.world.scene.children.list.filter((child): child is Actor =>
      child instanceof Phaser.GameObjects.Sprite && child.texture.key.startsWith('person-') && hash(child.texture.key) % FORGETFUL !== 0);
    const gust = Math.abs(climate.sky.wind) > 95 && climate.sky.rain > 0.6;
    if (gust && this.flipped < -9 && Math.random() < 0.25) this.flipped = 0.9;
  }

  private follow(): void {
    if (!this.climate) return;
    this.cover(this.climate);
    this.dress(this.climate);
  }

  private cover({ sky, view, outdoors }: Climate): void {
    let used = 0;
    if (outdoors && sky.rain > 0.12) {
      for (const person of this.people) {
        if (used === POOL) break;
        if (!this.getsWet(person) || !inside(view, person.x, person.y, 30)) continue;
        this.hold(this.umbrellas[used++], person, 1 + hash(person.texture.key) % (CLOTHS - 1));
      }
    }
    for (let i = used; i < POOL; i++) this.umbrellas[i].setVisible(false);
  }

  /** On his feet, on the street and not under an awning. Aunty in her corridor needs no umbrella. */
  private getsWet({ active, visible, frame, x, y }: Actor): boolean {
    return active && visible && Number(frame.name) < WALKING && openAir(x, y) && !this.shelter.roofed(x, y);
  }

  private hold(umbrella: Phaser.GameObjects.Image, { x, y, depth }: Actor, frame: number, raised = 0): void {
    umbrella.setPosition(Math.round(x) + 2, Math.round(y) - 9 - raised).setFrame(frame).setVisible(true);
    lift(umbrella, depth + 0.2);
  }

  private dress({ sky, light, outdoors }: Climate): void {
    const { player, state } = this.world;
    const { comfort } = state.life;
    const afoot = player.visible && !player.angle && !state.riding && !state.pushing && Number(player.frame.name) < WALKING;
    const wet = outdoors && sky.rain > 0.08 && !comfort.covered;
    const umbrella = wet && afoot && underUmbrella(state);
    const coat = wet && !umbrella && comfort.raincoat;
    this.wearing('coat', coat && afoot);
    this.wearing('mask', afoot && wearsMask(state) && (sky.smog > 0.12 || sky.dust > 0.1));
    this.wearing('cap', afoot && outdoors && comfort.cap && !umbrella && !coat && light.sun > 0.3);
    if (umbrella) this.hold(this.own.umbrella, player, this.flipped > 0 ? INSIDE_OUT : 0, liftOf(state));
    else this.own.umbrella.setVisible(false);
  }

  private wearing(name: 'coat' | 'mask' | 'cap', on: boolean): void {
    const { player } = this.world;
    const image = this.own[name].setVisible(on);
    if (!on) return;
    image.setFrame(Number(player.frame.name)).setPosition(Math.round(player.x), Math.round(player.y));
    lift(image, player.depth + 0.1);
  }
}
