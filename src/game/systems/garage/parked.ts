import { currentOwned, garageOf, OLD_SCOOTER, ownedBy, switchTo, usable, type Owned } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { holding } from '../../life/loans.ts';
import type { World } from '../world.ts';
import { Clutter, oddment, standingOf } from './props.ts';

const LOOK_EVERY = 0.4;

/** Everything he owns and is not using, standing where he left it. And four bricks, where the bank has been. */
export class Parked {
  private readonly clutter: Clutter;
  private drawn = '';
  private lookIn = 0;

  constructor(private readonly world: World) {
    this.clutter = new Clutter(world);
  }

  update(dt: number): void {
    this.lookIn -= dt;
    if (this.lookIn > 0) return;
    this.lookIn = LOOK_EVERY;
    this.sync();
  }

  /** What stands in the street, as a word that changes when it has to be drawn again. */
  private get signature(): string {
    const { garage, loans } = this.world.state.life;
    const things = garage.owned.map(({ key, at, scratches, lent, charging }) => [key, at.x, at.y, scratches > 0, !!lent, charging].join());
    return [garage.current, !!garage.trial, loans.lost.length, loans.active.map(({ asset, auctionDay }) => asset && auctionDay).join(), ...things].join('|');
  }

  sync(): void {
    const { state } = this.world;
    if (this.drawn === this.signature) return;
    this.drawn = this.signature;
    this.clutter.clear();
    const { trial } = state.life.garage;
    const used = trial ? null : currentOwned(state).key;
    for (const one of garageOf(state)) {
      if (one.key === used || one.lent) continue;
      if (usable(state, one)) this.stand(one);
      else if (holding(state, one.key) === 'seized') this.bricks(one);
    }
  }

  private stand(one: Owned): void {
    const { clutter, world } = this;
    const { x, y } = one.at;
    clutter.image(standingOf(world, one, one.at).image);
    const { wheels, name } = modelOf(one.model);
    const [w, h] = wheels === 4 ? [18 + 28 * Math.abs(Math.cos(one.heading)), 12 + 12 * Math.abs(Math.sin(one.heading))] : [18, 6];
    clutter.wall(x - w / 2, y - h / 2, w, h);
    clutter.spot({
      id: `mine-${one.key}`, radius: wheels === 4 ? 38 : 24, at: one.at, use: () => this.take(one.key),
      prompt: () => world.state.life.garage.trial ? null : `Take the ${one.key === OLD_SCOOTER ? 'old scooter' : name}`,
    });
  }

  private take(key: string): void {
    const { world } = this;
    const { x, y } = world.scooter;
    const before = world.state;
    world.apply(state => switchTo(state, key, { x, y, heading: world.motion.heading }));
    if (world.state === before) return;
    const { at, heading } = ownedBy(world.state, key)!;
    this.sync();
    world.park(at.x, at.y, heading);
    world.mount();
  }

  private bricks({ at, model }: Owned): void {
    this.clutter.image(oddment(this.world, 'bricks', { x: at.x, y: at.y + 8 }));
    this.clutter.spot({ id: 'bricks', prompt: 'Look at the bricks', radius: 30, at, use: () =>
      this.world.speak(`Bricks, where the ${modelOf(model).name} was. They did not have to be so tidy about it.`, 4600) });
  }

  destroy(): void {
    this.clutter.clear();
  }
}
