import { CALLERS, missedCall, nextCall, offerMission, planOf, standingWith, take, type MissionId } from '../../life/missions.ts';
import { readingTime } from '../gig/lines.ts';
import { perform } from '../office/script.ts';
import type { Point, Spot, World } from '../world.ts';
import { tracker } from './kit.ts';

/** Seconds that a telephone rings, between two rings, and that he has to have been left alone before it does. */
const [RINGS, GAP, QUIET] = [16, 2.6, 6];
const LINE = 'call';
const ARM = 24;
/** Nobody answers a telephone faster than this on two wheels. */
const ROLLING = 6;

/** One person at a time wants something of him, and any of them can wait. */
export class Phone {
  private ringing: { id: MissionId; left: number; next: number; spot: Spot } | null = null;
  private alone = 0;
  private readonly line: ReturnType<typeof tracker>;

  constructor(private readonly world: World, private readonly undisturbed: () => boolean, private readonly begin: () => void) {
    this.line = tracker(world, LINE);
  }

  get busy(): boolean { return this.ringing !== null; }

  update(dt: number): void {
    if (this.ringing) return this.ring(dt);
    this.alone = this.world.free && this.undisturbed() ? this.alone + dt : 0;
    if (this.alone < QUIET) return;
    this.alone = 0;
    const id = nextCall(this.world.state);
    if (id) this.call(id);
  }

  /** Whoever it is, it is on his telephone from now on, whether he answers or not. */
  call(id: MissionId): void {
    if (this.ringing) this.stop();
    const { world } = this;
    const { name } = CALLERS[planOf(id).caller];
    world.apply(state => offerMission(state, id));
    // An arm’s length away, so that whatever he is standing at keeps its E.
    const at: Point = { get x() { return world.player.x; }, get y() { return world.player.y - ARM; } };
    const spot = world.addSpot({ id: 'mission-call', prompt: () => world.speed > ROLLING ? null : `Answer · ${name}`, radius: 40, at, riding: true, use: () => this.answer() });
    this.ringing = { id, left: RINGS, next: 0, spot };
    this.report(name);
  }

  /** P answers wherever he walks, but nobody telephones while riding. */
  private report(name: string): void {
    const detail = this.world.speed > ROLLING ? 'Stop the scooter to answer, or ring back from Calls' : 'Press P to answer, or ring back from Calls';
    this.line({ title: `${name} is calling`, detail, icon: 'calls', tone: 'gold', order: 1 });
  }

  /** Whoever gives up is counted in Calls, and that is all. */
  private ring(dt: number): void {
    const call = this.ringing!;
    this.report(CALLERS[planOf(call.id).caller].name);
    // While he is busy it waits, and does not count.
    if (!this.world.free) return;
    if ((call.next -= dt) <= 0) {
      call.next = GAP;
      this.world.audio.cue('phone', { volume: 0.1 });
    }
    if ((call.left -= dt) > 0) return;
    this.stop();
    this.world.apply(state => missedCall(state, call.id));
  }

  stop(): void {
    if (!this.ringing) return;
    this.world.removeSpot(this.ringing.spot);
    this.line(null);
    this.ringing = null;
  }

  private answer(): void {
    const { id } = this.ringing!;
    this.stop();
    const { world } = this;
    const { caller, call } = planOf(id);
    const by = { name: CALLERS[caller].name, at: { get x() { return world.player.x; }, get y() { return world.player.y - 4; } } };
    perform(world, call.map(text => ({ text: text.replace(/[“”]/g, ''), by })), () => this.ask(id));
  }

  /** Later is always an answer. */
  private ask(id: MissionId, worried = false): void {
    const { world } = this;
    const { caller, title, where, minutes, pay, hands } = planOf(id);
    const { name, worry } = CALLERS[caller];
    const close = !worried && standingWith(world.state, caller) >= 20;
    world.menu({ title: `${title}. ${where}. ${hands}.`, options: [
      { id: 'yes', label: `On my way · about ${minutes} min${pay ? ` · ₹${pay}` : ' · no pay'}`, icon: 'calls' },
      ...close ? [{ id: 'how', label: `Ask ${name} how it is` }] : [],
    ] }, choice => {
      if (choice === 'yes') return this.accept(id);
      world.speak(`“${worry}”`, readingTime(worry));
      world.scene.time.delayedCall(readingTime(worry), () => { if (world.free) this.ask(id, true); });
    }, { cancel: 'Later' });
  }

  private accept(id: MissionId): void {
    this.world.apply(state => take(state, id));
    this.begin();
  }

  destroy(): void {
    this.stop();
  }
}
