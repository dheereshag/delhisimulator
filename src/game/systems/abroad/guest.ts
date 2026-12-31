import { rupees } from '../../format.ts';
import {
  againToday, bedPrice, buyCard, buyWare, canPay, CONTENT, cost, doDeed, eatDish, feedFree, FLUENT, hasWare, hearWord, inMomos, isOpen, knows, LANDS, learnManner, local, manner, mannerOf, MOMENTS, PLATE_OF_MOMOS,
  onTheHouse, possible, priceOf, scaled, sayWord, sentCard, sitThere, sleepThere, uses, wordFor, wordOf, type Land,
} from '../../life/abroad.ts';
import type { Counter, Deed, Dish, Manner, Moment, Ware } from '../../life/abroad/content.ts';
import type { Beat } from '../../life/outings/letter.ts';
import { FRIENDS } from '../../life/social.ts';
import { isBedtime } from '../../simulation.ts';
import type { Country } from '../../life/journey.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { pass } from '../trips/pass.ts';
import type { Picture } from '../trips/picture.ts';
import { Teller, type Voice } from '../trips/teller.ts';
import type { World } from '../world.ts';

export interface Choice extends MenuOption { run: () => void }

const reading = (text: string): number => 1800 + text.length * 45;
const SLURPED = ['ab-ramen', 'food-stew', 'tea', 'ab-cocoa', 'food-shake', 'ab-tin'];
/** From this price on, in rupees, he is asked first. */
const ASKS_FROM = 400;
const CHARITY: readonly Beat[] = ['Did I ask you for money? I asked whether you want more rice.', { me: 'I will send it to you, uncle.' }, 'Send it to the next one who comes in with that face.'];
const ODD = ['Wrong word. It was a perfectly good word, it was only about something else.', 'They looked at me the way you look at a child who has said “goodbye” to a soup.', 'I have just thanked somebody for my own hat. I think.'];

/** As it is written in the middle of a sentence. */
const midway = (text: string): string => /^I\b/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);

const shuffled = <T>(list: readonly T[]): T[] => list.map(one => ({ one, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ one }) => one);

/** Everything a guest does: he asks, pays, eats, gets it wrong and learns. */
export class Guest {
  readonly teller: Teller;
  readonly country: Country;
  /** Whom he has only nodded to, and when. Nobody asks him a second time that day. */
  private readonly nodded = new Set<string>();

  constructor(readonly world: World, readonly picture: Picture, readonly land: Land) {
    this.teller = new Teller(world);
    this.country = LANDS[land].country;
  }

  get state(): SimState { return this.world.state; }

  voice(name: string, [x, y]: readonly [number, number]): Voice {
    return { name, at: this.picture.onMap({ x, y }) };
  }

  say(text: string): void {
    this.world.speak(text, reading(text));
  }

  menu(title: string, choices: readonly Choice[], from?: Voice, cancel: string | null = 'Never mind', onCancel?: () => void): void {
    this.world.menu({ title, options: choices.map(({ id, label, disabled, icon }) => ({ id, label, disabled, icon })) }, id => choices.find(each => each.id === id)?.run(),
      { cancel, onCancel, from: from && { at: from.at, speaker: from.name } });
  }

  // --- Money ---

  /** In their money, and in the only one he can picture. */
  price(price: number): string {
    const own = cost(this.state, this.country, price);
    const momos = inMomos(own);
    const plates = own < PLATE_OF_MOMOS * 0.7 ? 'half a plate' : momos === 1 ? 'a plate' : `${momos} plates`;
    return price ? `${local(this.country, price)}, or ${plates} of momos` : 'free';
  }

  canPay(price: number): boolean {
    return canPay(this.state, this.country, price);
  }

  /** Runs a change, and shows what it took out of his account. */
  private spend(change: (state: SimState) => SimState, price: number, then: () => void, wait: boolean): void {
    const { world } = this;
    if (price) {
      world.audio.cue('coin');
      world.float('−' + rupees(cost(this.state, this.country, price)), 'bad');
    }
    if (wait) return pass(world, change, then);
    world.apply(change);
    then();
  }

  // --- Their words ---

  /** One word a visit and each word once a day, the least used one first. Said often enough, it comes by itself. */
  word(from: Voice, moments: readonly Moment[], then: () => void): void {
    const { state, land, world } = this;
    const moment = wordFor(state, land, moments);
    if (!moment || this.nodded.has(this.greeting(from, moment))) return then();
    if (!knows(state, land, moment)) return this.overhear(moment, then);
    const word = wordOf(land, moment);
    if (uses(state, land, moment) >= FLUENT) {
      world.apply(s => sayWord(s, land, moment));
      world.speak(word.say + '.', 1500);
      this.settle(700, then);
      return;
    }
    const known = shuffled(MOMENTS).map(one => ({ one, word: wordOf(land, one) }));
    this.menu(`How do you say “${midway(word.means.split('. ')[0])}”?`, known.map(({ one, word: { say } }) => ({
      id: one, label: say, run: () => this.tried(one === moment, moment, from, then),
    })), from, 'Only nod', () => {
      this.nodded.add(this.greeting(from, moment));
      then();
    });
  }

  /** While a word sinks in he stands still, so that E does not begin the same talk twice. */
  private settle(ms: number, then: () => void): void {
    const { world } = this;
    world.occupy(true);
    world.scene.time.delayedCall(ms, () => {
      world.occupy(false);
      then();
    });
  }

  private greeting(from: Voice, moment: Moment): string {
    return `${this.state.day} ${from.name} ${moment}`;
  }

  private overhear(moment: Moment, then: () => void): void {
    const { world, land } = this;
    const { heard, say, means } = wordOf(land, moment);
    world.apply(state => hearWord(state, land, moment));
    world.toast(`A new word: ${say}`, { icon: 'ab-guide', text: means });
    this.teller.tell([{ '*': heard }], this.voice('', [0, 0]), then);
  }

  private tried(right: boolean, moment: Moment, from: Voice, then: () => void): void {
    const { world, land } = this;
    if (!right) {
      world.audio.cue('error', { volume: 0.06 });
      this.say(ODD[Math.floor(Math.random() * ODD.length)]);
      this.settle(1600, then);
      return;
    }
    world.apply(state => sayWord(state, land, moment));
    world.audio.cue('pop', { volume: 0.1 });
    const fluent = uses(this.state, land, moment) === FLUENT;
    world.shout(fluent ? 'You sound as if you had an uncle here.' : 'Oh! Very good. Again tomorrow.', from.at, from.name, 1900);
    if (fluent) world.toast(`“${wordOf(land, moment).say}” comes by itself now`, { icon: 'stars', tone: 'gold' });
    this.settle(1300, then);
  }

  // --- Their manners ---

  /** Wrong once, asked the next time, and never again after that. */
  behave(id: string | undefined, from: Voice, then: () => void): void {
    const lesson = id && mannerOf(this.land, id);
    if (!lesson || manner(this.state, lesson.id) === 2) return then();
    if (manner(this.state, lesson.id) === 0) return this.blunder(lesson, from, then);
    this.menu(lesson.ask + '…', shuffled(lesson.options).map(option => ({ id: option, label: option, run: () => this.decide(lesson, option === lesson.options[0], then) })), from, null);
  }

  private blunder(lesson: Manner, from: Voice, then: () => void): void {
    this.world.audio.cue('groan', { volume: 0.07 });
    this.teller.tell(lesson.wrong, from, () => {
      this.world.apply(state => learnManner(state, lesson.id, 1));
      this.world.toast(`Learnt: ${midway(lesson.title)}`, { icon: 'ab-guide', text: 'Next time I shall know.' });
      then();
    });
  }

  private decide({ id, title, praise, again }: Manner, right: boolean, then: () => void): void {
    const { world } = this;
    if (right) {
      world.apply(state => learnManner(state, id, 2));
      world.audio.cue('quest', { volume: 0.1 });
      world.toast(title, { icon: 'stars', tone: 'gold', text: 'You know how it is done here.' });
    } else world.audio.cue('groan', { volume: 0.07 });
    this.teller.tell([{ '*': right ? praise : again }], this.voice('', [0, 0]), then);
  }

  // --- Eating ---

  order(counter: Counter): void {
    const from = this.voice(counter.who, counter.from);
    const { minuteOfDay } = this.state;
    const cheap = counter.cheap !== undefined && minuteOfDay >= counter.cheap * 60;
    this.word(from, ['hello', 'thanks'], () => this.menu(cheap ? 'Everything is half price now' : counter.title, counter.dishes.map((dish): Choice => {
      const price = priceOf(dish, counter.cheap, minuteOfDay);
      return { id: dish.id, icon: dish.icon, disabled: !this.canPay(price), label: `${dish.name} · ${this.price(price)} · ${dish.minutes} min · +${dish.hp} HP`, run: () => this.serve(counter, dish, price, from) };
    }).concat(this.charity(counter, from)), from));
  }

  /** An empty wallet is no reason to go hungry at an uncle's. */
  private charity(counter: Counter, from: Voice): Choice[] {
    const { world, land } = this;
    const [{ minutes, hp }] = counter.dishes;
    return onTheHouse(this.state, land, counter) ? [{ id: 'house', icon: 'heart', label: `Turn my pockets inside out · ${minutes} min · +${hp} HP`, run: () => {
      world.audio.cue('slurp', { volume: 0.14 });
      pass(world, state => feedFree(state, land, counter), () => this.teller.tell(CHARITY, from, () => {}));
    } }] : [];
  }

  private serve(counter: Counter, dish: Dish, price: number, from: Voice): void {
    const { world, land } = this;
    world.audio.cue(SLURPED.includes(dish.icon) ? 'slurp' : 'crunch', { volume: 0.14 });
    this.spend(state => eatDish(state, land, dish, price), price, () => this.behave(counter.manner, from, () => {
      this.say(dish.line);
      if (dish.meal) world.scene.time.delayedCall(reading(dish.line), () => { if (world.free) this.word(from, ['tasty', 'thanks'], () => {}); });
    }), dish.minutes > 10);
  }

  // --- Doing ---

  begin(deed: Deed): void {
    const { price = 0, title, minutes } = deed;
    if (!this.canPay(price)) return this.say(`${this.price(price).replace(/^./, first => first.toUpperCase())}. My wallet has looked at me and shaken its head.`);
    if (cost(this.state, this.country, price) < ASKS_FROM) return this.start(deed);
    this.menu(title, [{ id: 'go', icon: 'cash', label: `Yes · ${this.price(price)} · ${minutes} min`, run: () => this.start(deed) }]);
  }

  private start(deed: Deed): void {
    const from = this.voice('Somebody next to me', deed.at);
    this.behave(deed.manner, from, () => deed.say ? this.teller.tell(deed.say, from, () => this.act(deed)) : this.act(deed));
  }

  private act(deed: Deed): void {
    if (deed.act) return this.play(deed);
    const { world, land } = this;
    const again = againToday(this.state, land, deed.id);
    if (deed.cue) world.audio.cue(deed.cue as Parameters<World['audio']['cue']>[0], { volume: 0.12 });
    this.spend(state => doDeed(state, land, deed), deed.price ?? 0, () => {
      this.say(again ? 'Once more, because it was there. It was still good.' : this.lineOf(deed));
      this.after?.(deed);
    }, deed.minutes > 5);
  }

  /** Something that a place does with him once a thing is done. */
  after: ((deed: Deed) => void) | null = null;

  private lineOf({ lines }: Deed): string {
    return lines[this.state.day % lines.length];
  }

  private play(deed: Deed): void {
    const { world, land } = this;
    world.play('outing', { act: deed.act!, place: land }, ({ finished, extra }) => {
      if (!finished) return this.say('Another time. They said “of course”, and they meant it, which made it worse.');
      const quality = extra?.quality ?? 0;
      this.spend(state => doDeed(state, land, deed, scaled(deed.effects, quality)), deed.price ?? 0, () => this.say(quality > 0.45 ? this.lineOf(deed) : deed.sorry ?? this.lineOf(deed)), false);
    });
  }

  promptOf(deed: Deed): string | null {
    return possible(this.state, this.land, deed) ? deed.prompt : null;
  }

  // --- Buying ---

  shop(): void {
    const { shop, wares } = CONTENT[this.land];
    const from = this.voice(shop.who, shop.at);
    this.menu('What do I bring them?', wares.map((ware): Choice => ({
      id: ware.id, icon: 'ab-present', disabled: hasWare(this.state, ware) || !this.canPay(ware.price),
      label: `${ware.name}${ware.for ? `, for ${ware.for === 'mom' ? 'Mum' : FRIENDS[ware.for]}` : ''} · ${hasWare(this.state, ware) ? 'in the suitcase' : this.price(ware.price)}`, run: () => this.buy(ware),
    })), from);
  }

  private buy(ware: Ware): void {
    this.spend(state => buyWare(state, this.land, ware), ware.price, () => {
      this.world.toast(ware.name, { icon: 'ab-present', tone: 'good', text: `${ware.kg} kg, wrapped as if it were alive.` });
      this.say(ware.note);
    }, false);
  }

  postcard(): void {
    const { card } = CONTENT[this.land];
    if (sentCard(this.state, this.land)) return this.say('She has one from here already. Two would worry her.');
    if (!this.canPay(card.price)) return this.say('I cannot afford a postcard. This is a new kind of poor.');
    this.spend(state => buyCard(state, this.land), card.price, () => {
      this.world.audio.cue('stamp', { volume: 0.12 });
      this.world.toast('Posted to Mum', { icon: 'postcard', tone: 'good', text: 'Four days, if nobody reads it on the way.' });
      this.say(`“${card.words}”`.replace(/^“|”$/g, ''));
    }, false);
  }

  // --- The bed ---

  bed(): void {
    const { bed } = CONTENT[this.land];
    const price = bedPrice(this.state, this.land);
    const night = isBedtime(this.state.minuteOfDay);
    this.menu(bed.name, [{ id: 'sleep', icon: 'clear-night', disabled: !this.canPay(price), label: `${night ? 'Sleep' : 'Lie down for an hour'} · ${this.price(price)}`, run: () => this.sleep(price, night) },
      ...night && !this.canPay(price) ? [this.chairChoice] : []]);
  }

  private readonly chairChoice: Choice = { id: 'chair', icon: 'clear-night', label: 'Ask for the chair in the hall · free, and it feels like it', run: () => this.chair() };

  private chair(): void {
    pass(this.world, sitThere, () => this.say('Somebody has put a blanket over me in the night, and a biscuit on the armrest. Nobody will say who.'));
  }

  private sleep(price: number, night: boolean): void {
    const { bed } = CONTENT[this.land];
    const wasEarly = (): boolean => this.state.minuteOfDay < 6 * 60;
    this.spend(state => sleepThere(state, this.land), price, () => this.say(!night ? 'An hour. In which country I dreamt it I could not say.' : wasEarly() ? `Wide awake. My body is still on the night bus from Delhi. ${bed.early}` : bed.line), true);
  }

  open(counter: Counter): boolean {
    return isOpen(counter.hours, this.state);
  }

  destroy(): void {
    this.teller.destroy();
  }
}
