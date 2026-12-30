import { HOLES } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, didToday } from '../../../life/farm.ts';
import { atRoad, caseOf, findBoard, openRegister, photograph, PHOTOS, roadPast, roadStep } from '../../../life/farm/road.ts';
import type { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';
import { BOARD, CAPTIONS } from '../script/road.ts';

/** Munni’s register: eight holes with names, and the board behind the fuel cakes that says how often they were paid for. */
export class Count extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(
      { who: 'munni', first: true, icon: 'camera', label: 'Help to count the holes', says: 'I need a grown-up with a camera. You look like the first half of that.', when: atRoad('unasked'), run: by => this.begin(by) },
      { who: 'munni', first: true, label: 'Look at the photographs', says: 'All eight. The Exam looks smaller than it feels.', when: state => atRoad('board')(state) && !didToday(state, 'told-board'), run: by => {
        this.world.apply(state => did(state, 'told-board'));
        this.talk.say(by, 'There used to be a sign with numbers on it, next to the bus shelter. Then somebody stacked fuel cakes in front of it. Every week. Even in summer.');
      } },
    );
    for (const hole of HOLES) {
      spot(this.land, 'hole-' + hole.id, hole, 24, () => atRoad('holes')(this.world.state) && !caseOf(this.world.state).photos.includes(hole.id) ? `Photograph ${hole.name}` : null, () => this.snap(hole.id), { riding: true });
    }
    spot(land, 'board', { x: 1270, y: 626 }, 24, () => this.boardPrompt(), () => this.board());
  }

  private begin(by: Figure): void {
    this.talk.ask(by, 'Eight of them are so big that they have names. If you photograph them I can put you in the register. In pencil first.', [{ id: 'camera', label: 'I have a camera and an afternoon' }], () => {
      this.world.apply(openRegister);
      this.talk.say(by, 'Start with the Doorbell, on the lane. You have met.');
      this.world.toast('The register of holes', { text: 'Photograph all eight. The Farm app has Munni’s list.', tone: 'good' });
    });
  }

  private snap(id: string): void {
    this.hands.start({
      work: { verb: 'catch', times: 2 },
      done: () => {
        this.world.scene.cameras.main.flash(140, 255, 250, 235);
        this.world.audio.cue('tick', { volume: 0.3, rate: 1.6 });
        this.world.apply(state => applyEffects(photograph(state, id), { fun: 3 }));
        this.world.speak(CAPTIONS[id], 3600);
        this.world.float(`${Math.min(PHOTOS, caseOf(this.world.state).photos.length)} of ${PHOTOS}`, 'good');
        if (roadStep(this.world.state) === 'board') this.world.toast('All eight are in the register', { text: 'Munni should see these. She is on the road after school.', tone: 'good' });
      },
    });
  }


  private boardPrompt(): string | null {
    if (atRoad('board')(this.world.state)) return 'Move the fuel cakes';
    return roadPast(this.world.state, 'book') ? 'Read the board' : null;
  }

  private board(): void {
    if (roadPast(this.world.state, 'book')) return this.read();
    this.hands.start({
      work: { verb: 'turns', count: 12 },
      done: () => {
        this.world.apply(findBoard);
        this.read('Three times');
      },
    });
  }

  private read(button?: string): void {
    this.world.hud({ type: 'card', card: { ...BOARD, lines: [...BOARD.lines], icon: 'petition', button } });
  }
}
