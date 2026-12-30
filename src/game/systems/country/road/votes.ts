import { applyEffects } from '../../../life/effects.ts';
import { did, didToday } from '../../../life/farm.ts';
import { atRoad, caseOf, COUNCIL, enough, handIn, sign, VOTES, type Councillor } from '../../../life/farm/road.ts';
import type { SimState } from '../../../types.ts';
import type { Figure } from '../figure.ts';
import { Matter, type Land } from '../land.ts';
import { ASKS, BEFORE_BIMLA } from '../script/road.ts';

const signed = (state: SimState, who: Councillor): boolean => caseOf(state).signed.includes(who);
const mayAsk = (who: Councillor) => (state: SimState): boolean =>
  atRoad('petition')(state) && !signed(state, who) && !didToday(state, 'asked-' + who) && (who !== 'bimla' || (caseOf(state).signed.length >= BEFORE_BIMLA && !enough(state)));
const RUMOUR = 'A minister is expected. He does not know about the road. He will.';

/** Seven people who could sign, and the five who have to. */
export class Votes extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(...COUNCIL.map(who => ({ who, icon: 'petition' as const, first: true, label: 'The petition', says: ASKS[who].greets, when: mayAsk(who), run: (by: Figure) => this.ask(who, by) })));
    this.talk.offer(
      { who: 'bimla', first: true, icon: 'petition', label: 'Hand in the petition', says: 'Five names. In four years I have never had five people agree on lunch.', when: state => atRoad('petition')(state) && enough(state), run: by => {
        this.send();
        this.talk.say(by, RUMOUR);
      } },
    );
  }

  private send(): void {
    this.world.apply(state => applyEffects(handIn(state), { fun: 8, xp: { charm: 15 } }));
    this.world.audio.cue('stamp', { volume: 0.3 });
    this.world.toast('The petition is in', { text: 'Something will happen in three days. It may not be a road.', tone: 'good' });
  }

  private ask(who: Councillor, by: Figure): void {
    const { says, answers } = ASKS[who];
    this.talk.ask(by, says, answers.map(({ label }, i) => ({ id: String(i), label })), id => {
      const { right, says: reply } = answers[Number(id)];
      this.world.apply(state => did(right ? sign(state, who) : state, 'asked-' + who));
      this.talk.say(by, reply);
      if (!right) return;
      this.world.audio.cue('stamp', { volume: 0.2 });
      this.world.float(`${caseOf(this.world.state).signed.length} of ${VOTES} signatures`, 'good');
      if (!enough(this.world.state)) return;
      // Her own name is the last one, and she is on her way to the car with it.
      if (who === 'bimla') return this.send();
      this.world.toast('Five names on one page', { text: 'Take it to Bimla at the council.', tone: 'good' });
    });
  }
}
