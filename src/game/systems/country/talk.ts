import { applyEffects, affords } from '../../life/effects.ts';
import { did, didToday, knownOf, meet, met, setKnown, turnPage } from '../../life/farm.ts';
import type { IconId } from '../../art/icons.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { villager, type Who } from './cast.ts';
import type { Figure } from './figure.ts';
import { sweetwell } from './script/sweetwell.ts';
import type { Chapter, Part, Script } from './script/types.ts';
import { yellowfield } from './script/yellowfield.ts';

/** Something he can do with somebody, besides listening. */
export interface Offer {
  who: Who;
  label: string | ((state: SimState) => string);
  when: (state: SimState) => boolean;
  icon?: IconId;
  /** Opens the conversation by itself, before he has said anything. */
  first?: boolean;
  /** Said by them above the choices. */
  says?: string | ((state: SimState) => string);
  run: (by: Figure) => void;
}

const SCRIPT: Script = { ...yellowfield, ...sweetwell };
/** Days between two evenings of the same story. */
const REST = 1;
const READING = 62;

const textOf = (text: string | ((state: SimState) => string), state: SimState): string => typeof text === 'string' ? text : text(state);
/** Long enough to be read once, slowly. */
export const readingTime = (words: string): number => Math.min(9000, 1500 + words.length * READING);

/** The next part of somebody’s story, if today is a day for it. */
export function chapterFor(state: SimState, who: Who): Chapter | null {
  const { chapter, chapterOn } = knownOf(state, who);
  const next = SCRIPT[who]?.story[chapter];
  if (!next || !met(state, who) || state.day - chapterOn < REST || knownOf(state, who).metOn === state.day) return null;
  return next.when && !next.when(state) ? null : next;
}

/** Everybody’s conversations: first the story, then the business, then the weather. */
export class Talk {
  private readonly offers: Offer[] = [];
  private readonly turn: Partial<Record<Who, number>> = {};

  constructor(private readonly world: World) {}

  offer(...offers: Offer[]): void { this.offers.push(...offers); }

  /** What can be settled with him now, the story before the business. */
  private open(who: Who): Offer[] {
    const { state } = this.world;
    const open = this.offers.filter(offer => offer.who === who && offer.when(state));
    return open.sort((a, b) => Number(b.first ?? false) - Number(a.first ?? false));
  }

  /** He has something to hear or to do here. */
  waiting(who: Who): boolean {
    return this.open(who).some(({ first }) => first) || chapterFor(this.world.state, who) !== null;
  }

  to(by: Figure): void {
    const who = by.who as Who;
    const { world } = this;
    const chapter = chapterFor(world.state, who);
    const offers = this.open(who);
    const urgent = offers.find(({ first }) => first);
    if (!met(world.state, who)) {
      const { hello } = SCRIPT[who]!;
      world.apply(state => meet(state, who));
      if (!offers.length) return this.say(by, hello);
      return this.business(by, offers, hello);
    }
    if (chapter && !urgent) return this.tell(by, chapter);
    if (offers.length) return this.business(by, offers, urgent?.says ? textOf(urgent.says, world.state) : this.line(who));
    this.chat(by);
  }

  say(by: Figure, words: string): void {
    this.world.shout(words, by.image, villager(by.who as Who).name, readingTime(words));
  }

  /** A choice that hangs over somebody’s head. */
  ask(by: Figure, title: string, options: MenuOption[], then: (id: string) => void, cancel: string | null = 'Not now'): void {
    this.world.menu({ title, options }, then, { cancel, from: { at: by.image, speaker: villager(by.who as Who).name } });
  }

  private business(by: Figure, offers: Offer[], title: string): void {
    const { state } = this.world;
    const options = offers.map(({ label, icon }, i) => ({ id: String(i), label: textOf(label, state), icon }));
    this.ask(by, title, [...options, { id: 'chat', label: 'Just talk' }], id => id === 'chat' ? this.chat(by) : offers[Number(id)].run(by), 'Bye');
  }

  private tell(by: Figure, { says, replies }: Chapter): void {
    const { world } = this;
    const options = replies.map(({ label, effects }, i) => ({ id: String(i), label, disabled: !!effects && !affords(world.state, effects) }));
    this.ask(by, says, options, id => {
      const reply = replies[Number(id)];
      world.apply(state => {
        const heard = turnPage(applyEffects(state, reply.effects ?? { fun: 4 }), by.who);
        return reply.does?.(heard) ?? heard;
      });
      this.say(by, reply.says);
    }, 'Another day');
  }

  /** One ordinary thing after another, and the ones with a reason first. */
  private line(who: Who): string {
    const { lines, idle } = SCRIPT[who] as Part;
    const all = [...lines.filter(({ when }) => when(this.world.state)).map(({ says }) => says), ...idle];
    const turn = this.turn[who] ?? 0;
    this.turn[who] = turn + 1;
    return all[turn % all.length];
  }

  chat(by: Figure): void {
    this.say(by, this.line(by.who as Who));
    const key = 'chat-' + by.who;
    if (didToday(this.world.state, key)) return;
    this.world.apply(state => setKnown(did(applyEffects(state, { fun: 2 }), key), by.who, { talkedOn: state.day }));
  }
}
