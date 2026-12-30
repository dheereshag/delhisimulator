import type Phaser from 'phaser';
import { inVest } from '../../art/gym/regulars.ts';
import { clothesOf } from '../../art/hero.ts';
import { backOf, DISH, dishes, front, PANEL, steam } from '../../art/treats/dishes.ts';
import { COUNTER, SEAT } from '../../art/treats/eater.ts';
import { figureOf } from '../../life/body.ts';
import { dishOf, type DishId } from '../../life/treats/food.ts';
import type { Eater } from '../../minigames/golgappa/contest.ts';
import { Sitting } from '../../minigames/golgappa/sitting.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';

/** Seconds from the plate to the mouth and back. */
const BITE = 0.72;
const REACH = 0.3;
/** How long he stands there with it afterwards. */
const AFTER = 0.9;
const BURNING = 1.9;
/** Over his head, out of the way of the stall, and under whatever is being announced at the top. */
const [OVERHEAD, HEADROOM] = [44, 46];
const DEPTH = DEPTH_AIR + 2;
const DRAWN = 1 / 30;
const WET = new Set<DishId>(['lassi', 'soup', 'falooda']);
const COLD = new Set<DishId>(['lassi', 'kulfi', 'falooda', 'crisps', 'leaf']);

const hungry = (): Eater => ({ hand: { doing: 'empty' }, fill: 0, soft: 0, big: false, plate: 0, heat: 0, frozen: 0, score: 0, eaten: 0 });

/** One plate and one face, from close by, until there is nothing left on it. */
export class Plateful {
  private readonly world: World;
  private readonly eater = hungry();
  private readonly him: Sitting;
  private readonly parts: Phaser.GameObjects.Image[] = [];
  private readonly dish: Phaser.GameObjects.Image;
  private readonly smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly id: DishId;
  private readonly burn: number;
  private readonly done: () => void;
  private time = -0.35;
  private bites = 0;
  private frameIn = 0;

  constructor(world: World, id: DishId, burn: number, done: () => void) {
    [this.world, this.id, this.burn, this.done] = [world, id, burn, done];
    const { scene, player, state } = world;
    const { stall } = dishOf(id);
    for (const [key, sprite] of Object.entries({ ['dish-' + id]: dishes[id], ['stall-back-' + stall]: backOf(stall), 'stall-front': front, 'dish-steam': steam })) registerSprite(scene, key, sprite);
    const view = scene.cameras.main.worldView;
    const x = Math.round(Math.max(view.x + PANEL.w / 2 + 4, Math.min(view.right - PANEL.w / 2 - 4, player.x)));
    const bottom = Math.round(Math.max(view.y + PANEL.h + HEADROOM, player.y - OVERHEAD));
    const steel = bottom - 4 - PANEL.counter;
    const put = (key: string, dx: number, y: number, depth: number) => {
      const image = scene.add.image(x + dx, y, key, 0).setOrigin(0.5, 1).setDepth(depth);
      this.parts.push(image);
      return image;
    };
    put('stall-back-' + stall, 0, bottom, DEPTH);
    const figure = figureOf(state);
    const himself = inVest(figure);
    this.him = new Sitting(scene, 'plateful-body', { ...himself, kit: { ...himself.kit, top: clothesOf(figure).shirt, sleeve: figure.outfit === 'casual' ? 0.36 : 1 } }, 0.12, x - 6, steel + COUNTER, DEPTH + 1);
    this.him.image.setCrop(0, 0, SEAT.w, SEAT.foot[1] - COUNTER);
    this.parts.push(this.him.image);
    put('stall-front', 0, bottom - 4, DEPTH + 2);
    this.dish = put('dish-' + id, 8, steel + 17, DEPTH + 3);
    this.smoke = scene.add.particles(0, 0, 'dish-steam', { frame: [0, 1, 2], speedY: { min: -20, max: -9 }, speedX: { min: -5, max: 5 }, lifespan: 1300, alpha: { start: 0.9, end: 0 }, frequency: COLD.has(id) ? -1 : 130, emitting: !COLD.has(id) }).setDepth(DEPTH + 4);
    this.smoke.setPosition(x + 8 + (Math.random() - 0.5) * 20, steel - 4);
    this.him.draw(this.eater);
  }

  private get end(): number {
    return DISH.bites * BITE + (this.burn > 0.4 ? BURNING : AFTER);
  }

  update(dt: number): void {
    this.time += dt;
    const turn = Math.max(0, this.time) / BITE;
    const inBite = this.time - this.bites * BITE;
    this.eater.hand = this.bites < DISH.bites && inBite > 0 && inBite < REACH ? { doing: 'dipping', pot: 'mint' } : { doing: 'empty' };
    if (this.bites < DISH.bites && turn >= this.bites + REACH / BITE) this.bite();
    if (this.time > DISH.bites * BITE && this.burn > 0.4) this.eater.frozen = 1;
    this.him.step(dt, this.eater);
    if ((this.frameIn -= dt) <= 0) {
      this.frameIn = DRAWN;
      this.him.draw(this.eater, this.bites === DISH.bites ? 'won' : 'calm');
    }
    if (this.time > this.end) this.finish();
  }

  private bite(): void {
    this.bites++;
    this.him.bite();
    this.dish.setFrame(this.bites);
    this.eater.heat = this.burn * this.bites / DISH.bites;
    this.world.audio.cue(WET.has(this.id) ? 'slurp' : 'crunch', { volume: 0.13, rate: 0.9 + Math.random() * 0.25 });
  }

  /** At the end, or as soon as he has somewhere to be. */
  finish(): void {
    if (!this.parts.length) return;
    this.close();
    this.done();
  }

  close(): void {
    for (const part of this.parts.splice(0)) part.destroy();
    this.smoke.destroy();
  }
}
