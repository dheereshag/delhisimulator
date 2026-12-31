import { rupees } from '../../format.ts';
import {
  aching, beatenAll, canEnter, daysToGo, easeOf, enter, gathered, minutesOf, nameAt, NEEDED, pitOpen, powerOf, PRIZES, readOf, ROUNDS, settleBout, settleClubs, settleTournament, windOf, worn, wrestlerNow,
} from '../../life/treats/pit.ts';
import { patchCorner, treatsOf } from '../../life/treats/state.ts';
import { about, TOP, wrestlerAt, WRESTLERS } from '../../minigames/pit/wrestlers.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { onFoot, pick, quote } from './kit.ts';
import { COACH } from './lines.ts';
import { COACH_AT } from './spots.ts';

const NAME = 'Coach Balwant';
const TRACK = 'treats-tournament';

/** The wrestling pit: a ladder of six, two heavy clubs, one coach, and a tournament every spring. */
export class Pit {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
    world.addSpot({ id: 'pit-coach', speaker: NAME, radius: 26, at: COACH_AT, prompt: () => this.prompt(), use: () => this.meet() });
    this.post();
  }

  private get here(): boolean {
    return pitOpen(this.world.state) || gathered(this.world.state);
  }

  private prompt(): string | null {
    const { state } = this.world;
    if (!onFoot(state)) return null;
    return this.here ? `Talk to ${NAME}` : 'Read the board of the pit';
  }

  // --- The coach ---

  private meet(): void {
    const { world } = this;
    const { state } = world;
    if (!this.here) return world.speak('MORNINGS 5:30 TO 9. EVENINGS 4:30 TO 7:30. NOT IN RAIN. NOT IN SHOES.', 4200);
    if (treatsOf(state).pit.met) return this.offer();
    world.apply(now => patchCorner(now, 'pit', { met: true }));
    world.menu({ title: quote(COACH.first), options: [{ id: 'yes', label: 'I am only looking', icon: 'tr-grip' }] }, () => this.offer(), { cancel: null });
  }

  private greeting(state: SimState): string {
    if (canEnter(state)) return COACH.today;
    if (aching(state)) return COACH.sore;
    if (worn(state)) return COACH.tired;
    return beatenAll(state) ? pick(COACH.champion, state.day) : pick(COACH.hello, state.day);
  }

  private offer(): void {
    const { state } = this.world;
    const { tier } = treatsOf(state).pit;
    const now = wrestlerNow(state);
    const no = worn(state) || aching(state);
    const best = state.life.records.gymBest;
    const options: MenuOption[] = [
      { id: 'bout', label: `Wrestle ${nameAt(now)} · ${minutesOf('bout')} min · ${wrestlerAt(now).known}`, icon: 'tr-grip', disabled: no },
      { id: 'clubs', label: `Swing the clubs · ${minutesOf('clubs')} min${best ? ` · best ${best} in a row` : ''}`, icon: 'tr-club', disabled: no },
    ];
    if (tier > 1) options.push({ id: 'again', label: 'Somebody I have already thrown', icon: 'tr-grip', disabled: no });
    if (canEnter(state)) options.unshift({ id: 'cup', label: `Enter the tournament · 3 bouts · win ${rupees(PRIZES[3])}`, icon: 'trophy', disabled: no });
    else options.push({ id: 'ask', label: 'Ask about the tournament', icon: 'trophy' });
    this.world.menu({ title: quote(this.greeting(state)), options }, id => this.choose(id, now), { cancel: 'Good day, coach' });
  }

  private choose(id: string, tier: number): void {
    if (id === 'bout') this.wrestle(tier);
    else if (id === 'clubs') this.clubs();
    else if (id === 'again') this.again();
    else if (id === 'cup') this.round(0);
    else this.explain();
  }

  private explain(): void {
    const { state } = this.world;
    const { tier, titles } = treatsOf(state).pit;
    const days = daysToGo(state.day);
    const when = days === 0 ? 'It is today, until everybody has gone home.' : days === 1 ? 'It is tomorrow.' : `It is in ${days} days.`;
    const fit = tier >= NEEDED ? titles.length ? 'Your name is on the wall already. Bring it with you.' : 'You may enter. I have told everybody, so you have to.' : `Beat ${NEEDED - tier} more of mine and I will write your name down.`;
    this.world.speak(quote(`Once a year, in spring. ${when} ${fit}`), 6200);
  }

  private again(): void {
    const { tier } = treatsOf(this.world.state).pit;
    const options = WRESTLERS.slice(0, Math.min(TOP + 1, tier)).map(({ name, known }, i): MenuOption => ({ id: String(i), label: `${name} · ${known}`, icon: 'tr-grip' }));
    this.world.menu({ title: quote('They remember. They have been waiting.'), options: options.reverse() }, id => this.wrestle(Number(id)), { cancel: 'Back', onCancel: () => this.offer() });
  }

  // --- In the ring ---

  private setup(tier: number, round?: string): Record<string, unknown> {
    const { state } = this.world;
    return { tier, power: powerOf(state), wind: windOf(state), read: readOf(state, tier), round };
  }

  private wrestle(tier: number): void {
    const { world } = this;
    world.play('bout', this.setup(tier), (result) => {
      let report!: ReturnType<typeof settleBout>['report'];
      world.apply((state) => {
        const settled = settleBout(state, tier, result);
        report = settled.report;
        return settled.state;
      });
      if (!result.finished) return world.speak(quote(COACH.left), 3200);
      if (report.all) return this.champion();
      if (report.promoted) return this.climbed(tier);
      world.speak(quote(this.afterwards(tier, result.won)), 4000);
    });
  }

  private afterwards(tier: number, won: boolean): string {
    const { day } = this.world.state;
    const { pit } = treatsOf(this.world.state);
    if (!won && tier === pit.tier && pit.lost > 1) return about(pick(COACH.learning, pit.lost), wrestlerAt(tier));
    return about(pick(won ? COACH.won : COACH.lost, day + tier), wrestlerAt(tier));
  }

  private climbed(tier: number): void {
    const { name, known } = wrestlerAt(tier + 1);
    this.world.audio.cue('level-up');
    this.world.toast(`You threw ${nameAt(tier)}`, { text: `Next: ${name}. ${known}`, tone: 'gold', icon: 'trophy' });
    this.world.speak(quote(about(COACH.milk, wrestlerAt(tier))), 3800);
  }

  private champion(): void {
    this.world.audio.cue('level-up');
    this.world.toast('First of the wrestling pit', { text: 'You have thrown all six, and drunk milk with all six. The seventh comes from Meerut, once a year.', tone: 'gold', icon: 'trophy' });
    this.world.speak(quote(COACH.all), 4600);
  }

  private clubs(): void {
    const { world } = this;
    world.play('clubs', { ease: easeOf(world.state) }, (result) => {
      let best = false;
      world.apply((state) => {
        const settled = settleClubs(state, result);
        best = settled.best;
        return settled.state;
      });
      if (!result.finished) return world.speak(quote(COACH.left), 3200);
      if (best) world.toast(`${world.state.life.records.gymBest} circles in a row, your best`, { text: 'Balwant has scratched it into the wall with a nail.', tone: 'gold', icon: 'tr-club' });
      world.speak(quote(pick(result.won ? COACH.swung : COACH.dropped, world.state.day)), 3800);
    });
  }

  // --- Once a year ---

  /** Three bouts, one after another, with nothing but a mouthful of water in between. */
  private round(n: number): void {
    const { world } = this;
    const { name, tier } = ROUNDS[n];
    if (!n) world.apply(enter);
    world.play('bout', this.setup(tier, `${name} · ${nameAt(tier)}`), ({ won }) => {
      if (!won) return this.out(n);
      if (n + 1 === ROUNDS.length) return this.out(ROUNDS.length);
      const next = ROUNDS[n + 1];
      world.menu({ title: quote(pick(COACH.between, n)), options: [{ id: 'on', label: `${next.name} · ${nameAt(next.tier)}`, icon: 'trophy' }] }, () => this.round(n + 1), { cancel: null });
    });
  }

  private out(won: number): void {
    const { world } = this;
    let prize = 0;
    let champion = false;
    world.apply((state) => {
      const settled = settleTournament(state, won);
      ({ prize, champion } = settled);
      return settled.state;
    });
    this.post();
    if (prize) {
      world.audio.play('cash');
      world.float(`+${rupees(prize)}`, 'good');
    }
    if (!champion) return world.speak(quote(won ? COACH.close : COACH.out), 4600);
    world.audio.cue('applause', { volume: 0.18 });
    world.audio.cue('dhol', { volume: 0.18 });
    world.toast('Champion of the spring tournament', { text: `A silver mace on loan until next year, ${rupees(prize)} to keep, and a goat you politely declined.`, tone: 'gold', icon: 'trophy' });
    world.speak(quote(COACH.cup), 4600);
  }

  /** The day before, and on the day, for anybody whose name is on the list. */
  time(before: SimState): void {
    const { world } = this;
    const { state } = world;
    if (gathered(before) !== gathered(state)) this.post();
    if (before.day === state.day) return;
    if (daysToGo(state.day) === 1 && treatsOf(state).pit.met) world.toast('The wrestling tournament is tomorrow', { text: treatsOf(state).pit.tier >= NEEDED ? 'Your name is on the list. Eat early and sleep.' : 'Your name is not on the list. Watching is free.', icon: 'tr-grip' });
  }

  private post(): void {
    const { state } = this.world;
    this.world.track(TRACK, canEnter(state) ? { title: 'Wrestling tournament today', detail: `Three bouts, ${rupees(PRIZES[3])}. Ask the coach`, icon: 'tr-grip', target: COACH_AT, order: 5 } : null);
  }
}
