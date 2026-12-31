import type Phaser from 'phaser';
import type { IconId } from '../../art/icons.ts';
import { stands } from '../../art/friends.ts';
import { BISCUITS, GIFTS, priceAt, soldAt, type Counter, type GiftId } from '../../life/stories/gifts.ts';
import { buyBiscuits, buyGift, canBuy, has } from '../../life/stories/giving.ts';
import { shopOpen } from '../../life/stories/whereabouts.ts';
import { isSunday } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import type { Rect } from '../../map.ts';
import type { Point, World } from '../world.ts';

interface Stand { art: keyof typeof stands; at: Point; reach: Point; radius: number; prompt: string; speaker: string; hello: string; wall?: Rect; open: (world: World) => boolean }

const STANDS: Record<Counter, Stand> = {
  store: {
    art: 'gift-tray', at: { x: 449, y: 310 }, reach: { x: 449, y: 319 }, radius: 13, prompt: 'Presents and biscuits', speaker: 'Mr. Gupta',
    hello: 'For somebody special, or for the dog? For the dog I give a better price.', open: ({ state }) => shopOpen(state),
  },
  bazaar: {
    art: 'gift-cart', at: { x: 1180, y: 842 }, reach: { x: 1180, y: 846 }, radius: 24, prompt: 'Look at the presents', speaker: 'Present man', wall: [1165, 834, 30, 8],
    hello: 'Everything has belonged to somebody who loved it. Or who had too many.', open: ({ state }) => isSunday(state.day) && state.minuteOfDay >= 9 * 60 && state.minuteOfDay < 20 * 60,
  },
};

/** Two places that sell presents: a tray on Mr. Gupta's counter, and a cart at the Sunday bazaar. */
export class Counters {
  private readonly world: World;
  private readonly pictures: Record<Counter, Phaser.GameObjects.Image>;
  private wall: Phaser.Physics.Arcade.StaticBody | null = null;

  constructor(world: World) {
    this.world = world;
    for (const [key, sprite] of Object.entries(stands)) registerSprite(world.scene, key, sprite);
    this.pictures = { store: this.build('store'), bazaar: this.build('bazaar') };
    this.sync();
  }

  private build(counter: Counter): Phaser.GameObjects.Image {
    const { art, at, reach, radius, prompt, speaker, hello, open } = STANDS[counter];
    this.world.addSpot({
      id: 'presents-' + counter, at: reach, radius, speaker, prompt: () => open(this.world) ? prompt : null, use: () => this.show(counter, hello),
    });
    return this.world.scene.add.image(at.x, at.y, art, 0).setOrigin(0.5, 1).setDepth(at.y);
  }

  sync(): void {
    for (const [counter, picture] of Object.entries(this.pictures)) picture.setVisible(STANDS[counter as Counter].open(this.world));
    const { visible } = this.pictures.bazaar;
    if (visible && !this.wall) this.wall = this.world.addWall(STANDS.bazaar.wall!);
    if (!visible && this.wall) this.world.removeWall(this.wall);
    if (!visible) this.wall = null;
  }

  private show(counter: Counter, title: string): void {
    const { world, world: { state } } = this;
    const own = (id: string): string => has(state, id) ? ` · you have ${has(state, id)}` : '';
    const options = soldAt(counter).map(id => ({
      id: id as string, label: `${GIFTS[id].label} · ₹${priceAt(counter, id)}${own(id)}`, icon: `gift-${id}` as IconId, disabled: !canBuy(state, priceAt(counter, id)),
    }));
    if (counter === 'store') options.unshift({ id: BISCUITS.id, label: `${BISCUITS.label} · ₹${BISCUITS.price}${own(BISCUITS.id)}`, icon: 'biscuit', disabled: !canBuy(state, BISCUITS.price) });
    world.menu({ title, options }, id => this.buy(counter, id), { cancel: 'Only looking', from: { at: STANDS[counter].at, speaker: STANDS[counter].speaker } });
  }

  private buy(counter: Counter, id: string): void {
    const { world } = this;
    const biscuits = id === BISCUITS.id;
    world.apply(state => biscuits ? buyBiscuits(state) : buyGift(state, counter, id as GiftId));
    world.audio.cue('coin');
    world.float(`−₹${biscuits ? BISCUITS.price : priceAt(counter, id as GiftId)}`, 'bad');
    world.shout(biscuits ? 'One packet. She takes one a day, that one at your gate. She has principles.' : GIFTS[id as GiftId].note, STANDS[counter].at, STANDS[counter].speaker, 3400);
  }

  destroy(): void {
    if (this.wall) this.world.removeWall(this.wall);
  }
}
