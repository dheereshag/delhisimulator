import { applyEffects } from '../../../life/effects.ts';
import { atRoad, BOOK_RATE, bookAnswered, caseOf, collectBook, payForBook, REQUEST, requestBook, ROAD_OFFICE, shameBook } from '../../../life/farm/road.ts';
import { askingPrice, canPay } from '../../../life/rate.ts';
import type { MenuOption } from '../../../types.ts';
import type { Figure } from '../figure.ts';
import { Matter, type Land } from '../land.ts';
import { playing } from '../work/scene.ts';

/** The measurement book, and three ways to make Engineer Rathi open it. */
export class Book extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(
      { who: 'rathi', first: true, icon: 'petition', label: 'The measurement book', says: 'Which road? Ah. That road. Which time?', when: atRoad('book'), run: by => this.askForBook(by) },
    );
  }

  private askForBook(by: Figure): void {
    const { state } = this.world;
    if (bookAnswered(state)) return this.answered(by);
    const price = askingPrice(state, ROAD_OFFICE, BOOK_RATE);
    const options: MenuOption[] = [];
    if (price) options.push({ id: 'bribe', label: `Pay for his tea · ₹${price} · now`, disabled: !canPay(state, ROAD_OFFICE, BOOK_RATE) });
    if (caseOf(state).answerOn) options.push({ id: 'wait', label: `Your request is with the clerk · ${caseOf(state).answerOn - state.day <= 1 ? 'tomorrow' : `${caseOf(state).answerOn - state.day} days`}`, disabled: true });
    else options.push({ id: 'petition', label: `File an information request · ₹${REQUEST.price} · ${REQUEST.days} days`, disabled: state.balanceInr < REQUEST.price });
    options.push({ id: 'push', label: 'Bring Munni and her register · after school', disabled: state.minuteOfDay < 14 * 60 || state.minuteOfDay > 19 * 60 });
    this.talk.ask(by, 'The measurement book. Yes. It exists. It is only that opening it makes me so thirsty.', options, id => {
      if (id === 'bribe') return this.paid(by);
      if (id === 'push') return this.witness(by);
      this.world.apply(requestBook);
      this.talk.say(by, 'In writing. With a stamp. You are aware that I now have to answer this?');
    });
  }

  private paid(by: Figure): void {
    this.world.apply(payForBook);
    this.talk.say(by, 'Page forty. Three roads, all four metres wide, all finished. I only write down what they tell me. The tea was very good.');
    this.told();
  }

  private answered(by: Figure): void {
    this.world.apply(collectBook);
    this.talk.say(by, 'Here. Certified. All three of them. Do you know, you are the first person who has asked on paper? I looked it up before I stamped it. I did not enjoy that.');
    this.told();
  }

  private witness(by: Figure): void {
    const munni = this.folk.borrow('munni');
    const { x, y } = by.here;
    munni.put({ x: x - 18, y: y + 14 }).stand(null, 'right');
    this.works.start(playing(this.world, {
      title: 'The measurement book',
      beats: [
        [0.5, () => this.world.shout('Number three, the Minister. One metre forty wide. Deeper than science.', munni.image, 'Munni', 3600)],
        [3.6, () => this.world.shout('It is only a child.', by.image, 'Engineer Rathi', 1800)],
        [1.8, () => this.world.shout('Number four, Duck House. With ducks. I have the dates.', munni.image, 'Munni', 3200)],
        [3.2, () => this.world.shout('Page forty. Take it. Please. Before she reaches number eight.', by.image, 'Engineer Rathi', 3400)],
        [3, () => {}],
      ],
      end: () => {
        this.folk.giveBack('munni');
        this.world.apply(state => applyEffects(shameBook(state), { fun: 8 }));
        this.told();
      },
    }));
  }

  private told(): void { return this.world.toast('It was built three times on paper', { text: 'Five signatures out of seven, and the council has to send it. Ask round both villages.', tone: 'good' }); }
}
