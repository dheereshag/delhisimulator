import { place, STAND, WINDOWS } from '../../../art/passport/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { FACES, papersOf, REMARKS, type Step } from '../../../life/papers.ts';
import { MOST_WRONG } from '../../../minigames/counter/calls.ts';
import { complete } from '../../../life/papers/folder.ts';
import { call, complaintsOf, forward, granted, photographed, seeFolder, sendHome, stopped } from '../../../life/papers/visit.ts';
import { tokenOf } from '../../../life/papers/token.ts';
import { marksOn, officeOf, spine } from '../../../life/rate.ts';
import { advanceMinutes, formatClock } from '../../../simulation.ts';
import { pass, perform, type Line } from '../../office/script.ts';
import type { Spot, World } from '../../world.ts';
import { deal, heardOut } from '../hint.ts';
import type { Body } from '../people.ts';

export interface Officials { bobby: Body; tuteja: Body; sahay: Body; corridor: Body }

const NAME: Record<Step, string> = { A: 'Bobby', B: 'Mr. S. K. Tuteja', C: 'Mrs. Sahay' };
const NOT_YET: Record<Step, readonly string[]> = {
  A: ['Not your number. It is a beautiful number, but it is not this one.'],
  B: ['Is it your number? Then why are you talking to me like a number.', 'Hm. Sit. The chair also has to work.'],
  C: ['When it is your turn I will look at you properly. Now I am looking at him properly.'],
};
const ELSEWHERE: Record<Step, string> = { A: 'First a face. Counter A.', B: 'Counter B. It is the one where people come away older.', C: 'The end is over there, on the right. Do not run towards it.' };

/** Counters A, B and C, and the short corridor in between, in which it is nobody's turn. */
export class Counters {
  private readonly spots: Spot[] = [];

  constructor(private readonly world: World, private readonly people: Officials, private readonly out: () => void) {
    const { tuteja, corridor } = people;
    this.window('A', () => this.photograph());
    this.window('B', () => this.folder());
    this.window('C', () => this.lastWord());
    this.spots.push(
      world.addSpot({ id: 'permit:corridor', at: corridor, radius: 17, prompt: 'The man with the file', speaker: 'A man with an empty file', use: () => this.corridor() }),
      world.addSpot({ id: 'permit:plate', at: place({ x: WINDOWS.B.x + 42, y: WINDOWS.B.y + 4 }), radius: 12, prompt: 'Read the nameplate', use: () => {
        world.speak(`“${NAME.B}, Counter B.” Under it somebody has scratched: ask him about his children. Somebody else: do not. It is ${formatClock(world.state.minuteOfDay)}.`, 4600);
        tuteja.pose(1);
      } }),
      world.addSpot({ id: 'permit:rules', at: place({ x: STAND.plate.x - 6, y: STAND.plate.y }), radius: 14, prompt: 'Read the sign by her door', use: () => world.speak('“V. Sahay. No agents. No gifts.” The paint is thirty-one years old and has been gone over once a year, by hand.', 4200) }),
    );
  }

  private window(step: Step, serve: () => void): void {
    const { world } = this;
    const at = place({ x: WINDOWS[step].x, y: WINDOWS[step].y + 8 });
    this.spots.push(world.addSpot({ id: `permit:${step}`, at, radius: 17, prompt: () => `Counter ${step}${this.called(step) ? ' · your number' : ''}`, speaker: NAME[step], use: () => this.approach(step, serve) }));
  }

  private by(step: Step): NonNullable<Line['by']> {
    return { at: this.people[({ A: 'bobby', B: 'tuteja', C: 'sahay' } as const)[step]], name: NAME[step] };
  }

  private called(step: Step): boolean {
    const { state } = this.world;
    return papersOf(state).visit?.step === step && call(state) === 'called';
  }

  private approach(step: Step, serve: () => void): void {
    const { world } = this;
    const { state } = world;
    const { visit, stage } = papersOf(state);
    const say = (words: string): void => world.shout(words, this.by(step).at, NAME[step], 3600);
    if (!visit) return say(stage === 'granted' ? 'We have finished with you. Go home and be visible.' : 'No number. Without a number you are only a person.');
    if (visit.step !== step) return say(ELSEWHERE[visit.step]);
    if (this.called(step)) return serve();
    if (call(state) === 'lunch') return world.speak('Behind the sign somebody is opening a steel box, very quietly, with great feeling.');
    say(NOT_YET[step][state.minuteOfDay % 2 < 1 ? 0 : NOT_YET[step].length - 1]);
  }

  // --- A ---

  private photograph(): void {
    const { world } = this;
    const by = this.by('A');
    perform(world, [{ text: 'Bobby. Photographs. Between my thumb and the button there is no thinking. Head in the frame, chin as I say, and nobody smiles.', by }], () => {
      world.play('counter', { mode: 'photo' }, ({ extra }) => {
        const face = FACES[extra?.face ?? 0];
        world.apply(state => photographed(state, face));
        perform(world, [{ text: REMARKS[face][1], by }, { text: `Ten years. Next number: ${tokenOf(world.state, 'B')}, for Counter B. Take a book.`, by }], () => {});
      });
    });
  }

  // --- B ---

  private folder(): void {
    const { world } = this;
    if (papersOf(world.state).visit!.checked) return this.verdict(false);
    world.play('counter', { mode: 'file' }, ({ finished, extra = {} }) => {
      if (!finished) return world.shout('He goes. They all go. The folder stays the same.', this.by('B').at, NAME.B);
      const clumsy = (extra.wrong ?? 0) >= MOST_WRONG;
      world.apply(state => seeFolder(advanceMinutes(state, clumsy ? 23 : 8)));
      this.verdict(clumsy);
    });
  }

  /** The folder has been seen. Now it only depends on how long he looks at it. */
  private verdict(clumsy: boolean): void {
    const { world } = this;
    const gaps = complaintsOf(world.state);
    const by = this.by('B');
    const next = (words: string) => (): void => {
      world.apply(forward);
      world.audio.cue('stamp');
      perform(world, [{ text: words, by }, { text: `Take number ${tokenOf(world.state, 'C')}. Counter C, behind the wall. She has her own ideas in there.`, by }], () => {});
    };
    const home = (): void => this.sent([{ text: `It is not complete. ${gaps[0]}. I write it down for you, in my good handwriting.`, by }]);
    perform(world, [{ text: gaps.length ? 'Hm. Something is missing here. One feels it in the weight.' : clumsy ? 'It is all here, somewhere, like my youth.' : 'Hm. It is all here. In order. That happens so rarely that I do not know what to do with it.', by }], () => deal(world, {
      office: 'permit:b', at: by.at, complete: !gaps.length,
      proper: gaps.length ? { label: 'Ask what exactly is missing', minutes: 0 } : { label: 'Let him read every page', minutes: 40 },
      push: { label: 'Say nothing, politely', who: 'tuteja' },
      correct: gaps.length ? 'Let me show you what is missing. I have it on a list. I am proud of the list.' : 'Everything is in order. Good morning. I mean it.',
      paid: next(gaps.length ? 'Complete? It feels complete. Quick, before I read it.' : 'Stamp, stamp. You see? It can also take not long.'),
      properly: gaps.length ? home : next('All those pages, and nothing. I was sure that there would be something.'),
      refused: gaps.length ? home : next('In order. I said so at the beginning, I think.'),
    }));
  }

  private sent(lines: readonly Line[]): void {
    const { world } = this;
    perform(world, lines, () => {
      world.apply(sendHome);
      const { slip } = papersOf(world.state);
      world.audio.cue('stamp');
      world.hud({ type: 'card', card: { title: 'Come again', kicker: 'Exit slip, Permit House', icon: 'papers-token', tone: 'bad', button: 'Take the slip', lines: [...slip.map(gap => `Missing: ${gap}.`), 'The fee stays paid. A new appointment is in the Papers app, at six in the evening.'] } });
      this.out();
    });
  }

  // --- The corridor ---

  /** He appears on the way to Counter C, as if he had grown there. */
  meetHim(): boolean {
    const { world, people: { corridor } } = this;
    const { visit } = papersOf(world.state);
    if (visit?.step !== 'C' || visit.stopped || Math.hypot(world.player.x - corridor.x, world.player.y - corridor.y) > 62) return false;
    this.corridor();
    return true;
  }

  private corridor(): void {
    const { world, people: { corridor } } = this;
    const by = { at: corridor, name: 'A man with an empty file' };
    if (heardOut(world, 'permit:corridor', corridor)) return;
    if (papersOf(world.state).visit?.step !== 'C') return world.shout('I am busy. You see the file. It is very full, from the outside.', by.at, by.name, 3400);
    if (papersOf(world.state).visit!.stopped) return world.shout('Go, go. She is waiting. I have told her that you exist.', by.at, by.name, 3000);
    corridor.lookAt(world.player);
    world.apply(stopped);
    deal(world, {
      office: 'permit:corridor', at: corridor, complete: complete(world.state),
      proper: { label: 'Walk past him, slowly', minutes: 0 },
      push: { label: 'Which Madam? Let us both go and ask her', lines: [
        { text: 'Both? No. She... I have to be in another corridor.', by }, { text: 'His file fell open. There was a menu in it, from a place on Food Street.' },
      ] },
      correct: 'She is in there. The door is open. It was always open.',
      paid: () => world.shout('Smooth. You will see. You will hardly notice any difference.', corridor, by.name, 3600),
      properly: () => world.speak('He walked next to me for three steps and then ran out of corridor.', 3200),
    });
  }

  // --- C ---

  private lastWord(): void {
    const { world } = this;
    const { state } = world;
    const by = this.by('C');
    const gaps = complaintsOf(state);
    if (gaps.length) return this.sent([
      { text: 'Somebody has been in a hurry with this file. I am never in a hurry.', by },
      { text: `${gaps[0]}. Bring it. Nobody here will charge you for bringing it.`, by },
    ]);
    const bribed = officeOf(state, 'permit:corridor').last?.day === state.day;
    const opening: Line = bribed ? { text: 'I have no man in the corridor. I have a door. Next time spend it on lunch.', by }
      : marksOn(state) ? { text: 'There is pencil on the back of your file. I own an eraser. You have to not need it.', by }
        : spine(state) >= 3 ? { text: 'I have heard about you. You say nothing very well.', by } : { text: 'Sit. The chair is for people, not for files.', by };
    perform(world, [opening], () => world.menu({
      title: 'What have you brought me?',
      options: [
        { id: 'folder', label: 'My papers. All of them, in order', icon: 'papers-folder' },
        { id: 'gift', label: 'What do people usually bring?', icon: 'cash' },
        { id: 'time', label: 'Forty minutes of my life and a number', icon: 'papers-token' },
      ],
    }, id => perform(world, [{ text: ANSWERS[id], by }], () => this.stampPages()), { cancel: null, from: { at: by.at, speaker: by.name } }));
  }

  private stampPages(): void {
    const { world } = this;
    world.play('counter', { mode: 'stamps' }, ({ won }) => pass(world, granted, () => {
      const by = this.by('C');
      if (won) world.apply(state => applyEffects(state, { fun: 4 }));
      perform(world, [
        { text: won ? 'You kept time. My last clerk could not, and he had a certificate for it.' : 'Every page has one. Some have one and a half. It is legal.', by },
        { text: 'Thirty-one years. People ask me how I never took a rupee. Nobody asks how many thank-yous I took. I have them all.', by },
        { text: 'Now a policeman comes to see whether you live where you live. Be at home. Give him a chair.', by },
      ], () => {
        world.hud({ type: 'card', card: { title: 'Granted', kicker: 'Counter C, every page', icon: 'papers-stamp', tone: 'gold', button: 'Out into the sun', lines: ['File DL-26-4471 is complete.', `A constable comes to Lane No. 9, from day ${papersOf(world.state).due}, some time between ten and four. Nobody says when. He rings from the gate.`, 'Leave from work helps. So do a nameplate, a neighbour and tea.'] } });
        this.out();
      });
    }));
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}

const ANSWERS: Record<string, string> = {
  folder: 'In order. You have even ironed it. Then let us two make some noise.',
  gift: 'Themselves. Their mothers. Once a goat, but that was a misunderstanding. I meant papers.',
  time: 'Then I will not take any more of it than I need. Hold the stamp. No, by the wood.',
};
