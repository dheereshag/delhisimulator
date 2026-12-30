import type Phaser from 'phaser';
import { AT, YARD } from '../../art/passport/plan.ts';
import { papersOf } from '../../life/papers.ts';
import { summoned } from '../../life/papers/complaints.ts';
import { asleep, canShowLetter, released, showLetter, SLEEPS } from '../../life/papers/police.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { pass, perform } from '../office/script.ts';
import type { Spot, World } from '../world.ts';
import { deal, heardOut } from './hint.ts';
import { Body, keeper } from './people.ts';

const YADUNATH = { at: { x: AT.cell.x, y: AT.cell.y - 16 }, name: 'Mr. Yadunath' };
const HOURS = [570, 1080] as const;

/** A hut with a tin roof in which files wait to be the one on top. */
export class Cell {
  private readonly spot: Spot;
  private readonly man: Phaser.GameObjects.Image;
  private dahiya: Body | null = null;

  constructor(private readonly world: World) {
    this.spot = world.addSpot({ id: 'permit:cell', at: AT.cell, radius: 17, prompt: 'The verification cell', speaker: YADUNATH.name, use: () => this.ask() });
    this.man = keeper(world, 'yadunath', { x: YARD.cell.x + 2, y: YARD.cell.y - 18 }, 11, YARD.cell.y + 0.2);
    this.time();
  }

  private get isOpen(): boolean {
    const { day, minuteOfDay } = this.world.state;
    return !isSunday(day) && minuteOfDay >= HOURS[0] && minuteOfDay < HOURS[1];
  }

  /** The constable waits beside the hut, for somebody he once asked for petrol. */
  time(): void {
    this.man.setVisible(this.isOpen);
    const waits = summoned(this.world.state, 'police:visit');
    if (waits && !this.dahiya) this.dahiya = new Body(this.world, 'dahiya', { x: AT.cell.x + 32, y: AT.cell.y - 4 }).face('left');
    if (!waits) this.leave();
  }

  private leave(): void {
    this.dahiya?.destroy();
    this.dahiya = null;
  }

  private ask(): void {
    const { world } = this;
    const { state } = world;
    const { stage, due } = papersOf(state);
    if (heardOut(world, 'police:records', YADUNATH.at) || heardOut(world, 'police:visit', this.dahiya ?? YADUNATH.at)) return;
    if (!this.isOpen) return world.speak('Locked, with a bicycle lock. Inside, the files are doing whatever they do.');
    if (canShowLetter(state)) return this.letter();
    if (asleep(state)) return this.wake();
    if (stage === 'reported') return world.speak('"It arrived today. A file that arrives has to lie down first. Come tomorrow."', 3600);
    if (stage === 'printing' || stage === 'posted') return world.speak('"Yours has gone to the printing machine. I miss it. It had good corners."', 3600);
    if (stage === 'issued') return world.speak('"You have it? The booklet? May I hold it. ... So that is what they are for."', 3800);
    world.speak(stage === 'granted' ? `"The constable has to find you first. ${due > state.day ? `He looks on day ${due}.` : 'He looks today.'} Be at home. Be findable."` : '"No file, no conversation. It is not me. It is the furniture."', 4000);
  }

  private letter(): void {
    const { world } = this;
    world.menu({ title: 'Not found at home. The constable has drawn a small empty gate. Have you got anything that says otherwise?', options: [{ id: 'show', label: 'Show Sushma aunty’s letter · 40 min', icon: 'papers-letter' }] }, () => {
      pass(world, showLetter, () => perform(world, [
        { text: '“He is quiet, mostly. He pays, mostly. He exists, always.” Signed, stamped, and she has added a telephone number and a warning.', by: YADUNATH },
        { text: 'I believe this woman. I would not dare not to.', by: YADUNATH },
      ], () => world.toast('The police report is written', { text: 'The file sleeps in this hut now. From tomorrow somebody could wake it.', tone: 'good', icon: 'papers-letter' })));
    }, { from: { at: YADUNATH.at, speaker: YADUNATH.name } });
  }

  private wake(): void {
    const { world } = this;
    const left = papersOf(world.state).due + SLEEPS - world.state.day;
    deal(world, {
      office: 'police:records', at: YADUNATH.at, complete: true,
      proper: { label: 'Offer to pull it out yourself', minutes: 0 },
      push: { label: 'Look at the pile, then at him', who: 'yadunath' },
      correct: 'Under A. On the shelf. One moment. I like this part.',
      paid: () => this.out(5, 'It floated. Isn’t nature wonderful.'),
      properly: () => this.pull(left),
      correctly: () => this.out(5, 'There. It is dry, it is whole, and nobody has sat on it. I am almost proud.'),
      refused: () => this.out(12, 'Fine. I pull. If I am not seen again, the hut goes to my nephew.'),
    });
  }

  private pull(left: number): void {
    const { world } = this;
    world.play('counter', { mode: 'heap' }, ({ won, extra }) => {
      const falls = extra?.falls ?? 0;
      if (won) return this.out(15 + falls * 10, falls ? 'It is out. So are some of the others. They look happy.' : 'It did not fall. Nobody has ever done it without it falling. Do you want a job?');
      if (falls) world.apply(state => advanceMinutes(state, falls * 10));
      world.speak(`"Then we let it rest. In ${Math.max(1, left)} ${left === 1 ? 'day' : 'days'} it comes to the top by itself. Files are like that. So are some people."`, 4600);
    });
  }

  private out(minutes: number, words: string): void {
    const { world } = this;
    pass(world, state => released(advanceMinutes(state, minutes)), () => {
      world.audio.cue('stamp');
      perform(world, [{ text: words, by: YADUNATH }], () => world.toast('Your file moves', { text: 'Sealed, signed, and off to the printing machine. Two days, then the postman, between eleven and one.', tone: 'gold', icon: 'papers-folder' }));
    });
  }

  destroy(): void {
    this.leave();
    this.world.removeSpot(this.spot);
  }
}
