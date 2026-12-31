import { applyEffects } from '../../../life/effects.ts';
import { atRoad, daysToWait, measure, openingDue } from '../../../life/farm/road.ts';
import type { Figure } from '../figure.ts';
import { Matter, type Land } from '../land.ts';
import { openingDay, visit } from '../roadScenes.ts';
import { leading } from '../work/herd.ts';
import { rolling } from '../work/roll.ts';

/** From one night’s worth of tar to a road that is there in the morning as well. */
export class Building extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(
      { who: 'munni', first: true, icon: 'buffalo', label: 'Walk the buffaloes home', says: 'They did it last night. With lamps. From the council to the lane, as far as a minister can see. It is as thick as a biscuit. I have drawn a ring round every hole.', when: atRoad('tar'), run: by => this.herd(by) },
      { who: 'rathi', first: true, label: 'Hold the other end of the tape', says: 'The ministry has asked for a measurement. A real one. They sent a tape. It is still in the plastic.', when: state => atRoad('tape')(state) && !daysToWait(state, 'tape'), run: by => this.tape(by) },
      { who: 'suresh', first: true, icon: 'tractor', label: 'Drive the roller', says: 'Stones, gravel, tar, everything is down. The man for the roller has a wedding. His own. Do you know anybody with a steady hand and nothing on?', when: atRoad('roller'), run: () => this.driveRoller() },
      { who: 'bimla', first: true, icon: 'farm', label: 'Open the road', says: 'It has set. I have walked on it, in heels, on purpose. Everybody is here. They only need somebody to stand next to the ribbon and look surprised.', when: openingDue, run: () => openingDay(land) },
    );
  }

  private herd(by: Figure): void {
    this.talk.ask(by, 'If something heavy walks home that way, slowly, it is only animals. Nobody can be cross with animals. The minister comes when they are through.', [{ id: 'buffalo', label: 'Take the rope' }], () => {
      this.works.start(leading(this.land, bare => visit(this.land, bare)));
    });
  }

  private tape(by: Figure): void {
    this.hands.start({
      work: { verb: 'balance', seconds: 5 },
      done: () => this.talk.ask(by, 'Read it out. Loudly, they are on the phone.', [
        { id: 'a', label: 'Four metres, as in the book' }, { id: 'b', label: 'Three metres and a bit of hope' }, { id: 'c', label: 'Three metres. Exactly three' },
      ], id => {
        if (id === 'a') return this.talk.say(by, 'You are holding the tape. I am holding the tape. The tape is looking at both of us. Try again.');
        this.world.apply(state => applyEffects(measure(state), { fun: 6, xp: { smarts: 10 } }));
        this.talk.say(by, 'Three. Three metres, three times, for the price of twelve. Do you hear that silence on the line? That is a file being opened. The good kind.');
        this.world.toast('Good Roads has to build it', { text: 'Properly, at its own cost. Real gravel arrives tomorrow. Give it four days.', tone: 'good' });
      }),
    });
  }

  private driveRoller(): void {
    this.works.start(rolling(this.land, straight => {
      this.world.apply(state => applyEffects(state, { fun: 14, energy: -6, xp: { riding: 20 } }));
      this.land.stage.refresh();
      this.world.speak(straight > 0.8 ? 'Flat. I made something flat. Mum is going to frame it.' : 'It has a little life in it. But nothing that will need a name.', 4200);
      this.world.toast('It has to cool for a day', { text: 'Bimla opens it tomorrow.', tone: 'good' });
    }));
  }
}
