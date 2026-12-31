import { ceremony } from '../../art/showroom.ts';
import { ownedBy } from '../../life/garage.ts';
import { applyEffects } from '../../life/effects.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';
import type { Showroom } from './showroom.ts';
import { Standing } from './props.ts';

/** Seconds for the arm to go up and come down once, and how much of the top counts. */
const SWING = 1.5;
const TRUE = 0.86;
const TRIES = 3;
const PETALS = ['#f2a13c', '#f6d24a', '#e0552c'];

const MISSED = ['The coconut looks at you. Again.', 'It rolls under the desk. Somebody’s uncle fetches it.', 'Mrs. Somebody takes it out of your hand and does it herself, without looking.'];

/** A garland, a coconut and a key the size of an arm. */
export class Delivery {
  private clock = 0;
  private tries = 0;
  private live = false;
  private coconut: Phaser.GameObjects.Image | null = null;
  private vehicle: Standing | null = null;
  private done: () => void = () => {};

  constructor(private readonly world: World) {
    const keyboard = world.scene.input.keyboard!;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard.on('keydown-' + key, this.strike, this);
  }

  start(room: Showroom, key: string, done: () => void): void {
    const { world } = this;
    const { place, seller, name, sold } = room.counter;
    const { model, paint } = ownedBy(world.state, key)!;
    this.done = done;
    this.tries = 0;
    this.clock = 0;
    this.vehicle = new Standing(world, model, paint, place, Math.PI / 5);
    registerSprite(world.scene, 'garage-coconut', ceremony.coconut);
    this.coconut = world.scene.add.image(place.x + 22, place.y + 14, 'garage-coconut', 0).setOrigin(0.5, 1).setDepth(place.y + 15);
    world.teleport(place.x + 40, place.y + 18);
    world.occupy(true);
    world.shout(sold, seller, name, 4200);
    world.audio.cue('bell', { volume: 0.08 });
    this.live = true;
  }

  private get arm(): number {
    return 0.5 - 0.5 * Math.cos(this.clock / SWING * Math.PI * 2);
  }

  update(dt: number): void {
    if (!this.live) return;
    this.clock += dt;
    const { arm } = this;
    this.coconut!.setY(this.vehicle!.image.y + 14 - arm * 16);
    this.world.hud({ type: 'minigame', view: {
      title: `Your ${modelOf(this.vehicle!.model).name}`, meters: [{ label: 'The coconut', value: arm, tone: arm > TRUE ? 'good' : 'gold' }],
      hint: this.tries ? MISSED[this.tries - 1] : 'For luck. Press E when your arm is all the way up.',
    } });
  }

  private strike(event: KeyboardEvent): void {
    if (!this.live || event.repeat || this.clock < 0.5) return;
    const clean = this.arm > TRUE;
    if (!clean && ++this.tries < TRIES) return void this.world.audio.cue('bounce', { volume: 0.12 });
    this.live = false;
    this.smash(clean && !this.tries);
  }

  private smash(first: boolean): void {
    const { world, coconut, vehicle } = this;
    coconut!.setFrame(1).setY(vehicle!.image.y + 14);
    world.audio.cue('crunch', { volume: 0.16 });
    world.audio.cue('applause', { volume: 0.1 });
    world.scene.cameras.main.flash(260, 255, 250, 230);
    world.audio.cue('shutter');
    this.petals(vehicle!.image);
    world.hud({ type: 'minigame', view: { title: `Your ${modelOf(vehicle!.model).name}`, shout: first ? 'IN ONE!' : 'YOURS!', tone: 'gold', hint: 'Somebody takes the photograph. You are blinking in it. Keep it anyway.' } });
    world.apply(state => applyEffects(state, { fun: first ? 30 : 22, mood: 'happy' }));
    world.scene.time.delayedCall(2600, () => this.finish());
  }

  private petals({ x, y }: { x: number; y: number }): void {
    const { scene } = this.world;
    const air = scene.add.particles(0, 0, 'speck', { lifespan: 2200, speedX: { min: -34, max: 34 }, speedY: { min: -60, max: -10 }, gravityY: 60, scale: { start: 2.4, end: 1.4 }, tint: PETALS.map(color => parseInt(color.slice(1), 16)), emitting: false }).setDepth(DEPTH_AIR);
    air.emitParticleAt(x, y - 20, 46);
    scene.time.delayedCall(2400, () => air.destroy());
  }

  private finish(): void {
    this.world.hud({ type: 'minigame', view: null });
    this.world.occupy(false);
    this.coconut?.destroy();
    this.vehicle?.image.destroy();
    this.coconut = this.vehicle = null;
    // Fainted with joy: it waits at the kerb by the lane.
    if (this.world.state.phase === 'exploring') this.done();
  }

  destroy(): void {
    const { keyboard } = this.world.scene.input;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard?.off('keydown-' + key, this.strike, this);
    if (this.coconut) this.world.hud({ type: 'minigame', view: null });
  }
}
