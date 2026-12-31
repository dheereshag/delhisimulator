import type { CastId } from '../../art/gig/cast.ts';
import { LEVEL, standing } from '../../art/homes/plan.ts';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import {
  askLonger, askRest, clearOpen, FAULTS, halfOf, heldOf, host, khannaLoan, khannaWaits, LIKED, LODGERS, LONGER, MEETING, meetingNow, mend, mendPrice, motionOf, mayHost, mayRest, note, once, partyPrice, guestList, propertyOf, REST_WEEKS, takeFavour, takeHalf, today, trouble, vote,
  type FaultId, type Held, type MarketId, type Motion,
} from '../../life/property.ts';
import { redeemBy } from '../../life/loans.ts';
import { askingPrice, payRate, refuseRate } from '../../life/rate.ts';
import { FRIENDS } from '../../life/social.ts';
import { STAGES } from '../../places.ts';
import { advanceMinutes, formatClock } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { HOME_LOAN, taken } from '../bank.ts';
import type { Hands } from '../gali/hands.ts';
import type { Bystander } from '../gig/bystander.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, Spot, World } from '../world.ts';
import { homeAt } from './interiors.ts';
import { friend, lines, person, prop, type Oddment } from './kit.ts';
import { dwelling } from './shell.ts';

const SIGNS: Partial<Record<FaultId, Oddment>> = { damp: 'homes-damp', water: 'homes-puddle', wiring: 'homes-scorch', roof: 'homes-puddle' };
/** When he sits by the hedge with his book. */
const DESK = { from: 480, to: 1260 } as const;
const TALWAR = { at: { x: 930, y: 1890 }, name: 'Secretary Talwar' } as const;
/** On this side of the board with the prices, behind which nobody can be seen to vote. */
const NEIGHBOURS: ReadonlyArray<[CastId, Point]> = [['colonel', { x: 912, y: 1880 }], ['savita', { x: 944, y: 1904 }], ['pillai', { x: 910, y: 1898 }], ['gopal', { x: 962, y: 1906 }]];
const POWER = 'power-office';
const HOOK = 300;
type Guest = 'lodger' | 'mum';
const society = (state: SimState): number => propertyOf(state).society.standing;

/** Home once it is home: what leaks, who comes, who votes, and a man from the bank who would rather not be there. */
export class Living {
  private readonly people: Bystander[] = [];
  private readonly meeting: Bystander[] = [];
  /** Mr. Talwar with his book, on days when there is a name to write into it. */
  private secretary: Bystander | null = null;
  private khanna: Bystander | null = null;
  private readonly guests: Record<Guest, Bystander | null> = { lodger: null, mum: null };
  private readonly signs = new Map<FaultId, { image: Phaser.GameObjects.Image | null; spot: Spot }>();
  private readonly home: MarketId | null;

  constructor(private readonly world: World, private readonly hands: Hands) {
    const { home } = propertyOf(world.state);
    this.home = home === 'room' || home === 'farmhouse' ? null : home;
    this.society();
    this.bank();
    if (!this.home) {
      this.roomEleven();
      return;
    }
    this.oldRoom();
    this.rooms();
    this.power();
  }

  private get held(): Held | null {
    return this.home && heldOf(this.world.state, this.home);
  }

  // --- Room 11, before and after ---

  /** The first words after the lock was changed. */
  private roomEleven(): void {
    const { world } = this;
    const why = today(world.state, 'turned-out') ? 'bank' : today(world.state, 'evicted') ? 'rent' : null;
    if (!why || today(world.state, 'told-out')) return;
    world.scene.time.delayedCall(900, () => this.oldNews(why));
  }

  private oldNews(why: 'bank' | 'rent'): void {
    const { world } = this;
    world.apply(state => note(state, 'told-out'));
    perform(world, [
      { text: why === 'bank' ? 'Two polite men, one lock, one list. They let me carry the plant myself.' : 'The boxes were in the stairwell, and they had been packed better than I pack.' },
      { text: '“Room 11 is empty. It was always going to be empty. I told the others that it has a smell.” That is what aunty said, and then she asked if I had eaten.' },
      { text: 'Same window. Same crack. I know where everything goes. That is not nothing.' },
    ], () => {
      const loan = why === 'bank' && taken(world.state, HOME_LOAN);
      if (loan) world.toast('The bank has your home', { text: `Pay everything overdue in the Bank app by ${redeemBy(loan)} and it is yours again. After that it is auctioned.`, tone: 'bad', icon: 'notice' });
    });
  }

  /** Room 11 when he lives somewhere else: a locked door, and the same landlady. */
  private oldRoom(): void {
    const { world } = this;
    world.addSpot({ id: 'homes-old-door', at: { x: 104, y: 214 }, radius: 17, prompt: 'Room 11', use: () => world.speak('Locked. I put my hand out for the key before I remembered. My hand still lives here.', 4400) });
    world.addSpot({
      id: 'homes-old-aunty', at: { x: 166, y: 228 }, radius: 26, prompt: 'Sushma aunty', speaker: 'Sushma aunty', use: () => {
        const fresh = !today(world.state, 'aunty');
        world.apply(state => note(fresh ? applyEffects(state, { fun: 3, friends: { aunty: 10 } }) : state, 'aunty'));
        world.shout(fresh ? 'The new boy in Room 9 pays on time. I do not trust him. Have you brought back my jar?' : 'Still here? Your own house will think you have left it.', { x: 166, y: 228 }, 'Sushma aunty', 4600);
      },
    });
  }

  // --- Things that break ---

  private repairs(): void {
    const { home, world, signs } = this;
    if (!home) return;
    const now = trouble(world.state);
    for (const [fault, { image, spot }] of signs) if (!now.includes(fault)) {
      image?.destroy();
      world.removeSpot(spot);
      signs.delete(fault);
    }
    for (const fault of now) if (!signs.has(fault)) signs.set(fault, this.sign(fault));
  }

  private sign(fault: FaultId): { image: Phaser.GameObjects.Image | null; spot: Spot } {
    const { world, home } = this;
    const { washroom, middle, laptop, targets } = dwelling(home!);
    const places: Record<FaultId, Point> = { damp: { x: laptop.x + 24, y: middle.y - 56 }, water: { x: washroom.x + 44, y: washroom.y + 88 }, noise: { x: targets.window.x + 16, y: targets.window.y + 12 }, pillar: middle, wiring: { x: targets.light_switch.x + 6, y: targets.light_switch.y + 12 }, roof: { x: middle.x + 24, y: middle.y + 30 } };
    const at = places[fault];
    const id = SIGNS[fault];
    const wall = STAGES[home!].rect[1] + LEVEL.floor - 5;
    const spot = world.addSpot({ id: 'homes-mend-' + fault, at, radius: 13, prompt: FAULTS[fault].work, use: () => this.mend(fault) });
    return { spot, image: id ? prop(world, id, { x: at.x, y: fault === 'damp' || fault === 'wiring' ? wall : at.y }, 1.05) : null };
  }

  private mend(fault: FaultId): void {
    const { world, home } = this;
    const [self, man] = [mendPrice(fault, true), mendPrice(fault, false)];
    const { balanceInr } = world.state;
    world.menu({ title: FAULTS[fault].trouble, options: [
      { id: 'self', label: `Do it yourself · ${rupees(self)} of material · 60 min`, icon: 'wrench', disabled: balanceInr < self }, { id: 'man', label: `Ring a man with a bag · ${rupees(man)} · 15 min`, icon: 'cash', disabled: balanceInr < man },
    ] }, id => {
      const finish = (by: boolean): void => pass(world, state => mend(advanceMinutes(state, by ? 60 : 15), home!, fault, by), () => {
        world.audio.cue('quest');
        world.speak(by ? 'Done. I stood back and looked at it for longer than it took.' : 'He fixed it in four minutes, and looked at my shelf, and said nothing, very loudly.', 4200);
      });
      if (id === 'man') return finish(false);
      this.hands.start({ work: { verb: 'balance', seconds: 4 }, done: () => finish(true) });
    }, { cancel: 'Put a bucket under it' });
  }

  // --- Mr. Khanna ---

  private bank(): void {
    const { world } = this;
    const at = this.beside();
    world.addSpot({ id: 'homes-khanna', at, radius: 22, first: true, speaker: 'Mr. Khanna', prompt: () => this.khanna ? 'Mr. Khanna, from the bank' : null, use: () => this.listen(at) });
  }

  /** In Room 11 he waits in the corridor, where the landlady has already read his papers. */
  private beside(): Point {
    if (!this.home) return { x: 134, y: 240 };
    const { door } = dwelling(this.home);
    return { x: door.x + 40, y: door.y - 14 };
  }

  private listen(at: Point): void {
    const { world } = this;
    const loan = khannaLoan(world.state);
    if (!loan) return;
    const { khanna } = propertyOf(world.state);
    const by = { at, name: 'Mr. Khanna' };
    const left = 6 - loan.late;
    perform(world, lines(by, ['I am so sorry. I was passing. I was not passing. I took two buses.', `It is ${loan.late} Saturdays now. After six they send people who are not embarrassed. That is ${left} more.`, 'My wife made biscuits. They are not from the bank.']), () => {
      const options: MenuOption[] = [
        { id: 'rest', label: `Ask for a pause · ${REST_WEEKS} weeks with nothing due, once`, icon: 'snooze', disabled: !mayRest(world.state) },
        { id: 'longer', label: `Ask for a longer loan · ${LONGER} more weeks, smaller instalments, nothing overdue`, icon: 'bank', disabled: khanna.longer },
        { id: 'lodger', label: 'Ask what he would do', icon: 'homes' },
      ];
      world.menu({ title: '“I have a form for everything except this conversation.”', options }, id => this.agreeWith(id, by), { cancel: 'Eat a biscuit, and promise', onCancel: () => this.goodbye(), from: { at, speaker: by.name } });
    });
  }

  private agreeWith(id: string, by: { at: Point; name: string }): void {
    const { world } = this;
    if (id === 'rest') world.apply(askRest);
    if (id === 'longer') world.apply(askLonger);
    const says: Record<string, string> = {
      rest: 'Three weeks. I will write that you were ill. Please look a little ill.', longer: 'Longer and thinner. Like me, before the wedding. There, nothing is overdue.',
      lodger: 'I? I would let the small room. The Homes app has people. My first lodger paid my first loan. He also became my brother-in-law, so choose carefully.',
    };
    if (id !== 'lodger') world.audio.cue('stamp');
    perform(world, lines(by, [says[id]]), () => this.goodbye());
  }

  private goodbye(): void {
    this.world.apply(state => note(state, 'khanna-out'));
    this.dismiss();
  }

  private dismiss(): void {
    this.khanna?.leave();
    this.khanna = null;
  }

  // --- The people who live there, or came to look ---

  private corner(who: Guest): Point {
    const { middle } = dwelling(this.home!);
    return who === 'lodger' ? { x: middle.x + 46, y: middle.y + 26 } : { x: middle.x - 40, y: middle.y + 20 };
  }

  private rooms(): void {
    const { world } = this;
    world.addSpot({ id: 'homes-lodger', at: this.corner('lodger'), radius: 20, prompt: () => this.guests.lodger ? LODGERS[this.held!.lodger!.who].name : null, use: () => this.greetLodger() });
    world.addSpot({
      id: 'homes-mum', at: this.corner('mum'), radius: 22, first: true, speaker: 'Mum', prompt: () => !this.guests.mum ? null : today(world.state, 'mum') ? 'Mum, who is rearranging the cups' : 'Show Mum the house', use: () => this.showMum(this.corner('mum'), !!this.held?.joint),
    });
  }

  private greetLodger(): void {
    const { world } = this;
    const lodger = this.held!.lodger!;
    const { name, quirk, favour } = LODGERS[lodger.who];
    if (!lodger.behind) return world.speak(quirk, 4200);
    world.menu({ title: `Yes. The rent. ${lodger.behind === 1 ? 'It is on its way. It is walking.' : 'It has met my other debts, and they are talking.'}`, options: [
      { id: 'half', label: `Take half of it now, and forget the rest · +${rupees(halfOf(lodger))}`, icon: 'cash' },
      { id: 'favour', label: `Take ${favour.label} · 60 min · +${favour.fun} fun`, icon: 'heart' },
    ] }, id => this.even(id === 'half'), { cancel: 'Wait for all of it', from: { at: this.corner('lodger'), speaker: name } });
  }

  private even(half: boolean): void {
    const { world, home } = this;
    const { favour } = LODGERS[this.held!.lodger!.who];
    if (!half) return pass(world, state => takeFavour(advanceMinutes(state, 60), home!), () => world.speak(favour.does, 4600));
    world.apply(state => takeHalf(state, home!));
    world.audio.play('cash');
    world.speak('Half of the rent, and all of the relief. It was on both sides.', 3800);
  }

  /** Whoever should be standing in the room now. Mum comes on the third day, and stays until the evening. */
  private visitors(): void {
    const { state } = this.world;
    const { movedOn } = propertyOf(state);
    const lodger = this.held?.lodger;
    this.present('lodger', !!lodger, () => person(this.world, LODGERS[lodger!.who].cast, this.corner('lodger')));
    this.present('mum', state.day - movedOn === 3 && state.minuteOfDay >= 480 && state.minuteOfDay < 1200, () => friend(this.world, 'mom', this.corner('mum')));
  }

  private present(who: Guest, here: boolean, come: () => Bystander): void {
    if (here === !!this.guests[who]) return;
    this.guests[who]?.leave();
    this.guests[who] = here ? come() : null;
  }

  private showMum(at: Point, joint: boolean): void {
    const { world } = this;
    const by = { at, name: 'Mum' };
    if (today(world.state, 'mum')) return world.shout('Go, go to work. I am only moving this. And that.', at, 'Mum', 3400);
    perform(world, lines(by, ['Nine hours on the train, and I was not tired until I saw your curtains.', joint ? 'So this is my half. Where is my half?' : 'It is a good door. You can hear that it is a good door.', '> She opened every cupboard. In the last one she found nothing, and put a jar in it.', 'Your father would have walked round it twice, and said that the ceiling is quite high. It is quite high.']), () => {
      world.apply(state => note(applyEffects(state, { fun: 14, mood: 'happy', groceries: 3, friends: { mom: 40 } }), 'mum'));
      world.audio.cue('quest');
    });
  }

  // --- A full house ---

  /** From the phone, on any evening that he is at home. */
  party(): void {
    const { world, home } = this;
    if (!home || !world.free || !this.inside || !mayHost(world.state)) return world.speak('An evening from five, at home, with the boxes open and somebody to ask. Then yes.', 3800);
    const price = partyPrice(world.state);
    if (world.state.balanceInr < price) return world.speak(`Snacks for everybody are ${rupees(price)}. An empty plate is also a kind of invitation, but not a good one.`, 3800);
    const first = !once(world.state, 'warmed-' + home);
    const guests = guestList(world.state);
    if (!first) return this.gather(guests, first);
    world.toast('Milk for luck', { text: 'It has to boil over in a new house. Only a little. Press E when it rises.', icon: 'homes' });
    this.hands.start({ work: { verb: 'catch', times: 2 }, done: how => {
      world.audio.cue('sizzle');
      world.speak(how === 'spoilt' ? 'It has boiled over the cooker, the counter and one sock. That is a great deal of luck.' : 'Over the edge, and stop. Somewhere four aunties have nodded.', 3600);
      this.gather(guests, first);
    } });
  }

  private gather(guests: ReturnType<typeof guestList>, first: boolean): void {
    const { world, home } = this;
    const places = standing(home!, world.player);
    const came = guests.slice(0, places.length).map((id, i) => ({ id, man: friend(world, id, places[i]) }));
    this.people.push(...came.map(({ man }) => man));
    came.forEach(({ man }, i) => world.scene.time.delayedCall(300 + i * 260, () => man.hop(2)));
    const chat = first ? ['It has corners! You always wanted corners.', 'Where shall I put my shoes? Where do you put YOUR shoes?', 'I brought a clock. Everybody brings a clock. You will have nine.', 'I looked at the lift. We have reached an understanding.'] : ['The same chair as last time, please. I have been thinking about it.', 'Who made these? You? Sit down, everybody, he is telling jokes.', 'Turn it up. The neighbours are already awake.'];
    world.audio.cue('cheer');
    world.audio.bed('crowd', 0.05);
    perform(world, came.slice(0, chat.length).map(({ id, man }, i) => ({ text: chat[i], by: { at: man.sprite, name: FRIENDS[id] } })), () => pass(world, state => host(advanceMinutes(state, 120)), () => {
      world.audio.bed('crowd', 0);
      came.forEach(({ man }, i) => man.leave(i * 180));
      world.speak(first ? 'Nine clocks. All of them say something else, and every one of them is right.' : 'Cups on every flat thing. It looks like a place where people have been.', 4800);
    }));
  }

  private get inside(): boolean {
    return homeAt(this.world.player.x, this.world.player.y) === this.home;
  }

  // --- The society ---

  private society(): void {
    const { world } = this;
    world.addSpot({
      id: 'homes-society', at: TALWAR.at, radius: 26, first: true, speaker: TALWAR.name,
      prompt: () => this.meeting.length ? 'Join the house committee meeting' : this.secretary ? 'Ask Secretary Talwar to write your name in the book · 30 min' : null, use: () => this.meeting.length ? this.assemble() : this.transfer(),
    });
  }

  private get awaited(): boolean {
    const { minuteOfDay } = this.world.state;
    return !this.meeting.length && minuteOfDay >= DESK.from && minuteOfDay < DESK.to && !!heldOf(this.world.state, 'flat')?.open.includes('society');
  }

  private keepBook(): void {
    const { awaited } = this;
    if (awaited === !!this.secretary) return;
    this.secretary?.leave();
    this.secretary = awaited ? person(this.world, 'tripathi', TALWAR.at) : null;
  }

  private transfer(): void {
    const { world } = this;
    pass(world, state => clearOpen(applyEffects(advanceMinutes(state, 30), { fun: 4 }), 'flat', 'society'), () => {
      world.audio.cue('stamp');
      perform(world, lines(TALWAR, ['Name? Spell it. No, that is not how you spell it. It is how it is spelt now.', '> He has written me into a book from 1994, below a man called Dog Not Allowed.', `Sundays, ${formatClock(MEETING.opens)}. We begin on time, and end on Monday.`]), () => {});
    });
  }

  private assemble(): void {
    const { world } = this;
    const motion = motionOf(world.state);
    const cost = motion.cash ? ` · ${rupees(-motion.cash)}` : '';
    const ways: Record<string, () => void> = { yes: () => this.voted(motion, true), no: () => this.voted(motion, false), speak: () => this.stand(motion) };
    perform(world, lines(TALWAR, ['Order. Order! Who has taken the chair? I mean the actual chair.', `Point one. ${motion.ask}.`]), () => world.menu({ title: `“All those in favour?” ${motion.ask}.`, options: [
      { id: 'speak', label: `Stand up and speak for it${cost}`, icon: 'heart' },
      { id: 'yes', label: `Only put your hand up${cost}`, icon: 'stairs' }, { id: 'no', label: 'Keep it down, and look at the pigeons', icon: 'no' },
    ] }, id => ways[id](), { cancel: null, from: { at: TALWAR.at, speaker: TALWAR.name } }));
  }

  /** Four sentences between two interruptions. The room leans one way, and then the other. */
  private stand(motion: Motion): void {
    this.hands.start({ work: { verb: 'balance', seconds: 6 }, done: how => this.voted(motion, true, how === 'clean') });
  }

  private voted(motion: Motion, yes: boolean, heard = false): void {
    const { world } = this;
    const liked = society(world.state) >= LIKED;
    pass(world, state => vote(advanceMinutes(state, 60), yes, heard), () => {
      world.audio.cue(yes ? 'applause' : 'groan');
      world.speak(`${heard ? 'They listened to the end. Somebody wrote it down. ' : ''}${motion[yes ? 'yes' : 'no']}`, 5200);
      if (!liked && society(world.state) >= LIKED) world.toast('They like you here', { text: 'The committee has stopped adding “sundries” to your upkeep. It is 15% less from now on.', tone: 'gold', icon: 'homes' });
    });
  }

  // --- Electricity in his own name ---

  private power(): void {
    const { world, home } = this;
    const { targets } = dwelling(home!);
    world.addSpot({
      id: 'homes-power', at: { x: targets.meter_box.x - 4, y: targets.meter_box.y + 14 }, radius: 12, prompt: () => this.held?.open.includes('power') ? 'Ring the electricity office about your name' : null, use: () => this.lineman(),
    });
  }

  private lineman(): void {
    const { world, home } = this;
    const price = askingPrice(world.state, POWER, HOOK);
    const done = (minutes: number, text: string, rate: typeof payRate | null): void => pass(world, state => clearOpen(rate ? rate(advanceMinutes(state, minutes), POWER, HOOK) : advanceMinutes(state, minutes), home!, 'power'), () => {
      world.audio.cue('stamp');
      world.speak(text, 4600);
    });
    if (price === null) return done(30, 'My name is on the meter. It is spelt almost correctly.', null);
    world.menu({ title: `“The form is free, sir. The man who carries the form gets tired. ${rupees(price)}, and he feels better.”`, options: [
      { id: 'pay', label: `Pay the tired man · ${rupees(price)} · 10 min`, icon: 'cash', disabled: world.state.balanceInr < price },
      { id: 'form', label: 'Fill in the form online and send three photographs of the meter · 60 min', icon: 'study' },
      { id: 'push', label: '“I will carry it myself. Which floor?” · 40 min', icon: 'walk' },
    ] }, id => id === 'pay' ? done(10, 'He felt better at once. It was like watching medicine work.', payRate)
      : id === 'push' ? done(40, 'Third floor, second desk. The desk was very surprised to be found.', (state, office) => refuseRate(state, office))
      : done(60, 'Reference number, blue tick, done. The website was built by somebody who wanted to go home, and it lets you.', null), { cancel: 'Leave it in the last man’s name' });
  }

  // --- Every frame ---

  update(dt: number): void {
    for (const each of [...this.people, ...this.meeting]) if (each.sprite.active) each.update(dt);
    this.khanna?.update(dt);
    this.secretary?.update(dt);
    for (const guest of Object.values(this.guests)) guest?.update(dt);
    if (this.world.free) this.keepUp();
  }

  private keepUp(): void {
    const { world } = this;
    this.repairs();
    if (this.home) this.visitors();
    const waits = khannaWaits(world.state);
    if (waits && !this.khanna) this.khanna = person(world, 'khanna', this.beside());
    if (!waits) this.dismiss();
    const now = meetingNow(world.state);
    if (now && !this.meeting.length) this.meeting.push(person(world, 'tripathi', { x: TALWAR.at.x, y: TALWAR.at.y - 8 }), ...NEIGHBOURS.map(([cast, at]) => person(world, cast, at)));
    if (!now && this.meeting.length) for (const each of this.meeting.splice(0)) each.leave();
    this.keepBook();
  }
}
