import type { Neighbour } from '../../art/friends.ts';
import { rupees } from '../../format.ts';
import { seasonOf } from '../../calendar.ts';
import { effectsText } from './label.ts';
import type { ActId } from '../../minigames/outing/act.ts';
import { doneToday, enjoy, record } from '../../life/outings/days.ts';
import type { Seller } from '../../life/outings/bargain.ts';
import { money, type Effects } from '../../life/effects.ts';
import { find, foundIt, type TripId } from '../../life/outings/places.ts';
import { bringHome, buyFood, onMenu, owns, SOUVENIRS, type Food, type MenuId } from '../../life/outings/wares.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';
import { Companion } from './company.ts';
import { onMap } from './ground.ts';
import { pass } from './pass.ts';
import { bargain, type Bargain } from './haggle.ts';
import type { Site } from './site.ts';
import { Teller, type Voice } from './teller.ts';

export interface Choice extends MenuOption { run: () => void }
/** Something to do: what it costs, how long it takes and what it gives the first time each day. */
export interface Deed { id: string; minutes: number; effects: Effects }

const LEFT = ['I have stopped in the middle. The middle did not seem to mind.', 'Another time. I said it to everybody, including the ones who had not asked.', 'I left while I was still losing. It is called timing.'] as const;

/** What everybody who offers him something out there needs: words, prices, time and company. */
export class Host {
  readonly teller: Teller;
  readonly friend: Companion | null;

  constructor(readonly world: World, readonly site: Site) {
    this.teller = new Teller(world);
    const { trip } = world.state.life.outings;
    this.friend = trip?.friend && trip.place === site.place ? new Companion(world, trip.friend as Neighbour) : null;
  }

  get place(): TripId { return this.site.place; }
  get state(): SimState { return this.world.state; }
  get hour(): number { return this.world.state.minuteOfDay / 60; }

  voice(name: string, x: number, y: number): Voice {
    return { name, at: onMap(this.place, { x, y }) };
  }

  /** E at a place on the picture. The prompt may be missing at some hours. */
  spot(id: string, prompt: string | (() => string | null), at: Point, use: () => void, radius = 26): void {
    this.site.spot({ id: 'trips-' + id, prompt, radius, at, use });
  }

  menu(title: string, choices: readonly Choice[], from?: Voice, cancel = 'Never mind'): void {
    this.world.menu({ title, options: choices.map(({ id, label, disabled, icon }) => ({ id, label, disabled, icon })) }, id => choices.find(each => each.id === id)?.run(),
      { cancel, from: from && { at: from.at, speaker: from.name } });
  }

  // --- Doing things ---

  /** Time passes, the pleasure counts, and somebody says something about it. */
  deed({ id, minutes, effects }: Deed, line: string, then: () => void = () => {}): void {
    const change = (state: SimState): SimState => enjoy(advanceMinutes(state, minutes), id, effects);
    const after = (): void => {
      if (line) this.world.speak(line, 1800 + line.length * 45);
      then();
    };
    if (minutes > 5) return pass(this.world, change, after);
    this.world.apply(change);
    after();
  }

  /** The label of a deed as the menus write it: price, minutes, and what is left of the pleasure today. */
  label(name: string, { id, minutes, effects }: Deed): string {
    return [name, effectsText(effects, minutes, doneToday(this.state, id))].filter(Boolean).join(' · ');
  }

  canPay(amount: number): boolean {
    return this.state.balanceInr >= amount;
  }

  spend(amount: number): void {
    this.world.apply(state => money(state, -amount));
    this.world.audio.cue('coin');
    this.world.float('−' + rupees(amount), 'bad');
  }

  eat(menu: MenuId, title: string, from: Voice, extra: readonly Choice[] = []): void {
    const dishes = onMenu(menu, seasonOf(this.state.day).id).map((dish): Choice => ({
      id: dish.id, icon: dish.icon, disabled: !this.canPay(dish.price), label: `${dish.name} · ${effectsText({ ...dish.effects, cash: -dish.price }, dish.minutes, doneToday(this.state, 'food:' + dish.id))}`, run: () => this.serve(dish),
    }));
    this.menu(title, [...dishes, ...extra], from);
  }

  private serve(dish: Food): void {
    const { world } = this;
    world.audio.cue(['food-milk', 'food-shake', 'food-stew'].includes(dish.icon) ? 'slurp' : 'crunch', { volume: 0.14 });
    const change = (state: SimState): SimState => buyFood(advanceMinutes(state, dish.minutes), dish);
    const after = (): void => world.speak(dish.line, 1800 + dish.line.length * 45);
    if (dish.minutes > 10) return pass(world, change, after);
    world.apply(change);
    after();
  }

  // --- Things that are played ---

  /** Starts something that takes both hands, and pays for how it went. */
  play(act: ActId, { minutes, most }: { minutes: number; most: (quality: number) => Effects }, then: (quality: number, result: MinigameResult) => void): void {
    this.world.play('outing', { act, place: this.place }, (result) => {
      if (!result.finished) return this.walkOff(minutes);
      const quality = result.extra?.quality ?? 0;
      const beaten = this.keepBest(act, result.score);
      this.world.apply(state => enjoy(advanceMinutes(state, minutes), 'act:' + act, most(quality)));
      if (beaten) this.world.toast('Your best yet', { tone: 'gold', icon: 'stars', text: `${result.score}` });
      then(quality, result);
      this.friend?.verdict(quality > 0.55);
    });
  }

  /** Half the time is gone, but the pleasure can still be had today. */
  private walkOff(minutes: number): void {
    this.world.apply(state => advanceMinutes(state, Math.round(minutes / 2)));
    this.world.speak(LEFT[this.state.day % LEFT.length], 3600);
  }

  private keepBest(id: string, score: number): boolean {
    const before = this.state.life.outings.best[id] ?? 0;
    let isBest = false;
    this.world.apply((state) => {
      const kept = record(state, id, score);
      isBest = kept.isBest;
      return kept.state;
    });
    return isBest && before > 0;
  }

  haggle(seller: Seller, from: Voice, done: (result: Bargain | null) => void): void {
    bargain(this.world, seller, from, done);
  }

  // --- Things to keep ---

  /** The one thing from here that goes on the shelf in his room. */
  souvenir(): void {
    if (owns(this.state, this.place)) return;
    const { name, line, icon, note } = SOUVENIRS[this.place];
    this.world.apply(state => bringHome(state, this.place));
    this.world.audio.cue('quest', { volume: 0.14 });
    this.world.toast(name, { icon, tone: 'gold', text: `${note} For the shelf in your room.` });
    this.world.speak(line, 5200);
  }

  /** A secret, once. */
  secret(id: string, title: string, text: string, effects: Effects): void {
    if (foundIt(this.state, id)) return;
    this.world.apply(state => find(enjoy(state, 'secret:' + id, effects), id));
    this.world.audio.cue('quest', { volume: 0.14 });
    this.world.toast(title, { text, tone: 'gold', icon: 'stars' });
  }

  knows(id: string): boolean {
    return foundIt(this.state, id);
  }

  update(dt: number): void {
    this.friend?.update(dt);
  }

  destroy(): void {
    this.teller.destroy();
    this.friend?.destroy();
  }
}
