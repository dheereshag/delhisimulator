import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, didToday, farmOf, mine } from '../../../life/farm.ts';
import { atPlot, auctioned, buyBack, buyBackPrice, buyPlot, buyPlotOnLoan, offer, PLOT_PRICE, plotQuotes, readyForOffer, takePapers } from '../../../life/farm/plot.ts';
import type { MenuOption, SimState } from '../../../types.ts';
import type { Figure } from '../figure.ts';
import { Matter, type Land } from '../land.ts';
import { loanOptions } from '../loanMenu.ts';
import { playing } from '../work/scene.ts';

const growing = (state: SimState): boolean => farmOf(state).strips.some(({ crop }) => crop !== null);

/** Dharampal, who has a field and tired knees. */
export class Purchase extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(
      { who: 'dharampal', first: true, icon: 'farm', label: 'What is on your mind?', when: readyForOffer,
        says: state => growing(state) ? 'Something is coming up over there. In straight lines, nearly. I have been thinking.' : 'You have cut it, and swept up after yourself. My son never swept. I have been thinking.', run: by => {
          this.world.apply(state => applyEffects(offer(state), { fun: 5 }));
          this.talk.ask(by, `My knees are finished with that field, and my son is finished with it in Toronto. ${rupees(PLOT_PRICE)}. Not to a man with a pump and a brochure. To you.`, [{ id: 'farm', label: 'Can I see the papers?' }], () => this.papers(by), 'Let me think');
        } },
      { who: 'dharampal', first: true, icon: 'petition', label: 'Ask for the papers', when: atPlot('offered'), says: 'You were thinking. I could hear it from here.', run: by => this.papers(by) },
      { who: 'dharampal', first: true, icon: 'cash', label: `Buy plot 214/2 · ${rupees(PLOT_PRICE)}`, when: atPlot('register'), says: 'The register says Dharampal now. In ink. I had it read to me twice. So. Shall we?', run: by => this.pay(by) },
      { who: 'dharampal', first: true, icon: 'farm', label: 'Who has the farm now?', when: state => auctioned(state) && !didToday(state, 'asked-back'), says: 'The bank came with a man and a hammer. I sat on the wall and looked at him until he stumbled over “gavel”.', run: by => this.back(by) },
    );
  }

  private papers(by: Figure): void {
    this.world.apply(takePapers);
    this.talk.say(by, 'Three papers. My father’s deed, the register, the map. They have never been in the same room. Read them together. I never dared to.');
    this.world.toast('Three papers about one field', { text: 'Open the Farm app and mark the two lines that do not agree.', tone: 'good' });
  }

  private pay(by: Figure): void {
    const { state } = this.world;
    const options: MenuOption[] = [{ id: 'cash', label: `Pay all of it · ${rupees(PLOT_PRICE)}`, disabled: state.balanceInr < PLOT_PRICE }, ...loanOptions(plotQuotes(state))];
    this.talk.ask(by, 'My father paid three hundred for it, and complained about that until he died.', options, id => {
      this.world.apply(next => id === 'cash' ? buyPlot(next) : buyPlotOnLoan(next, Number(id)));
      if (mine(this.world.state)) this.handOver(by);
    });
  }

  /** What the bank sold can be bought again, by the only person who wants to live there. */
  private back(by: Figure): void {
    const price = buyBackPrice(this.world.state);
    this.talk.ask(by, 'A gentleman with a brochure bought it. He came once, by car, over the holes. He would like very much not to own it any more.', [
      { id: 'cash', label: `Buy it back · ${rupees(price)}`, disabled: this.world.state.balanceInr < price },
    ], () => {
      this.world.apply(state => did(applyEffects(buyBack(state), { fun: 16, mood: 'happy' }), 'asked-back'));
      this.talk.say(by, 'Good. I have watered nothing and touched nothing. All right, I have watered it. Go home.');
      this.world.toast('The farm is yours again', { text: 'Everything stands where you left it.', tone: 'gold' });
    });
  }

  private handOver(by: Figure): void {
    this.works.start(playing(this.world, {
      title: 'Plot 214/2',
      beats: [
        [0.5, () => this.talk.say(by, 'There is no key. It is a field. I looked for something to give you, and there is no key.')],
        [5, () => this.talk.say(by, 'Here. My father’s plumb line. For the house. A wall should know which way is down.')],
        [4.6, () => this.talk.say(by, 'Plough on Thursday. It rained on Tuesday. I am not your landlord any more. That was advice.')],
        [4.6, () => {}],
      ],
      end: () => {
        this.world.apply(state => applyEffects(did(state, 'plumb'), { fun: 24, mood: 'happy', xp: { charm: 20 } }));
        this.world.audio.cue('level-up', { volume: 0.25 });
        this.world.toast('Plot 214/2 is yours', { text: 'Meena and Suresh at the brick kiln build houses. A fence comes first.', tone: 'gold' });
      },
    }));
  }
}
