import type Phaser from 'phaser';
import { board } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { STALLS as QUEUES } from '../../city/layout.ts';
import { khauOpen } from '../../city/hours.ts';
import { rupees } from '../../format.ts';
import { canSit, CONTEST_MINUTES, puffLegend, purse, rivalNow, settleContest, STAKE } from '../../life/treats/contest.ts';
import {
  affordable, burn, DISH_IDS, dishOf, dishOfTheDay, order, priceOf, promise, queueAt, servedAt, shut, SPICE, STALL_IDS, STALLS, STAMPS, waitFor,
  type DishId, type Meal, type Order, type Shut, type Spice, type StallId,
} from '../../life/treats/food.ts';
import { treatsOf } from '../../life/treats/state.ts';
import { RIVALS, rivalAt } from '../../minigames/golgappa/rivals.ts';
import { formatClock } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { remember } from '../crowd/notice.ts';
import type { World } from '../world.ts';
import { BROKE, BURNT, LEGEND, ON_FIRE, RAIN, REGRET, STUFFED, VOICES, WAITING } from './lines.ts';
import { Plateful } from './plateful.ts';

const NEAR = 20;
/** On the roof of the water puff cart, over all the heads. It belongs to the cart, whose wheels are lower down. */
const PLAQUE = { x: 856, y: 1325, depth: 1392 } as const;
const REGULAR = 15;

const pick = <T>(list: readonly T[], n: number): T => list[n % list.length];
const quote = (words: string): string => `"${words}"`;

/** The six stalls of Food Street: menus, plates, cards and the bench where people are brave. */
export class FoodStreet {
  private readonly world: World;
  private plateful: Plateful | null = null;
  private plaque: Phaser.GameObjects.Image | null = null;

  constructor(world: World) {
    this.world = world;
    for (const id of STALL_IDS) world.addSpot({ id: 'food-' + id, speaker: STALLS[id].seller, radius: NEAR, at: QUEUES[id], prompt: () => this.prompt(id), use: () => this.come(id) });
    for (const key of ['keydown-E', 'keydown-ENTER', 'keydown-SPACE']) world.scene.input.keyboard!.on(key, (event: KeyboardEvent) => { if (!event.repeat) this.plateful?.finish(); });
    this.engrave();
  }

  update(dt: number): void {
    this.plateful?.update(dt);
  }

  private prompt(id: StallId): string | null {
    const no = shut(this.world.state, id);
    if (this.covered(no)) return 'Read the note on the stall';
    if (no) return no === 'late' ? null : `Ask ${STALLS[id].seller}`;
    return `Eat at ${STALLS[id].name}`;
  }

  /** Nobody stands behind a shutter, so whatever there is to say is written on it. */
  private covered(no: Shut | null): boolean {
    return no === 'away' || (no === 'early' && !khauOpen(this.world.state));
  }

  // --- At the counter ---

  private come(id: StallId): void {
    const { world } = this;
    const no = shut(world.state, id);
    if (this.covered(no)) return world.speak(no === 'away' ? VOICES[id].shut.away : `OPEN FROM ${formatClock(STALLS[id].open[0] * 60)}.`, 4200);
    if (no) return world.speak(quote(no === 'rain' ? RAIN : VOICES[id].shut[no]), 3800);
    this.welcome();
    if (id === 'golgappa') this.explain();
    this.browse(id);
  }

  private welcome(): void {
    if (!remember(this.world, 'food-street')) return;
    this.world.toast('Food Street', { text: `Six stalls. Each one stamps your card once a day, and ${STAMPS} stamps are a free plate.`, icon: 'tr-card' });
  }

  private greeting(id: StallId): string {
    const visits = treatsOf(this.world.state).visits[id] ?? 0;
    const { hello, regular } = VOICES[id];
    return visits > 0 && visits % REGULAR === 0 ? regular : pick(hello, visits);
  }

  private browse(id: StallId): void {
    const { state } = this.world;
    const options: MenuOption[] = servedAt(id, state.day).map(dish => this.offer(dish));
    if (treatsOf(state).cards) options.push({ id: 'card', label: 'Hand over a full card · any plate, free', icon: 'tr-card' });
    if (id === 'golgappa') options.push(this.bench());
    const ahead = queueAt(state, id);
    const line = ahead ? ` ${ahead === 1 ? 'One person is' : `${ahead} people are`} ahead of you.` : '';
    this.world.menu({ title: quote(this.greeting(id)) + line, options }, chosen => this.choose(id, chosen), { cancel: 'Just the smell, thank you' });
  }

  private offer(dish: DishId, free = false): MenuOption {
    const { state } = this.world;
    const { label, minutes, stall, spicy } = dishOf(dish);
    const { hp, fun } = promise(state, dish, spicy ? 0 : undefined);
    const price = free ? 'free' : rupees(priceOf(dish, state.day));
    const best = dishOfTheDay(state.day) === dish ? ' · today’s best' : '';
    return { id: dish, label: `${label} · ${price} · ${minutes + waitFor(queueAt(state, stall))} min · ${gains(hp, fun)}${best}`, icon: `tr-${dish}` };
  }

  private choose(stall: StallId, chosen: string): void {
    if (chosen === 'card') return this.useCard(stall);
    if (chosen === 'bench') return this.sit();
    this.ask({ dish: chosen as DishId });
  }

  private useCard(stall: StallId): void {
    const { state } = this.world;
    this.world.menu({ title: quote('Eight stamps. All right. All right. What will it be?'), options: servedAt(stall, state.day).map(dish => this.offer(dish, true)) },
      dish => this.ask({ dish: dish as DishId, free: true }), { cancel: 'Keep the card', onCancel: () => this.browse(stall) });
  }

  private ask(wanted: Order): void {
    const { state } = this.world;
    if (!affordable(state, wanted)) return this.world.speak(quote(BROKE), 3400);
    if (!dishOf(wanted.dish).spicy) return this.eat(wanted);
    const last = treatsOf(state).spice;
    const options = SPICE.map(({ label }, spice): MenuOption => {
      const hot = burn(state, spice as Spice);
      const { hp, fun } = promise(state, wanted.dish, spice as Spice);
      return { id: String(spice), label: `${label} · ${gains(hp, fun)}` + (hot > 0.55 ? ' · this will hurt' : hot > 0 ? ' · a little brave' : ''), icon: spice === 2 ? 'tr-chilli2' : spice ? 'tr-chilli' : 'tr-mild' };
    });
    this.world.menu({ title: quote(last === 2 ? 'Hot, like last time? Or have you thought about it?' : 'How hot?'), options }, spice => this.eat({ ...wanted, spice: Number(spice) as Spice }), { cancel: null });
  }

  // --- With both hands ---

  /** Every plate of his life, so that two queues in one evening are not the same queue. */
  private get plates(): number {
    return Object.values(treatsOf(this.world.state).visits).reduce((sum, visits) => sum + (visits ?? 0), 0);
  }

  private eat(wanted: Order): void {
    const { world } = this;
    const { dish, spice = 0 } = wanted;
    const { stall } = dishOf(dish);
    if (queueAt(world.state, stall) > 3) world.speak(pick(WAITING, world.state.day + this.plates), 2600);
    else world.speak('', 1);
    world.occupy(true);
    this.plateful = new Plateful(world, dish, dishOf(dish).spicy ? burn(world.state, spice) : 0, () => {
      this.plateful = null;
      world.occupy(false);
      this.pay(wanted);
    });
  }

  /** Before he orders, so that it does not hang over the first one he eats. */
  private explain(): void {
    if (!remember(this.world, 'water-puff')) return;
    this.world.toast('Spiced water puffs', { text: 'A crisp hollow shell with a hole in it, some potato, and a gulp of spiced water. All of it goes in at once. There is no second bite.', icon: 'tr-puffs' });
  }

  private pay(wanted: Order): void {
    const { world } = this;
    if (!affordable(world.state, wanted)) return;
    const { dish, free } = wanted;
    let meal!: Meal;
    const price = priceOf(dish, world.state.day);
    world.apply((state) => {
      const result = order(state, wanted, Math.random());
      meal = result.meal;
      return result.state;
    });
    if (!free) {
      world.audio.play('cash');
      world.float(`−${rupees(price)}`, 'bad', { x: world.player.x + 24, y: world.player.y + 14 });
    }
    if (meal.hp) world.float(`${meal.hp > 0 ? '+' : '−'}${Math.abs(meal.hp)} HP`, meal.hp > 0 ? 'good' : 'bad');
    this.comment(dish, meal);
    this.count(meal);
  }

  private comment(dish: DishId, meal: Meal): void {
    const { world } = this;
    const { stall } = dishOf(dish);
    const n = treatsOf(world.state).visits[stall] ?? 0;
    if (meal.regret) {
      world.audio.cue('groan', { volume: 0.12 });
      return world.speak(pick(REGRET, n), 4400);
    }
    if (meal.burn > 0.55) return world.speak(n % 2 && VOICES[stall].hot ? quote(VOICES[stall].hot) : pick(BURNT, n), 3800);
    if (meal.stuffed) return world.speak(pick(STUFFED, n), 3400);
    world.speak(pick(dish === 'fire' ? ON_FIRE : VOICES[stall].after, n), 3600);
  }

  private count({ card, first, all }: Meal): void {
    const { world } = this;
    if (all) {
      world.audio.cue('level-up');
      return world.toast(`All ${DISH_IDS.length} dishes of Food Street`, { text: 'Six sellers have agreed on something for the first time. It is you. Charm goes up.', tone: 'gold', icon: 'trophy' });
    }
    if (card) return world.toast('Your card is full', { text: 'Any plate at any stall, free. Keep it for a day that deserves it.', tone: 'gold', icon: 'tr-card' });
    if (first) world.toast(`Tasted ${treatsOf(world.state).tried.length} of ${DISH_IDS.length}`, { text: `Your card has ${treatsOf(world.state).stamps} of ${STAMPS} stamps.`, icon: 'tr-card' });
  }

  // --- The bench ---

  private bench(): MenuOption {
    const { state } = this.world;
    const tier = rivalNow(state);
    const prize = purse(state, tier);
    const label = `Eat against ${rivalAt(tier).name} · ${CONTEST_MINUTES} min · ${prize ? `win ${rupees(prize)}` : 'for the honour'}, or lose ${rupees(STAKE)}`;
    return { id: 'bench', label, icon: 'tr-puffs', disabled: !canSit(state) };
  }

  private sit(): void {
    const { world } = this;
    const { state } = world;
    const beaten = treatsOf(state).rival;
    const now = rivalNow(state);
    if (!beaten) return this.contest(now);
    const options = RIVALS.slice(0, Math.min(RIVALS.length, beaten + 1)).map(({ name, known }, tier): MenuOption =>
      ({ id: String(tier), label: `${name} · ${purse(state, tier) ? `win ${rupees(purse(state, tier))}` : 'beaten before'} · ${known}`, icon: tier < beaten ? 'tr-puffs' : 'trophy' }));
    world.menu({ title: quote('Who is it going to be?'), options: options.reverse() }, tier => this.contest(Number(tier)), { cancel: 'Nobody. I have dignity', onCancel: () => this.browse('golgappa') });
  }

  private contest(tier: number): void {
    const { world } = this;
    world.play('golgappa', { tier, heat: treatsOf(world.state).heat }, (result) => {
      let outcome!: ReturnType<typeof settleContest>['result'];
      world.apply((state) => {
        const settled = settleContest(state, tier, result, Math.random());
        outcome = settled.result;
        return settled.state;
      });
      if (outcome.cash) world.audio.play('cash');
      if (outcome.cash) world.float(`${outcome.cash > 0 ? '+' : '−'}${rupees(Math.abs(outcome.cash))}`, outcome.cash > 0 ? 'good' : 'bad');
      this.verdict(tier, result.finished, outcome, result.score);
    });
  }

  private verdict(tier: number, finished: boolean, { promoted, best, regret }: ReturnType<typeof settleContest>['result'], score: number): void {
    const { world } = this;
    if (!finished) return world.speak(quote('You are leaving? The answer was right there.'), 3200);
    if (promoted) this.climbed(tier);
    else if (best) world.toast(`${score} points, your best`, { text: 'The Professor has written it in the margin.', tone: 'gold', icon: 'tr-puffs' });
    if (regret) world.speak(pick(REGRET, tier), 4400);
  }

  private climbed(tier: number): void {
    const { world } = this;
    world.audio.cue('level-up');
    if (puffLegend(world.state)) {
      this.engrave();
      world.toast('Champion of Food Street', { text: LEGEND, tone: 'gold', icon: 'trophy' });
      return;
    }
    const { name, known } = rivalAt(tier + 1);
    world.toast(`You beat ${rivalAt(tier).name}`, { text: `Next: ${name}. ${known}`, tone: 'gold', icon: 'trophy' });
  }

  /** His name in paint, for as long as the paint lasts. */
  private engrave(): void {
    const { scene, state } = this.world;
    if (!puffLegend(state) || this.plaque) return;
    const name = nameOf(state);
    const pix = new Pix(Math.max(38, name.length * 4 + 6), 9);
    board(pix, 0, 0, pix.w, 9, '#ffd06a', name, '#7a2030');
    if (scene.textures.exists('puff-plaque')) scene.textures.remove('puff-plaque');
    const texture = scene.textures.createCanvas('puff-plaque', pix.w, pix.h)!;
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    texture.refresh();
    this.plaque = scene.add.image(PLAQUE.x, PLAQUE.y, 'puff-plaque').setOrigin(0.5, 1).setDepth(PLAQUE.depth);
  }

  destroy(): void {
    this.plateful?.close();
  }
}

const signed = (n: number, unit: string): string => n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} ${unit}` : '';
const gains = (hp: number, fun: number): string => [signed(hp, 'HP'), signed(fun, 'fun')].filter(Boolean).join(', ') || 'for the taste';

/** The painter only has these letters. */
const nameOf = ({ life: { body } }: SimState): string => body.name.normalize('NFD').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim() || 'CHAMPION';
