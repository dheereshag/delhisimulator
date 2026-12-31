import type Phaser from 'phaser';
import { companyFor } from '../../companies.ts';
import { rupees } from '../../format.ts';
import { applyEffects, type Effects } from '../../life/effects.ts';
import { birthdayOn, gossip, present } from '../../life/office/day.ts';
import { pick } from '../../life/office/lines.ts';
import { colleague, nameOf, nextBeat, tellBeat, warm, warmth } from '../../life/office/people.ts';
import { credit } from '../../life/office/standing.ts';
import { happened, remember, restedSince, tick } from '../../life/office/state.ts';
import { applyWork, isWorkTime } from '../../simulation.ts';
import { dayRoll } from '../../weather.ts';
import type { World } from '../world.ts';
import type { BossTalk } from './boss.ts';
import type { Room } from './room.ts';
import { pass, perform, type Line } from './script.ts';

const LUNCH_MINUTES = 40;
const COVER_MINUTES = 60;
/** Days between two favours of that size, or the file would never fill up. */
const COVER_EVERY = 3;
const TEA_INR = 20;
const CAKE_MINUTES = 15;

const LUNCHES: Record<'friend' | 'all' | 'boss' | 'alone', { note: string; effects: Effects; price: number }> = {
  friend: { note: '+14 HP', price: 60, effects: { hp: 14, energy: 10, fun: 8 } },
  all: { note: '+14 HP · Loud', price: 60, effects: { hp: 14, energy: 8, fun: 12 } },
  boss: { note: '+14 HP · Straight back', price: 90, effects: { hp: 14, energy: 6, fun: -4 } },
  alone: { note: '+5 HP · Quiet', price: 0, effects: { hp: 5, energy: 16, fun: 3 } },
};

const THANKS = ['You are a good person. I will deny having said it.', 'Go. No, wait. Thank you. Now go.', 'I owe you one. I have written it on my hand.'] as const;
/** What Skyline's five talk about over lunch, since their longer stories are told elsewhere. */
const TABLE_TALK = ['My mother has packed for two. She always packs for two. She is hoping.', 'If I ever win something, I will still come in. On Mondays. To watch.', 'I read that people need friends at work. I read it at work. Alone.', 'The lift said “doors opening” this morning. It sounded surprised.', 'You take the last one. No, you. This could last until March.'] as const;

/** Talking to the people at the other desks: small talk, news, lunch and cake. */
export class Colleagues {
  private readonly world: World;
  private readonly room: () => Room | null;
  private readonly boss: BossTalk;

  constructor(world: World, room: () => Room | null, boss: BossTalk) {
    this.world = world;
    this.room = room;
    this.boss = boss;
  }

  /** Where somebody's head is. Skyline's own people belong to the scene. */
  at(id: string): Phaser.GameObjects.Image {
    const staff = this.room()?.find(id);
    if (staff) return staff.image;
    const drawn = this.world.scene.children.list as Phaser.GameObjects.Image[];
    return drawn.find(({ texture }) => texture?.key === 'person-' + id)!;
  }

  private by(id: string): NonNullable<Line['by']> {
    return { at: this.at(id), name: nameOf(id) };
  }

  talk(id: string): void {
    const { state } = this.world;
    if (!happened(state, 'talk ' + id)) return this.greet(id);
    const cover = restedSince(state, 'cover', COVER_EVERY) && isWorkTime(state);
    const tea = !happened(state, 'tea ' + id) && state.balanceInr >= TEA_INR;
    this.world.menu({ title: this.closeness(id), options: [
      { id: 'news', label: happened(state, 'news') ? 'Any news? · Heard it' : 'Any news?', disabled: happened(state, 'news') },
      { id: 'tea', label: `Bring a tea · ${rupees(TEA_INR)}`, disabled: !tea },
      { id: 'cover', label: `Take something off the pile · ${cover ? `${COVER_MINUTES} min · Good for the file` : 'Not again so soon'}`, disabled: !cover },
    ] }, (choice) => this.choose(id, choice), { from: { at: this.at(id), speaker: nameOf(id) } });
  }

  private closeness(id: string): string {
    const hearts = warmth(this.world.state, id);
    const job = colleague(id)?.job;
    const known = hearts >= 6 ? 'Would hold any lift for you' : hearts >= 2 ? 'Holds the lift for you' : 'Knows your name, mostly';
    return job ? `${job.replace(/^./, (c) => c.toUpperCase())}. ${known}` : known;
  }

  private greet(id: string): void {
    const { state } = this.world;
    const lines = colleague(id)?.chat;
    this.world.apply((now) => tick(warm(now, id, 12), 'talk ' + id));
    const birthday = birthdayOn(state) === id;
    const words = birthday ? 'It is nobody’s birthday. Who told you? Was it the cake?' : lines ? lines[state.day % 2] : pick(TABLE_TALK, dayRoll(state.day, id.length + 17));
    this.world.shout(words, this.at(id), nameOf(id), 3800);
  }

  private choose(id: string, choice: string): void {
    if (choice === 'news') {
      const words = gossip(this.world.state);
      this.world.apply((state) => tick(warm(state, id, 6), 'news'));
      return this.world.shout(words, this.at(id), nameOf(id), 5200);
    }
    if (choice === 'tea') {
      this.world.apply((state) => tick(warm(applyEffects(state, { cash: -TEA_INR, energy: 3 }), id, 18), 'tea ' + id));
      this.world.audio.cue('slurp');
      return this.world.shout('You remembered the sugar. That is how it starts.', this.at(id), nameOf(id), 3400);
    }
    pass(this.world, (state) => remember(credit(warm(applyWork(state, COVER_MINUTES), id, 45), 'covered'), 'cover'), () => {
      this.world.shout(pick(THANKS, dayRoll(this.world.state.day, 47)), this.at(id), nameOf(id), 3600);
    });
  }

  // --- Lunch ---

  lunch(): void {
    const { state } = this.world;
    const people = present(state).filter((id) => this.room()?.find(id)?.image.visible ?? true);
    const ready = [...people].sort((a, b) => Number(!!nextBeat(state, b)) - Number(!!nextBeat(state, a))).slice(0, 3);
    const option = (id: string, label: string, { note, price }: typeof LUNCHES.friend) =>
      ({ id, label: `${label} · ${price ? rupees(price) : 'Own biscuit'} · ${LUNCH_MINUTES} min · ${note}`, disabled: state.balanceInr < price });
    this.world.menu({ title: 'Lunch. Who with?', options: [
      ...ready.map((id) => option(id, `With ${nameOf(id)}`, LUNCHES.friend)),
      option('all', 'The big table', LUNCHES.all), option('boss', 'The boss waves', LUNCHES.boss), option('alone', 'Alone, by the window', LUNCHES.alone),
    ] }, (id) => this.eat(id));
  }

  private eat(id: string): void {
    const kind = id === 'all' || id === 'boss' || id === 'alone' ? id : 'friend';
    const { effects, price } = LUNCHES[kind];
    const guests = kind === 'friend' || kind === 'boss' ? [id] : kind === 'all' ? present(this.world.state) : [];
    pass(this.world, (state) => {
      const fed = tick(applyEffects(applyWork(state, LUNCH_MINUTES), { ...effects, cash: -price }), 'lunch');
      return guests.reduce((now, one) => warm(now, one, kind === 'all' ? 12 : 40), fed);
    }, () => this.after(kind, id));
  }

  /** Whoever he ate with has something to say on the way back. */
  private after(kind: keyof typeof LUNCHES, id: string): void {
    const { state } = this.world;
    if (kind === 'alone') return this.world.speak('A biscuit, a window, and nobody asking for anything.', 3400);
    if (kind === 'boss') return this.boss.say('I like you. You chew quietly. That is rare in this company.', 4000);
    if (kind === 'all') {
      const [who] = present(state);
      this.world.apply((now) => tick(now, 'news'));
      return this.world.shout(gossip(state), this.at(who), nameOf(who), 5200);
    }
    const beat = nextBeat(state, id);
    if (beat) this.world.apply((now) => tellBeat(now, id));
    const words = beat ?? pick(TABLE_TALK, dayRoll(state.day, id.length + 29));
    // Two sentences at a time, the way people tell things with a full mouth.
    const parts = words.match(/(?:[^.!?]+[.!?]+\s*){1,2}/g) ?? [words];
    perform(this.world, parts.map((text) => ({ text: text.trim(), by: this.by(id) })), () => {
      if (beat && (this.world.state.life.office.beats[id] ?? 0) >= 3) this.world.toast(`${nameOf(id)}’s story`, { text: 'You were there for all of it.', tone: 'gold', icon: 'tea' });
    });
  }

  // --- Cake ---

  cake(id: string): void {
    this.world.menu({ title: `Cake for ${nameOf(id)}. Everybody is looking at everybody.`, options: [
      { id: 'sing', label: `Sing, loudly · ${CAKE_MINUTES} min` }, { id: 'mouth', label: `Move the lips · ${CAKE_MINUTES} min` }, { id: 'corner', label: `Take the corner piece · ${CAKE_MINUTES} min · +3 HP` },
    ] }, (how) => this.cut(id, how));
  }

  private cut(id: string, how: string): void {
    const effects: Effects = { fun: how === 'sing' ? 14 : 8, energy: 5, hp: how === 'corner' ? 3 : 1 };
    pass(this.world, (state) => {
      const fed = tick(applyEffects(applyWork(state, CAKE_MINUTES), effects), 'cake');
      return present(fed).reduce((now, one) => warm(now, one, how === 'corner' ? -4 : one === id ? 50 : 14), fed);
    }, () => {
      this.world.audio.cue('applause');
      const end: Line = { text: { sing: 'You were half a line ahead of us the whole way. It was wonderful.', mouth: 'I saw your lips. That was a different song.', corner: 'That was the one with my name on it. Literally.' }[how]!, by: this.by(id) };
      perform(this.world, [end], () => {});
    });
  }

  coffee(): void {
    const { state } = this.world;
    if (happened(state, 'pantry')) return this.world.speak('The good biscuits are behind the bad ones. Everybody knows. Nobody says it.', 3200);
    this.world.apply((now) => tick(applyEffects(now, { energy: 6, hp: 1 }), 'pantry'));
    this.world.audio.cue('pour');
    this.world.speak(companyFor(state).perk + '.', 3200);
  }
}
