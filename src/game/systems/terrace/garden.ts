import type Phaser from 'phaser';
import { plantSprite } from '../../art/terrace/props.ts';
import { pick, ripe, thirsty, TIN_IDS, tinOf, TINS, waterTin, type TinId } from '../../life/rooftop.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import type { Part } from './part.ts';
import { at, PLAN } from './spots.ts';
import { put } from './stage.ts';

/** Goes round five tins and has a little left for the shoes. */
const CANFUL = 5;
const SPLASHES = 7;

/** Five paint tins, one can, and a tap that has never been fully closed. */
export class Garden implements Part {
  private readonly world: World;
  private readonly plants: Record<TinId, Phaser.GameObjects.Sprite>;
  private readonly can: Phaser.GameObjects.Image;
  private readonly drops: Phaser.GameObjects.Particles.ParticleEmitter;
  private water = 0;
  private carrying = false;

  constructor(world: World) {
    this.world = world;
    this.plants = Object.fromEntries(TIN_IDS.map((id, i) => [id, this.plant(id, i)])) as Record<TinId, Phaser.GameObjects.Sprite>;
    this.can = put(world, 'can', PLAN.can, false);
    registerSprite(world.scene, 'terrace-drop', { w: 1, h: 2, draw: p => p.rect(0, 0, 1, 2, '#9fd8f0') });
    this.drops = world.scene.add.particles(0, 0, 'terrace-drop', { speedX: { min: -16, max: 16 }, speedY: { min: -20, max: 6 }, gravityY: 190, lifespan: 330, emitting: false })
      .setDepth(at(0, PLAN.tins.y + 1).y);
    const tap = at(PLAN.can.x, PLAN.can.y + 2);
    world.addSpot({ id: 'terrace-tap', prompt: () => this.tapPrompt(), radius: 22, at: tap, use: () => this.fill() });
    this.sync();
  }

  private plant(id: TinId, index: number): Phaser.GameObjects.Sprite {
    registerSprite(this.world.scene, 'terrace-plant-' + id, plantSprite(id));
    const { x, y, step } = PLAN.tins;
    const spot = at(x + index * step, y);
    this.world.addSpot({ id: 'terrace-tin-' + id, prompt: () => this.prompt(id), radius: 17, at: { x: spot.x, y: spot.y + 6 }, use: () => this.tend(id) });
    return this.world.scene.add.sprite(spot.x, spot.y, 'terrace-plant-' + id, 0).setOrigin(0.5, 1).setDepth(spot.y);
  }

  private tapPrompt(): string {
    if (!this.carrying) return 'Fill the watering can';
    return this.water < CANFUL ? 'Fill it up again' : 'Put the can back';
  }

  private fill(): void {
    if (this.carrying && this.water === CANFUL) return this.putBack();
    this.carrying = true;
    this.water = CANFUL;
    this.world.audio.cue('pour', { volume: 0.14 });
    this.world.speak('Ten minutes of water for the building, one minute for the marigold.', 2600);
  }

  private putBack(): void {
    this.carrying = false;
    this.water = 0;
    const spot = at(PLAN.can.x, PLAN.can.y);
    this.can.setPosition(spot.x, spot.y).setDepth(spot.y);
  }

  private prompt(id: TinId): string | null {
    const { state } = this.world;
    const { label } = TINS[id];
    if (ripe(state, id)) return `Pick the ${label}`;
    if (!thirsty(state, id)) return null;
    return this.water ? `Water the ${label}` : `Look at the ${label}`;
  }

  private tend(id: TinId): void {
    const { world } = this;
    if (ripe(world.state, id)) return this.harvest(id);
    if (!this.water) {
      const dry = tinOf(world.state, id).grown === 0;
      return world.speak(dry ? 'Two sticks in a paint tin. It is waiting for me. The can is by the tap.' : 'Dry. The can is by the tap.', 2600);
    }
    this.water--;
    world.apply(state => waterTin(state, id));
    world.audio.cue('pour', { volume: 0.08, rate: 1.4 });
    const { x, y } = this.plants[id];
    this.drops.emitParticleAt(x, y - 14, SPLASHES);
    this.sync();
    if (TIN_IDS.every(each => !thirsty(world.state, each))) this.satisfied();
  }

  private satisfied(): void {
    this.world.speak('Everybody has had water. For one minute I am the municipality.', 3000);
    this.putBack();
  }

  private harvest(id: TinId): void {
    const { world } = this;
    world.apply(state => pick(state, id));
    world.audio.cue('pop', { volume: 0.12, rate: 1.1 });
    const { gives, line } = TINS[id];
    world.float('groceries' in gives ? '+1 groceries' : 'Picked', 'good', this.plants[id]);
    world.speak(line, 3200);
    this.sync();
  }

  private sync(): void {
    for (const id of TIN_IDS) this.plants[id].setFrame(tinOf(this.world.state, id).grown);
  }

  update(): void {
    if (!this.carrying) return;
    const { player } = this.world;
    this.can.setPosition(Math.round(player.x) + 7, Math.round(player.y) - 3).setDepth(player.y + 0.1);
  }

  leave(): void {
    if (this.carrying) this.putBack();
  }

  time(): void {
    this.sync();
  }
}
