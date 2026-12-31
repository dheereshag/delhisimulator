import type Phaser from 'phaser';
import { paintHall } from '../../art/passport/hall.ts';
import { CHAIRS, DESK_C, FITTINGS, PARTITION, place, placeRect, ROOM, STAND, WINDOWS } from '../../art/passport/plan.ts';
import { doneToday, happened, markToday, papersOf, remember } from '../../life/papers.ts';
import { reformed, summoned } from '../../life/papers/complaints.ts';
import { call, callAgain, lunchBreak, lunchDue, officeOpen, type Call } from '../../life/papers/visit.ts';
import { tokenOf, tomorrow } from '../../life/papers/token.ts';
import { applyEffects } from '../../life/effects.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { Rect } from '../../map.ts';
import { Clutter } from '../garage/props.ts';
import { DEPTH_CEILING } from '../depth.ts';
import { pass } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { Boards } from './hall/boards.ts';
import { Counters, type Officials } from './hall/counters.ts';
import { Crowd } from './hall/crowd.ts';
import { Friends } from './hall/friends.ts';
import { reckoning } from './hall/scene.ts';
import { Body, thing } from './people.ts';

/** Behind the glass, where only their upper halves work. */
const BEHIND = 1.5;
const EDGES: readonly Rect[] = [[0, 0, ROOM.w, ROOM.wall], [-16, 0, 20, ROOM.h], [ROOM.w - 4, 0, 20, ROOM.h], [0, ROOM.h - 14, ROOM.w, 24]];
const FAN = { x: 236, y: 26, beat: 0.09 } as const;
const EXIT_SPOT: Point = { x: 44, y: 122 };
/** Empty chairs to wait in. */
const REST: readonly Point[] = [{ x: 253, y: 200 }, { x: 285, y: 200 }];

/** The token hall: three windows, twenty-four chairs, and as much time as one has. */
export class Hall {
  private readonly clutter: Clutter;
  private readonly officials: Officials;
  private readonly rana: Body;
  private readonly crowd: Crowd;
  private readonly boards: Boards;
  private readonly friends: Friends;
  private readonly counters: Counters;
  private readonly fan: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Image;
  private heard: Call = 'waiting';
  private seconds = 0;
  private turning: boolean;
  private shown = '';
  private closing = false;
  /** Whatever is still to happen here, and must not happen once he has left. */
  private readonly soon: Phaser.Time.TimerEvent[] = [];

  constructor(private readonly world: World, private readonly out: () => void) {
    this.clutter = new Clutter(world);
    this.turning = reformed(world.state);
    this.paint();
    this.furnish();
    this.officials = {
      bobby: new Body(world, 'bobby', place({ x: WINDOWS.A.x, y: 98 }), BEHIND), tuteja: new Body(world, 'tuteja', place({ x: WINDOWS.B.x, y: 98 }), BEHIND),
      sahay: new Body(world, 'sahay', place({ x: WINDOWS.C.x, y: WINDOWS.C.y - 18 })), corridor: new Body(world, 'corridor', place(STAND.corridor)).face('left'),
    };
    this.rana = new Body(world, 'rana', place(STAND.rana)).face('right');
    this.crowd = new Crowd(world);
    this.friends = new Friends(world, this.crowd);
    this.boards = new Boards(world);
    this.counters = new Counters(world, this.officials, out);
    this.fan = this.clutter.image(thing(world, 'fan', place(FAN), DEPTH_CEILING));
    this.begin();
  }

  // --- The room ---

  private paint(): void {
    const { scene } = this.world;
    const { x, y } = place({ x: 0, y: 0 });
    canvas(scene, 'passport-hall', paintHall(this.turning));
    this.backdrop ??= this.clutter.image(scene.add.image(x, y, 'passport-hall').setOrigin(0).setDepth(1));
  }

  private furnish(): void {
    const { world, clutter } = this;
    const put = (name: string, at: Point): void => { clutter.image(thing(world, name, place(at))); };
    for (const step of ['A', 'B'] as const) put('front', WINDOWS[step]);
    put('desk', { x: WINDOWS.C.x, y: WINDOWS.C.y + 6 });
    for (const at of CHAIRS) put('chairs', at);
    for (const [name, at] of Object.entries(FITTINGS)) put({ files2: 'files', cabinet: 'files' }[name] ?? name, at);
    const block = (rect: Rect): void => {
      const [x, y, w, h] = placeRect(rect);
      clutter.wall(x, y, w, h);
    };
    for (const rect of [...EDGES, DESK_C, PARTITION]) block(rect);
    for (const step of ['A', 'B'] as const) block([WINDOWS[step].x - 38, 100, 76, 24]);
    for (const { x, y } of CHAIRS) block([x - 26, y - 9, 52, 8]);
    for (const { x, y } of Object.values(FITTINGS)) block([x - 12, y - 8, 24, 8]);
  }

  private begin(): void {
    const { world, clutter } = this;
    clutter.spot({ id: 'permit:out', at: place(EXIT_SPOT), radius: 20, prompt: 'Out', use: () => this.out() });
    clutter.spot({ id: 'permit:cooler', at: place({ x: FITTINGS.cooler.x, y: FITTINGS.cooler.y + 6 }), radius: 16, prompt: 'Drinking water', use: () => this.drink() });
    for (const [i, at] of REST.entries()) {
      clutter.spot({ id: `permit:rest${i}`, at: place(at), radius: 14, prompt: () => call(world.state) !== 'called' && papersOf(world.state).visit ? 'Sit down until the number comes' : null, use: () => this.rest() });
    }
    world.audio.bed('crowd', 0.07);
    if (summoned(world.state, 'permit:b')) return this.reckon();
    if (papersOf(world.state).visit && !happened(world.state, 'hall')) this.after(700, () => this.welcome());
  }

  private after(ms: number, then: () => void): void {
    this.soon.push(this.world.scene.time.delayedCall(ms, then));
  }

  private welcome(): void {
    const { world } = this;
    world.apply(state => remember(state, 'hall'));
    world.hud({ type: 'card', card: { title: `Number ${tokenOf(world.state, 'A')}`, kicker: 'The Permit House, inside', icon: 'papers-token', button: 'Find a chair', lines: ['Three counters: a photograph at A, the folder at B, the last word at C.', 'Watch the boards. When your number is gold, it is yours for twenty minutes. After that it belongs to history.'] } });
  }

  private reckon(): void {
    const { world, officials: { tuteja, sahay }, crowd } = this;
    reckoning(world, { tuteja, sahay, crowd, renew: () => {
      this.turning = true;
      this.paint();
    } });
  }

  private drink(): void {
    const { world } = this;
    if (doneToday(world.state, 'water')) return world.speak('The cup is on a chain. The chain is on a list.');
    world.audio.cue('pour');
    world.apply(state => applyEffects(markToday(state, 'water'), { hp: 2 }));
    world.speak('Cold, clean, free. Somebody in this building did one thing right and never told anybody.', 3600);
  }

  /** Time goes faster with one's eyes closed, and the neighbours wake one up. */
  private rest(): void {
    const { world } = this;
    const { visit } = papersOf(world.state);
    if (!visit) return;
    pass(world, state => {
      const due = lunchDue(advanceMinutes(state, Math.max(0, visit.callAt - state.minuteOfDay))) ? visit.callAt : visit.callAt + 1;
      return advanceMinutes(state, Math.max(1, Math.ceil(due - state.minuteOfDay)));
    }, () => {});
  }

  // --- What the boards do to him ---

  update(dt: number): void {
    const { world, officials } = this;
    this.seconds += dt;
    if (this.turning) this.fan.setFrame(`fan:${Math.floor(this.seconds / FAN.beat) % 3}`);
    this.crowd.update(dt);
    for (const one of Object.values(officials)) one.update(dt);
    if (!world.free || this.closing) return;
    this.listen();
    this.remind();
    this.counters.meetHim();
  }

  private listen(): void {
    const { world, rana } = this;
    if (!officeOpen(world.state)) return this.close();
    if (lunchDue(world.state)) this.eat();
    const now = papersOf(world.state).visit ? call(world.state) : 'waiting';
    const eating = now === 'lunch';
    this.officials.tuteja.image.setVisible(!eating);
    this.boards.update(eating);
    const { heard } = this;
    this.heard = now;
    if (now === heard) return;
    this.crowd.hush();
    const { visit } = papersOf(world.state);
    if (now === 'called') {
      world.audio.cue('bell', { volume: 0.12 });
      world.shout(`Number ${tokenOf(world.state, visit!.step)}! Counter ${visit!.step}. ${visit!.step === 'C' ? 'Behind the wall.' : ''}`.trim(), rana, 'Mrs. Rana, the guard', 3600);
    } else if (now === 'missed') {
      world.apply(callAgain);
      world.shout('Gone. Your number has been, and it has left. It comes round again in ten minutes, like the moon.', rana, 'Mrs. Rana, the guard', 4200);
    }
  }

  private eat(): void {
    const { world, officials: { tuteja } } = this;
    world.apply(lunchBreak);
    world.audio.play('thud');
    world.speak('My number was next. Then he looked at me, looked at the clock, and hung up a small sign.', 4200);
    tuteja.image.setVisible(false);
  }

  private remind(): void {
    const { state } = this.world;
    const { visit } = papersOf(state);
    if (!visit) return this.forget();
    const now = call(state);
    const soon = visit.callAt - state.minuteOfDay <= 9;
    const shown = `${visit.step} ${now} ${soon}`;
    if (shown === this.shown) return;
    this.shown = shown;
    this.world.track('papers-token', {
      title: `Number ${tokenOf(state, visit.step)}`, icon: 'papers-token', order: 0, tone: now === 'called' ? 'gold' : 'info',
      detail: now === 'called' ? `Your number. Counter ${visit.step}` : now === 'lunch' ? 'Counter B is at lunch' : soon ? 'Soon' : 'Watch the boards, or sit down', target: place({ x: WINDOWS[visit.step].x, y: WINDOWS[visit.step].y + 10 }),
    });
  }

  /** Stamped or sent home: the number means nothing any more. */
  private forget(): void {
    if (!this.shown) return;
    this.shown = '';
    this.world.track('papers-token', null);
  }

  private close(): void {
    const { world, rana } = this;
    this.closing = true;
    world.occupy(true);
    world.shout('Five o’clock! Everybody out. Tomorrow is also a day, they tell me.', rana, 'Mrs. Rana, the guard', 3600);
    if (papersOf(world.state).visit) {
      world.apply(tomorrow);
      world.toast('Closed until tomorrow', { text: 'You go on where you stopped, at ten in the morning, on the next working day.', tone: 'info', icon: 'papers-token' });
    }
    this.after(1800, this.out);
  }

  destroy(): void {
    const { world, officials } = this;
    for (const timer of this.soon) timer.remove();
    if (this.closing) world.occupy(false);
    world.track('papers-token', null);
    world.audio.bed('crowd', 0);
    this.counters.destroy();
    this.friends.destroy();
    this.crowd.destroy();
    this.boards.destroy();
    for (const one of [...Object.values(officials), this.rana]) one.destroy();
    this.clutter.clear();
  }
}
