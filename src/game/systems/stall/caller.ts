import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { answer, eventNow, visitorLook, type Choice, type EventId, type StallEvent } from '../../life/stall/events.ts';
import { stallOf } from '../../life/stall/trade.ts';
import { helperOf } from '../../life/stall/gear.ts';
import { Bystander } from '../gig/bystander.ts';
import type { Spot, World } from '../world.ts';
import { outcomeOf, weddingRush } from './shift.ts';
import { siteOf } from './sites.ts';

/** Whoever has come to the stall with today’s question. */
export class Caller {
  private readonly world: World;
  private person: Bystander | null = null;
  private going: Bystander[] = [];
  private spot: Spot | null = null;
  private now = '';

  constructor(world: World) {
    this.world = world;
  }

  /** The helper has come out from behind the counter to ask something. */
  get isHelper(): boolean {
    return this.now.startsWith('helperAsks');
  }

  sync(open: boolean): void {
    const { state } = this.world;
    const event = open ? eventNow(state) : null;
    const stall = stallOf(state);
    const now = event ? `${event.id} ${state.day} ${stall.spot}` : '';
    if (now === this.now) return;
    this.dismiss();
    this.now = now;
    if (event) this.arrive(event.id, event.event);
  }

  private arrive(id: EventId, event: StallEvent): void {
    const { state } = this.world;
    const { at, caller } = siteOf(stallOf(state));
    const where = { x: at.x + caller.x, y: at.y + caller.y };
    const speaker = id === 'helperAsks' ? helperOf(stallOf(state))?.name ?? event.speaker : event.speaker;
    this.person = new Bystander(this.world, visitorLook(state, event), where, { mood: 'waiting' });
    this.spot = this.world.addSpot({ id: 'stall-caller', radius: 22, at: where, speaker, prompt: 'Hear what it is about', use: () => this.talk(event, speaker) });
    this.world.track('stall:event', { title: `${speaker} wants a word`, detail: `At your stall, until it ${event.during ? 'stops raining' : 'closes'}`, icon: 'stall-cart', target: where, order: 12, offer: true });
  }

  private talk(event: StallEvent, speaker: string): void {
    const { state } = this.world;
    const options = event.choices.map(choice => ({ id: choice.id, label: choice.label(state), disabled: !(choice.can?.(state) ?? true) }));
    this.world.menu({ title: `“${event.says}”`, options }, id => this.settle(event.choices.find(choice => choice.id === id)!), { cancel: 'Later', from: { at: this.person!.sprite, speaker } });
  }

  private settle(choice: Choice): void {
    const { world } = this;
    if (choice.rush) return world.play('rush', { ...weddingRush(world.state) }, result => this.conclude(choice, outcomeOf(result).stars));
    this.conclude(choice);
  }

  /** What came of it: at once, or behind a fade when it takes a while. A rush has already been its own fade. */
  private conclude({ id, minutes = 0, rush }: Choice, stars?: number): void {
    const { world } = this;
    const before = world.state.balanceInr;
    let says = '';
    const change = (state: SimState): SimState => {
      const answered = answer(state, id, stars);
      if (!answered) return state;
      says = answered.says;
      return advanceMinutes(answered.state, minutes);
    };
    const after = (): void => {
      if (world.state.balanceInr !== before) world.audio.play('cash');
      if (says) world.speak(says, 3000 + says.length * 32);
    };
    if (minutes && !rush) return world.pass(change, after);
    world.apply(change);
    after();
  }

  update(dt: number): void {
    this.person?.update(dt);
    if (!this.going.length) return;
    this.going.forEach(person => person.update(dt));
    this.going = this.going.filter(({ sprite }) => sprite.active);
  }

  private dismiss(): void {
    if (this.spot) this.world.removeSpot(this.spot);
    if (this.person) {
      this.person.leave(300);
      this.going.push(this.person);
    }
    if (this.now) this.world.track('stall:event', null);
    this.spot = null;
    this.person = null;
  }
}
