import type Phaser from 'phaser';
import { bits } from '../../art/stall/counter.ts';
import { FITTINGS, STALL, stallLit, stallPicture, stallThings } from '../../art/stall.ts';
import { castKey, castSprite } from '../../art/gig/cast.ts';
import { rupees } from '../../format.ts';
import { has, helperOf, pitchOf } from '../../life/stall/gear.ts';
import { staffed, stallOf } from '../../life/stall/trade.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { siteOf } from './sites.ts';

type Image = Phaser.GameObjects.Image;
type Body = Phaser.Physics.Arcade.StaticBody;

const NEAR = 330;
const LAMP = 0xffc98a;

export function registerStallThings(scene: Phaser.Scene): void {
  for (const [id, sprite] of Object.entries(stallThings)) registerSprite(scene, 'stall-' + id, sprite);
  registerSprite(scene, 'stall-steam', bits.steam);
  registerSprite(scene, 'stall-spark', bits.spark);
}

/** The stall as it stands in the street, or the board that says the pitch is to let. Built again whenever something about it changes. */
export class Cart {
  private readonly world: World;
  private built = '';
  private parts: Phaser.GameObjects.GameObject[] = [];
  private walls: Body[] = [];
  private shine: Image[] = [];
  private keeper: Phaser.GameObjects.Sprite | null = null;
  private readonly steam: Phaser.GameObjects.Particles.ParticleEmitter;
  private steamIn = 0;
  private clock = 0;
  private dark = 0;
  private away = false;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(world: World) {
    this.world = world;
    this.steam = world.scene.add.particles(0, 0, 'stall-steam', {
      emitting: false, frame: [0, 1], speedX: { min: -3, max: 7 }, speedY: { min: -16, max: -8 }, alpha: { start: 0.55, end: 0 }, lifespan: { min: 900, max: 1700 },
    }).setDepth(DEPTH_GLOW - 1);
    this.sparks = world.scene.add.particles(0, 0, 'stall-spark', {
      emitting: false, frame: [0, 1], speed: { min: 20, max: 70 }, gravityY: 60, alpha: { start: 1, end: 0 }, lifespan: { min: 400, max: 900 },
    }).setDepth(DEPTH_GLOW + 1);
    this.sync();
  }

  /** Whether somebody can be seen behind the counter. */
  get tended(): boolean {
    return Boolean(this.keeper?.visible);
  }

  sync(): void {
    const { state } = this.world;
    const stall = stallOf(state);
    const now = JSON.stringify([stall.owned, stall.spot, stall.upgrades, stall.name, stall.staff?.id]);
    if (now !== this.built) this.build(now);
    this.keeper?.setVisible(!this.away && staffed(stall, state.day, Math.floor(state.minuteOfDay / 60)) && this.open);
    this.light(1 - this.dark);
  }

  /** The helper is on this side of the counter for a moment. */
  stepOut(away: boolean): void {
    if (away === this.away) return;
    this.away = away;
    this.sync();
  }

  /** Coins for the last hour, when he is near enough to hear them. */
  sold(takings: number): void {
    if (takings <= 0 || !this.near || !this.world.free) return;
    const { at } = siteOf(stallOf(this.world.state));
    this.world.audio.cue('coin', { volume: 0.05 });
    this.world.float(`+${rupees(takings)}`, 'good', { x: at.x, y: at.y - 34 });
  }

  private get near(): boolean {
    const { player, state } = this.world;
    const { at: { x, y } } = siteOf(stallOf(state));
    return Math.abs(player.x - x) < NEAR && Math.abs(player.y - y) < NEAR;
  }

  get open(): boolean {
    const { state } = this.world;
    const { owned, till } = stallOf(state);
    const { from, to } = pitchOf(stallOf(state));
    const now = Math.floor(state.minuteOfDay / 60);
    // Once the day is in the book, the till belongs to tomorrow.
    return owned && now >= from && now < to && till.day === state.day;
  }

  private build(now: string): void {
    const changed = this.built !== '';
    this.clear();
    this.built = now;
    if (stallOf(this.world.state).owned) this.stand();
    else this.vacate();
    this.light(1 - this.dark);
    // Late enough for a fade from black to be over.
    if (changed && this.near) this.world.scene.time.delayedCall(420, () => this.celebrate());
  }

  private celebrate(): void {
    const { x, y } = siteOf(stallOf(this.world.state)).at;
    for (let i = 0; i < 26; i++) this.sparks.emitParticleAt(x - 40 + Math.random() * 80, y - 5 - Math.random() * 60, 1);
  }

  private image(x: number, y: number, key: string, depth = y): Image {
    const image = this.world.scene.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(depth);
    this.parts.push(image);
    return image;
  }

  private vacate(): void {
    const { x, y } = siteOf({ spot: 'market' }).at;
    this.image(x, y + 6, 'stall-chalk', 2);
    this.image(x, y - 6, 'stall-vacant');
    this.walls = [this.world.addWall([x - 12, y - 12, 24, 5])];
  }

  private stand(): void {
    const { scene, state } = this.world;
    const stall = stallOf(state);
    const { at: { x, y }, benches } = siteOf(stall);
    this.paint('stall-picture', stallPicture(stall.upgrades, stall.name));
    this.paint('stall-lit', stallLit(stall.upgrades, stall.name));
    const place = (key: string, depth: number): Image => this.image(x, y + STALL.h - STALL.foot, key, depth);
    place('stall-picture', y);
    this.shine = [place('stall-lit', DEPTH_GLOW)];
    this.shine.push(this.world.glow(x, y - 30, 1.15, { tint: LAMP, always: true }));
    this.parts.push(this.shine[1]);
    const wide = has(stall, 'stove') ? 76 : 56;
    this.parts.push(scene.add.image(x + (wide - 56) / 2, y, 'shadow').setDisplaySize(wide + 14, 16).setDepth(3));
    this.walls = [this.world.addWall([x - 28, y - 12, wide, 12])];
    if (has(stall, 'bench')) for (const bench of benches) this.seat(x + bench.x, y + bench.y);
    this.hire(x, y);
  }

  private seat(x: number, y: number): void {
    this.image(x, y, 'stall-bench', y - 3);
    this.walls.push(this.world.addWall([x - 14, y - 5, 28, 4]));
  }

  private hire(x: number, y: number): void {
    const helper = helperOf(stallOf(this.world.state));
    if (!helper) return;
    const { scene } = this.world;
    registerSprite(scene, castKey(helper.look), castSprite(helper.look));
    this.keeper = scene.add.sprite(x + FITTINGS.keeper.x, y + FITTINGS.keeper.y, castKey(helper.look), 0).setOrigin(0.5, 1).setDepth(y - 1);
    this.parts.push(this.keeper);
  }

  private paint(key: string, sprite: Parameters<typeof registerSprite>[2]): void {
    const { textures } = this.world.scene;
    if (textures.exists(key)) textures.remove(key);
    registerSprite(this.world.scene, key, sprite);
  }

  light(day: number): void {
    this.dark = 1 - day;
    const on = this.open || !stallOf(this.world.state).owned;
    const { upgrades } = stallOf(this.world.state);
    this.shine[0]?.setAlpha(on ? Math.min(1, this.dark * 1.3) : 0);
    this.shine[1]?.setAlpha(on ? this.dark * (upgrades.includes('lights') ? 0.85 : 0.5) : 0);
  }

  update(dt: number, busy: boolean): void {
    const { state } = this.world;
    const { at: { x, y } } = siteOf(stallOf(state));
    if (!stallOf(state).owned || !this.near) return;
    this.clock += dt;
    if (this.keeper?.visible) this.keeper.y = y + FITTINGS.keeper.y - (busy && Math.floor(this.clock * 3) % 4 === 0 ? 1 : 0);
    this.steamIn -= dt;
    if (this.steamIn > 0 || !this.open) return;
    this.steamIn = 0.32;
    const stoves = has(stallOf(state), 'stove') ? [FITTINGS.pan, FITTINGS.second] : [FITTINGS.pan];
    const pan = stoves[Math.floor(this.clock * 3) % stoves.length];
    this.steam.emitParticleAt(x + pan.x + Math.random() * 6, y + pan.y, 1);
  }

  private clear(): void {
    this.parts.splice(0).forEach(part => part.destroy());
    this.walls.splice(0).forEach(wall => this.world.removeWall(wall));
    this.shine = [];
    this.keeper = null;
  }
}
