import { FOUNTAIN, place } from '../../art/enclave/plan.ts';
import { inCar, patchGarage } from '../../life/garage.ts';
import type { World } from '../world.ts';
import type { Residents } from './residents.ts';
import type { Talk } from './talk.ts';

const TRACK = 'enclave-spin';
const NAME = 'Bashir';
const KERB = place({ x: 1146, y: 236 });
const MIDDLE = place(FOUNTAIN);
/** Further out than this is not round the fountain, but round the block. */
const ORBIT = 170;
const [NEAR, STOPPED] = [60, 10];
/** Pixels a second at which soup leaves a bowl, and how much of it does. */
const SMOOTH = 125;
const SPILL = { fast: 0.14, jolt: 0.22, crash: 0.4 } as const;
const FULL_TURN = Math.PI * 2;

/** What he says a quarter, a half and three quarters of the way round. */
const REMARKS = [
  'There is a button for the window. I have polished it for thirty-one years. So that is what it does.', 'The hedges are much shorter from here. Everything is.',
  'I can see my place at the kerb. It looks as if somebody ought to be standing there.',
] as const;
const VERDICTS = { dry: 'Not a drop, sir. I would hire you, if I were me.', wet: 'The soup is on the ceiling. It was a very good soup.' } as const;

/** Once round the fountain, with a man in the back who has only ever sat in the front. */
export class Spin {
  private then: (() => void) | null = null;
  private soup = 1;
  private turned = 0;
  private from = 0;
  private told = 0;
  private arrived = false;

  constructor(private readonly world: World, talk: Talk, private readonly residents: Residents) {
    talk.outing = then => this.board(then);
    world.scene.events.on('ride:jolt', this.onJolt, this).on('ride:crash', this.onCrash, this);
  }

  private get angle(): number {
    const { x, y } = this.world.player;
    return Math.atan2(y - MIDDLE.y, x - MIDDLE.x);
  }

  private board(then: () => void): void {
    Object.assign(this, { then, soup: 1, turned: 0, from: this.angle, told: 0, arrived: false });
    this.seat(true);
    this.show();
  }

  private seat(aboard: boolean): void {
    const { world } = this;
    world.audio.play('doorClose');
    world.apply(state => patchGarage(state, { company: aboard ? ['bashir'] : [] }));
    world.dress();
    this.residents.send('bashir', aboard);
  }

  private onJolt(strength: number): void {
    this.spill(strength * SPILL.jolt);
  }

  private onCrash(strength: number): void {
    this.spill(strength * SPILL.crash);
  }

  private spill(share: number): void {
    if (!this.then || this.arrived) return;
    const before = Math.ceil(this.soup * 10);
    this.soup = Math.max(0, this.soup - share);
    if (Math.ceil(this.soup * 10) !== before) this.show();
  }

  update(dt: number): void {
    if (!this.then || this.arrived) return;
    const { state, speed, free } = this.world;
    if (!state.riding || !inCar(state)) return this.stop('I shall walk, sir. I know the way. Another day, then.');
    if (!free) return;
    if (speed > SMOOTH) this.spill(SPILL.fast * dt);
    this.circle();
    const { x, y } = this.world.player;
    if (this.round && speed < STOPPED && Math.hypot(x - KERB.x, y - KERB.y) < NEAR) this.arrive();
  }

  private get round(): boolean { return Math.abs(this.turned) > FULL_TURN * 0.9; }

  private circle(): void {
    const { x, y } = this.world.player;
    const { angle } = this;
    const step = Math.atan2(Math.sin(angle - this.from), Math.cos(angle - this.from));
    this.from = angle;
    if (this.round || Math.hypot(x - MIDDLE.x, y - MIDDLE.y) > ORBIT) return;
    this.turned += step;
    if (Math.abs(this.turned) / FULL_TURN * (REMARKS.length + 1) > this.told + 1) this.remark();
    if (this.round) this.show();
  }

  private remark(): void {
    const line = REMARKS[this.told++];
    if (line) this.world.shout(line, this.world.player, NAME, 4600);
  }

  private show(): void {
    this.world.track(TRACK, {
      title: this.round ? 'Bring Bashir back to the kerb' : 'Once round the fountain, gently', detail: `Soup, ${Math.ceil(this.soup * 10) * 10}%`, progress: this.soup,
      icon: 'wheel', tone: this.soup > 0.4 ? 'info' : 'bad', target: this.round ? KERB : MIDDLE, order: 1,
    });
  }

  /** He stays in the back until he has said what he thinks. */
  private arrive(): void {
    this.arrived = true;
    this.world.track(TRACK, null);
    this.world.float(this.soup > 0.5 ? 'Not a drop spilled' : 'Mostly soup', this.soup > 0.5 ? 'gold' : 'info');
    this.world.shout(VERDICTS[this.soup > 0.5 ? 'dry' : 'wet'], this.world.player, NAME, 3200);
    this.world.scene.time.delayedCall(3200, () => this.then?.());
  }

  /** The story has been told, and he has to be back, because he has to drive. */
  leave(): void {
    if (!this.then) return;
    this.then = null;
    this.world.track(TRACK, null);
    this.seat(false);
  }

  private stop(words: string): void {
    this.leave();
    this.world.shout(words, this.world.player, NAME);
  }

  destroy(): void {
    this.world.scene.events.off('ride:jolt', this.onJolt, this).off('ride:crash', this.onCrash, this);
    this.world.track(TRACK, null);
  }
}
