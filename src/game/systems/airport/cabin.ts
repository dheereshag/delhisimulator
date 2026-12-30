import type Phaser from 'phaser';
import { POSE } from '../../art/landmarks/folk.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { CABIN_ATLAS, cabinSprites } from '../../art/plane.ts';
import { AISLE, COLUMNS, HIS_ROW, inPlane, paintCabin, ROWS, type Column } from '../../art/plane/cabin.ts';
import { applyEffects } from '../../life/effects.ts';
import { rested } from '../../life/flights/arrival.ts';
import { begin, begun, flightsOf, paidFor, ticketOf } from '../../life/flights/state.ts';
import { tripOf } from '../../life/journey.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { Clutter } from '../garage/props.ts';
import type { World } from '../world.ts';
import { Armrest } from './cabin/armrest.ts';
import type { Aboard, Beat, MakeBeat } from './cabin/beat.ts';
import { Bin } from './cabin/bin.ts';
import { seatHer, type Company } from './cabin/company.ts';
import { Peekaboo } from './cabin/peekaboo.ts';
import { Talk } from './cabin/talk.ts';
import { Tea } from './cabin/tea.ts';
import { Below } from './cabin/view.ts';
import { WindowView } from './cabin/window.ts';
import { Flyer, traveller, type Stage } from './people.ts';

export const SEATED = inPlane({ x: AISLE, y: HIS_ROW });
const TAKE_OFF = 4.5;
/** Flights after which he may close his eyes for all of it. */
const KNOWN = 2;

const PASTIMES = ['window', 'talk', 'child', 'sleep'] as const;
type Pastime = typeof PASTIMES[number];
const seatOf: Record<'window' | 'middle' | 'aisle', 'A' | 'B' | 'C'> = { window: 'A', middle: 'B', aisle: 'C' };

/** Row 14, for as long as it takes: a locker, an armrest, tea, a child, a window, and the world going by. */
export class Cabin implements Stage {
  private readonly clutter: Clutter;
  private readonly below: Below;
  private readonly people: Flyer[] = [];
  private readonly him: Phaser.GameObjects.Image;
  private readonly aboard: Aboard;
  private readonly company: Company | null;
  private beat: Beat | null = null;
  private share = 0;
  /** The share of the way to which the view may run on until something has happened. */
  private goal = 0;
  private over = false;
  private readonly timers: Phaser.Time.TimerEvent[] = [];

  constructor(private readonly world: World, private readonly early: boolean, private readonly landed: () => void) {
    registerAtlas(world.scene, CABIN_ATLAS, cabinSprites);
    this.clutter = new Clutter(world);
    this.below = new Below(world, tripOf(world.state)?.leg === 'back' ? 'back' : 'out');
    const at = inPlane({ x: 0, y: 0 });
    this.clutter.image(world.scene.add.image(at.x, at.y, canvas(world.scene, 'cabin-inside', paintCabin())).setOrigin(0).setDepth(1));
    const column = seatOf[ticketOf(world.state)?.seat ?? 'middle'];
    this.company = seatHer(world, this.clutter, column);
    this.fill(column);
    this.him = this.clutter.image(world.scene.add.image(0, 0, `aman-${world.state.outfit}`, 0).setOrigin(0.5, 1).setVisible(false));
    const neighbour = this.people.find(({ look }) => look === 'pinto')!;
    const child = this.people.find(({ look }) => look === 'zoya')!;
    const stewardess = this.keep(new Flyer(world, 'stewardess', inPlane({ x: AISLE, y: 40 })));
    this.aboard = { world, column, neighbour, beside: `Mr Pinto, ${column === 'B' ? '14C' : '14B'}`, child, stewardess, rough: 0, share: 0 };
    world.audio.bed('cabin', 0.05);
    world.occupy(true);
    this.later(700, () => this.start());
  }

  private later(ms: number, then: () => void): void {
    this.timers.push(this.world.scene.time.delayedCall(ms, () => { if (!this.over) then(); }));
  }

  private keep(one: Flyer): Flyer {
    this.people.push(one);
    return one;
  }

  /** Thirty-six seats. In the one beside him sits Mr Pinto, whichever that is, and behind him two feet. */
  private fill(column: Column): void {
    const { world } = this;
    for (const [r, y] of ROWS.entries()) for (const [c, x] of Object.values(COLUMNS).entries()) {
      const at = inPlane({ x, y });
      this.clutter.image(world.scene.add.image(at.x, at.y, CABIN_ATLAS, 'seat:0').setOrigin(0.5, 1).setDepth(at.y));
      const his = y === HIS_ROW && (x === COLUMNS[column] || (this.company && x === COLUMNS[this.company.seat]));
      if (his || (r * 7 + c * 5 + world.state.day) % 9 === 0 && y !== HIS_ROW) continue;
      this.people.push(this.passenger(r, c, column, at));
    }
  }

  private passenger(r: number, c: number, column: Column, at: { x: number; y: number }): Flyer {
    const { day } = this.world.state;
    const his = Object.keys(COLUMNS).indexOf(column);
    const beside = ROWS[r] === HIS_ROW && c === (column === 'C' ? 1 : his + 1);
    // The row behind him is drawn above his, because everybody faces the way they fly.
    const behind = r === ROWS.indexOf(HIS_ROW) - 1 && c === his;
    const look = beside ? 'pinto' : behind ? 'zoya' : r === ROWS.indexOf(HIS_ROW) - 1 && c === his + 1 ? 'farida' : traveller(r * 11 + c * 3 + day);
    const one = new Flyer(this.world, look, { x: at.x, y: at.y + (behind ? -4 : 0) }, at.y + 0.5).pose(POSE.sit);
    one.image.setCrop(0, 0, 16, 21);
    return one;
  }

  // --- The flight ---

  private start(): void {
    if (begun(this.world.state, 'bin')) return this.sitDown();
    this.run('bin', (aboard, done) => new Bin(aboard, this.early, done), () => this.sitDown());
  }

  /** How often he has chosen something to do. */
  private get choices(): number {
    return PASTIMES.filter(id => begun(this.world.state, id)).length;
  }

  /** One thing after the other. Between them the plane simply flies. */
  private run(id: string, make: MakeBeat, then: () => void): void {
    this.world.apply(state => begin(state, id));
    this.world.occupy(true);
    this.beat = make(this.aboard, () => {
      this.beat?.destroy?.();
      this.beat = null;
      if (this.over) return;
      // A bar or a talk lets go of him when it ends, and the belt does not.
      this.world.occupy(true);
      then();
    });
  }

  private sitDown(): void {
    const { world } = this;
    const at = inPlane({ x: COLUMNS[this.aboard.column], y: HIS_ROW });
    world.teleport(at.x, at.y);
    world.player.setAlpha(0);
    this.him.setVisible(true).setTexture(`aman-${world.state.outfit}`, 0).setPosition(at.x, at.y + 4).setDepth(at.y + 0.5).setCrop(0, 0, 20, 24);
    world.occupy(true);
    if (begun(world.state, 'armrest')) return this.goOn();
    if (flightsOf(world.state).flown < KNOWN) return this.takeOff();
    world.menu({
      title: 'Doors closed, belts on. Everybody looks as if they had always wanted to sit here.',
      options: [{ id: 'fly', label: 'Stay awake for it', icon: 'fly-plane' }, { id: 'skip', label: 'Close your eyes until the wheels touch · −jet lag · nothing to tell', icon: 'snooze' }],
    }, id => id === 'skip' ? this.skip() : this.takeOff(), { cancel: null });
  }

  /** The game was closed in the air, and the plane has flown on. */
  private goOn(): void {
    const { choices, world } = this;
    const fed = begun(world.state, 'lunch');
    this.share = this.goal = fed ? 0.7 : 0.4;
    if (choices > 1 || begun(world.state, 'skip')) return this.descend();
    if (choices && !fed) return this.lunch();
    this.choose();
  }

  private skip(): void {
    this.world.apply(state => begin(begin(rested(applyEffects(state, { energy: 25 })), 'armrest'), 'skip'));
    this.descend();
  }

  private takeOff(): void {
    const { world, aboard } = this;
    const back = tripOf(world.state)?.leg === 'back';
    aboard.rough = 0.5;
    this.goal = 0.14;
    world.audio.cue('plane', { volume: 0.16 });
    world.speak(back ? 'The country gets small and then it is a map again. I wave with two fingers, below the window, so that nobody sees it.' : 'It runs, and runs, and then the ground simply lets go. Somewhere down there is the lane. Mum is standing on the roof. She said that she would.', 5200);
    this.later(TAKE_OFF * 1000, () => {
      aboard.rough = 0;
      world.occupy(false);
      this.run('armrest', (a, done) => new Armrest(a, done), () => {
        this.goal = 0.4;
        this.later(3800, () => this.later(this.company?.remark() ?? 0, () => this.choose()));
      });
    });
  }

  /** Two things of his own choice, with lunch in the middle. */
  private choose(): void {
    const { world, choices } = this;
    const all: { id: Pastime; label: string; icon: 'fly-plane' | 'papers-letter' | 'heart' | 'snooze' }[] = [
      { id: 'window', label: 'A photograph out of the window', icon: 'fly-plane' }, { id: 'talk', label: 'Talk to whoever sits there', icon: 'papers-letter' },
      { id: 'child', label: 'Turn round to the feet in your back', icon: 'heart' }, { id: 'sleep', label: 'Sleep · +20 energy · less jet lag', icon: 'snooze' },
    ];
    world.menu({ title: choices ? 'After the tea there is a great deal of sky left.' : 'The little lamp with the belt goes out. Now it is only sitting, at nine hundred kilometres an hour.', options: all.filter(({ id }) => !begun(world.state, id)) }, id => this.pastime(id as Pastime), { cancel: null });
  }

  private pastime(id: Pastime): void {
    if (id === 'sleep') return this.sleep(() => this.next());
    const beats: Record<Exclude<Pastime, 'sleep'>, MakeBeat> = {
      window: (a, done) => new WindowView(a, done), talk: (a, done) => new Talk(a, done), child: (a, done) => new Peekaboo(a, done),
    };
    this.run(id, beats[id], () => this.next());
  }

  private next(): void {
    if (this.choices > 1) return this.later(1000, () => this.descend());
    this.goal = 0.66;
    this.lunch();
  }

  private sleep(then: () => void): void {
    const { world, him } = this;
    world.apply(state => begin(rested(applyEffects(state, { energy: 20 })), 'sleep'));
    him.setAngle(-6);
    world.speak('My head finds a shoulder. It is not mine. Nobody moves it.', 3400);
    this.later(4200, () => {
      him.setAngle(0);
      then();
    });
  }

  private lunch(): void {
    const { world, aboard: { stewardess } } = this;
    const cart = this.clutter.image(world.scene.add.image(0, 0, CABIN_ATLAS, 'cart:0').setOrigin(0.5, 1));
    const roll = (): void => { if (cart.active) cart.setPosition(stewardess.x, stewardess.y + 14).setDepth(stewardess.y + 14); };
    const paid = paidFor(world.state, 'meal');
    const push = world.scene.time.addEvent({ delay: 16, loop: true, callback: roll });
    this.timers.push(push);
    stewardess.go([inPlane({ x: AISLE, y: HIS_ROW - 8 })], () => {
      world.shout(paid ? 'The hot meal, sir. Chicken or no chicken?' : 'A sandwich, sir. The hot ones have names on them.', stewardess, 'Miss Rosy, crew', 3000);
      world.apply(state => begin(applyEffects(state, paid ? { hp: 16, fun: 3 } : { hp: 7 }), 'lunch'));
      this.later(3000, () => this.run('tea', (a, done) => new Tea(a, done), () => {
        stewardess.go([inPlane({ x: AISLE, y: 330 })], () => push.remove());
        this.goal = 0.72;
        this.later(1600, () => this.choose());
      }));
    });
  }

  private descend(): void {
    const { world, aboard } = this;
    this.goal = 1;
    this.later(3600, () => {
      aboard.rough = 0.8;
      world.audio.cue('skid', { volume: 0.08, rate: 0.7 });
      world.audio.cue('applause', { volume: 0.1 });
      for (const one of this.people) if (one.look !== 'stewardess') one.pose(POSE.clap);
      world.speak('We are down. Half the plane claps, as if there had been any doubt. The other half is standing in the aisle already.', 4000);
      this.later(1100, () => { aboard.rough = 0.1; });
      this.later(3600, () => this.leave());
    });
  }

  private leave(): void {
    this.world.occupy(false);
    this.landed();
  }

  update(dt: number): void {
    const { aboard, him, world } = this;
    this.share = Math.min(this.goal, this.share + dt * (this.goal > 0.95 ? 0.07 : 0.017));
    aboard.share = this.share;
    this.below.update(dt, this.share);
    this.beat?.update?.(dt);
    aboard.stewardess.update(dt);
    const shake = aboard.rough * 1.6;
    world.scene.cameras.main.setFollowOffset(Math.sin(world.scene.time.now / 47) * shake, Math.cos(world.scene.time.now / 61) * shake);
    if (him.visible) him.setX(world.player.x + (aboard.rough ? Math.sin(world.scene.time.now / 90) * 0.6 : 0));
  }

  destroy(): void {
    const { world } = this;
    this.over = true;
    this.beat?.destroy?.();
    for (const timer of this.timers) timer.remove();
    world.scene.cameras.main?.setFollowOffset(0, 0);
    world.player.setAlpha(1);
    world.occupy(false);
    world.audio.bed('cabin', 0);
    this.below.destroy();
    for (const one of this.people) one.destroy();
    this.clutter.clear();
  }
}
