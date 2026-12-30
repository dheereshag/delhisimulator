import { EXIT, place } from '../../art/gym/plan.ts';
import type { HouseId } from '../../life/gym.ts';
import { isOpen, womensHours } from '../../life/gym/houses.ts';
import { didToday, once, patchGym } from '../../life/gym/membership.ts';
import { coached, planDay, SESSION, setsToday, SPLIT_TASKS } from '../../life/gym/training.ts';
import { applyEffects, affords } from '../../life/effects.ts';
import { rupees } from '../../format.ts';
import { advanceMinutes, daylight } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import { People } from './people.ts';
import { Room } from './room.ts';
import { Talk } from './talk.ts';
import { Things } from './things.ts';
import { Training } from './training.ts';

const TOWEL = 180;
/** Seconds between the last call and the door. */
const LAST_WORDS = 2.6;
const VICKYS_MINUTES = 10;
const SHUT = {
  popular: 'Out, out. The shutter is coming down and it does not look first.',
  fittown: 'We are closing. The mirrors need to rest.',
  twentyfour: '',
} as const;

const DAY_NAMES = { push: 'Push day', pull: 'Pull day', legs: 'Leg day', rest: 'Rest day' } as const;

/** One gym, for as long as he is in it. */
export class Floor {
  private readonly room: Room;
  private readonly people: People;
  private readonly talk: Talk;
  private readonly training: Training;
  private readonly things: Things;
  private readonly door: Spot;
  /** Seconds until he is walked to the door, once it is closing time. */
  private closing: number | null = null;
  private gone = false;

  constructor(private readonly world: World, readonly house: HouseId, private readonly leave: () => void) {
    this.room = new Room(world, house, daylight(world.state.minuteOfDay));
    this.talk = new Talk(world, house, () => this.things.desk(), () => this.spotVicky());
    this.people = new People(world, this.room, this.talk.with);
    this.training = new Training(world, house, this.people, this.talk, () => this.repaint());
    this.things = new Things(world, house);
    this.door = world.addSpot({ id: 'gym:door', prompt: 'Leave', radius: 26, at: place(EXIT), use: () => this.goOut() });
    world.audio.bed(house === 'popular' ? 'traffic' : 'crowd', house === 'twentyfour' ? 0.008 : 0.03);
    this.tell();
  }

  update(dt: number): void {
    this.people.update(dt);
    if (this.gone || !this.world.free) return;
    if (this.closing === null) return this.shut();
    this.closing -= dt;
    if (this.closing <= 0) this.out();
  }

  time(): void {
    this.people.settle();
    this.tell();
  }

  light(day: number): void {
    this.room.light(day);
  }

  /** After something on the wall has been peeled off, or written on it. */
  repaint(): void {
    this.room.paint(daylight(this.world.state.minuteOfDay));
  }

  /** The one line under the clock: what day it is for his arms and legs, and how much of it is done. */
  tell(): void {
    const { world } = this;
    const { state } = world;
    const due = planDay(state);
    const sets = setsToday(state).length;
    const { sore } = state.life.body;
    const notes = [due && SPLIT_TASKS[due], coached(state) && 'with a trainer', state.life.gym.towel && 'towel on shoulder', sore > 45 && 'sore'].filter(Boolean).join(' · ');
    world.track('gym', {
      title: `${due ? `${DAY_NAMES[due]} · ` : ''}${sets} of ${SESSION} sets`, detail: notes || 'Light is fine. Straight is better.',
      progress: Math.min(1, sets / SESSION), tone: sore > 45 ? 'bad' : 'gold', icon: 'gym', order: 5,
    });
  }

  // --- Going ---

  /** Closing time, and at FitTown the three hours that are not his. */
  private shut(): void {
    const { world, house } = this;
    const { minuteOfDay } = world.state;
    const hers = womensHours(house, minuteOfDay);
    if (isOpen(house, minuteOfDay) && !hers) return;
    this.closing = LAST_WORDS;
    const who = house === 'popular' ? 'hari' : 'tanvi';
    this.talk.hear(who, hers ? 'It is two o’clock. Women’s hours until five. Thank you for being quick about it.' : SHUT[house], this.people.where(who) ?? world.player);
  }

  private goOut(): void {
    const { world, house } = this;
    if (house !== 'twentyfour' || !world.state.life.gym.towel || world.state.life.gym.struck.includes('towel')) return this.out();
    world.menu({ title: 'The towel is still on your shoulder. The door has noticed.', options: [
      { id: 'basket', label: 'Put it in the basket', icon: 'gym-towel' },
      { id: 'keep', label: `Keep walking · ${rupees(TOWEL)} · Clause 11`, icon: 'cash', disabled: !affords(world.state, { cash: -TOWEL }) },
    ] }, id => {
      if (id === 'keep') world.apply(state => applyEffects(state, { cash: -TOWEL, fun: 4 }));
      this.out();
    });
  }

  private out(): void {
    if (this.gone) return;
    this.gone = true;
    this.training.leaveMess();
    if (this.world.state.life.gym.towel) this.world.apply(state => patchGym(state, { towel: false }));
    this.leave();
  }

  // --- Vicky ---

  private spotVicky(): void {
    const { world, house } = this;
    if (didToday(world.state, 'spot')) return this.talk.hear('vicky', 'Once a day. My legs are talking to each other about it.', this.people.where('vicky')!);
    world.play('gym', { house, station: 'spot', coach: false }, ({ extra = {} }) => {
      if (!extra.reps) return;
      const well = extra.form * extra.share > 0.6;
      world.pass(state => spotted(state, well), () => {
        world.toast(well ? 'He went all the way down, and came back' : 'He came back, mostly by himself', { text: well ? 'He did not look for his phone once.' : 'He says it counts. It counts.', tone: 'good', icon: 'gym-bar' });
      });
    });
  }

  destroy(): void {
    const { world } = this;
    this.things.destroy();
    this.training.destroy();
    this.people.destroy();
    this.room.destroy();
    world.removeSpot(this.door);
    world.track('gym', null);
    world.audio.bed(this.house === 'popular' ? 'traffic' : 'crowd', 0);
  }
}

/** Ten minutes with both hands near somebody else’s bar. */
function spotted(state: SimState, well: boolean): SimState {
  const { gym } = state.life;
  const next = applyEffects(advanceMinutes(state, VICKYS_MINUTES), { fun: well ? 10 : 6, xp: { charm: well ? 8 : 4 } });
  return once(patchGym(next, { manners: Math.min(100, gym.manners + (well ? 8 : 4)), clean: { ...gym.clean, vicky: (gym.clean.vicky ?? 0) + 1 } }), 'spot');
}
