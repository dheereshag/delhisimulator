import { rupees } from '../../format.ts';
import { currentOwned, did, everDid, fallBack, garageOf, ownedBy, PARKING, patchOwned, payWatchman, robbed, stash, usable, type Owned } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { arrears, deferInstalment, holding, payArrears, TERMS, type Loan, type Loans } from '../../life/loans.ts';
import { kerbBeside } from '../../life/garage/kerb.ts';
import { PLACES, stageAt } from '../../places.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import type { World } from '../world.ts';
import { face, stand } from './people.ts';
import { Clutter } from './props.ts';

const POST = { x: 252, y: 328 } as const;
const TEA = [{ x: 736, y: 334 }, { x: 806, y: 336 }] as const;
const NEAR = 420;
/** The missed week on which they take the thing. */
const NTH: Record<number, string> = { 3: 'third', 4: 'fourth', 6: 'sixth' };
const COLLECTORS = { from: 10 * 60, to: 19 * 60 } as const;

/** Mithun, who watches parked cars and calls it traffic consultancy, and the two men who watch Mithun. */
export class Watch {
  private readonly mithun: Clutter;
  private readonly callers: Clutter;
  private man: Phaser.GameObjects.Image | null = null;
  private men: Phaser.GameObjects.Image[] = [];
  private held = new Set<string>();
  /** The loans as they were when `held` was last brought up to date. */
  private checked: Loans | null = null;

  constructor(private readonly world: World) {
    this.mithun = new Clutter(world);
    this.callers = new Clutter(world);
    this.held = this.seized;
  }

  private get seized(): Set<string> {
    const { state } = this.world;
    return new Set(garageOf(state).filter(({ key }) => holding(state, key) === 'seized').map(({ key }) => key));
  }

  private get cars(): Owned[] {
    const { state } = this.world;
    return garageOf(state).filter(one => modelOf(one.model).wheels === 4 && usable(state, one));
  }

  update(): void {
    const { player } = this.world;
    if (Math.abs(player.x - POST.x) < NEAR && player.y < 900) this.meetMithun();
    if (Math.abs(player.x - TEA[0].x) < NEAR && player.y < 900) this.meetCollectors();
    this.redeemed();
  }

  // --- Mithun ---

  private meetMithun(): void {
    const { minuteOfDay } = this.world.state;
    const here = this.cars.length > 0 && minuteOfDay > 6 * 60;
    if (here !== !!this.man) {
      this.mithun.clear();
      this.man = here ? this.mithun.image(stand(this.world, 'mithun', POST)) : null;
      if (here) this.mithun.spot({ id: 'mithun', prompt: 'Talk to Mithun', radius: 28, at: POST, speaker: 'Mithun', use: () => this.talk() });
    }
    if (this.man && Math.hypot(this.world.player.x - POST.x, this.world.player.y - POST.y) < 90) face(this.man, this.world.player);
  }

  private talk(): void {
    const { world } = this;
    const { state } = world;
    const { watched } = state.life.garage;
    const met = everDid(state, 'mithun');
    if (!met) world.apply(next => did(next, 'mithun'));
    const title = watched >= state.day ? `"Paid until ${watched === state.day ? 'tonight' : watched - state.day === 1 ? 'tomorrow night' : `${watched - state.day} nights from now`}. I have told the dogs its number."`
      : met ? '"A car does not get scratched, brother. A car gets lonely. I keep it company."'
        : '"Mithun. Fifty years old, thirty-one on this kerb. People say parking attendant. I say traffic consultant. Your car cannot go in there, there are two posts and an opinion. It stays with me."';
    world.menu({
      title,
      options: [
        { id: '1', label: `Watch it tonight, ${rupees(PARKING.night)}`, icon: 'cash', disabled: state.balanceInr < PARKING.night || watched >= state.day },
        { id: '7', label: `Watch it all week, ${rupees(PARKING.week)}`, icon: 'cash', disabled: state.balanceInr < PARKING.week || watched > state.day },
      ],
    }, id => {
      world.apply(next => payWatchman(next, id === '7' ? 7 : 1));
      world.audio.play('cash');
      world.speak('"Go, sleep. If anybody looks at it for too long, I also look at them."', 3400);
    }, { cancel: 'It is only a car' });
  }

  // --- Two courteous men ---

  private get overdue(): Loan | undefined {
    return this.world.state.life.loans.active.find(({ asset, late, auctionDay }) => asset && late >= 2 && auctionDay === null);
  }

  private meetCollectors(): void {
    const { minuteOfDay } = this.world.state;
    const here = !!this.overdue && minuteOfDay >= COLLECTORS.from && minuteOfDay < COLLECTORS.to;
    if (here !== this.men.length > 0) {
      this.callers.clear();
      this.men = here ? (['tall', 'wide'] as const).map((id, i) => this.callers.image(stand(this.world, id, TEA[i]))) : [];
      if (here) this.callers.spot({ id: 'collectors', prompt: 'Talk to the two men', radius: 34, at: TEA[0], speaker: 'The tall one', use: () => this.discuss() });
    }
    for (const man of this.men) if (Math.abs(this.world.player.x - man.x) < 200) face(man, this.world.player);
  }

  private discuss(): void {
    const { world } = this;
    const loan = this.overdue;
    if (!loan) return;
    const owed = arrears(loan);
    const tool = loan.kind === 'home' ? 'the new lock' : 'the truck';
    world.menu({
      title: `"Please, sit. We are not that kind. He has a daughter in class nine, I have a bad back. It is only that the file says “${loan.label}”, ${loan.late} weeks behind, and on the ${NTH[TERMS[loan.kind].patience]} we have to come with ${tool}, and nobody enjoys ${tool}."`,
      options: [
        { id: 'pay', label: `Pay what is overdue, ${rupees(owed)}`, icon: 'bank', disabled: world.state.balanceInr < owed },
        { id: 'ask', label: loan.paused ? 'You have used your one week' : 'Ask for one week, once', icon: 'bank', disabled: loan.paused },
        { id: 'tea', label: 'Buy them tea, ₹20', icon: 'cash', disabled: world.state.balanceInr < 20 },
      ],
    }, id => this.settle(id, loan), { cancel: 'Say you will call' });
  }

  private settle(id: string, loan: Loan): void {
    const { world } = this;
    if (id === 'pay') {
      world.apply(state => payArrears(state, loan.id));
      return world.speak('"There. Now we can finish the tea like people."', 3400);
    }
    if (id === 'ask') {
      world.apply(state => deferInstalment(state, loan.id));
      return world.speak('"One week. I will write that you were not at home. You were not at home."', 3800);
    }
    world.apply(state => ({ ...state, balanceInr: state.balanceInr - 20 }));
    world.speak('"In sixteen years, you are the fourth." He writes nothing in the book today. He does not say it will be nothing tomorrow.', 5200);
  }

  // --- The morning after ---

  time(before: SimState): void {
    this.taken();
    const { state } = this.world;
    if (state.day !== before.day) this.nightOutside(state.day);
  }

  /** The bank has been, before breakfast. */
  private taken(): void {
    for (const key of this.seized) if (!this.held.has(key)) this.emptySpace(ownedBy(this.world.state, key)!);
    this.changeWheels();
    this.redeemed();
  }

  /** When the one he uses is gone he uses another, and if there is none, somebody remembers him. */
  private changeWheels(): void {
    const { world } = this;
    const { state, scooter: { x, y } } = world;
    if (state.life.garage.trial || usable(state, currentOwned(state))) return;
    world.dismount();
    world.apply(next => fallBack(stash(next, { x, y, heading: world.motion.heading })));
    const { at, heading } = currentOwned(world.state);
    world.park(at.x, at.y, heading);
    const { given } = state.life.garage;
    if (given && !world.state.life.garage.given) world.hud({ type: 'card', card: { title: 'Four kicks', icon: 'key', tone: 'gold', button: 'Take the key', lines: [
      `${given.to} is at the gate with your old scooter. He has washed it. He heard about it from somebody, he does not say from whom.`,
      '“You need it more this month,” he says. “I know the way on foot. The dogs were asking.”', 'There are two litres in it. You did not leave two litres in it.'] } });
  }

  private emptySpace({ model }: Owned): void {
    const { name, wheels } = modelOf(model);
    const [count, witness] = wheels === 4 ? ['Four bricks are, one under each corner', 'Mithun says: they had papers. I made them sign for the wiper.']
      : ['Two bricks are, one for each wheel', 'Raghu says: they had papers. They wiped the seat before they sat on it.'];
    this.world.hud({ type: 'card', card: { title: 'An empty space', icon: 'towtruck', tone: 'bad', button: 'Look at the bricks',
      lines: [`The ${name} is not where you left it. ${count}, very neat.`, witness, 'It waits at the auction yard, south-east of the ring road. Pay what is overdue before its Saturday and it drives home. After that it belongs to whoever raises a number.'] } });
  }

  private nightOutside(day: number): void {
    for (const [i, one] of this.cars.entries()) {
      const mine = one.key === this.world.state.life.garage.current;
      if (mine ? this.world.state.brokenMirror : one.damage.mirror) continue;
      const at = mine ? this.world.scooter : one.at;
      // Mithun gets a chance to introduce himself first.
      if (!everDid(this.world.state, 'mithun') && day - one.day < 3) continue;
      if (stageAt(at.x, at.y) || !robbed(this.world.state, dayRoll(day, 510 + i))) continue;
      this.world.apply(state => mine ? { ...state, brokenMirror: true } : patchOwned(state, one.key, { damage: { ...one.damage, mirror: true } }));
      this.world.toast(`Somebody has taken a mirror off the ${modelOf(one.model).name}`, { text: `Motor Works has the same one for ${rupees(PARKING.mirror)}. Exactly the same one.`, tone: 'bad', icon: 'spanner' });
      if (mine) this.world.park(at.x, at.y);
    }
  }

  /** Paid for from the phone, so it stands outside the yard with chalk on the glass. */
  private redeemed(): void {
    if (this.checked === this.world.state.life.loans) return;
    this.checked = this.world.state.life.loans;
    const now = this.seized;
    for (const key of this.held) {
      if (now.has(key) || holding(this.world.state, key) !== 'his' || !ownedBy(this.world.state, key)) continue;
      const { heading, ...at } = kerbBeside(PLACES.yard);
      this.world.apply(state => patchOwned(state, key, { at, heading }));
    }
    this.held = now;
  }

  destroy(): void {
    this.mithun.clear();
    this.callers.clear();
  }
}
