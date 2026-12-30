import { rupees } from '../../format.ts';
import { kerbBeside } from '../../life/garage/kerb.ts';
import { endTrial, inCar, patchGarage, silent, startTrial, wheelsOf } from '../../life/garage.ts';
import { money } from '../../life/effects.ts';
import { speedOf } from '../../riding.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { Point, World } from '../world.ts';
import { SELLERS } from './people.ts';
import type { Errand } from './showroom.ts';

/** Seconds he is given, and seconds after which they come and fetch it. */
const [ALLOWED, FETCHED] = [100, 150];
const EVERY = 11;
const BACK = 52;

const TALK: Record<'petrol' | 'electric' | 'car' | 'marble', readonly string[]> = {
  petrol: [
    'Listen to it. That is the sound of sixteen rupees a day.', 'Second gear. Now third. Now stop smiling, people are looking.',
    'My brother has the same one. Nine years. He has changed two tyres and one wife.', 'Try the brake before you need the brake.',
  ],
  electric: [
    'It is on, sir. It has been on for a minute.', 'Forty percent starts after three-fifty. The engineer stopped one short and went home.',
    'You are looking for the gears. Everybody looks for the gears.', 'Do not listen for it. Listen to everything else.',
  ],
  car: [
    'Mirrors first. Then the seat. Then your mother, she is still talking.', 'Leave the horn alone. No? No. Nobody can.',
    'See how far the front goes. Further than you think. Further than that.', 'Every scratch on this road has a name. Not today, please.',
    'Put your hand on the gear stick like you have somewhere to be.',
  ],
  marble: ['One does not hear the engine, sir. One is informed of it.', 'That was a pothole. It has been noted, and forgiven.', 'People are moving aside. You did not ask them to. That is the second half of the price.'],
};

/** Ten minutes with somebody else’s keys, on the real road. */
export class TestDrive {
  private errand: Errand | null = null;
  private curb: Point = { x: 0, y: 0 };
  private back: (words: string) => void = () => {};
  private clock = 0;
  private said = 0;
  private hits = 0;
  private best = 0;

  constructor(private readonly world: World) {
    world.scene.events.on('ride:crash', this.onCrash, this);
  }

  get running(): boolean {
    return this.errand !== null;
  }

  start(errand: Errand, way: { door: Point; curb: Point }, back: (words: string) => void): void {
    const { world } = this;
    const sitter = SELLERS[errand.room].sitter;
    const { x, y } = world.scooter;
    const { heading, ...curb } = kerbBeside(way);
    Object.assign(this, { curb, back, clock: 0, said: 0, hits: 0, best: 0 });
    world.pass(state => {
      const out = startTrial(advanceMinutes(state, 3), errand.model, errand.paint, { x, y });
      return patchGarage(out, { room: null, company: sitter && inCar(out) ? [sitter] : [] });
    }, () => {
      this.errand = errand;
      world.teleport(curb.x, curb.y + 20);
      world.park(curb.x, curb.y, heading);
      world.mount();
    });
  }

  private onCrash(strength: number): void {
    if (this.errand && strength > 0.2) this.hits++;
  }

  update(dt: number): void {
    const { errand, world } = this;
    if (!errand) return;
    const { state, player } = world;
    if (!state.life.garage.trial) return this.forget();
    if (state.phase === 'sleeping' || state.incident) return;
    this.clock += dt;
    this.best = Math.max(this.best, speedOf(world.motion));
    const home = Math.hypot(player.x - this.curb.x, player.y - this.curb.y) < BACK;
    this.goal(home);
    if (state.riding && this.clock > 6 + this.said * EVERY) this.talk();
    if (this.clock > FETCHED && world.free) return this.finish('You were gone a long time. I had already begun to describe you to somebody.');
    if (home && this.clock > 20 && world.speed < 8 && world.free) this.finish(this.verdict());
  }

  private goal(home: boolean): void {
    const { name } = wheelsOf(this.world.state).model;
    const left = Math.max(0, Math.ceil(ALLOWED - this.clock));
    this.world.track('garage-trial', {
      title: `Test drive: ${name}`, detail: home && this.clock > 20 ? 'Stop here to give it back' : left ? `Back to the shop in ${left} s` : 'They want it back now',
      progress: left / ALLOWED, tone: left ? 'gold' : 'bad', icon: 'wheel', target: this.curb, order: 0,
    });
  }

  private talk(): void {
    const { world, errand } = this;
    const { name, sitter } = SELLERS[errand!.room];
    const lines = TALK[errand!.room === 'marble' ? 'marble' : inCar(world.state) ? 'car' : silent(world.state) ? 'electric' : 'petrol'];
    const line = lines[this.said++];
    if (line) world.shout(line, world.player, inCar(world.state) && sitter ? name : `${name}, on the phone`, 4400);
  }

  private verdict(): string {
    if (this.hits > 2) return 'I have aged. It has aged. You have not aged at all, I notice.';
    if (this.hits) return 'That noise was the kerb. The kerb is fine.';
    if (this.best < 120) return 'Very careful. My grandfather would like you. He is ninety.';
    return 'I saw your face. Do not hide it now, it is too late, I have seen it.';
  }

  private finish(words: string): void {
    const { world, back, hits } = this;
    const { wheels } = wheelsOf(world.state).model;
    const bill = Math.min(world.state.balanceInr, hits * (wheels === 4 ? 350 : 90));
    this.forget();
    world.dismount();
    world.pass(state => money(patchGarage(endTrial(state), { company: [] }), -Math.floor(bill)), () => {
      if (bill >= 1) world.toast(`Touching up: ${rupees(bill)}`, { text: 'The insurance says a test drive is an act of God.', tone: 'bad', icon: 'paintpot' });
      back(words);
    });
  }

  private forget(): void {
    this.errand = null;
    this.world.track('garage-trial', null);
  }

  destroy(): void {
    this.world.scene.events.off('ride:crash', this.onCrash, this);
  }
}
