import { AT } from '../../art/passport/plan.ts';
import { doneToday, markToday, met, papersOf } from '../../life/papers.ts';
import { summoned } from '../../life/papers/complaints.ts';
import { lineMinutes, skipped, soldPlaces, stood, type Stood } from '../../life/papers/line.ts';
import { sleeves } from '../../life/papers/folder.ts';
import { officeOpen, welcome, type Welcome } from '../../life/papers/visit.ts';
import { marksOn, spine } from '../../life/rate.ts';
import { formatClock, isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, Spot, World } from '../world.ts';
import { deal, heardOut } from './hint.ts';
import { Body, passerby } from './people.ts';

const RANA_AT: Point = { x: AT.gate.x + 20, y: AT.gate.y - 2 };
const LINE_AT: readonly Point[] = [0, 1, 2, 3, 4].map(i => ({ x: AT.gate.x - 6 - i * 3, y: AT.gate.y + 14 + i * 13 }));

const NO: Record<Exclude<Welcome, 'yes' | 'back'>, (state: SimState) => string> = {
  closed: state => isSunday(state.day) ? 'Sunday. Even the queue has gone home.' : 'Closed. It opens at nine and at five it gets over it.',
  noslot: () => 'No appointment, no gate. The Papers app gives them out at six in the evening. They tell me it is like catching a fish with a spoon.',
  otherday: ({ life: { papers: { slot } } }) => `You are on my list for day ${slot!.day}, ${formatClock(slot!.minute)}. Today is a different day. I have checked twice, for you.`,
  early: ({ life: { papers: { slot } } }) => `${formatClock(slot!.minute)}, it says. Come an hour before. Any earlier and you are camping.`,
  late: ({ life: { papers: { slot } } }) => `${formatClock(slot!.minute)}. That was a nice time. It went past here on its way out.`,
};

/** The gate, its line, its guard, and the young man under the tree who knows a shorter one. */
export class Gate {
  private readonly spots: Spot[];
  private readonly rana: Body;
  private readonly sunny: Body;
  private readonly line: Body[];

  constructor(private readonly world: World, private readonly enter: () => void) {
    this.rana = new Body(world, 'rana', RANA_AT);
    this.sunny = new Body(world, 'sunny', { x: AT.tout.x - 2, y: AT.tout.y - 6 }).face('left');
    this.line = LINE_AT.map((at, i) => new Body(world, passerby(i * 3 + 1 + world.state.day), at).face('up'));
    this.spots = [
      world.addSpot({ id: 'permit:gate', at: AT.gate, radius: 16, prompt: 'The gate of the Permit House', speaker: 'Mrs. Rana, the guard', use: () => this.knock() }),
      world.addSpot({ id: 'permit:tout', at: this.sunny, radius: 18, prompt: () => this.sunny.image.visible ? 'Sunny, under the tree' : null, speaker: 'Sunny', use: () => this.tout() }),
    ];
    this.time();
  }

  private get rana_(): { at: Point; name: string } { return { at: this.rana, name: 'Mrs. Rana, the guard' }; }

  // --- The guard ---

  private knock(): void {
    const { world } = this;
    const { state } = world;
    if (officeOpen(state) && this.expected()) return this.enter();
    const answer = welcome(state);
    if (answer === 'back') return this.enter();
    if (answer !== 'yes') return world.speak(`"${NO[answer](state)}"`, 4200);
    const papers = sleeves(state).length;
    world.menu({
      title: `${formatClock(papersOf(state).slot!.minute)}, yes. You have ${papers} ${papers === 1 ? 'paper' : 'papers'} in your hand. The line starts at the tree. ${skipped(state) ? 'You are a friend of Sunny, I hear. Five places. I did not hear.' : 'It ends at me.'}`,
      options: [{ id: 'join', label: 'Join the line · about 35 min', icon: 'papers-token' }],
    }, () => this.stand(), { cancel: 'Look through the folder first', from: { at: this.rana, speaker: this.rana_.name } });
  }

  /** Somebody inside has been told to be sorry. That needs no token. */
  private expected(): boolean {
    return (['permit:b', 'permit:corridor'] as const).some(office => summoned(this.world.state, office));
  }

  private stand(): void {
    const { world } = this;
    const { state } = world;
    world.play('queue', { skip: skipped(state), sneha: met(state, 'sneha'), kamla: met(state, 'kamla'), folder: papersOf(state).folder }, ({ finished, extra = {} }) => {
      this.through({ lost: extra.lost, damp: extra.damp, manners: extra.manners, sneha: extra.sneha > 0, kamla: extra.kamla > 0, gaveUp: !finished });
    });
  }

  private through(how: Stood): void {
    const { world } = this;
    const minutes = lineMinutes(world.state, how);
    const before = papersOf(world.state);
    pass(world, state => stood(state, how), () => {
      const now = papersOf(world.state);
      if (before.papers.copies && !now.papers.copies) world.toast('The photocopies are soup', { text: 'A plastic folder costs thirty rupees at the kiosk. So does wisdom, usually.', tone: 'bad', icon: 'papers-letter' });
      else if (now.damp > before.damp) world.toast('The papers are damp', { text: 'Still readable, by somebody who wants to.', tone: 'bad', icon: 'papers-folder' });
      world.float(`${minutes} min in the line`, how.lost ? 'bad' : 'info');
      this.enter();
    });
  }

  // --- Sunny ---

  private tout(): void {
    const { world, sunny } = this;
    const by = { at: sunny, name: 'Sunny' };
    if (heardOut(world, 'permit:tout', sunny)) return;
    if (skipped(world.state)) return world.speak('"Five places, boss, it is arranged. Look at her when you say your name. She will not look back. That is the arrangement."', 4200);
    if (papersOf(world.state).skip?.day === world.state.day) return world.speak('"A small delay! The friendship is processing. Tomorrow it is double friendship."', 3600);
    deal(world, {
      office: 'permit:tout', at: sunny, complete: true,
      proper: { label: 'The line is fine', minutes: 0 },
      push: { label: 'Ask him what he wanted to be', lines: [
        { text: 'Me? A pilot. No. A man who tells pilots where to park.', by }, { text: 'You are the first today who asked something back. Go in the normal line, boss. It is only forty minutes. I would know.', by },
      ] },
      correct: 'I am only standing here, boss. For the shade. It is allowed to like shade.',
      disarmed: doneToday(world.state, 'sunny'),
      paid: () => this.sold(),
      properly: () => world.speak('"The line, he says. An honest man. There is one every week."', 3000),
      refused: () => world.apply(state => markToday(state, 'sunny')),
      correctly: () => {},
    });
  }

  private sold(): void {
    const { world } = this;
    world.apply(soldPlaces);
    world.speak(skipped(world.state) ? '"Done. Five places. Do not thank me. Thank me quietly."' : '"Done! Wait here. I go and arrange it. If I am not back, I am arranging it very well."', 4200);
    if (!skipped(world.state)) this.sunny.go([{ x: this.sunny.x + 90, y: this.sunny.y + 6 }], () => this.sunny.image.setVisible(false));
  }

  // --- Office hours ---

  time(): void {
    const { state } = this.world;
    const open = officeOpen(state);
    const gone = papersOf(state).skip?.day === state.day && !skipped(state);
    if (!this.sunny.walking) this.sunny.image.setVisible(open && !gone);
    this.rana.image.setVisible(state.minuteOfDay > 480 && state.minuteOfDay < 1080 && !isSunday(state.day));
    this.line.forEach((one, i) => one.image.setVisible(open && i < 5 - (state.minuteOfDay > 840 ? 2 : 0)));
  }

  update(dt: number): void {
    this.sunny.update(dt);
    const { player } = this.world;
    if (Math.hypot(player.x - this.rana.x, player.y - this.rana.y) < 60) this.rana.lookAt(player);
  }

  /** What she says when he has come out again with a slip, or with everything. */
  farewell(): void {
    const { world, rana_ } = this;
    const { state } = world;
    const { stage, slip, failed } = papersOf(state);
    if (stage === 'granted') return perform(world, [{ text: spine(state) > 4 && !marksOn(state) ? 'Stamped? And you did not pay anybody? Say it again. I want to tell my daughter exactly.' : 'Stamped? Then go before somebody remembers something.', by: rana_ }], () => {});
    if (slip.length) world.shout(['One paper short? One is nothing. I have seen men come out one birth short.', 'Again? They like you in there. They just like you slowly.', 'I have put your name on the list of people whose names I know.'][Math.min(2, failed - 1)], this.rana, rana_.name, 4600);
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
