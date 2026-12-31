import { rupees } from '../../format.ts';
import { certificatePrice, certify, charge, currentOwned, needsCertificate, patchOwned, silent, tankOf, wheelsOf } from '../../life/garage.ts';
import { chargePrice, getHelp, plugIn, rescue } from '../../life/garage/roadside.ts';
import { SCOOTER_START } from '../../places.ts';
import { KERBSIDE } from '../../life/garage/rooms.ts';
import { absoluteMinute, type PushDestination } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';

/** Every wall in the city that will let him have some, and whose it is. */
const SOCKETS: readonly { at: Point; whose: string; radius: number }[] = [
  { at: { x: 1624, y: 1540 }, whose: 'the charger that works', radius: 48 },
  { at: { x: 1778, y: 1512 }, whose: 'a long lead from The Socket', radius: 44 },
  { at: SCOOTER_START, whose: 'a wire from the betel leaf shop', radius: 44 },
  { at: KERBSIDE, whose: 'a wire from the typing shop', radius: 40 },
  { at: { x: 895, y: 1712 }, whose: 'the watchman’s socket', radius: 48 },
];

/** Petrol, sockets, certificates, and what happens without them. */
export class Roadside {
  constructor(private readonly world: World) {
    const { events } = world.scene;
    events.on('ride:stuck', this.onStuck, this);
    events.on('ride:pump', this.onPump, this);
    for (const [i, { at, whose, radius }] of SOCKETS.entries()) {
      world.addSpot({ id: `socket-${i}`, riding: true, radius, at, use: () => this.plug(whose), prompt: () => this.wants ? `Plug in: ${whose}` : null });
    }
  }

  private get wants(): boolean {
    const { state } = this.world;
    return state.riding && !state.life.garage.trial && silent(state) && state.petrolL < tankOf(state) * 0.97;
  }

  private plug(whose: string): void {
    const { world } = this;
    const price = chargePrice(world.state);
    world.menu({
      title: `${Math.round(world.state.petrolL / tankOf(world.state) * 100)}% left. A full battery from ${whose} takes three and a half hours, like a short night or a long lunch.`,
      options: [{ id: 'plug', label: `Leave it on the wire, ${rupees(price)}`, icon: 'plug', disabled: world.state.balanceInr < price }],
    }, () => {
      world.apply(plugIn);
      world.audio.play('switch');
      world.dismount();
      world.float('Charging', 'good');
    });
  }

  /** Emitted before the pump opens its own menu. Opening one here keeps the other shut. */
  private onPump(): void {
    const { world } = this;
    const { state } = world;
    const { trial } = state.life.garage;
    if (silent(state)) return trial ? this.borrowed() : this.plug('the pump’s own wall');
    const one = currentOwned(state);
    if (trial || !needsCertificate(state, one)) return;
    const price = certificatePrice(one);
    world.menu({
      title: 'No pollution certificate, no petrol. The man with the machine is standing next to the pump, by coincidence. He has been standing there for nine years.',
      options: [{ id: 'test', label: `Blow into the machine, ${rupees(price)}`, icon: 'pricetag', disabled: state.balanceInr < price }],
    }, () => {
      world.apply(next => certify(next, one.key));
      world.audio.cue('stamp');
      world.speak('The machine looked at the smoke, then at me, and printed “pass”. It has never printed the other word.', 4600);
    });
  }

  /** Nothing to buy, but a menu all the same, or the pump would open its own. */
  private borrowed(): void {
    this.world.menu({ title: 'This one is not mine yet. The shop charges it, and the shop pays for that.', options: [] }, () => {}, { cancel: 'Ride on' });
  }

  private onStuck(trouble: PushDestination): void {
    const { world } = this;
    const { model: { name }, id } = wheelsOf(world.state);
    if (trouble === 'clinic') return world.speak('Not with this leg. The pedals are on the other side of it.', 3000);
    const help = rescue(world.state, trouble);
    const what = trouble === 'mechanic' ? 'Something under the bonnet has let go.' : silent(world.state) ? 'It has gone from quiet to silent.' : 'The needle was not joking.';
    world.menu({
      title: `${what} The ${id === 'step' ? 'scooter' : name} is not going anywhere on its own.`,
      options: [{ id: 'help', label: `${help.label}, ${rupees(help.cost)}`, icon: trouble === 'mechanic' ? 'towtruck' : 'petrol', disabled: world.state.balanceInr < help.cost }],
    }, () => world.pass(state => getHelp(state, help), () => world.speak('He came, he looked, he said it happens to everybody. He says that to everybody.', 3800)), { cancel: 'Leave it here for now' });
  }

  /** Riding off pulls the plug out. */
  update(): void {
    const { state } = this.world;
    const one = currentOwned(state);
    if (!state.riding || !one.charging || state.life.garage.trial) return;
    this.world.apply(next => patchOwned(next, one.key, { charging: false }));
    this.world.audio.play('switch');
  }

  time(before: SimState): void {
    const minutes = absoluteMinute(this.world.state) - absoluteMinute(before);
    if (minutes > 0 && this.world.state.life.garage.owned.some(({ charging }) => charging)) this.world.apply(state => charge(state, minutes));
  }

  destroy(): void {
    this.world.scene.events.off('ride:stuck', this.onStuck, this).off('ride:pump', this.onPump, this);
  }
}
