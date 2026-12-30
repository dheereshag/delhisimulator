import { dwellingOf, frontOf } from '../../../art/homes/plan.ts';
import type Phaser from 'phaser';
import { DOORS, place } from '../../../art/gali/plan.ts';
import { heater } from '../../../art/passport/yard.ts';
import { papersOf, type Job } from '../../../life/papers.ts';
import { applyEffects } from '../../../life/effects.ts';
import { answered, comeLater, did, doJob, EVENING, notFound, presence, reported, talking, tidy } from '../../../life/papers/police.ts';
import { formatClock, advanceMinutes } from '../../../simulation.ts';
import { registerSprite } from '../../../textures.ts';
import type { SimState } from '../../../types.ts';
import type { Work } from '../../gali/handwork.ts';
import type { Hands } from '../../gali/hands.ts';
import { pass, perform, type Line } from '../../office/script.ts';
import type { Point, Spot, World } from '../../world.ts';
import { deal } from '../hint.ts';
import { Body } from '../people.ts';
import { gateOf } from './gate.ts';
import type { Goodbye } from './goodbye.ts';

const HEATER_AT: Point = { x: 122, y: 152 };
const PLATE_AT = place({ x: DOORS.aman.x - 26, y: DOORS.aman.y - 27 });
const TEA_PRICE = 15;
/** Each thing that is not in order gives him something to write about. */
const DOUBT = 12;

interface Task { at: Point; radius: number; prompt: string; work: Work; minutes: number; cost?: number; thought: string; seen: string; unseen: string }

const TASKS: Record<Job, Task> = {
  nameplate: {
    at: place({ x: DOORS.aman.x - 22, y: DOORS.aman.y + 12 }), radius: 14, prompt: 'Put up a nameplate', work: { verb: 'hold', seconds: 2.6 }, minutes: 6, thought: 'It hangs a little crooked. So does the house. Together they are straight.',
    seen: 'A nameplate. With a name on it. You would not believe how often it is one or the other.', unseen: 'No nameplate. So I asked the cow. The cow was not sure.',
  },
  witness: {
    at: place({ x: DOORS.alok.x, y: DOORS.alok.y + 12 }), radius: 15, prompt: 'Ask the neighbours to know you today', work: { verb: 'calls', count: 4 }, minutes: 8, thought: 'Three doors will say that they know me. One will say how well.',
    seen: 'I asked the neighbours. They know you. They know what you eat. They would like you to eat better.', unseen: 'The neighbours say they know nobody. They said it very quickly. In a lane that is a yes, but I cannot write that.',
  },
  heater: {
    at: { x: HEATER_AT.x, y: HEATER_AT.y + 4 }, radius: 14, prompt: 'Hide the heater with the bare wire', work: { verb: 'creep', seconds: 2.4 }, minutes: 4, thought: 'Under the bed, behind the trunk, under a towel. It looks like a very short guest.',
    seen: 'A tidy room. A towel under the bed that is still warm. I did not see it.', unseen: 'A heater, with a wire that has no coat on. I have written “lamp”. Do not make me come back for the lamp.',
  },
  tea: {
    at: { x: 128, y: 120 }, radius: 11, prompt: `Make the good tea and keep it warm · ₹${TEA_PRICE}`, work: { verb: 'catch', times: 3 }, minutes: 8, cost: TEA_PRICE, thought: 'Ginger, two cardamoms, and the lid on. It can wait. Tea is better at it than I am.',
    seen: 'Ginger. Two cardamoms. ...Eleven years at gates, and people bring me water in the glass for guests they do not like.', unseen: 'No, no tea, thank you. You did not offer. I only wanted to have said it.',
  },
};
const JOBS = Object.keys(TASKS) as Job[];

/** The telephone also rings at work. It rings best at work. */
const atDesk = ({ phase, menu, incident }: SimState): boolean => phase === 'working' && !menu && !incident;

/** One day on which it matters that somebody is at home, and what the home looks like. */
export class Constable {
  private readonly spots: Spot[];
  private readonly heater: Phaser.GameObjects.Image;
  private readonly plate: Phaser.GameObjects.Image;
  private readonly gate: Point;
  private man: Body | null = null;

  constructor(private readonly world: World, private readonly hands: Hands, private readonly goodbye: Goodbye) {
    const { scene } = world;
    registerSprite(scene, 'papers-heater', heater);
    const dwelling = dwellingOf(world.state.life.property.home);
    const heaterAt = dwelling?.heater ?? HEATER_AT;
    const { door } = frontOf(world.state);
    const elsewhere: Partial<Record<Job, Point>> = dwelling
      ? { heater: { x: heaterAt.x, y: heaterAt.y + 4 }, tea: dwelling.tea, nameplate: { x: door.x - 28, y: door.y + 4 }, witness: { x: door.x + 58, y: door.y + 4 } } : {};
    const plateAt = dwelling ? { x: door.x - 20, y: door.y - 22 } : PLATE_AT;
    this.gate = gateOf(world.state);
    this.heater = scene.add.image(heaterAt.x, heaterAt.y, 'papers-heater').setOrigin(0.5, 1).setDepth(heaterAt.y).setVisible(false);
    this.plate = scene.add.image(plateAt.x, plateAt.y, 'name-plate').setOrigin(0.5, 1).setDepth(plateAt.y + 20).setVisible(false);
    this.spots = JOBS.map(job => world.addSpot({ id: `papers:${job}`, at: elsewhere[job] ?? TASKS[job].at, radius: TASKS[job].radius, prompt: () => this.wanted(job) ? TASKS[job].prompt : null, use: () => this.prepare(job) }));
    this.spots.push(world.addSpot({ id: 'papers:constable', at: this.gate, radius: 26, riding: true, prompt: () => this.man ? 'The constable' : null, speaker: 'Head Constable Dahiya', use: () => this.receive() }));
    this.time();
  }

  // --- Before he comes ---

  private get visiting(): boolean {
    return ['coming', 'here'].includes(presence(this.world.state));
  }
  private wanted(job: Job): boolean {
    return this.visiting && !this.hands.busy && !did(this.world.state, job);
  }

  private prepare(job: Job): void {
    const { world, hands } = this;
    const { work, minutes, cost = 0, thought } = TASKS[job];
    if (world.state.balanceInr < cost) return world.speak('Not even fifteen rupees for the good tea. Then he gets the good chair.');
    hands.start({ work, done: how => {
      if (how === 'spoilt') return world.speak(job === 'tea' ? 'It boiled over. It has done that since I was nine.' : 'Again. More slowly, and as if nobody were a policeman.', 3000);
      world.apply(state => applyEffects(doJob(advanceMinutes(state, minutes), job), { cash: -cost }));
      world.speak(thought, 3400);
      this.time();
    } });
  }

  // --- At the gate ---

  time(): void {
    const { world } = this;
    const { state } = world;
    const now = presence(state);
    if (now === 'gone') this.missed();
    this.heater.setVisible(this.visiting && !did(state, 'heater'));
    this.plate.setVisible(did(state, 'nameplate') || ['reported', 'printing', 'posted', 'issued'].includes(papersOf(state).stage));
    if (now === 'here' && !this.man) this.man = new Body(world, 'dahiya', this.gate);
    if (now !== 'here' && this.man) this.leave();
    this.remind();
  }

  private leave(): void {
    if (this.man) this.goodbye.wave(this.man);
    this.man = null;
  }

  private missed(): void {
    const { world } = this;
    world.apply(notFound);
    world.audio.cue('message');
    world.toast('“Applicant not found at address”', { text: `The constable drew an empty gate in his book. He looks again on day ${papersOf(world.state).due}. A letter from Sushma aunty would also do.`, tone: 'bad', icon: 'papers-letter' });
  }

  private remind(): void {
    const { state } = this.world;
    const { guest } = papersOf(state);
    const here = presence(state) === 'here';
    const count = guest?.done.length ?? 0;
    const when = guest?.moved ? `after ${formatClock(EVENING)}` : 'between ten and four';
    this.world.track('papers-guest', this.visiting ? {
      title: here ? 'The constable is at your door' : guest!.moved ? 'The constable comes this evening' : 'The constable comes today', icon: 'papers-chair', order: here ? 0 : 3, tone: here ? 'bad' : 'info',
      detail: here ? `He waits until ${formatClock(guest!.until)}` : `At home, ${when} · ${count}/4 things in order`, progress: count / 4, target: this.gate,
    } : null);
  }

  update(): void {
    const { world, man } = this;
    if (!man) return;
    man.lookAt(world.player);
    const { guest } = papersOf(world.state);
    if (!guest || guest.rang || !(world.free || atDesk(world.state))) return;
    this.ring();
  }

  private ring(): void {
    const { world } = this;
    const { player, state } = world;
    const { gate } = this;
    const near = Math.hypot(player.x - gate.x, player.y - gate.y) < 110;
    world.apply(answered);
    if (near) return world.shout('Is this where somebody lives?', gate, 'Head Constable Dahiya', 3400);
    if (state.brokenPhone || state.zone === 'room' || state.zone === 'corridor') {
      if (state.zone === 'room' || state.zone === 'corridor') world.audio.play('thud');
      return world.toast('Somebody is at the gate', { text: 'He knocks like a man who has a form with him.', tone: 'bad', icon: 'papers-chair' });
    }
    world.audio.cue('phone');
    const { guest } = papersOf(state);
    world.menu({
      title: 'Head Constable Dahiya · “I am standing at your gate. You are not. One of us has the wrong address.”',
      options: [
        { id: 'come', label: `I am coming · he waits until ${formatClock(guest!.until)}`, icon: 'walk' },
        ...(guest!.moved ? [] : [{ id: 'later', label: `Could it be after work? · ${formatClock(EVENING)}, once`, icon: 'snooze' as const }]),
      ],
    }, id => {
      if (id !== 'later') return;
      world.apply(comeLater);
      this.time();
      world.speak('He sighed, and wrote something down that was longer than “half past six”.', 3400);
    }, { cancel: null });
  }

  // --- The visit ---

  private receive(): void {
    const { world, man } = this;
    if (!man) return;
    const { state } = world;
    if (state.riding || state.pushing) world.dismount();
    world.apply(talking);
    const by = { at: man, name: 'Head Constable Dahiya' };
    const lines: Line[] = JOBS.map(job => ({ text: TASKS[job][did(state, job) ? 'seen' : 'unseen'], by }));
    perform(world, [{ text: 'Dahiya, Head Constable. You are Aman? Prove it. No, only joking. Yes, prove it.', by }, ...lines], () => world.menu({
      title: 'He has been standing since the last bus stop. There is one chair, and it is mine.',
      options: [
        { id: 'chair', label: 'Bring him the chair, and stand', icon: 'papers-chair' },
        { id: 'stand', label: 'Stand next to him', icon: 'walk' },
      ],
    }, id => this.sit(id === 'chair', by), { cancel: null }));
  }

  private sit(chair: boolean, by: NonNullable<Line['by']>): void {
    const { world } = this;
    const lines: Line[] = chair ? [
      { text: 'A chair. For me? ...You know what I get? I get “wait there”. I get the dog.', by },
      { text: 'My knees have been in the service longer than I have. My daughter says, papa, stop. I say, who will count the people, then?', by },
    ] : [{ text: 'We stand, then. I have practice.', by }];
    perform(world, lines, () => this.write(chair, by));
  }

  private write(chair: boolean, by: NonNullable<Line['by']>): void {
    const { world } = this;
    const doubts = 4 - (papersOf(world.state).guest?.done.length ?? 0);
    const fine = tidy(world.state);
    const end = (minutes: number, words: string) => (): void => pass(world, state => reported(advanceMinutes(state, minutes), chair), () => this.finish(words, by, chair));
    deal(world, {
      office: 'police:visit', at: by.at, complete: fine,
      proper: { label: 'Answer everything he can think of', minutes: 15 + doubts * DOUBT },
      push: { label: 'Look at the pen until it writes', who: 'dahiya' },
      correct: 'The report writes itself. I only hold the paper still.',
      paid: end(2, '“Lives where he lives.” Finished. It was a pleasure not to work with you.'),
      properly: end(0, 'Forty questions. In the end I believe you. In the end I always do, it is only that nobody waits for it.'),
      refused: end(5, '“Lives where he lives. Looks you in the eye.” So. That was not even hard.'),
    });
  }

  private finish(words: string, by: NonNullable<Line['by']>, chair: boolean): void {
    const { world } = this;
    world.audio.cue('stamp');
    perform(world, [{ text: words, by }, ...(chair ? [{ text: 'And drink water. You have the face of a boy who only drinks tea.', by }] : [])], () => {
      this.time();
      world.toast('The police report is written', { text: 'It goes to the verification cell beside the Permit House, where files sleep for four days, unless somebody wakes them.', tone: 'good', icon: 'papers-letter' });
    });
  }

  destroy(): void {
    this.world.track('papers-guest', null);
    this.man?.destroy();
    this.heater.destroy();
    this.plate.destroy();
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
