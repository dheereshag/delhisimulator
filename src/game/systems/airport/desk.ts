import type Phaser from 'phaser';
import { DESK_Y, DESKS, OPEN_DESK, place } from '../../art/airport/plan.ts';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import { BAGS_SHUT, LATE_BAG, through, turnedAway } from '../../life/flights/hall.ts';
import { BAGS, closeBags, decode, encode, excessFee, fits, FORGIVEN, itemOf, misplaced, overBy, PER_KILO, pocket, weigh, without } from '../../life/flights/packing.ts';
import { flightsOf, note, once, paidFor, patchFlights, ticketOf } from '../../life/flights/state.ts';
import { VISAS } from '../../life/papers/visas.ts';
import { mastery } from '../../life/skills.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { Clutter } from '../garage/props.ts';
import { perform } from '../office/script.ts';
import type { World } from '../world.ts';
import { Flyer, prop, says, type Stage } from './people.ts';
import { Timing } from './timing.ts';

const LOBO = 'Mrs Lobo, bag drop';
const NUMBERS = 1.6;
const WRAP = 300;
/** Minutes for opening it again in front of everybody. */
const AGAIN = 4;
/** What she may forgive somebody who asks at the right moment. */
const MERCY = 2;

/** Five counters, one of them open, and a scale that has met many mothers. */
export class DeskRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly lobo: Flyer;
  private readonly wrapper: Flyer;
  private timing: Timing | null = null;
  private weighing: { kg: number; left: number; then: () => void } | null = null;
  private asked = false;
  private forgiven = 0;

  constructor(private readonly world: World, private readonly handOver: () => void, private readonly home: () => void) {
    this.clutter = new Clutter(world);
    for (const x of DESKS) {
      const at = place({ x: x + 8, y: DESK_Y });
      this.clutter.image(prop(world, x === OPEN_DESK ? 'desk-open' : 'desk', at));
      this.clutter.wall(at.x - 34, at.y - 16, 68, 16);
    }
    for (const x of [414, 468]) this.clutter.image(prop(world, 'rope', place({ x, y: 196 })));
    this.lobo = new Flyer(world, 'lobo', place({ x: OPEN_DESK - 14, y: DESK_Y - 16 }));
    this.wrapper = new Flyer(world, 'gloves', place({ x: 268, y: 214 })).face('right');
    this.spots();
  }

  private spots(): void {
    const { world, clutter } = this;
    clutter.spot({ id: 'fly:desk', at: place({ x: OPEN_DESK, y: DESK_Y + 14 }), radius: 24, prompt: () => flightsOf(world.state).step === 'desk' ? 'Bag drop' : null, speaker: LOBO, use: () => this.arrive() });
    clutter.spot({ id: 'fly:wrap', at: this.wrapper, radius: 18, prompt: () => flightsOf(world.state).step === 'desk' && paidFor(world.state, 'bag') && !this.wrapped ? `Suitcase in plastic · ${rupees(WRAP)}` : null, speaker: 'The man with the plastic', use: () => this.wrap() });
    for (const x of DESKS) if (x !== OPEN_DESK) clutter.spot({ id: `fly:closed:${x}`, at: place({ x, y: DESK_Y + 12 }), radius: 16, prompt: 'A closed counter', use: () => world.speak('There is a man behind it. He is also closed.') });
  }

  private get wrapped(): boolean {
    return once(this.world.state, `wrap:${ticketOf(this.world.state)?.from}`);
  }

  private wrap(): void {
    const { world } = this;
    if (world.state.balanceInr < WRAP) return world.speak('My suitcase will have to travel as itself.');
    world.audio.cue('whoosh');
    world.apply(state => advanceMinutes(patchFlights(note(applyEffects(state, { cash: -WRAP }), `wrap:${ticketOf(state)?.from}`), { jolts: 0 }), 3));
    world.shout('Forty turns. Nobody opens it now. You also not.', this.wrapper, 'The man with the plastic');
  }

  // --- At the counter ---

  private arrive(): void {
    const { world } = this;
    const { state } = world;
    const problem = turnedAway(state);
    if (problem) return this.refuse(problem);
    if (flightsOf(state).packed.some(({ id, bag }) => id === 'papers' && bag === 'case')) return this.digForPapers();
    const ticket = ticketOf(state)!;
    const say = says(this.lobo, LOBO);
    const hello = ticket.business ? 'The company pays? Then the company may also carry.' : `${VISAS[ticket.country].name}. Very nice. My cousin went, and she is still talking.`;
    perform(world, [say(hello), say(paidFor(state, 'bag') ? 'On the scale, please. The bag, sir, not you.' : 'No suitcase? Then show me what you call cabin baggage.')], () => this.weigh());
  }

  /** She cannot take a suitcase from somebody who is inside it, officially. */
  private digForPapers(): void {
    const { world } = this;
    const say = says(this.lobo, LOBO);
    perform(world, [say('Passport, please.'), { text: 'It is in the suitcase. Under everything. I put it there so that it would be safe.' }, say('It is very safe, sir. I will wait.')], () => {
      world.audio.cue('whoosh');
      world.apply(state => applyEffects(advanceMinutes(closeBags(state, pocket(flightsOf(state).packed, 'papers')), AGAIN), { fun: -3 }));
      perform(world, [{ text: 'Shirts, trousers, one shoe, passport. The whole queue now knows what I sleep in.' }], () => this.arrive());
    });
  }

  private refuse(problem: 'passport' | 'visa'): void {
    const say = says(this.lobo, LOBO);
    perform(this.world, problem === 'passport'
      ? [say('And the passport?'), { text: 'I look for it in all six pockets, in the order in which I know that it is not there.' }, say('Without it I can only sell you a magazine, sir.')]
      : [say('There is no visa in here.'), say('They would put you on the next plane back. It is the same plane, and the same sandwich.')], () => this.home());
  }

  private weigh(): void {
    const { world } = this;
    const checked = paidFor(world.state, 'bag');
    const kg = weigh(flightsOf(world.state).packed, checked ? 'case' : 'cabin');
    world.occupy(true);
    this.weighing = { kg, left: NUMBERS, then: () => {
      world.occupy(false);
      world.audio.beep(1.9);
      if (checked) this.judge(kg);
      else this.cabin(kg);
    } };
  }

  private judge(kg: number): void {
    const { world } = this;
    const over = overBy(kg, BAGS.case.limit) - this.forgiven;
    if (over <= FORGIVEN) return this.screen(kg);
    const say = says(this.lobo, LOBO);
    perform(world, [say(`${kg.toFixed(1)}. The limit is ${BAGS.case.limit}. What is in there?`), { text: 'My mother.' }, say('Mothers travel at the same rate, sir.')], () => this.haggle(kg, over));
  }

  private haggle(kg: number, over: number): void {
    const { world, lobo } = this;
    const fee = Math.ceil(over) * PER_KILO;
    const jacket = this.canWear();
    const options: MenuOption[] = [
      { id: 'pay', label: `Pay for ${Math.ceil(over)} kg · ${rupees(fee)}`, icon: 'cash', disabled: world.state.balanceInr < fee },
      { id: 'floor', label: `Open it on the floor and pack again · ${AGAIN} min`, icon: 'fly-case' },
      ...(jacket ? [{ id: 'wear', label: `Wear the ${itemOf(jacket)!.name.toLowerCase()} · −${itemOf(jacket)!.kg} kg`, icon: 'walk' as const }] : []),
      ...(this.asked ? [] : [{ id: 'ask', label: `Look at her like a son · one try · up to ${MERCY} kg`, icon: 'heart' as const }]),
    ];
    const choices: Record<string, () => void> = { pay: () => this.pay(fee, kg), floor: () => this.repack(), wear: () => this.wear(jacket!), ask: () => this.ask(kg) };
    world.menu({ title: `${kg.toFixed(1)} kg. ${rupees(PER_KILO)} for every kilo over ${BAGS.case.limit}, or make it lighter.`, options }, id => choices[id](), { cancel: null, from: { at: lobo, speaker: LOBO } });
  }

  private canWear(): string | null {
    const { packed } = flightsOf(this.world.state);
    return packed.find(one => one.bag === 'case' && fits(packed, { ...one, bag: 'worn', x: 0, y: 0, turn: 0 }))?.id ?? null;
  }

  private wear(id: string): void {
    const { world } = this;
    world.apply(state => closeBags(state, flightsOf(state).packed.map(one => one.id === id ? { ...one, bag: 'worn', x: 0, y: 0, turn: 0 } : one)));
    perform(world, [{ text: 'I put it on over everything else. It is thirty-one degrees in here.' }, says(this.lobo, LOBO)('It suits you, sir. Both of them do.')], () => this.weigh());
  }

  private pay(fee: number, kg: number): void {
    this.world.audio.play('cash');
    this.world.apply(state => applyEffects(state, { cash: -fee }));
    this.screen(kg);
  }

  private ask(kg: number): void {
    const { world, lobo } = this;
    const half = 0.08 + 0.1 * mastery(world.state, 'charm');
    this.asked = true;
    this.timing = new Timing(world, { good: [0.5 - half, 0.5 + half], pace: 0.95, passes: 4 }, world.player, hit => {
      this.timing = null;
      if (hit) {
        this.forgiven = MERCY;
        world.apply(state => applyEffects(state, { xp: { charm: 6 } }));
        return perform(world, [says(lobo, LOBO)('My scale is a little heavy today. It has been a long night for both of us.')], () => this.judge(kg));
      }
      perform(world, [says(lobo, LOBO)('I have two sons, sir. They look at me like that when they have broken something.')], () => this.judge(kg));
    });
  }

  /** On his knees in the middle of the hall, with everybody's opinion. */
  private repack(): void {
    const { world } = this;
    const { packed } = flightsOf(world.state);
    world.play('packing', { floor: true, checked: true, hook: true, pile: packed.map(({ id }) => id), ...encode(packed) }, ({ extra = {} }) => {
      const next = decode(extra);
      // The passport is the one thing that nobody leaves on the floor of an airport.
      const kept = next.some(({ id }) => id === 'papers') ? next : pocket(next, 'papers');
      world.apply(state => advanceMinutes(closeBags(state, kept), AGAIN));
      this.weigh();
    });
  }

  private cabin(kg: number): void {
    const fee = overBy(kg, BAGS.cabin.limit) > FORGIVEN ? 800 : 0;
    const say = says(this.lobo, LOBO);
    if (!fee) return this.accept(kg);
    const { world } = this;
    if (world.state.balanceInr < fee) return perform(world, [say(`${kg.toFixed(1)}. Seven is allowed. Walk past me as if it were seven.`)], () => this.accept(kg));
    perform(world, [say(`${kg.toFixed(1)} kilos. I have checked in lighter people. ${rupees(fee)}.`)], () => this.pay(fee, kg));
  }

  /** Behind the rubber curtain somebody looks through the lining and rings her up. */
  private screen(kg: number): void {
    const { world } = this;
    const found = misplaced(flightsOf(world.state).packed).filter(({ bag }) => bag === 'case').map(({ id }) => id);
    if (!found.length) return this.accept(kg);
    const say = says(this.lobo, LOBO);
    const lines = found.flatMap(id => id === 'bank'
      ? [say('My colleague behind the wall sees a battery. It may fly, but only where people can watch it.'), { text: 'I open everything again, and put it into my pocket. We will be watched together.' }]
      : [say('And fireworks. In a suitcase. For an aeroplane.'), { text: 'I say that they are from my sister. She looks at the sparklers, and then she says that she has a sister as well. They stay here.' }]);
    world.audio.cue('error', { volume: 0.08 });
    perform(world, lines, () => {
      world.apply(state => applyEffects(advanceMinutes(this.sorted(state, found), AGAIN), { fun: -2 }));
      this.accept(kg);
    });
  }

  /** The battery goes with him, and what burns goes nowhere. */
  private sorted(state: SimState, found: readonly string[]): SimState {
    const next = found.includes('bank') ? closeBags(state, pocket(flightsOf(state).packed, 'bank')) : state;
    return without(next, found.filter(id => id !== 'bank'));
  }

  private accept(kg: number): void {
    const { world } = this;
    const late = world.state.minuteOfDay > BAGS_SHUT - LATE_BAG;
    const free = excessFee(kg) === 0 && paidFor(world.state, 'bag');
    world.audio.cue('stamp');
    this.slide();
    this.handOver();
    // From here on nobody handles it with love: what the road has loosened comes open now.
    world.apply(state => through(patchFlights(closeBags(advanceMinutes(state, 2), flightsOf(state).packed), { hurried: late }), 'desk'));
    perform(world, [says(this.lobo, LOBO)(late ? 'Very late. You will be on this plane. The bag will do its best.' : free ? 'Exactly right. I will tell people about you. Gate 9, after the passports.' : 'Gate 9, after the passports. Boarding when we say so, and then ten minutes later.')], () => {});
  }

  /** Away it goes through the rubber curtain, and he waves. Everybody does. */
  private slide(): void {
    const { world } = this;
    if (!paidFor(world.state, 'bag')) return;
    const at = place({ x: OPEN_DESK + 26, y: DESK_Y - 10 });
    const bag: Phaser.GameObjects.Image = prop(world, 'bag0', at, place({ x: 0, y: DESK_Y }).y + 1);
    world.scene.tweens.add({ targets: bag, y: at.y - 34, scale: 0.6, alpha: 0, duration: 1500, onComplete: () => bag.destroy() });
  }

  update(dt: number): void {
    this.timing?.update(dt);
    this.lobo.lookAt(this.world.player);
    if (this.weighing) this.count(this.weighing, dt);
  }

  /** The figures climb, think about it, and settle. */
  private count(weighing: { kg: number; left: number; then: () => void }, dt: number): void {
    const before = Math.ceil(weighing.left * 8);
    weighing.left -= dt;
    const { kg, left } = weighing;
    const now = left <= 0 ? kg : kg * Math.min(1, 1 - left / NUMBERS + 0.35) + Math.sin(left * 21) * left * 1.4;
    if (Math.ceil(left * 8) !== before) this.world.track('fly-scale', { title: `${Math.max(0, now).toFixed(1)} kg`, detail: 'What the scale says', progress: Math.min(1, now / (BAGS.case.limit * 1.25)), tone: now > BAGS.case.limit + FORGIVEN ? 'bad' : 'good', icon: 'fly-scale', order: 0 });
    if (left > 0) return;
    this.weighing = null;
    this.world.scene.time.delayedCall(2500, () => this.world.track('fly-scale', null));
    weighing.then();
  }

  destroy(): void {
    this.timing?.destroy();
    if (this.weighing) this.world.occupy(false);
    this.world.track('fly-scale', null);
    this.clutter.clear();
    this.lobo.destroy();
    this.wrapper.destroy();
  }
}
