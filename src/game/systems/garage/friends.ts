import { currentOwned, did, didToday, droveSomewhere, everDid, garageOf, giveAway, inCar, maySpare, OLD_SCOOTER, patchGarage, returned, usable } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { FAST, passengerOn, tripOf, type Moment, type Passenger, type Trip } from '../../life/garage/lifts.ts';
import { applyEffects } from '../../life/effects.ts';
import { PLACES } from '../../places.ts';
import { speedOf, type Bump } from '../../riding.ts';
import type { World } from '../world.ts';
import { stand, type PersonId } from './people.ts';
import { Clutter, Standing } from './props.ts';

const WAITING = { x: 164, y: 328 } as const;
const SUNIL = { x: 92, y: 316 } as const;
const NEAR = 460;
/** Seconds between two things a passenger says, and before he repeats himself about the driving. */
const TALK_EVERY = 9;
const REMARK_EVERY = 6;
/** Left alone in the car while he walks further than this, everybody remembers the bus. */
const PATIENCE = 240;

interface Lift extends Passenger { trip: Trip }

/** People who want a lift, and one who needs a scooter. */
export class Friends {
  private readonly kerb: Clutter;
  private readonly corner: Clutter;
  private drawn = '';
  private cornerDrawn = '';
  private lift: Lift | null = null;
  private said = 0;
  /** The day on which they have already told him at the kerb where they want to go. */
  private asked = 0;
  private talkIn = 0;
  private remarkIn = 0;
  private readonly remarks = new Set<Moment>();

  constructor(private readonly world: World) {
    this.kerb = new Clutter(world);
    this.corner = new Clutter(world);
    world.scene.events.on('ride:jolt', this.onJolt, this).on('ride:horn', this.onHorn, this).on('ride:crash', this.onCrash, this);
    const { company, trial } = world.state.life.garage;
    // Somebody who was in the car when the game was closed has long since walked.
    if (company.length && !trial) this.empty();
  }

  update(dt: number): void {
    const { player, state } = this.world;
    if (player.y < 900 && Math.abs(player.x - WAITING.x) < NEAR) this.dressKerb();
    if (player.y < 900 && Math.abs(player.x - SUNIL.x) < NEAR) this.dressCorner();
    if (!this.lift) return;
    if (!inCar(state) || state.life.garage.trial || state.phase === 'sleeping') return this.end();
    if (this.forgotten) return this.walkOff();
    this.ride(dt);
  }

  // --- A lift ---

  private get waiting(): Lift | null {
    const { state } = this.world;
    const { minuteOfDay, day } = state;
    if (this.lift || didToday(state, 'lift')) return null;
    const passenger = passengerOn(day);
    const hour = minuteOfDay / 60;
    if (hour < passenger.from || hour >= passenger.until) return null;
    if (!garageOf(state).some(one => modelOf(one.model).wheels === 4 && usable(state, one))) return null;
    return { ...passenger, trip: tripOf(passenger, state.life.garage.lifts[passenger.who] ?? 0) };
  }

  private get forgotten(): boolean {
    const { player, scooter, state } = this.world;
    return !state.riding && Math.hypot(player.x - scooter.x, player.y - scooter.y) > PATIENCE;
  }

  private walkOff(): void {
    this.world.toast(`${this.lift!.name} has taken the bus`, { text: '“You were busy. It is all right. There was a seat.”', icon: 'wheel' });
    this.end();
  }

  private dressKerb(): void {
    const { waiting, world } = this;
    const sign = waiting?.who ?? '';
    if (sign === this.drawn) return;
    this.drawn = sign;
    this.kerb.clear();
    if (!waiting) return;
    const image = this.kerb.image(stand(world, waiting.who as PersonId, WAITING));
    const roomy = (): boolean => world.state.riding && inCar(world.state) && !world.state.life.garage.trial;
    this.kerb.spot({ id: 'lift', riding: true, radius: 58, at: image, speaker: waiting.name, prompt: () => roomy() ? `Let ${waiting.name} in` : `Talk to ${waiting.name}`,
      use: () => roomy() ? this.board(waiting) : this.ask(waiting) });
  }

  private ask({ trip }: Lift): void {
    this.asked = this.world.state.day;
    this.world.speak(`"${trip.ask} Bring it round, I will wait here."`, 6000);
  }

  private board(lift: Lift): void {
    const { world } = this;
    this.lift = lift;
    this.said = 0;
    const asked = this.asked === world.state.day;
    this.talkIn = asked ? 2 : 6;
    this.remarks.clear();
    world.apply(state => patchGarage(did(state, 'lift'), { company: [lift.who] }));
    world.dress();
    world.audio.play('doorClose');
    if (!asked) this.say(lift.trip.ask, 6000);
  }

  private say(words: string, ms = 4200): void {
    this.world.shout(words, this.world.player, this.lift!.name, ms);
  }

  private ride(dt: number): void {
    const { lift, world } = this;
    const { talk, to } = lift!.trip;
    const { name, curb } = PLACES[to];
    this.talkIn -= dt;
    this.remarkIn -= dt;
    if (speedOf(world.motion) > FAST) this.remark('fast');
    if (this.talkIn <= 0 && this.said < talk.length) {
      this.talkIn = TALK_EVERY;
      this.say(talk[this.said++], 5200);
    }
    const there = Math.hypot(world.player.x - curb.x, world.player.y - curb.y) < 60;
    world.track('garage-lift', { title: `${lift!.name} to ${name}`, detail: there ? 'Stop here' : 'Smoothly, if you can', icon: 'wheel', target: curb, order: 5 });
    if (there && world.speed < 10 && world.free) this.drop();
  }

  /** One opinion of each kind on a trip is conversation. Two are an aunt. */
  private remark(moment: Moment): void {
    if (!this.lift || this.remarkIn > 0 || this.remarks.has(moment)) return;
    this.remarks.add(moment);
    this.remarkIn = REMARK_EVERY;
    this.talkIn = Math.max(this.talkIn, 5);
    this.say(this.lift.about[moment], 3000);
  }

  private onJolt(strength: number, bump: Bump): void {
    if (strength > 0.35 && bump !== 'kerb') this.remark('hole');
  }

  private onHorn(): void {
    this.remark('horn');
  }

  private onCrash(strength: number): void {
    if (strength > 0.25) this.remark('crash');
  }

  private drop(): void {
    const { lift, world } = this;
    const smooth = !this.remarks.has('hole') && !this.remarks.has('crash');
    this.say(lift!.trip.thanks, 5400);
    world.audio.play('doorClose');
    world.apply(state => applyEffects(droveSomewhere(state, lift!.who), { fun: smooth ? 16 : 10, mood: 'happy', xp: { charm: 8, riding: smooth ? 10 : 4 }, friends: { [lift!.friend]: smooth ? 8 : 4 } }));
    world.float(smooth ? 'Not a drop spilled' : 'Delivered, shaken', smooth ? 'gold' : 'good');
    if (lift!.who === 'mother' && !everDid(world.state, 'mother')) this.motherWasHere();
    this.end();
  }

  private motherWasHere(): void {
    this.world.apply(state => did(state, 'mother'));
    this.world.hud({ type: 'card', card: { title: 'The other seat', icon: 'garage', tone: 'gold', button: 'Drive on', lines: [
      'She does not go in at once. She walks round the car, once, the way people walk round a temple.', 'She wipes something off the door with the end of her sari. There was nothing there.', '“Your father should have come,” she says. She is telling the car.'] } });
  }

  private end(): void {
    this.lift = null;
    this.world.track('garage-lift', null);
    this.empty();
  }

  private empty(): void {
    const { world } = this;
    if (world.state.life.garage.trial) return;
    if (world.state.life.garage.company.length) world.apply(state => patchGarage(state, { company: [] }));
    world.dress();
  }

  // --- The old scooter and Sunil ---

  private dressCorner(): void {
    const { state } = this.world;
    const { given } = state.life.garage;
    const morning = state.minuteOfDay > 6 * 60 && state.minuteOfDay < 13 * 60;
    const sign = given ? (morning ? 'rides' : '') : maySpare(state, OLD_SCOOTER) && morning ? 'walks' : '';
    if (sign === this.cornerDrawn) return;
    this.cornerDrawn = sign;
    this.corner.clear();
    if (!sign) return;
    const { corner, world } = this;
    corner.image(stand(world, 'sunil', SUNIL));
    if (sign === 'rides') corner.image(new Standing(world, 'step', 0, { x: SUNIL.x - 24, y: SUNIL.y + 2 }, 0.2).image);
    corner.spot({ id: 'sunil', prompt: 'Talk to Sunil', radius: 28, at: SUNIL, speaker: 'Sunil', use: () => sign === 'rides' ? this.sunilRides() : this.sunilWalks() });
  }

  private sunilRides(): void {
    const { given } = this.world.state.life.garage;
    const days = this.world.state.day - given!.day;
    this.world.speak(days < 2 ? '"Four kicks. On the third I said please."'
      : days < 6 ? '"I finish by eight now. Yesterday I had breakfast with my daughter. She does not talk much in the morning. Neither do I. It was very good."'
        : '"It starts on the second kick. On the first one I say your name."', 6000);
  }

  private sunilWalks(): void {
    const { world } = this;
    const met = everDid(world.state, 'sunil');
    if (!met) world.apply(state => did(state, 'sunil'));
    world.menu({
      title: met ? '"Nine kilometres today. Fog, so nobody saw me being late."' : '"Newspapers. A hundred and forty houses, before they wake up. The bicycle was stolen in March, so now it is eleven kilometres on foot. It is all right. You get to know the dogs."',
      options: [{ id: 'give', label: 'Give him the key of the old scooter', icon: 'key' }],
    }, () => this.confirm(), { cancel: 'Wish him a good morning' });
  }

  private confirm(): void {
    this.world.menu({
      title: 'It took you to your first day at work. It knows every hole on this road by name. You have another one now, and it has been standing there with dust on the seat, pretending not to mind.',
      options: [{ id: 'yes', label: 'Put the key in his hand' }],
    }, () => this.give(), { cancel: 'Not yet' });
  }

  private give(): void {
    const { world } = this;
    const current = world.state.life.garage.current === OLD_SCOOTER;
    world.apply(state => applyEffects(giveAway(state, 'Sunil'), { fun: 20, mood: 'happy', xp: { charm: 25 } }));
    if (current) {
      const { at, heading } = currentOwned(world.state);
      world.park(at.x, at.y, heading);
    }
    this.cornerDrawn = '';
    world.audio.play('kick');
    world.scene.time.delayedCall(700, () => world.audio.play('engineStart'));
    world.hud({ type: 'card', card: { title: 'Kick, apologise, kick', icon: 'key', tone: 'gold', button: 'Watch him go', lines: [
      'He says he cannot take it. Then he does not say anything for a while.', 'You show him the trick with the choke. You show him where to hit it, and how hard, and what to say.',
      'It starts on the fourth kick. It has never once started for you on the fourth. He rides to the end of the road, very slowly, both feet down, and comes all the way back to say thank you.'] } });
  }

  // --- Lent out ---

  time(): void {
    const { state: next, back } = returned(this.world.state);
    if (!back.length) return;
    this.world.apply(() => next);
    for (const { model, lent } of back) this.world.toast(`${lent!.to} has brought the ${modelOf(model).name} back`, { text: 'Washed, with a new sticker, and exactly no petrol.', icon: 'key' });
  }

  destroy(): void {
    this.kerb.clear();
    this.corner.clear();
    this.world.scene.events.off('ride:jolt', this.onJolt, this).off('ride:horn', this.onHorn, this).off('ride:crash', this.onCrash, this);
  }
}
