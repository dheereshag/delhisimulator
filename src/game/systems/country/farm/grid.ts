import type Phaser from 'phaser';
import { METER, TRANSFORMER } from '../../../art/country/acres.ts';
import { place } from '../../../art/country/plan.ts';
import { rupees } from '../../../format.ts';
import { fieldsOf } from '../../../life/farm.ts';
import { gearOf } from '../../../life/farm/gear.ts';
import { blamed, BURNT, hang, hooked, learnHook, owned, payOfficer, payPenalty, penalty, takeDown, teaMoney, visitor } from '../../../life/farm/hook.ts';
import { applyForLine, billNow, canJoin, dark, feederHours, hurryLine, LINE, owing, payFarmBill, POWER_OFFICE, powerOf, supplyOf } from '../../../life/farm/power.ts';
import { askingPrice } from '../../../life/rate.ts';
import { takeTime } from '../../../simulation.ts';
import type { MenuOption, SimState } from '../../../types.ts';
import { DEPTH_AIR, DEPTH_CEILING } from '../../depth.ts';
import type { Point } from '../../world.ts';
import type { Who } from '../cast.ts';
import type { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';
import { playing } from '../work/scene.ts';
import { sag } from './rig.ts';

/** The village's own line, from the grey box along the road, as far as anybody has paid for it. */
const LINE_TOPS: readonly Point[] = [{ x: TRANSFORMER.x + 24, y: TRANSFORMER.y - 73 }, { x: 760, y: 590 }, { x: 930, y: 588 }, { x: 1096, y: 590 }, { x: 1260, y: 588 }];
/** Where evenings hang something over it, and which roof it goes to. */
const NEIGHBOURS: ReadonlyArray<readonly [from: Point, to: Point]> = [[{ x: 690, y: 582 }, { x: 716, y: 618 }], [{ x: 850, y: 596 }, { x: 838, y: 634 }], [{ x: 1020, y: 596 }, { x: 1004, y: 618 }], [{ x: 1190, y: 594 }, { x: 1172, y: 616 }]];
const HIS: readonly [from: Point, to: Point] = [{ x: 536, y: METER.y - 62 }, { x: METER.x + 6, y: METER.y - 26 }];
const DUSK = { from: 18 * 60 + 15, until: 6 * 60 } as const;
const SPARK = { lasts: 0.14, near: 180 } as const;
const HOOKING = 12;
/** People who mention it, for as long as they do. */
const GRUMBLERS = ['kamla', 'dharampal', 'bimla'] as const satisfies readonly Who[];

const evening = ({ minuteOfDay }: SimState): boolean => minuteOfDay >= DUSK.from || minuteOfDay < DUSK.until;
const pumping = (state: SimState): boolean => fieldsOf(state).some(id => gearOf(state, id).pump === 'electric');

/** A pole with a meter, a wire that belongs to everybody, and what hangs on it after dark. */
export class Grid extends Matter {
  private readonly wires: Phaser.GameObjects.Graphics;
  private readonly sparks: Phaser.GameObjects.Graphics;
  private readonly box: Phaser.GameObjects.Image | undefined;
  private spark: { at: Point; left: number } | null = null;
  private next = 1;
  private drawn = '';

  constructor(land: Land) {
    super(land);
    const { add } = this.world.scene;
    this.wires = add.graphics().setDepth(DEPTH_CEILING);
    this.sparks = add.graphics().setDepth(DEPTH_AIR + 2);
    this.box = land.stage.props.find('transformer');
    spot(land, 'meter', { x: METER.x, y: METER.y + 6 }, 26, () => this.prompt(), () => this.use());
    spot(land, 'transformer', { x: TRANSFORMER.x, y: TRANSFORMER.y + 8 }, 24, () => this.world.state.riding ? null : 'Look at the transformer', () => this.look());
    this.offer();
    this.refresh();
  }

  // --- The pole ---

  private prompt(): string | null {
    const { state } = this.world;
    if (state.riding || state.pushing || !fieldsOf(state).length) return null;
    if (visitor(state)?.notice) return 'Read the notice';
    return hooked(state) ? 'The hook' : powerOf(state).bill ? 'Pay the meter' : 'The farm meter';
  }

  private title(): string {
    const { state } = this.world;
    const { joinedOn, cut, bill } = powerOf(state);
    if (visitor(state)?.notice) return `A notice, in triplicate. “An unauthorised wire was observed.” ${rupees(penalty(state))}, within seven days.`;
    if (hooked(state)) return 'A piece of wire with a bend in it. The meter next to it has not moved for days, and is trying not to look at me.';
    if (cut) return 'They have cut the line, and tied the end up with a bow. They are professionals.';
    if (!joinedOn) return 'A pole, a meter under a tin hat, and nothing connected to either.';
    if (state.day < joinedOn) return `The lineman comes on day ${joinedOn}. He has said so twice, on two different days.`;
    return bill ? `The bill hangs on the meter: ${rupees(bill.amount)}, due on day ${bill.dueOn}.` : `So far this fortnight: ${rupees(billNow(state))}. Farm hours: ${feederHours(state.day)}.`;
  }

  private options(): MenuOption[] {
    const { state } = this.world;
    const options: MenuOption[] = [];
    const [due, tea] = [owing(state), askingPrice(state, POWER_OFFICE, LINE.tea)];
    if (visitor(state)?.notice) options.push({ id: 'penalty', icon: 'petition', label: `Pay the penalty, with a receipt · ${rupees(penalty(state))}`, disabled: state.balanceInr < penalty(state) });
    const quiet = visitor(state)?.notice ? askingPrice(state, POWER_OFFICE, teaMoney(state)) : null;
    if (quiet) options.push({ id: 'tea', label: `Ring the inspector, and talk about his tea · ${rupees(quiet)} · no receipt`, disabled: state.balanceInr < quiet });
    if (powerOf(state).bill) options.push({ id: 'bill', icon: 'cash', label: `Pay ${rupees(due)}${powerOf(state).cut ? ' · and be connected again' : ''}`, disabled: state.balanceInr < due });
    if (canJoin(state)) {
      options.push({ id: 'join', icon: 'farm-meter', label: `Apply for a line · ${rupees(LINE.fee)} · ${LINE.days} days`, disabled: state.balanceInr < LINE.fee });
      if (tea) options.push({ id: 'hurry', icon: 'cash', label: `The same, and tea for the lineman · ${rupees(LINE.fee + tea)} · tomorrow`, disabled: state.balanceInr < LINE.fee + tea });
    }
    if (hooked(state)) options.push({ id: 'down', icon: 'farm-hook', label: 'Take the hook down' });
    else if (powerOf(state).shown && !visitor(state)?.notice) options.push({ id: 'up', icon: 'farm-hook', label: 'Hang up the hook · free, until it is not' });
    return options;
  }

  private use(): void {
    const options = this.options();
    if (!options.length) return this.world.speak(this.title(), 4800);
    this.world.menu({ title: this.title(), options }, id => this.choose(id), { cancel: 'Leave it' });
  }

  private choose(id: string): void {
    if (id === 'up') return this.hangUp();
    if (id === 'down') return this.pullDown();
    const RUN: Record<string, readonly [change: (state: SimState) => SimState, says: string]> = {
      bill: [payFarmBill, 'Paid. The meter looks at me differently.'],
      penalty: [payPenalty, 'With a receipt. I will frame it, next to the hook.'],
      tea: [payOfficer, 'Which notice, he said. He came past for the money, and took the hook along as a souvenir.'],
      join: [applyForLine, `A form, a photograph of the pole, and ${LINE.days} days. The pole did not smile.`],
      hurry: [hurryLine, 'He drank it standing. Tomorrow, he said, and named an hour. An hour!'],
    };
    const [change, says] = RUN[id];
    this.world.apply(change);
    this.world.audio.cue(id === 'bill' || id === 'penalty' ? 'stamp' : 'coin', { volume: 0.2 });
    this.world.speak(says, 3800);
    this.refresh();
  }

  // --- The hook ---

  private hangUp(): void {
    this.hands.start({ work: { verb: 'balance', seconds: 3 }, done: () => {
      this.world.apply(state => takeTime(hang(state), HOOKING, { fun: 4 }));
      this.flash(HIS[0], 0.3);
      this.world.audio.cue('sparkler', { volume: 0.2 });
      this.world.toast('The pump runs for nothing now', { text: 'So does everybody else’s. Nobody is counting, except the days until somebody comes to count.', tone: 'bad', icon: 'farm-hook' });
      this.refresh();
    } });
  }

  private pullDown(): void {
    this.hands.start({ work: { verb: 'turns', count: 5 }, done: () => {
      this.world.apply(takeDown);
      this.world.audio.cue('whoosh', { volume: 0.2 });
      this.world.speak('Down. It is only a wire again. I feel lighter, and the pump feels heavier.', 3400);
      this.refresh();
    } });
  }

  private offer(): void {
    this.talk.offer(
      { who: 'farmer1', first: true, icon: 'farm-hook', label: '“You pay for that?”', says: 'You have a motor. And a meter. Both at once?', when: state => pumping(state) && !powerOf(state).shown, run: by => this.temptation(by) },
      // While it is dark nobody talks about anything else. Afterwards they only wait for him to begin.
      ...GRUMBLERS.flatMap(who => [true, false].map(first => ({
        who, first, icon: 'farm-hook' as const, label: `“That was my hook.” · ${rupees(BURNT.share)} towards the repair`, when: (state: SimState) => blamed(state) && dark(state) === first,
        says: 'It is dark. My fridge is dark. My grandchildren do their homework under a goat with a torch. Somebody hung one hook too many.', run: (by: Figure) => this.ownUp(by),
      }))),
    );
  }

  private temptation(by: Figure): void {
    this.works.start(playing(this.world, {
      title: 'A neighbour with an opinion',
      beats: [
        [0.4, () => this.talk.say(by, 'Look up there after sunset. Four hooks. One of them is the school’s. The electricity goes past anyway, he says. The one from the school says it.')],
        [6, () => this.talk.say(by, 'It costs nothing. Some nights the box on the pole catches fire, and some mornings a man with a clipboard does. But mostly it costs nothing.')],
        [6, () => this.world.speak('Mostly.', 2200)],
        [2.4, () => {}],
      ],
      end: () => {
        this.world.apply(learnHook);
        this.world.toast('Somebody has shown you the hook', { text: 'It is at the meter pole, if you ever want it. The meter is there too, and sleeps better.', icon: 'farm-hook' });
      },
    }));
  }

  private ownUp(by: Figure): void {
    if (this.world.state.balanceInr < BURNT.share) return this.talk.say(by, 'I know you have not got it. Bring it when you have. We will be here, in the dark.');
    this.world.apply(owned);
    this.talk.say(by, 'So it was you. We knew. My goat knew. Good that you said it. Sit down, there is tea, it is cold, because of you.');
    this.world.toast('The village has stopped looking', { text: 'The new transformer comes tomorrow.', tone: 'good' });
    this.refresh();
  }

  private look(): void {
    const { state } = this.world;
    if (dark(state)) return this.world.speak(`Black, and still ticking. A new one comes on day ${powerOf(state).darkUntil}. ${blamed(state) ? 'Three people are watching me look at it.' : ''}`, 4200);
    this.world.speak(evening(state) ? 'Sixty-three units of electricity go in. Eleven are paid for. It hums the difference.' : 'By day it is only a grey box. After sunset the wires come out, like washing.', 4200);
  }

  // --- What there is to see ---

  refresh(): void {
    const { state } = this.world;
    const now = JSON.stringify([evening(state), hooked(state), supplyOf(state), dark(state)]);
    if (now === this.drawn) return;
    this.drawn = now;
    this.box?.setFrame(`transformer:${Number(dark(state))}`);
    this.wires.clear().lineStyle(1, 0x1d1719, 0.7);
    for (const lift of [0, 5]) LINE_TOPS.slice(1).forEach((to, i) => this.string(LINE_TOPS[i], to, 6, lift));
    this.string({ x: TRANSFORMER.x - 24, y: TRANSFORMER.y - 73 }, { x: METER.x + 8, y: METER.y - 69 }, 4);
    if (evening(state)) for (const [from, to] of NEIGHBOURS) this.hook(from, to);
    if (hooked(state)) this.hook(...HIS);
  }

  private string(from: Point, to: Point, depth: number, lift = 0): void {
    const [a, b] = [place(from), place(to)];
    sag(this.wires, { x: a.x, y: a.y + lift }, { x: b.x, y: b.y + lift }, depth);
  }

  /** A bend over the wire, and then down in the lazy way of things that nobody has fixed. */
  private hook(from: Point, to: Point): void {
    this.wires.lineStyle(1, 0x7a2f22, 0.95);
    this.string(from, to, 5);
    const { x, y } = place(from);
    this.wires.strokeRect(x - 2, y - 3, 3, 4).lineStyle(1, 0x1d1719, 0.7);
  }

  private flash(at: Point, seconds: number = SPARK.lasts): void { this.spark = { at: place(at), left: seconds }; }

  update(dt: number): void {
    const { state, player } = this.world;
    if ((this.next -= dt) < 0) {
      this.next = 0.5 + Math.random() * 2.4;
      this.refresh();
      const live = dark(state) ? [] : [...(evening(state) ? NEIGHBOURS.map(([from]) => from) : []), ...(hooked(state) ? [HIS[0], HIS[0]] : [])];
      if (live.length) this.flash(live[Math.floor(Math.random() * live.length)]);
      if (this.spark && Math.hypot(this.spark.at.x - player.x, this.spark.at.y - player.y) < SPARK.near) this.world.audio.cue('sparkler', { volume: 0.05, rate: 1.6 });
    }
    if (!this.spark) return;
    this.sparks.clear();
    if ((this.spark.left -= dt) <= 0) return void (this.spark = null);
    const { x, y } = this.spark.at;
    this.sparks.fillStyle(0xfff6c0).fillRect(x - 2, y - 2, 3, 3).fillStyle(0xffd24a);
    for (let i = 0; i < 6; i++) this.sparks.fillRect(x - 7 + Math.random() * 14, y - 5 + Math.random() * 13, 1, 2);
  }
}
