import type Phaser from 'phaser';
import { glassOf } from '../../art/flowers.ts';
import { flowersOf, glassWilt, putInWater, takeOut, worthGiving } from '../../life/flowers.ts';
import { registerSprite } from '../../textures.ts';
import { onFoot } from '../leisure/kit.ts';
import type { World } from '../world.ts';
import { petals } from './fx.ts';

const REACH = 15;
const SAYS = [
  'A tea glass, three flowers, and suddenly this is somebody’s room.', 'They are the only ones here with a view.', 'Now there is one thing in this room that is not second hand.',
] as const;

/** The glass on his table at home, and what is still alive in it. */
export class Glass {
  private readonly image: Phaser.GameObjects.Image;
  private seen = '';

  constructor(private readonly world: World) {
    this.image = world.scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false);
    const table = this.table;
    if (table) world.addSpot({ id: 'flower-glass', at: { x: table.x + 3, y: table.y + 7 }, radius: REACH, prompt: () => this.prompt(), use: () => this.wilted ? this.empty() : this.fill() });
  }

  private get table(): Phaser.GameObjects.Image | undefined { return this.world.prop('side-table'); }
  private get wilted(): boolean { return flowersOf(this.world.state).glass.length > 0 && glassWilt(this.world.state) === 2; }
  get atHome(): boolean { return this.world.state.zone === 'room'; }

  private prompt(): string | null {
    const { state } = this.world;
    if (!onFoot(state) || !this.atHome) return null;
    if (this.wilted) return 'Throw the old flowers out';
    return worthGiving(state).length && !flowersOf(state).glass.length ? 'Put the flowers in water' : null;
  }

  fill(): void {
    const { world } = this;
    world.apply(putInWater);
    world.audio.cue('pour', { volume: 0.08, rate: 1.3 });
    world.speak(SAYS[world.state.day % SAYS.length], 3800);
  }

  private empty(): void {
    const { world, image } = this;
    petals(world, 'marigold', { x: image.x, y: image.y - 10 }, 3);
    world.apply(takeOut);
    world.speak('They did three days in a tea glass. I have had flatmates who did less.', 4000);
  }

  update(): void {
    const { state, scene } = this.world;
    const { glass } = flowersOf(state);
    const table = this.table;
    const key = !glass.length || !table ? '' : ['glass', ...glass.map(({ kind }) => kind), Number(this.wilted)].join('-');
    if (key === this.seen) return;
    this.seen = key;
    this.image.setVisible(!!key);
    if (!key || !table) return;
    registerSprite(scene, key, glassOf(glass.map(({ kind }) => kind), this.wilted));
    this.image.setTexture(key).setOrigin(0.5, 1).setPosition(table.x + 4, table.y - 5).setDepth(table.depth + 0.3);
  }
}
