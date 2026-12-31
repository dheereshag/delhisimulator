import type Phaser from 'phaser';
import { PROPS_ATLAS } from '../../art/encounters.ts';
import { MISSION_PROPS } from '../../art/missions.ts';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import { pressing, reckoned, reckoningDue, RECKONING, settleClaim, type Claim, type Pursuer } from '../../life/pressure.ts';
import { earn } from '../../life/respect.ts';
import { FRIENDS, hearts } from '../../life/social.ts';
import { FRIEND_IDS } from '../../life/stories/index.ts';
import type { MenuOption } from '../../types.ts';
import { DEPTH_AIR } from '../depth.ts';
import { Actor } from '../encounters/actor.ts';
import type { Hands } from '../gali/hands.ts';
import type { Point, Spot, World } from '../world.ts';
import { lane, tracker } from './kit.ts';
import { lookOf } from './pursuit.ts';
import { away } from './run.ts';

const GATE = lane(168, 166);
const POT = lane(94, 180);
/** Seconds that anybody will sit on a plastic chair without being spoken to. */
const PATIENCE = 75;
const TEA = { cost: 60, calms: 0.45 } as const;
/** Somebody who knows him this well will say so in front of strangers. */
const VOUCHES = 2;
const LINE = 'reckoning';
/** Steps from the gate at which they have seen him, and at which the first one speaks. */
const [HEARD, SPEAKS] = [200, 120];

interface Seat { claim: Claim; actor: Actor; chair: Phaser.GameObjects.Image; patience: number; opening: string; said: string; is: 'waiting' | 'agreed' | 'gone' }

const OPENING: Record<Exclude<Pursuer, 'friend'>, string> = {
  aunty: 'I brought the chairs. People should not have to stand to be disappointed.', bank: 'I have a list. You are on it more than once.', boss: 'I was told that there would be tea.',
  police: 'I am off duty. I am only sitting here officially.',
};
const SAID: Record<Exclude<Pursuer, 'friend'>, string> = {
  aunty: 'That is the first true thing that I have heard at this gate since the monsoon. All right.', bank: 'I will write “cooperative”. It is a good word. I hardly get to use it.', boss: 'You could have told me that in the lift. Monday, then.',
  police: 'A week. I will look at the sky if I see you.',
};
/** Those he let down in a mission can be four at once, and they do not all say the same: what they open with, and what they end with. */
const FRIENDS_SAY: ReadonlyArray<readonly [string, string]> = [
  ['We have got to know each other. We have started a group.', 'You could just have said. I would have waited.'],
  ['You said tomorrow. I made a cake for tomorrow.', 'There is still half of the cake. Come on Sunday.'],
  ['I told everybody that you were ill. Are you ill?', 'So you were only late. I am glad. I had looked up the symptoms.'],
  ['I am not angry. I wrote it down, so that I would remember to say it.', 'That will do. I can throw the note away now.'],
  ['Whoever sat here before me was angrier. I get what is left.', 'Good. My tea is still warm, so that was quick.'],
];

/** Everybody he has been walking round, on five plastic chairs, in front of his own door. */
export class Reckoning {
  private seats: Seat[] = [];
  private spots: Spot[] = [];
  private pen: Phaser.GameObjects.Graphics | null = null;
  private kettle: Phaser.GameObjects.Image | null = null;
  private begun = false;
  /** Everything has been said, and they are getting up. */
  private over = false;
  private vouched = false;
  private readonly line: ReturnType<typeof tracker>;

  constructor(private readonly world: World, private readonly hands: Hands, private readonly undisturbed: () => boolean) {
    this.line = tracker(world, LINE);
  }

  /** From the moment he walks up to the chairs, so that nobody else has the word when the first of them speaks. */
  get busy(): boolean { return this.begun || (this.here && away(this.world.player, GATE) < HEARD); }
  get here(): boolean { return this.seats.length > 0; }

  due(): boolean {
    const { state } = this.world;
    return reckoningDue(state) && state.minuteOfDay >= RECKONING.from && state.minuteOfDay < RECKONING.to;
  }

  update(dt: number): void {
    if (!this.here) {
      if (this.due()) this.gather();
      return;
    }
    for (const { actor } of this.seats) actor.update(dt);
    const { world } = this;
    if (this.over) return;
    if (!this.begun) {
      if (!this.due()) return this.clear();
      if (world.free && this.undisturbed() && away(world.player, GATE) < SPEAKS) this.open();
      return;
    }
    if (world.state.menu || world.state.phase !== 'exploring') return;
    // Nobody counts the minutes while he is making tea.
    if (!this.hands.busy) this.wait(dt);
    if (!this.over) this.draw();
  }

  private gather(): void {
    const { world } = this;
    const places = this.places();
    this.seats = pressing(world.state).slice(0, 5).map((claim, i) => {
      const at = places[i];
      const chair = world.scene.add.image(at.x, at.y + 1, PROPS_ATLAS, `plastic-chair:${i % 2}`).setOrigin(0.5, 1).setDepth(at.y - 1);
      const [opening, said] = claim.look === 'friend' ? FRIENDS_SAY[i] : [OPENING[claim.look], SAID[claim.look]];
      return { claim, chair, opening, said, actor: new Actor(world, lookOf(claim), at, claim.who, 'sit'), patience: 1, is: 'waiting' };
    });
    this.kettle = world.scene.add.image(POT.x, POT.y - 6, MISSION_PROPS, 'thing:3').setOrigin(0.5, 1).setDepth(POT.y - 6);
    this.line({ title: 'They are all at your gate', detail: 'On plastic chairs. Until eleven', icon: 'slip-5', tone: 'bad', order: 1, target: GATE });
    world.audio.cue('phone');
    world.toast('Sushma aunty has rung', { text: '“There are people here for you. I have given them chairs. I have not given them hope.”', icon: 'slip-5' });
  }

  /** A row in front of the gate, with a gap where his scooter stands. */
  private places(): Point[] {
    const { scooter } = this.world;
    const row = Array.from({ length: 9 }, (_, i) => ({ x: GATE.x - 52 + i * 22, y: GATE.y - 4 + (i % 2) * 11 }));
    return row.filter(({ x, y }) => Math.abs(x - scooter.x) > 22 || Math.abs(y - scooter.y) > 40);
  }

  private open(): void {
    this.begun = true;
    const { world } = this;
    const [first] = this.seats;
    world.shout(first.opening, first.actor, first.claim.who, 4200);
    world.audio.cue('crash', { volume: 0.05, rate: 0.6 });
    world.toast('The Reckoning', { text: 'Go to each of them before the patience runs out. Tea calms everybody.', icon: 'slip-5' });
    this.pen = world.scene.add.graphics().setDepth(DEPTH_AIR + 3);
    this.spots = this.seats.map(seat => world.addSpot({
      id: 'reckon-' + seat.claim.id, radius: 17, first: true, at: { x: seat.actor.x, y: seat.actor.y + 8 }, speaker: seat.claim.who,
      prompt: () => this.hands.busy || seat.is !== 'waiting' ? null : `${seat.claim.who} · ${seat.claim.about}`, use: () => this.face(seat),
    }));
    this.spots.push(world.addSpot({
      id: 'reckon-tea', radius: 22, first: true, at: POT, use: () => this.tea(),
      prompt: () => this.hands.busy ? null : world.state.balanceInr < TEA.cost ? 'The kettle. You cannot pay for the milk' : `Make tea for everybody · ${rupees(TEA.cost)}`,
    }));
  }

  private wait(dt: number): void {
    for (const seat of this.seats) {
      if (seat.is !== 'waiting') continue;
      seat.patience -= dt / PATIENCE;
      if (seat.patience > 0) continue;
      seat.is = 'gone';
      this.world.shout('I have a home as well. I will come to yours again.', seat.actor, seat.claim.who, 3000);
      this.away(seat);
    }
    this.count();
  }

  private away({ actor, chair }: Seat): void {
    chair.setAngle(12);
    actor.walk(lane(430, 164), 42, () => this.world.scene.tweens.add({ targets: actor.body, alpha: 0, duration: 500 }));
  }

  private count(): void {
    const left = this.seats.filter(({ is }) => is === 'waiting').length;
    if (!left) return this.close();
    this.line({ title: 'The Reckoning', detail: `${left} still ${left === 1 ? 'has' : 'have'} something to say`, icon: 'slip-5', tone: 'gold', order: 1, target: GATE, progress: 1 - left / this.seats.length });
  }

  private draw(): void {
    const pen = this.pen!.clear();
    for (const { actor, patience, is } of this.seats) {
      if (is === 'gone') continue;
      const [x, y] = [Math.round(actor.x) - 9, Math.round(actor.y) - 31];
      pen.fillStyle(0x1d1719).fillRect(x - 1, y - 1, 20, 5).fillStyle(is === 'agreed' ? 0x7fc06a : patience < 0.3 ? 0xe0583f : 0xf0c04a).fillRect(x, y, Math.round(18 * (is === 'agreed' ? 1 : patience)), 3);
    }
  }

  // --- Tea, the truth, money, and somebody's word ---

  private tea(): void {
    const { world } = this;
    if (world.state.balanceInr < TEA.cost) return world.speak('There is water. I could offer them water, warmly.', 2400);
    this.hands.start({ work: { verb: 'turns', count: 8 }, done: () => {
      world.apply(state => applyEffects(state, { cash: -TEA.cost }));
      world.audio.cue('pour');
      for (const seat of this.seats) if (seat.is === 'waiting') {
        seat.patience = Math.min(1, seat.patience + TEA.calms);
        seat.actor.stay('eat');
      }
      world.speak('Five glasses, one tray. For a moment it looks like a party.', 2800);
    } });
  }

  private friend(): string | null {
    const id = FRIEND_IDS.find(one => hearts(this.world.state, one) >= VOUCHES);
    return id ? FRIENDS[id] : null;
  }

  private face(seat: Seat): void {
    const { world } = this;
    const { claim, actor } = seat;
    const friend = this.vouched ? null : this.friend();
    const options: MenuOption[] = [
      { id: 'truth', label: 'Tell the truth, and nothing next to it' },
      ...claim.sum === null ? [] : [{ id: 'pay', label: `Pay ${claim.about} · ${rupees(claim.sum)}`, icon: 'cash' as const, disabled: world.state.balanceInr < claim.sum }],
      ...friend ? [{ id: 'word', label: `Ring ${friend}, who will vouch for you · once` }] : [],
    ];
    world.menu({ title: `"${seat.opening}"`, options }, id => {
      if (id === 'truth') return this.truth(seat);
      if (id === 'word') this.vouched = true;
      else world.apply(state => settleClaim(state, claim.id));
      world.audio.cue(id === 'word' ? 'phone' : 'coin');
      this.agree(seat, id === 'word' ? 'I know that voice. That voice does not lie for people. All right.' : 'Paid. In front of witnesses. I would like to shake your hand, and count it.');
    }, { cancel: 'Look at your shoes', from: { at: actor, speaker: claim.who } });
  }

  private truth(seat: Seat): void {
    this.world.speak('Slowly. No “actually”. No “the thing is”.', 1600);
    this.hands.start({ work: { verb: 'balance', seconds: 4 }, done: how => {
      if (how !== 'spoilt') return this.agree(seat, seat.said);
      seat.patience -= 0.3;
      this.world.audio.cue('groan', { volume: 0.08 });
      this.world.shout('You said “actually”. Twice.', seat.actor, seat.claim.who, 2600);
    } });
  }

  private agree(seat: Seat, words: string): void {
    seat.is = 'agreed';
    seat.actor.stay('clap');
    this.world.shout(words, seat.actor, seat.claim.who, 3600);
    this.world.audio.cue('tick', { volume: 0.2 });
  }

  private close(): void {
    const { world } = this;
    const agreed = this.seats.filter(({ is }) => is === 'agreed').map(({ claim }) => claim.id);
    const { length } = this.seats;
    const all = agreed.length === length;
    this.over = true;
    this.pen?.clear();
    this.line(null);
    world.apply(state => reckoned(earn(state, 'lane', all ? 6 : -5), agreed));
    for (const seat of this.seats) if (seat.is === 'agreed') world.scene.time.delayedCall(1400, () => this.away(seat));
    world.scene.time.delayedCall(4200, () => {
      this.clear();
      world.audio.cue('applause', { volume: 0.1 });
      world.hud({ type: 'card', card: {
        kicker: 'The Reckoning', title: all ? 'Everybody shook hands' : 'They have gone home', icon: 'slip-1', tone: all ? 'gold' : 'info', button: 'Go in',
        lines: [`${agreed.length} of ${length} shook hands on it. They will leave you alone for a week.`, all ? 'Sushma aunty is counting the chairs. Somebody has washed the glasses.' : 'The others will wait two days, and the lane has seen them leave. Sushma aunty is counting the chairs.'],
      } });
    });
  }

  clear(): void {
    this.line(null);
    this.pen?.destroy();
    this.kettle?.destroy();
    this.pen = this.kettle = null;
    for (const spot of this.spots.splice(0)) this.world.removeSpot(spot);
    for (const { actor, chair } of this.seats.splice(0)) {
      actor.destroy();
      chair.destroy();
    }
    [this.begun, this.over, this.vouched] = [false, false, false];
  }
}
