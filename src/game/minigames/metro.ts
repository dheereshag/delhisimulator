import type { Neighbour } from '../art/friends.ts';
import type { MinigameView } from '../bridge.ts';
import { crush as crushOf } from '../life/outings/metro.ts';
import type { TripId } from '../life/outings/places.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { Coach, RIDE, type CoachEvent } from './metro/coach.ts';
import { Inside } from './metro/inside.ts';
import { Platform } from './metro/platform.ts';
import { CEILING, FRIENDLY, HEARD, HOME_STOP, LINES, MIRROR, SIGHTS, STUMBLES, THANKS, THEN, TRODDEN, type Sight } from './metro/talk.ts';
import { Window } from './metro/window.ts';
import { ActStage } from './outing/stage.ts';

const DOORS = RIDE.filter(([, moment]) => moment === 'doors').map(([at]) => at);

/** Forty seconds under and over Delhi: a platform, a pole, other people’s conversations. */
export class Metro extends Minigame {
  private stage!: ActStage;
  private platform: Platform | null = null;
  private inside: Inside | null = null;
  private outside!: Window;
  private coach!: Coach;
  private sight: Sight | null = null;
  private crowd = 0;
  private manners = 0;
  private heard = 0;
  private looked = 0;
  private word: Pick<MinigameView, 'shout' | 'tone'> = {};
  private wordUntil = 0;
  private shown = '';
  private hold!: () => number;

  constructor() {
    super('metro');
  }

  private get trip(): { place: TripId; way: 'out' | 'home'; friend: Neighbour | '' } {
    return this.options as { place: TripId; way: 'out' | 'home'; friend: Neighbour | '' };
  }

  protected begin(): void {
    const { place, way } = this.trip;
    const { day, life: { outings: { rides } } } = this.state;
    Object.assign(this, { inside: null, sight: null, manners: 0, heard: day * 3 + rides * 2, looked: day + rides * 3, word: {}, wordUntil: 0, shown: '' });
    this.crowd = crushOf(this.state);
    this.cameras.main.setBackgroundColor(0x2a2e32).setRoundPixels(true);
    this.stage = new ActStage(this, this.audio, this.state, this.options, place, (keys, run) => this.press(keys, run), () => {}, () => {});
    this.outside = new Window(this.stage, way === 'home' ? 90 : 0);
    this.platform = new Platform(this.stage, way === 'out' ? HOME_STOP : LINES[place].end, this.crowd, this.trip.friend);
    const [left, right] = [this.stage.hold('A LEFT'), this.stage.hold('D RIGHT')];
    this.hold = () => Number(right()) - Number(left());
    this.press('E', () => this.act());
    this.press('SPACE', () => this.look());
    this.press('D RIGHT', () => this.squeeze());
    this.audio.bed('crowd', 0.06);
    this.events.once('shutdown', () => this.audio.quiet());
  }

  // --- On the platform ---

  private squeeze(): void {
    if (!this.platform?.choose('squeezed')) return;
    this.stage.say('Kindly allow the passengers to... oh, never mind.', this.stage.w / 2 + 60, 130, 2);
  }

  private board(): void {
    const { manners } = this.platform!;
    this.platform!.destroy();
    this.platform = null;
    this.cameras.main.fadeIn(260, 12, 10, 8);
    this.coach = new Coach(manners === 'squeezed' && this.crowd < 0.85 ? 0 : Math.max(0.2, this.crowd));
    this.manners = Number(manners === 'let');
    this.inside = new Inside(this.stage, this.coach.seated ? Math.min(this.crowd, 0.19) : Math.max(0.2, this.crowd), this.trip.friend, this.state.day);
    if (this.trip.friend) this.stage.say(FRIENDLY[this.state.day % FRIENDLY.length], this.stage.w / 2 + 60, 130, 2.3);
  }

  // --- On the train ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stage.step(dt);
    if (this.platform) {
      this.outside.update(dt, 0, false);
      if (this.platform.update(dt)) this.board();
    } else this.ride(dt);
    if (this.stage.clock > this.wordUntil) this.word = {};
    this.tell();
  }

  private ride(dt: number): void {
    const { coach, inside } = this;
    for (const event of coach.step(dt, this.hold())) this.happen(event);
    this.outside.update(dt, coach.speed, this.deep);
    inside!.announce(this.sign());
    inside!.update(coach.lean, coach.speed, coach.seated);
    this.audio.bed('wind', 0.02 + coach.speed * 0.06);
  }

  /** On the way out the tunnel comes at the end, on the way home at the beginning. */
  private get deep(): boolean {
    const { place, way } = this.trip;
    return LINES[place].deep && (way === 'out' ? this.coach.now > DOORS[1] - 3 : this.coach.now < DOORS[0] - 3);
  }

  private sign(): string {
    const { place, way } = this.trip;
    const { now } = this.coach;
    const { stops, end } = LINES[place];
    const names = way === 'out' ? [...stops, end] : [...stops].reverse().concat(HOME_STOP);
    const next = DOORS.filter(at => now > at + 3).length;
    return DOORS.some(at => now >= at - 0.4 && now < at + 3) ? names[next] : 'NEXT ' + names[next];
  }

  private happen(event: CoachEvent): void {
    const { stage, inside, coach } = this;
    const { w } = stage;
    if (event === 'talk') this.overhear();
    else if (event === 'sight') this.pass();
    else if (event === 'missed') this.sight = null;
    else if (event === 'brake') stage.say(CEILING[this.heard % CEILING.length], w / 2, 92, 3);
    else if (event === 'doors') this.audio.cue('metro-chime', { volume: 0.08 });
    else if (event === 'seat') inside!.free();
    else if (event === 'taken') inside!.take('clerk');
    else if (event === 'lady') inside!.enter('sareeCardigan');
    else if (event === 'ladySits') inside!.settle('his');
    else if (event === 'stumble') this.stumble();
    else if (event === 'arrive') this.finish({ finished: true, won: true, score: coach.counts.kind + coach.counts.seen });
  }

  private overhear(): void {
    const { stage, inside } = this;
    const index = this.heard++ % HEARD.length;
    const [a, b] = inside!.pair(index);
    const [first, second] = HEARD[index];
    stage.say(first, a, 142, 1.7);
    this.time.delayedCall(1500, () => stage.say(second, b, 142, 1.8));
    if (THEN[index]) this.time.delayedCall(3100, () => stage.say(THEN[index], a, 142, 1.8));
  }

  private pass(): void {
    if (this.deep) return this.mirror();
    this.sight = SIGHTS[this.looked++ % SIGHTS.length];
    this.outside.show(this.sight);
  }

  private mirror(): void {
    this.sight = { look: '', frames: [], words: MIRROR };
    const image = this.stage.me(this.stage.w / 2 + 74, 128, 5).setScale(3).setAlpha(0).setFlipX(true);
    this.tweens.add({ targets: image, alpha: 0.4, duration: 700, hold: 2000, yoyo: true, onComplete: () => image.destroy() });
  }

  private look(): void {
    const { sight, stage } = this;
    if (!this.inside || !sight || !this.coach.look()) return;
    this.audio.cue('pop', { volume: 0.1 });
    this.shout('Seen', 'gold');
    stage.say(sight.words, Math.max(70, sight.look ? this.outside.at : stage.w / 2), 138, 3.4);
    this.sight = null;
  }

  private stumble(): void {
    const { stage } = this;
    const { fell } = this.coach.counts;
    this.audio.cue('grunt', { volume: 0.09 });
    this.cameras.main.shake(160, 0.005);
    stage.say(STUMBLES[(fell - 1) % STUMBLES.length], stage.w / 2, 136, 1.5);
    this.time.delayedCall(1500, () => stage.say(TRODDEN[(fell - 1) % TRODDEN.length], stage.w / 2 - 100, 140, 1.5));
  }

  /** E does what is decent, whatever that is just now. */
  private act(): void {
    if (this.platform) {
      if (this.platform.choose('let')) this.stage.say('After you. And you. And you. How many are you?', this.stage.w / 2 - 70, 140, 2.2);
      return;
    }
    const { stage, inside } = this;
    const done = this.coach.act();
    if (done === 'sat') this.shout('A seat', 'gold');
    if (done !== 'gave' && done !== 'asked') return;
    inside!.settle(done === 'gave' ? 'mine' : 'his');
    this.audio.cue('coin', { volume: 0.05 });
    this.shout('Good manners', 'gold');
    stage.say(THANKS[done], inside!.seat, 142, 2.8);
  }

  // --- What the screen says ---

  private shout(shout: string, tone: MinigameView['tone']): void {
    this.word = { shout, tone };
    this.wordUntil = this.stage.clock + 1;
  }

  private hint(): string {
    if (this.platform) return this.platform.ready ? 'E: let them out first · Right: squeeze in for a seat' : 'The train is coming';
    const { coach } = this;
    if (coach.lady > 0) return coach.seated ? 'E: give her your seat' : 'E: ask the young man to stand up for her';
    if (coach.seat > 0) return 'E: sit down, quickly';
    if (coach.sight > 0) return 'Space: look out of the window';
    return coach.seated ? 'Sitting. It will not last' : 'Left and right: stay on your feet';
  }

  private tell(): void {
    const { place, way } = this.trip;
    const title = way === 'out' ? 'To ' + LINES[place].end : 'Home';
    const view: MinigameView = { title: title.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase()), hint: this.hint(), ...this.word };
    const key = JSON.stringify(view);
    if (key === this.shown) return;
    this.shown = key;
    this.hud(view);
  }

  protected finish(result: MinigameResult): void {
    const counts = this.inside ? this.coach.counts : { kind: 0, seen: 0, fell: 0, sat: 0 };
    super.finish({ ...result, extra: { ...counts, kind: counts.kind + this.manners } });
  }
}
