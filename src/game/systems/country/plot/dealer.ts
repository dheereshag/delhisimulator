import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, didToday, everDid, farmOf } from '../../../life/farm.ts';
import { canRefund, lookBehind, payToken, plotAt, refundToken, TOKEN } from '../../../life/farm/plot.ts';
import type { SimState } from '../../../types.ts';
import type { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';

const looking = (state: SimState): boolean => plotAt(state, 'tenant') && !farmOf(state).plot.owned;

/** Bittu, and what the flowers are for. */
export class Dealer extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer({
      who: 'bittu', first: true, icon: 'farm', label: 'Ready farmhouse, no papers', says: 'Farmhouse. Ready. Fountain, lawn, a horse on request. Forty-five thousand, and no register, no accountant, no uncle. Today only. I say that every day.',
      when: state => looking(state) && !farmOf(state).plot.dealer && !didToday(state, 'bittu'), run: by => this.talk.ask(by, `A deposit of ${rupees(TOKEN.price)} and I stop showing it to the other gentleman. He is crying, but he will manage.`, [
        { id: 'cash', label: `Pay the deposit · ${rupees(TOKEN.price)}`, disabled: this.world.state.balanceInr < TOKEN.price },
        { id: 'petition', label: 'Ask why the flowers stand exactly there' },
      ], id => {
        this.world.apply(state => did(state, 'bittu'));
        if (id === 'petition') return this.behind(by);
        this.world.apply(payToken);
        this.talk.say(by, 'Welcome to the family. The keys come when the matter is resolved. What matter? What an interesting question.');
      }),
    });
    spot(this.land, 'flowers', { x: 1002, y: 268 }, 20, () => looking(this.world.state) || farmOf(this.world.state).plot.dealer ? 'Look behind the flowers' : null, () => {
      this.world.hud({ type: 'card', card: { kicker: 'Notice', title: 'Not for sale', icon: 'petition', button: 'Put the flowers back', lines: ['This farmhouse stands on the bed of a river, on a road that was never built, and on somebody else’s land.', 'It will be removed. This notice has been moved six times. Each time it was found behind flowers.'] } });
      if (!farmOf(this.world.state).plot.dealer) this.world.apply(state => applyEffects(lookBehind(state), { fun: 8, xp: { smarts: 8 } }));
    });
    this.talk.offer({
      who: 'bimla', first: true, icon: 'petition', label: state => canRefund(state) ? `Collect your ${rupees(TOKEN.price)}` : 'Complain about Bittu', says: state => canRefund(state) ? 'Something came for you. In an envelope, by a boy, at a run.' : 'You have the face of somebody who has paid for a horse on request.',
      when: state => canRefund(state) || (farmOf(state).plot.dealer === 'paid' && !everDid(state, 'letter')), run: by => {
        if (canRefund(this.world.state)) {
          this.world.apply(refundToken);
          this.world.float(`+${rupees(TOKEN.price)}`, 'good');
          return this.talk.say(by, 'All of it. He even counted it correctly. Harpal taught him that.');
        }
        this.world.apply(state => did(state, 'letter'));
        this.talk.say(by, 'A deposit. For that one. Good, I have the letter ready, I only change the names. Three days.');
      },
    });
  }

  private behind(by: Figure): void {
    this.world.apply(state => applyEffects(lookBehind(state), { fun: 8, xp: { smarts: 8 } }));
    this.talk.say(by, 'Which flowers? Those? They like it there. It is a very good corner for a notice. For flowers. I said flowers.');
  }
}
