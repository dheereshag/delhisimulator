import type Phaser from 'phaser';
import { METER } from '../../../art/country/acres.ts';
import { LANE_DOWN, place, VILLAGE_ROAD } from '../../../art/country/plan.ts';
import { headingFrame } from '../../../art/voxel.ts';
import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { bargains, expected, FINE, hooked, missed, nothingFound, papersInOrder, payOfficer, payPenalty, penalty, showPapers, talksHimOut, teaMoney, visitor } from '../../../life/farm/hook.ts';
import { POWER_OFFICE } from '../../../life/farm/power.ts';
import { askingPrice } from '../../../life/rate.ts';
import type { MenuOption, SimState } from '../../../types.ts';
import type { Point } from '../../world.ts';
import { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';

const NAME = 'Inspector Malhotra, Power Department';
const PARKED: Point = { x: 556, y: 668 };
/** Down the lane and along the road, over every hole with a name. */
const WAY: readonly Point[] = [{ x: LANE_DOWN.x, y: 512 }, { x: LANE_DOWN.x, y: VILLAGE_ROAD.y + 4 }, { x: 612, y: VILLAGE_ROAD.y + 4 }, PARKED];
const POST: Point = { x: METER.x + 16, y: METER.y + 10 };
const [SPEED, STROLL] = [60, 46] as const;
/** Minutes after which he has gone again without being seen, and seconds he waits next to the pole. */
const STAYS = 90;
const PATIENCE = 45;
const REACH = 74;
/** What a good answer takes off his first idea, and a bad one puts on. */
const [LESS, MORE] = [0.65, 1.2] as const;

/** What he finds when there is nothing to find. */
const FINDS = [
  'Your meter hangs four centimetres too low. I have measured it with this ladder.', 'The seal is on the left. In my book it is on the right. It is a new book.',
  'This pole is registered as a tree. We will have to talk about the tree.', 'You use less than your neighbours. That is very suspicious.',
] as const;

type Step = 'away' | 'driving' | 'walking' | 'waiting' | 'leaving';

/** A white jeep, a clipboard, a ladder on the roof, and all the time in the world. */
export class Inspector extends Matter {
  private readonly jeep: Phaser.GameObjects.Image;
  private readonly ladder: Phaser.GameObjects.Image;
  private readonly man: Figure;
  private wall: Phaser.Physics.Arcade.StaticBody | null = null;
  private step: Step = 'away';
  private gone = 0;
  private clock = 0;
  private waited = 0;
  private share = 1;
  private tried = new Set<string>();

  constructor(land: Land) {
    super(land);
    this.jeep = this.world.scene.add.image(0, 0, 'country-jeep', 0).setVisible(false);
    this.ladder = land.stage.piece('ladder', { x: METER.x + 5, y: METER.y + 2 }).setVisible(false);
    this.man = new Figure(this.world, 'inspector', POST).show(false);
    spot(land, 'inspector', POST, 34, () => this.step === 'waiting' ? 'Talk to the inspector' : null, () => this.talkTo());
    this.refresh();
  }

  // --- Coming and going ---

  refresh(): void {
    const { state } = this.world;
    if (this.step !== 'away' || !expected(state)) return;
    const { minute } = visitor(state)!;
    if (state.minuteOfDay > minute + STAYS) return this.wasHere();
    if (state.minuteOfDay >= minute && !this.works.busy) this.come();
  }

  /** Nobody was at home, and he is a thorough man. */
  private wasHere(): void {
    if (!expected(this.world.state)) return;
    this.world.apply(missed);
    if (visitor(this.world.state)?.notice) this.world.toast('A notice on your meter pole', { text: `He has been, he has seen, he has written it down. ${rupees(penalty(this.world.state))}.`, tone: 'bad', icon: 'farm-jeep' });
  }

  private come(): void {
    [this.step, this.gone, this.waited, this.share] = ['driving', 0, 0, 1];
    this.tried.clear();
    this.jeep.setVisible(true);
    const bad = hooked(this.world.state);
    this.world.audio.cue('clank', { volume: 0.15 });
    this.world.toast('A white jeep has turned into the village', { text: bad ? 'There is a ladder on its roof. There is also a hook on your wire.' : 'There is a ladder on its roof, and somebody with a clipboard under it.', tone: bad ? 'bad' : 'info', icon: 'farm-jeep' });
  }

  private onRoad(gone: number): { at: Point; heading: number; there: boolean } {
    let left = gone;
    for (const [i, from] of WAY.slice(0, -1).entries()) {
      const to = WAY[i + 1];
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      const heading = Math.atan2(to.y - from.y, to.x - from.x);
      if (left < long) return { at: { x: from.x + (to.x - from.x) * left / long, y: from.y + (to.y - from.y) * left / long }, heading, there: false };
      left -= long;
    }
    return { at: PARKED, heading: Math.PI, there: true };
  }

  private roll(dt: number): void {
    const leaving = this.step === 'leaving';
    this.gone += dt * SPEED * (leaving ? -1.3 : 1);
    const { at, heading, there } = this.onRoad(Math.max(0, this.gone));
    const { x, y } = place(at);
    // He backs out of the village in the direction from which he has seen everything.
    this.jeep.setFrame(headingFrame(leaving ? heading + Math.PI : heading, 32)).setPosition(x, y - Math.floor(this.clock * 9) % 2).setDepth(y + 5);
    if (!leaving && there) this.getOut();
    if (leaving && this.gone <= 0) this.vanish();
  }

  private getOut(): void {
    this.step = 'walking';
    const { x, y } = place(PARKED);
    this.wall = this.world.addWall([x - 18, y - 8, 36, 14]);
    this.man.put({ x: PARKED.x - 18, y: PARKED.y - 10 }).show(true).go(POST, STROLL, () => {
      this.step = 'waiting';
      this.ladder.setVisible(true);
      this.man.stand(null, 'left');
      this.world.shout(hooked(this.world.state) ? 'Well, well. What a creative piece of wire.' : 'Inspection! It is a surprise. It says so on the form.', this.man.image, NAME, 3600);
    }, true);
  }

  private goHome(): void {
    this.step = 'walking';
    this.ladder.setVisible(false);
    this.man.stand(null).go({ x: PARKED.x - 18, y: PARKED.y - 10 }, STROLL, () => {
      this.man.show(false);
      this.unwall();
      this.step = 'leaving';
      this.gone = WAY.slice(1).reduce((sum, to, i) => sum + Math.hypot(to.x - WAY[i].x, to.y - WAY[i].y), 0);
    }, true);
  }

  private unwall(): void {
    if (this.wall) this.world.removeWall(this.wall);
    this.wall = null;
  }

  private vanish(): void {
    this.step = 'away';
    this.jeep.setVisible(false);
    this.man.show(false);
    this.ladder.setVisible(false);
    this.unwall();
  }

  update(dt: number): void {
    if (this.step === 'away') return;
    this.clock += dt;
    this.man.update(dt);
    if (this.step === 'driving' || this.step === 'leaving') return this.roll(dt);
    if (this.step === 'waiting') this.wait(dt);
  }

  private wait(dt: number): void {
    const { player } = this.world;
    if (this.works.busy || !this.world.free) return;
    const { image } = this.man;
    if (this.waited < 100 && Math.hypot(player.x - image.x, player.y - image.y) < REACH && !this.world.state.riding) {
      this.waited = 100;
      return this.talkTo();
    }
    if ((this.waited += dt) < PATIENCE || this.waited > 99.9 && this.waited < 100 + PATIENCE) return;
    this.wasHere();
    this.goHome();
  }

  // --- The conversation ---

  private price = (state: SimState): number | null => askingPrice(state, POWER_OFFICE, teaMoney(state) * this.share);

  private title(): string {
    const { state } = this.world;
    if (this.tried.has('argue')) return 'I heard you. The clipboard heard you too. So. How do we write this down?';
    if (hooked(state)) return `One hook, home-made. The book says ${rupees(penalty(state))}. The book is in the jeep, and the jeep is far away.`;
    return FINDS[state.day % FINDS.length];
  }

  /** The question about the wire has its price. */
  private get times(): number { return this.tried.has('argue') && hooked(this.world.state) ? FINE.wrong : 1; }

  private options(): MenuOption[] {
    const { state } = this.world;
    const [caught, fine, tea] = [hooked(state), Math.round(penalty(state) * this.times), this.price(state)];
    const options: MenuOption[] = [];
    if (!caught) options.push({ id: 'papers', icon: 'petition', label: papersInOrder(state) ? 'Show the connection, the meter and the paid bills · free' : 'Show the papers · there are no paid bills to show', disabled: !papersInOrder(state) });
    options.push({ id: 'pay', icon: 'cash', label: `Pay the ${caught ? 'penalty' : 'fine'}, with a receipt · ${rupees(fine)}${state.balanceInr < fine ? ' · goes on the bill' : ''}` });
    if (tea) options.push({ id: 'bribe', label: `Something for his tea, without one · ${rupees(tea)}`, disabled: state.balanceInr < tea });
    if (tea && !this.tried.has('haggle')) options.push({ id: 'haggle', icon: 'argue', label: 'Ask what tea costs where he comes from' });
    if (!this.tried.has('argue')) options.push({ id: 'argue', icon: 'argue', label: caught ? '“Which wire?”' : 'Argue about it, with the ladder in hand' });
    return options;
  }

  private talkTo(): void {
    this.world.menu({ title: this.title(), options: this.options() }, id => this.answer(id), { cancel: null, from: { at: this.man.image, speaker: NAME } });
  }

  private answer(id: string): void {
    const { state } = this.world;
    const caught = hooked(state);
    if (id === 'haggle') return this.haggle();
    if (id === 'argue') return this.argue(caught);
    const RUN: Record<string, readonly [change: (now: SimState) => SimState, says: string, tone: 'good' | 'bad']> = {
      papers: [now => applyEffects(showPapers(now), { fun: 8, xp: { charm: 6 } }), 'Paid. Paid. And paid on time. I do not know what to do with you. Is there a toilet?', 'good'],
      pay: [now => payPenalty(now, this.times), 'Here is your receipt. Keep it. Most people do not even know what colour they are.', 'bad'],
      bribe: [now => payOfficer(now, this.share), caught ? 'What wire? I see a pole. A very fine pole. I will remember this pole.' : 'It has risen by four centimetres. Before my eyes. I will look in again some time.', 'bad'],
    };
    const [change, says, tone] = RUN[id];
    this.settle(change, says, tone);
  }

  private settle(change: (state: SimState) => SimState, says: string, tone: 'good' | 'bad'): void {
    const before = this.world.state.balanceInr;
    this.world.apply(change);
    const paid = before - this.world.state.balanceInr;
    if (paid > 0) this.world.float(`-${rupees(paid)}`, 'bad');
    this.world.audio.cue(tone === 'good' ? 'stamp' : 'coin', { volume: 0.25 });
    this.world.shout(says, this.man.image, NAME, 4200);
    this.goHome();
  }

  /** After a remark of his. Whoever has turned to something else by then finds him with E. */
  private goOn(): void { if (this.step === 'waiting' && this.world.free) this.talkTo(); }

  private haggle(): void {
    const { state } = this.world;
    this.tried.add('haggle');
    const cheaper = bargains(state, 1);
    this.share *= cheaper ? LESS : MORE;
    this.world.shout(cheaper ? 'Where I come from? Less. All right. You have a mother’s voice.' : 'Where I come from there is an airport. It costs more there.', this.man.image, NAME, 2600);
    this.world.scene.time.delayedCall(1500, () => this.goOn());
  }

  private argue(caught: boolean): void {
    this.tried.add('argue');
    if (talksHimOut(this.world.state, 2)) return this.settle(now => applyEffects(nothingFound(now), { fun: 8, xp: { charm: 12 } }), caught ? 'You know, from here it could be a clothes line. I will write clothes line. Take it down before it dries.' : 'You are right. It is a good height. I will write that I was tired.', 'good');
    this.world.shout(caught ? `That wire. For that question the book adds a quarter.` : 'I have been argued with by ministers. In the rain.', this.man.image, NAME, 2600);
    this.world.scene.time.delayedCall(1500, () => this.goOn());
  }

  /** He has gone somewhere else. Whoever comes back finds a notice, or nothing. */
  leave(): void {
    if (this.step === 'driving' || this.step === 'waiting') this.wasHere();
    this.vanish();
  }

  inTheWay(): Point[] { return this.step === 'away' || this.step === 'leaving' ? [] : [this.jeep]; }
  destroy(): void { this.unwall(); }
}
