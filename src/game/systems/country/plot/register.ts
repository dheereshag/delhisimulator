import { applyEffects } from '../../../life/effects.ts';
import { did, everDid, farmOf } from '../../../life/farm.ts';
import { askForCopy, atPlot, bringWitness, COPY_FEE, copyReady, OFFICE, payAccountant, RATE_BASE, useCopy } from '../../../life/farm/plot.ts';
import { askingPrice, canPay } from '../../../life/rate.ts';
import type { MenuOption } from '../../../types.ts';
import type { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';
import { playing } from '../work/scene.ts';

/** Jagdish, who is never in, and his page, on which a dead man owns the field. */
export class Register extends Matter {
  constructor(land: Land) {
    super(land);
    spot(this.land, 'coat', { x: 614, y: 664 }, 26, () => atPlot('accountant')(this.world.state) ? 'Ask for the village accountant' : 'Look in at the land records', () => {
      this.world.speak(atPlot('accountant')(this.world.state)
        ? 'The coat is on the chair. The tea is cold. A boy says: canal on Tuesdays, well on Thursdays, under the big tree on Fridays.'
        : 'A chair, a coat, a cold tea. According to the coat he has only just stepped out. According to the dust, in March.', 5200);
    });
    this.talk.offer(
      { who: 'jagdish', first: true, icon: 'petition', label: 'Correct the register', when: atPlot('accountant'), says: 'You found me. Nobody ever finds me. I do not know what comes next, I have never got this far.', run: by => this.correct(by) },
      { who: 'bimla', icon: 'petition', label: `Order a certified copy of the register · ₹${COPY_FEE} · ready tomorrow`, run: by => this.orderCopy(by),
        when: state => atPlot('accountant')(state) && !farmOf(state).plot.copyOn },
      { who: 'bimla', first: true, icon: 'petition', label: 'Collect the certified copy', says: 'It is lying here. The printer did it at half past two in the night. I did not ask.', run: by => this.collect(by),
        when: state => atPlot('accountant')(state) && copyReady(state) && !everDid(state, 'copy-taken') },
      { who: 'dharampal', label: 'Come with me to the accountant', when: state => atPlot('accountant')(state) && !everDid(state, 'witness'), run: by => {
        this.world.apply(state => did(state, 'witness'));
        this.talk.say(by, 'To Jagdish? I know that boy. I know his mother. Yes. I will bring my stick and sit down next to him. I will not say anything. That is the worst part.');
      } },
    );
  }

  private orderCopy(by: Figure): void {
    if (this.world.state.balanceInr < COPY_FEE) return this.talk.say(by, 'Thirty rupees. The printer does not run on goodwill. I have tried.');
    this.world.apply(askForCopy);
    this.talk.say(by, 'Tomorrow. The printer needs a night to make up its mind.');
  }

  private collect(by: Figure): void {
    this.world.apply(state => did(state, 'copy-taken'));
    this.talk.say(by, 'With a stamp, a seal and a hologram that nobody can explain. He cannot say now that the page is lost.');
  }

  private correct(by: Figure): void {
    const { state } = this.world;
    const price = askingPrice(state, OFFICE, RATE_BASE);
    const options: MenuOption[] = [];
    if (price) options.push({ id: 'bribe', label: `Something for his bicycle · ₹${price} · done now`, disabled: !canPay(state, OFFICE, RATE_BASE) });
    options.push(
      { id: 'petition', label: everDid(state, 'copy-taken') ? 'Hand him the certified copy' : `The certified copy · Bimla prints one for ₹${COPY_FEE}`, disabled: !everDid(state, 'copy-taken') },
      { id: 'push', label: everDid(state, 'witness') ? 'Call Dharampal over' : 'A witness · ask Dharampal to come along', disabled: !everDid(state, 'witness') },
    );
    this.talk.ask(by, 'Mahipal is dead? Nine years? Nobody told the register. To tell it I need a form, a witness, and a bicycle that is less tired than mine.', options, id => {
      if (id === 'push') return this.sitDown(by);
      this.world.apply(id === 'bribe' ? payAccountant : useCopy);
      this.corrected();
      this.talk.say(by, id === 'bribe' ? 'There. Dharampal, son of Hukam. How quickly it goes, when nobody is thirsty.' : 'A certified copy. Of my own page. With my own mistake on it, enlarged. Give me the pen.');
    });
  }

  private sitDown(by: Figure): void {
    const old = this.folk.borrow('dharampal');
    const { x, y } = by.here;
    old.put({ x: x + 70, y: y + 6 }).stand(null).go({ x: x + 20, y: y + 2 }, 34, () => old.stand(12), true);
    this.works.start(playing(this.world, {
      title: 'An old man sits down',
      beats: [
        [2.6, () => {}],
        [1.4, () => this.talk.say(by, 'Uncle. I was about to. This very week. I only.')],
        [3.4, () => this.world.shout('…', old.image, 'Dharampal', 2200)],
        [2.4, () => this.talk.say(by, 'It is written. Look. Dharampal, son of Hukam. Would you like the page stamped? I will stamp the page.')],
        [4, () => this.world.shout('Your mother sends her regards. She says she has not seen you either.', old.image, 'Dharampal', 3600)],
        [3.4, () => {}],
      ],
      end: () => {
        this.folk.giveBack('dharampal');
        this.world.apply(state => applyEffects(bringWitness(state), { fun: 10, xp: { charm: 10 } }));
        this.corrected();
      },
    }));
  }

  private corrected(): void {
    this.world.audio.cue('stamp', { volume: 0.3 });
    this.world.toast('The register knows who is alive', { text: 'One thing is left: six strips on paper, five and a half on the ground. Look at the stone by the onions.', tone: 'good' });
  }
}
