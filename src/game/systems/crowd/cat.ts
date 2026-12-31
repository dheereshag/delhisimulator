import { catFound, catId, PERCHES, perchOn } from '../../city/cat.ts';
import { pet, petted, PETTING } from '../../city/pets.ts';
import type { Point, Spot } from '../world.ts';
import type { Figure } from './figure.ts';
import { notice, remember } from './notice.ts';
import type { Life, Street } from './street.ts';

const REACH = 26;
const NAME = 'the cat';
const HERS = 'Eight places, one chin. You may scratch it.';

/** Somewhere else each day, and at home everywhere. */
export class Cat implements Life {
  private readonly street: Street;
  private readonly at: Point = { x: 0, y: 0 };
  private readonly spot: Spot;
  private figure: Figure | null = null;
  private stretch = 0;

  constructor(street: Street) {
    this.street = street;
    this.spot = street.world.addSpot({ id: 'city-cat', at: this.at, radius: REACH, prompt: () => petted(street.world.state, NAME) ? null : 'Pet the cat', use: () => this.pet() });
  }

  update(dt: number): void {
    const perch = PERCHES[perchOn(this.street.world.state.day)];
    [this.spot.at.x, this.spot.at.y] = [perch.x, perch.y];
    if (!this.street.inView(perch, 30)) {
      if (this.figure) this.street.wardrobe.give([this.figure]);
      this.figure = null;
      return;
    }
    this.figure ??= this.street.wardrobe.take(1)[0];
    this.stretch -= dt;
    const awake = this.stretch > 0 || perch.pose === 2;
    const flick = this.street.now % 3.4 < 0.5 ? 3 : 2;
    this.figure.show({ frame: `cat:${awake ? flick : 4}`, x: perch.x, y: perch.y, lift: perch.lift, depth: perch.y + 0.2, shade: perch.lift ? 0 : 12 });
  }

  private pet(): void {
    const { world } = this.street;
    const perch = perchOn(world.state.day);
    this.stretch = 6;
    world.apply(state => pet(state, NAME));
    world.float(`Fun +${PETTING}`, 'good', { x: this.at.x, y: this.at.y - PERCHES[perch].lift - 8 });
    world.speak(PERCHES[perch].line, 4600);
    notice(world, 'cat', 'a cat with eight offices');
    if (remember(world, catId(perch))) this.count();
  }

  private count(): void {
    const { world } = this.street;
    const found = catFound(world.state);
    if (found === PERCHES.length) world.toast('The cat has accepted you', { text: HERS, tone: 'gold', icon: 'cat' });
    else if (found > 1) world.toast(`The cat · ${found} of ${PERCHES.length} places`, { text: 'She is somewhere else tomorrow.', icon: 'cat' });
  }
}
