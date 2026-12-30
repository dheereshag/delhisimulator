import type Phaser from 'phaser';
import { APPROACH, LAYOUT, place } from '../../art/gym/plan.ts';
import type { HouseId } from '../../life/gym.ts';
import { didToday, standing } from '../../life/gym/membership.ts';
import { kindly, mannersBy, PEOPLE, saved } from '../../life/gym/people.ts';
import { coached, COST, knows, onPlan, planDay, sentHome, SESSION, setsToday, STATION_IDS, STATIONS, tooTired, train, usualSet, type Report, type SetDone, type StationId } from '../../life/gym/training.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import type { People } from './people.ts';
import type { Talk } from './talk.ts';

const WIPE = 2;
/** Further away than this he has changed his mind. */
const BESIDE = 60;
const IRON: ReadonlySet<StationId> = new Set<StationId>(['bench', 'squat', 'deadlift']);
const HOST = { popular: 'hari', fittown: 'tanvi', twentyfour: 'harish' } as const;

const GO_HOME: Record<HouseId, string> = {
  popular: 'Five days running. Muscle is built at home. Go home.',
  fittown: 'Fifth day in a row? No. Go home, eat, lie down. That is the exercise.',
  twentyfour: 'Five nights, sir. The machines need a rest from you. Go home.',
};
const NO_PASS: Record<HouseId, string> = {
  popular: 'Fifty for the day. Or the broom, which is the same as fifty.',
  fittown: 'Not a member yet? The desk is on the left. Do not let him say “package”.',
  twentyfour: 'The machine asks for a card. The desk has them.',
};

/** Everything that can be done to a machine, and what has to be done to it afterwards. */
export class Training {
  private readonly spots: Spot[] = [];
  /** A machine he has used and not put right. */
  private messy: StationId | null = null;
  private wiping: Phaser.GameObjects.Image | null = null;
  /** What happens in a moment, unless he has left by then. */
  private later: Phaser.Time.TimerEvent | null = null;

  constructor(private readonly world: World, private readonly house: HouseId, private readonly people: People, private readonly talk: Talk, private readonly chalk: () => void) {
    for (const id of STATION_IDS) {
      const at = LAYOUT[house][id];
      if (!at) continue;
      this.spots.push(world.addSpot({
        id: `gym:${id}`, prompt: () => this.prompt(id), radius: 24, at: place({ x: at.x + APPROACH.x, y: at.y + APPROACH.y }), use: () => this.use(id),
      }));
    }
  }

  private prompt(id: StationId): string {
    if (this.messy === id) return IRON.has(id) ? 'Put the plates away and wipe it' : 'Wipe it down';
    const who = this.people.on(id);
    if (who) return `Ask ${PEOPLE[who]} about the ${STATIONS[id].name.toLowerCase()}`;
    return STATIONS[id].name;
  }

  private use(id: StationId): void {
    if (this.messy === id) return this.wipe(id);
    const who = this.people.on(id);
    if (who) return this.share(id, who);
    this.offer(id);
  }

  // --- Before ---

  /** The one who runs the floor says no, if there is a reason to. */
  private refusal(): string | null {
    const { state } = this.world;
    const guest = this.house === 'twentyfour' && didToday(state, 'guest');
    if (standing(state, this.house) !== 'member' && !guest) return NO_PASS[this.house];
    return sentHome(state) ? GO_HOME[this.house] : null;
  }

  private host(words: string): void {
    const here = this.people.where(HOST[this.house]) ? HOST[this.house] : 'zoya';
    this.talk.hear(here, words, this.people.where(here) ?? this.world.player);
  }

  private offer(id: StationId): void {
    const { world } = this;
    const no = this.refusal();
    if (no) return this.host(no);
    if (tooTired(world.state)) return world.speak('My arms have already gone home. I should follow them.');
    this.leaveMess();
    world.menu({ title: this.titleOf(id), options: this.optionsFor(id) }, choice => {
      if (choice === 'usual') return this.done(usualSet(world.state, this.house, id));
      this.play(id);
    });
  }

  private titleOf(id: StationId): string {
    const { state } = this.world;
    const { name } = STATIONS[id];
    const sets = setsToday(state).length;
    if (sets >= SESSION) return `${name}. That is ${sets} sets already, and the body stops listening after three.`;
    if (onPlan(state, id)) return `${name}. It is ${planDay(state)} day, so this one counts for more.`;
    return `${name}. Set ${sets + 1} of ${SESSION}.`;
  }

  private optionsFor(id: StationId): MenuOption[] {
    const { state } = this.world;
    const { load } = usualSet(state, this.house, id);
    const cost = `${COST.minutes} min · −${COST.energy} energy`;
    return [
      { id: 'set', label: `Do a set · ${cost}`, icon: 'gym-bar' },
      ...(knows(state, id) ? [{ id: 'usual', label: `The usual, ${STATIONS[id].unit(load).toLowerCase()} · ${cost}`, icon: 'next' as const }] : []),
    ];
  }

  /** "How many sets left?" is the only sentence a gym needs. */
  private share(id: StationId, who: NonNullable<ReturnType<People['on']>>): void {
    const { world } = this;
    const at = this.people.where(who)!;
    world.menu({ title: `${PEOPLE[who]} is on the ${STATIONS[id].name.toLowerCase()}.`, options: [
      { id: 'ask', label: '“How many sets left?”' }, { id: 'sigh', label: 'Stand very close and sigh' },
    ] }, choice => {
      if (choice === 'sigh') {
        world.apply(state => mannersBy(state, -6));
        return this.talk.hear(who, who === 'farah' ? '…' : 'I can hear you standing there.', at);
      }
      world.apply(state => kindly(state, `ask:${who}`, 3));
      const no = this.refusal();
      if (no) return this.host(no);
      this.talk.hear(who, who === 'farah' ? '(Two fingers. Then she moves her towel over.)' : 'Two. Work in with me, I need the rest anyway.', at);
      this.later = world.scene.time.delayedCall(1300, () => { if (world.free && Math.hypot(world.player.x - at.x, world.player.y - at.y) < BESIDE) this.offer(id); });
    });
  }

  // --- During ---

  private play(id: StationId): void {
    const { world, house } = this;
    const helped = coached(world.state) || saved(world.state);
    world.play('gym', { house, station: id, coach: helped }, result => this.finished(id, result));
  }

  private finished(id: StationId, { extra = {} }: MinigameResult): void {
    const { form, share, reps, load, spotted } = extra;
    if (!reps) return this.world.speak('I looked at it from close by. That is where it starts.');
    this.done({ house: this.house, station: id, load, form, share, reps, spotted: !!spotted });
  }

  private done(set: SetDone): void {
    const { world } = this;
    let report: Report | null = null;
    world.pass(state => {
      const outcome = train(state, set);
      report = outcome.report;
      return advanceMinutes(outcome.state, COST.minutes);
    }, () => this.tell(set, report!));
  }

  // --- After ---

  private tell({ station, load }: SetDone, report: Report): void {
    const { world, house } = this;
    this.messy = station;
    if (world.state.life.gym.towel) this.tidy();
    const gained = Math.round(COST.xp * report.worth);
    world.float(gained ? `+${gained} fitness` : 'Barely counted', report.clean ? 'gold' : gained ? 'good' : 'bad', { x: world.player.x, y: world.player.y - 12 });
    if (report.record) {
      this.chalk();
      world.toast('A new best', { text: `${STATIONS[station].name}, ${STATIONS[station].unit(load).toLowerCase()}. It is on the board.`, tone: 'gold', icon: 'gym-bar' });
      world.audio.cue('quest', { volume: 0.09 });
    } else if (report.ache) world.toast('That will be felt tomorrow', { text: 'Heavy and crooked is a day of soreness. Lighter and straight is worth more.', tone: 'bad', icon: 'gym-bar' });
    else if (report.extra) world.toast('More than three', { text: 'A fourth set is worth a quarter of a first one.', tone: 'info', icon: 'gym-bar' });
    else if (setsToday(world.state).length === SESSION) this.host(FULL[house]);
    else if (report.rested && setsToday(world.state).length === 1) world.toast('Yesterday was a day off', { text: 'It shows. +10% from every set today.', tone: 'good', icon: 'snooze' });
  }

  private wipe(id: StationId): void {
    if (this.wiping) return;
    const { world } = this;
    world.occupy(true);
    const { x, y } = place(LAYOUT[this.house][id]!);
    const towel = this.wiping = world.scene.add.image(x - 7, y - 10, 'gym-life', 'towel:0').setDepth(y + 30);
    world.scene.tweens.add({ targets: towel, x: x + 7, duration: 230, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
    world.audio.cue(IRON.has(id) ? 'clank' : 'whoosh', { volume: 0.06, rate: 0.9 });
    this.later = world.scene.time.delayedCall(WIPE * 1000, () => {
      this.stopWiping();
      this.tidy();
    });
  }

  private stopWiping(): void {
    if (!this.wiping) return;
    this.wiping.destroy();
    this.wiping = null;
    this.world.occupy(false);
  }

  private tidy(): void {
    this.messy = null;
    this.world.apply(state => mannersBy(state, 4));
    this.world.float('Tidy', 'good');
  }

  /** Walking away from it is noticed. It is always noticed. */
  leaveMess(): void {
    if (!this.messy) return;
    this.messy = null;
    this.world.apply(state => mannersBy(state, -5));
    this.world.toast('You left the last one as it was', { text: 'Somebody else wiped it. They did not say anything, twice.', tone: 'bad', icon: 'gym-towel' });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
    this.later?.remove();
    this.stopWiping();
  }
}

const FULL: Record<HouseId, string> = {
  popular: 'Three. Enough. Eggs, then home.',
  fittown: 'That is a full day. Eat something. Not from the tub.',
  twentyfour: 'Three sets, sir. The rest happens asleep.',
};
