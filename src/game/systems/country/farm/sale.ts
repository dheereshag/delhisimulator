import { ACRES } from '../../../art/country/acres.ts';
import { place } from '../../../art/country/plan.ts';
import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { acreAsset, holds } from '../../../life/farm.ts';
import { buyField, buyFieldOnLoan, DEED_RATE, deedStep, FIELD_IDS, fieldQuotes, FOR_SALE, forSale, payClerk, QUEUE, queueUp, seePapers, sitWithClerk, type DeedStep, type FieldId } from '../../../life/farm/acres.ts';
import { COPY_FEE, OFFICE } from '../../../life/farm/plot.ts';
import { SOILS } from '../../../life/farm/soil.ts';
import { holding } from '../../../life/loans.ts';
import { askingPrice, canPay } from '../../../life/rate.ts';
import { takeTime } from '../../../simulation.ts';
import type { MenuOption, SimState } from '../../../types.ts';
import type { Who } from '../cast.ts';
import type { Figure } from '../figure.ts';
import { Matter, spot, type Land } from '../land.ts';
import { loanOptions } from '../loanMenu.ts';

interface Seller { who: Who; where: string; offers: string; papers: string; ready: string; done: string }

const SELLERS: Record<FieldId, Seller> = {
  ribbon: {
    who: 'phoolwati', where: 'Phoolwati, by the well in Sweetwell', offers: 'The strip along the river. My husband ploughed it, and the river ploughed it back. I am eighty-one. I would like to sell it to somebody who can swim.',
    papers: 'Three papers. I cannot read them, but I know which one is lying. See whether you find it too.', ready: 'So it is written down. Then let us do it before the rains, or there will be less of it.', done: 'Good. Talk to it in the monsoon. It gets nervous.',
  },
  long: {
    who: 'harpal', where: 'Master Harpal, at the school', offers: 'The Long Field. Sand from one end to the other. I taught there one summer when the roof was off. Nobody learned anything, but everybody was dry.',
    papers: 'Read all three. One of them contains a mistake. I will not say which. That is how I taught for forty years.', ready: 'Full marks. Now the arithmetic, which is the part you pay for.', done: 'It is yours. There is homework every day, and it is always water.',
  },
  corner: {
    who: 'balli', where: 'Balli, at the diner on the highway', offers: 'The Corner. Black as coffee, that soil. My brother and I both wanted it, so I got a truck and he got a career. It deserves somebody who comes home in the evening.',
    papers: 'Here. The papers have been to Jaipur and back with me more often than any passenger.', ready: 'The clerk has written it? With a pen? Then I had better sell it to you before he changes his mind.', done: 'I will hoot when I drive past. Not at you. At the field.',
  },
};

/** Three pieces of land with a board on them, three people who are tired of them, and one register. */
export class Sale extends Matter {
  private readonly boards = new Map<FieldId, Phaser.GameObjects.Image>();

  constructor(land: Land) {
    super(land);
    for (const id of FIELD_IDS) this.offer(id);
  }

  private at = (id: FieldId, step: DeedStep) => (state: SimState): boolean => forSale(state, id) && deedStep(state, id) === step;

  private offer(id: FieldId): void {
    const { name, price } = FOR_SALE[id];
    const seller = SELLERS[id];
    this.boards.set(id, this.board(id));
    spot(this.land, 'board-' + id, { x: ACRES[id].board.x, y: ACRES[id].board.y + 6 }, 24, () => this.world.state.riding ? null : `Read the board: ${name}`, () => this.read(id));
    this.talk.offer(
      { who: seller.who, icon: 'farm', label: `${name} · ${rupees(price)}`, when: this.at(id, 'untold'), run: by => this.introduce(by, id) },
      { who: seller.who, first: true, icon: 'cash', label: `Buy ${name} · ${rupees(price)}`, says: seller.ready, when: this.at(id, 'pay'), run: by => this.pay(by, id) },
      { who: 'jagdish', first: true, icon: 'petition', label: `Write ${name} into the register`, says: 'You again. You are the only person who has ever found me twice.', when: this.at(id, 'office'), run: by => this.register(by, id) },
      { who: 'bimla', icon: 'petition', label: `Hand in the form for ${name} · ₹${COPY_FEE} · ${QUEUE} days`, when: this.at(id, 'office'), run: by => this.queue(by, id) },
    );
  }

  private board(id: FieldId): Phaser.GameObjects.Image {
    return this.land.stage.piece((holds(this.world.state, id) ? 'board-' : 'sale-') + id, ACRES[id].board);
  }

  /** After a purchase, or after the bank has been. */
  refresh(): void {
    for (const [id, image] of this.boards) image.setFrame(`${holds(this.world.state, id) ? 'board' : 'sale'}-${id}:0`);
  }

  private read(id: FieldId): void {
    const { state } = this.world;
    const { name, about, price } = FOR_SALE[id];
    const soil = SOILS[id];
    if (holds(state, id)) return this.world.speak(`${name}. It says so on a board, so it must be mine. ${soil.name}: ${soil.about.toLowerCase()}.`, 4200);
    if (holding(state, acreAsset(id)) === 'seized') return this.world.speak('The bank has put its own board in front of mine. The Bank app says what moves it.', 3800);
    this.world.speak(`${about}. ${rupees(price)}. ${forSale(state, id) ? `Ask ${SELLERS[id].where}.` : 'They want somebody who has rented a strip or two first.'}`, 5200);
  }

  private introduce(by: Figure, id: FieldId): void {
    const { price, about } = FOR_SALE[id];
    this.talk.ask(by, SELLERS[id].offers, [{ id: 'petition', icon: 'petition', label: `See the papers · ${about.split('. ')[0]}` }], () => {
      this.world.apply(state => seePapers(state, id));
      this.talk.say(by, SELLERS[id].papers);
      this.world.toast(`Papers for ${FOR_SALE[id].name}`, { text: `${rupees(price)}. Open the Farm app, Papers, and mark the line that does not agree.`, tone: 'good' });
    }, 'Another day');
  }

  // --- The register ---

  private register(by: Figure, id: FieldId): void {
    const { state } = this.world;
    const price = askingPrice(state, OFFICE, DEED_RATE);
    const options: MenuOption[] = [
      { id: 'wait', label: 'Sit next to him until it is written · 90 min · free' },
      { id: 'petition', icon: 'petition', label: `Hand the form to the council instead · ₹${COPY_FEE} · ${QUEUE} days`, disabled: state.balanceInr < COPY_FEE },
    ];
    if (price) options.push({ id: 'bribe', label: `Something for the bicycle · ₹${price} · done now`, disabled: !canPay(state, OFFICE, DEED_RATE) });
    this.talk.ask(by, `${FOR_SALE[id].clash[1].split('. ')[0]}. I see. That needs a note in the margin, and the margin is very narrow today.`, options, choice => {
      if (choice === 'petition') return this.queue(by, id);
      if (choice === 'wait') return this.world.pass(next => takeTime(sitWithClerk(next, id), 90, { energy: -3, fun: -4, xp: { charm: 6 } }), () => this.written(by, id, 'I have never been watched while I write. There. It is even legible.'));
      this.world.apply(next => payClerk(next, id));
      this.written(by, id, 'How the margin widens, when one is relaxed.');
    });
  }

  private written(by: Figure, id: FieldId, words: string): void {
    this.world.audio.cue('stamp', { volume: 0.3 });
    this.talk.say(by, words);
    this.world.toast(`${FOR_SALE[id].name} is in order`, { text: `${SELLERS[id].where}, is waiting with the price.`, tone: 'good' });
  }

  private queue(by: Figure, id: FieldId): void {
    if (this.world.state.balanceInr < COPY_FEE) return this.talk.say(by, 'Thirty rupees. For the paper, not for me.');
    this.world.apply(state => queueUp(state, id));
    this.talk.say(by, `It goes into the tray. In ${QUEUE} days it comes out of the other side. Nobody has ever seen how.`);
  }

  // --- The money ---

  private pay(by: Figure, id: FieldId): void {
    const { state } = this.world;
    const { price, name, about } = FOR_SALE[id];
    const options: MenuOption[] = [{ id: 'cash', icon: 'cash', label: `Pay all of it · ${rupees(price)}`, disabled: state.balanceInr < price }, ...loanOptions(fieldQuotes(state, id))];
    this.talk.ask(by, `${about}. ${rupees(price)}. No house may stand on it, so do not ask me about views.`, options, choice => {
      this.world.apply(next => choice === 'cash' ? buyField(next, id) : buyFieldOnLoan(next, id, Number(choice)));
      if (!holds(this.world.state, id)) return;
      this.world.apply(next => applyEffects(next, { fun: 18, mood: 'happy', xp: { charm: 10 } }));
      this.refresh();
      this.land.stage.refresh();
      this.world.audio.cue('level-up', { volume: 0.25 });
      this.talk.say(by, SELLERS[id].done);
      this.world.toast(`${name} is yours`, { text: 'It is on the map. Plough it when the owner’s last crop is off, which is now.', tone: 'gold' });
      const { x, y } = place(ACRES[id].board);
      this.world.float('Yours', 'gold', { x, y: y - 34 });
    });
  }
}
