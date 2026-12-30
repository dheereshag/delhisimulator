import type Phaser from 'phaser';
import { folk } from '../../art/landmarks/folk.ts';
import { terraceProps } from '../../art/terrace/props.ts';
import {
  buyKite, buyLine, canBuyKite, KITES, kiteManHere, kitesForSale, inStock, LINES, linesForSale, refuseSpool, spoolOffered, type KiteId, type LineId,
} from '../../life/kites.ts';
import { registerSprite } from '../../textures.ts';
import type { MenuOption } from '../../types.ts';
import type { World } from '../world.ts';

/** Between the general store and the salon, where the footpath is widest. */
const STAND = { x: 476, y: 326 } as const;
const GREETINGS = [
  'Paper from Bareilly, sticks from Assam, line from my own balcony',
  'A kite is one rupee of paper and nine of balance',
  'Do not look at the picture. Put it on one finger. See? It wants to go',
  'My father sold on this corner. The corner has moved twice',
  'Young people ask which one is fastest. Ask which one listens',
];

/** Ustad Nafees and his bicycle, every afternoon until the light goes. */
export class KiteMan {
  private readonly world: World;
  private readonly cycle: Phaser.GameObjects.Image;
  private readonly man: Phaser.GameObjects.Sprite;
  private wall: Phaser.Physics.Arcade.StaticBody | null = null;
  private age = 0;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    registerSprite(scene, 'terrace-kite-cycle', terraceProps['kite-cycle']);
    registerSprite(scene, 'kite-folk-kurta', folk.kurta);
    this.cycle = scene.add.image(STAND.x, STAND.y, 'terrace-kite-cycle', 0).setOrigin(0.5, 1).setDepth(STAND.y);
    this.man = scene.add.sprite(STAND.x - 31, STAND.y - 1, 'kite-folk-kurta', 0).setOrigin(0.5, 1).setDepth(STAND.y - 1);
    for (const each of [this.cycle, this.man]) world.shadow(each, true);
    world.addSpot({
      id: 'kite-man', prompt: () => this.here ? 'Look at the kites' : null, radius: 26, at: { x: STAND.x - 14, y: STAND.y + 6 }, speaker: 'Master Nafees', use: () => this.greet(),
    });
    this.appear(kiteManHere(world.state));
  }

  private get here(): boolean {
    return this.cycle.visible;
  }

  /** Is the place he stands in on the screen? */
  private get watched(): boolean {
    const { left, right, top, bottom } = this.world.scene.cameras.main.worldView;
    return STAND.x > left - 50 && STAND.x < right + 50 && STAND.y > top && STAND.y < bottom + 50;
  }

  /** Comes and goes only while nobody is looking. A customer keeps him a little longer. */
  sync(): void {
    const here = kiteManHere(this.world.state);
    if (here !== this.here && !this.watched) this.appear(here);
  }

  private appear(here: boolean): void {
    this.cycle.setVisible(here);
    this.man.setVisible(here);
    if (here && !this.wall) this.wall = this.world.addWall([STAND.x - 22, STAND.y - 7, 44, 7]);
    if (!here && this.wall) {
      this.world.removeWall(this.wall);
      this.wall = null;
    }
  }

  update(dt: number): void {
    if (!this.here || Math.abs(this.world.player.x - STAND.x) > 300) return;
    this.age += dt;
    this.man.setFrame(this.age % 7 < 1.2 ? 9 : 0);
  }

  private greet(): void {
    const { world } = this;
    if (spoolOffered(world.state)) return this.whisper();
    this.sell(GREETINGS[(world.state.day + world.state.life.records.kiteTier) % GREETINGS.length]);
  }

  private sell(words: string): void {
    const { state } = this.world;
    const have = (id: KiteId): string => inStock(state, id) ? ` · have ${inStock(state, id)}` : '';
    const options: MenuOption[] = [
      ...kitesForSale(state).map(id => ({ id, icon: 'kite' as const, disabled: !canBuyKite(state, id), label: `${KITES[id].label} · ₹${KITES[id].price}${have(id)} · ${KITES[id].blurb}` })),
      ...linesForSale(state).map(id => ({ id, icon: 'spool' as const, disabled: state.balanceInr < LINES[id].price, label: `${LINES[id].label} · ₹${LINES[id].price} · ${LINES[id].blurb}` })),
    ];
    this.world.menu({ title: `Master Nafees: “${words}”`, options }, id => this.buy(id), { cancel: 'Just looking' });
  }

  private buy(id: string): void {
    const { world } = this;
    const line = id in LINES;
    world.apply(state => line ? buyLine(state, id as LineId) : buyKite(state, id as KiteId));
    world.audio.play('cash');
    const { price } = line ? LINES[id as LineId] : KITES[id as KiteId];
    world.float(`−₹${price}`, 'bad');
    this.sell(world.state.life.terrace.open ? 'Something else' : 'Your building has a roof, no? The stairs are in the passage. Ask your landlady, and carry something');
  }

  /** Not the old man. A boy by the salon, who waits until he has turned to his tea. */
  private whisper(): void {
    const { world } = this;
    world.menu({
      title: 'A boy leans in while Master Nafees pours his tea. “Brother. Special spool. Nobody will stand before you.” It glitters. There is no bill',
      options: [
        { id: 'buy', label: `Take it · ₹${LINES.chamak.price}`, icon: 'spool', disabled: world.state.balanceInr < LINES.chamak.price },
        { id: 'no', label: 'No. The master is standing right there', icon: 'no' },
      ],
    }, (id) => {
      world.apply(state => id === 'buy' ? buyLine(state, 'chamak') : refuseSpool(state));
      if (id === 'buy') {
        world.audio.play('cash');
        return world.speak('It cut my thumb before I had even paid for it.', 3200);
      }
      world.speak('"I saw. You will do." He gave the boy a look that I felt in my own ears.', 4200);
    }, { cancel: null });
  }
}
