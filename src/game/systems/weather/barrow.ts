import { buyGear, GEAR, gearPrice, gearProblem, onSale, type GearId } from '../../comfort.ts';
import { seasonOf } from '../../calendar.ts';
import { SHOP_HOURS } from '../../config.ts';
import { goodsFrame, type Goods } from '../../art/weather.ts';
import type { SimState } from '../../types.ts';
import { raining, rainOn, weatherOn } from '../../weather.ts';
import type { World } from '../world.ts';
import type { Part } from './climate.ts';

export const BARROW = { x: 290, y: 325 } as const;
/** Milliseconds between two sales. */
const COUNTING = 1500;

const PATTER: Record<Goods, readonly string[]> = {
  masks: [
    '"Mask? Breathing is free. Breathing well is sixty rupees."', '"N95. The ninety-five is the percentage of my customers who cough."',
    '"There are two kinds of people in this city. Masked, and mistaken."',
  ],
  blankets: [
    '"Winter quilts! Nine kilos. The cold will have to lift it first."', '"You are shivering in instalments. Buy once, sleep properly."',
    '"My grandmother sewed one like this in 1971. We are all still under it."',
  ],
  caps: ['"A cap for the sun? Your brain is cooking. I can smell it."', '"This cap has seen two World Cups. Ninety, and it keeps the memories."'],
  lemons: ['"Lemonade! Black salt, ice, and only one secret."', '"Drink first. Then complain about the heat. In that order."', '"Forty-three degrees and you came for a chat? Drink."'],
  umbrellas: ['"Imported umbrella. Imported from the other side of the river."', '"Buy one now and it will not rain. That is also a service."'],
};
const PATTER_IN_THE_RAIN = [
  '"It was one-eighty before that cloud. The cloud and I have an understanding."', '"The price goes up with the water. Simple science."',
] as const;

/** What hangs on the barrow: whatever people will regret not buying tomorrow. */
export function goodsToday(state: SimState): Goods {
  const season = seasonOf(state.day).id;
  if (rainOn(state.day).length && weatherOn(state.day).kind !== 'dust') return 'umbrellas';
  if (season === 'monsoon') return 'umbrellas';
  if (season === 'summer') return 'lemons';
  if (season === 'spring') return 'caps';
  return season === 'winter' ? 'blankets' : 'masks';
}

/** Bablu sells weather. The barrow stands between the PG gate and the first zebra crossing. */
export class Barrow implements Part {
  private readonly world: World;
  private readonly cart: Phaser.GameObjects.Image;
  private readonly bablu: Phaser.GameObjects.Sprite;
  private readonly wall: Phaser.Physics.Arcade.StaticBody;
  private line = 0;
  private stockedOn = 0;
  private servingFrom = 0;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    const { x, y } = BARROW;
    this.cart = scene.add.image(x, y, 'barrow', 0).setOrigin(0.5, 1).setDepth(y);
    this.bablu = scene.add.sprite(x - 28, y - 2, 'person-worker', 0).setOrigin(0.5, 1).setDepth(y - 2);
    world.shadow(this.cart, true);
    world.shadow(this.bablu, true);
    this.wall = world.addWall([x - 20, y - 9, 40, 9]);
    world.addSpot({
      id: 'bablu', prompt: () => this.serving ? 'Bablu’s barrow' : null, radius: 28, at: { x: x - 6, y: y + 4 }, speaker: 'Bablu', use: () => this.sell(),
    });
  }

  private get open(): boolean {
    const { minuteOfDay } = this.world.state;
    return minuteOfDay >= SHOP_HOURS.open && minuteOfDay < SHOP_HOURS.close;
  }

  /** He counts the money first, so that one press too many does not also buy a quilt. */
  private get serving(): boolean {
    return this.cart.visible && this.world.scene.time.now >= this.servingFrom;
  }

  update(): void {
    const { open, world: { player, state } } = this;
    if (this.stockedOn !== state.day) {
      this.stockedOn = state.day;
      this.cart.setFrame(goodsFrame(goodsToday(state)));
    }
    if (this.cart.visible === open) return;
    // He does not park on anybody's toes.
    if (open && Math.hypot(player.x - BARROW.x, player.y - BARROW.y) < 34) return;
    this.cart.setVisible(open);
    this.bablu.setVisible(open);
    this.wall.enable = open;
  }

  private sell(): void {
    const { world } = this;
    const { state } = world;
    world.track('weather:barrow', null);
    const lines = raining(state.day, state.minuteOfDay) ? PATTER_IN_THE_RAIN : PATTER[goodsToday(state)];
    const options = onSale(state.day).map(id => {
      const problem = gearProblem(state, id);
      return { id, icon: id, disabled: !!problem, label: `${GEAR[id].label} · ₹${gearPrice(state, id)} · ${problem ?? GEAR[id].gives}` };
    });
    world.menu({ title: lines[this.line++ % lines.length], options }, id => this.hand(id as GearId), { cancel: 'Next time' });
  }

  private hand(id: GearId): void {
    const { world } = this;
    const price = gearPrice(world.state, id);
    world.apply(state => buyGear(state, id));
    this.servingFrom = world.scene.time.now + COUNTING;
    world.audio.cue(id === 'lemonade' ? 'slurp' : 'coin');
    world.float(`−₹${price}`, 'bad');
    world.speak(GEAR[id].blurb, 2800);
  }
}
