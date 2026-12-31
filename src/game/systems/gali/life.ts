import { inLane, local, place } from '../../art/gali/plan.ts';
import { clearLate, dawn, didToday, EARLY, kindness, respectBy, rudeHorn, TIERS, waterOn, type MorningId } from '../../life/lane.ts';
import { daylight } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { Hands } from './hands.ts';
import { earn } from './earn.ts';
import { Kept } from './kept.ts';
import { Mood } from './mood.ts';
import { NEWS } from './mornings/news.ts';
import { Noises } from './noises.ts';
import { Parked } from './parked.ts';
import { Residents } from './residents.ts';
import type { Stage } from './stage.ts';
import { Street } from './street.ts';
import { Today } from './today.ts';

/** More than this in one go is sleep or a bus, not a walk. */
const JUMP = 8;
const LEELAS_WINDOW = { x: 648, y: 154, reach: 90 } as const;
const HORN = 72;

/** Everything in the lane that is not a wall. */
export class Life {
  private readonly hands: Hands;
  private readonly parked: Parked;
  private readonly residents: Residents;
  private readonly today: Today;
  private readonly street: Street;
  private readonly mood: Mood;
  private readonly kept: Kept;
  private readonly noises: Noises;
  private horn = false;

  constructor(private readonly world: World, stage: Stage) {
    this.hands = new Hands(world);
    this.parked = new Parked(world, this.hands);
    this.residents = new Residents(world, this.hands);
    this.today = new Today(world, this.hands, this.parked, this.residents);
    this.street = new Street(world, this.residents, this.today, this.hands);
    this.mood = new Mood(world, stage);
    this.kept = new Kept(world);
    this.noises = new Noises(world);
    this.wake();
    this.mood.settle(daylight(world.state.minuteOfDay));
  }

  /** The lane has slept, and this day has not been set up yet. */
  private get fresh(): boolean {
    const { day, minuteOfDay, life: { gali } } = this.world.state;
    return gali.today.day !== day && minuteOfDay >= EARLY;
  }

  /** Deals the day, once, and puts everybody and everything where this day starts. */
  private wake(): void {
    const { fresh } = this;
    if (fresh) this.world.apply(state => clearLate(dawn(state)));
    this.parked.reset();
    this.today.deal();
    this.street.settle(true);
    if (fresh) this.sendWord();
  }

  /** From the day he is one of theirs, somebody tells him before he has his shoes on. */
  private sendWord(): void {
    const { today: { morning, state }, respect } = this.world.state.life.gali;
    if (!morning || state === 'done' || respect < TIERS[2].at) return;
    this.world.toast('Kanta sent word', { text: NEWS[morning as MorningId], tone: 'info' });
  }

  time(before: SimState): void {
    const { state, player } = this.world;
    const jumped = (state.day - before.day) * 1440 + state.minuteOfDay - before.minuteOfDay > JUMP;
    if (jumped) this.hands.drop();
    // Nobody should see a buffalo being put there.
    if (this.fresh && (jumped || !inLane(local(player)))) this.wake();
    else if (clearLate(state) !== state) this.world.apply(clearLate);
    this.residents.settle(jumped);
    this.street.settle(jumped);
    this.kept.settle();
  }

  light(day: number): void {
    this.mood.settle(day);
  }

  /** Nobody carries on with it from another part of town. */
  leave(): void {
    this.hands.drop();
    this.noises.leave();
  }

  update(dt: number): void {
    this.hands.update(dt);
    this.parked.update(dt);
    this.today.update(dt);
    this.residents.update(dt);
    this.street.update(dt);
    this.mood.update(dt, [this.world.player, this.world.scooter, ...this.parked.images, ...this.residents.images, ...this.street.images, ...this.today.images]);
    this.noises.update(dt, this.mood.flood, waterOn(this.world.state.minuteOfDay));
    this.listen();
  }

  /** The horn is heard by everybody whose window is on the lane, which is everybody. */
  private listen(): void {
    const { state, scene, player } = this.world;
    const down = state.riding && (scene.input.keyboard!.keys[HORN]?.isDown ?? false);
    const pressed = down && !this.horn;
    this.horn = down;
    const window = place(LEELAS_WINDOW);
    const near = Math.hypot(player.x - window.x, player.y - window.y) < LEELAS_WINDOW.reach;
    if (!pressed || !rudeHorn(state.minuteOfDay, near) || didToday(state, 'horn')) return;
    earn(this.world, now => respectBy(kindness(now, 'horn', 0), -2));
    this.world.shout(near ? 'I came off nights at eight. I know where you sleep, and I will come and do that there.' : 'Whose thumb is that? There are people asleep in here!', near ? { x: window.x, y: window.y - 30 } : { x: player.x + 40, y: player.y - 60 }, near ? 'Leela' : 'A window', 3600);
  }

  destroy(): void {
    this.today.destroy();
    this.residents.destroy();
    this.parked.destroy();
  }
}
