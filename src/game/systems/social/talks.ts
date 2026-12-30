import type { Neighbour } from '../../art/friends.ts';
import type { IconId } from '../../art/icons.ts';
import { friendOf, FRIENDS, hearts } from '../../life/social.ts';
import { GIFTS, type GiftId } from '../../life/stories/gifts.ts';
import { give, has, inPocket, mayGive, tasteOf } from '../../life/stories/giving.ts';
import { ask, favours, gistOf, perkOf } from '../../life/stories/perks.ts';
import { answered, idleLine, nextTalk, noticeFor, type Conversation } from '../../life/stories/talk.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';
import type { Cast } from './cast.ts';
import type { Signs } from './signs.ts';
import type { Telling } from './telling.ts';

const TASTE = ['heart', 'heart', 'talk'] as const;

/** Changes a friendship, and says so when it has reached another heart. */
export function warm(world: World, id: Neighbour, change: (state: SimState) => SimState): void {
  const before = hearts(world.state, id);
  world.apply(change);
  const after = hearts(world.state, id);
  if (after <= before) return;
  world.audio.cue('level-up', { volume: 0.12 });
  const perk = perkOf(world.state, id);
  if (perk && perk.hearts > before) world.toast(`${FRIENDS[id]} · ${after} hearts`, { text: `New favour: ${perk.label}`, tone: 'gold', icon: 'heart' });
  else world.float(`${FRIENDS[id]} · ${after} ${after === 1 ? 'heart' : 'hearts'}`, 'gold');
}

/** The conversation of the day, and what a friend can be given or asked for. */
export class Talks {
  private readonly world: World;
  private readonly cast: Cast;
  private readonly signs: Signs;
  private readonly telling: Telling;
  private turn = 0;

  constructor(world: World, cast: Cast, signs: Signs, telling: Telling) {
    this.world = world;
    this.cast = cast;
    this.signs = signs;
    this.telling = telling;
  }

  /** What E would do beside them. */
  prompt(id: Neighbour): string {
    const { state } = this.world;
    if (!friendOf(state, id).met) return 'Say hello';
    return `Talk to ${FRIENDS[id]}`;
  }

  greet(id: Neighbour): void {
    const { state } = this.world;
    const talk = nextTalk(state, id);
    if (!talk) return this.chat(id);
    const remark = friendOf(state, id).met ? noticeFor(state, id) : null;
    this.telling.say(remark ? [{ by: id, text: remark }] : [], () => this.converse(id, talk));
  }

  private converse(id: Neighbour, talk: Conversation): void {
    this.telling.ask(id, talk.say, talk.replies, answer => {
      warm(this.world, id, state => answered(state, id, talk, answer));
      this.telling.answer(id, talk.replies[answer], () => {});
    });
  }

  /** The rest of the day: a word in passing, or business. */
  private chat(id: Neighbour): void {
    const { world, world: { state } } = this;
    const words = idleLine(id, state.day + this.turn++);
    const gifts = mayGive(state, id) && inPocket(state).length;
    const options = [
      ...gifts ? [{ id: 'give', label: 'Give something', icon: 'gift' as const }] : [],
      ...favours(state, id).map(perk => ({ id: String(perk.hearts), label: `${perk.label} · ${perk.note}`, icon: 'heart' as const })),
    ];
    if (!options.length) return world.shout(words, this.cast.headOf(id), FRIENDS[id], 3600);
    world.menu({ title: words, options }, choice => choice === 'give' ? this.offer(id) : this.askFor(id, Number(choice)),
      { cancel: 'See you', from: { at: this.cast.headOf(id), speaker: FRIENDS[id] } });
  }

  private offer(id: Neighbour): void {
    const { world, world: { state } } = this;
    const options = inPocket(state).map(gift => ({ id: gift, label: GIFTS[gift].label + (has(state, gift) > 1 ? ` · ${has(state, gift)} left` : ''), icon: `gift-${gift}` as IconId }));
    world.menu({ title: 'What do you have there?', options }, gift => this.hand(id, gift as GiftId), { cancel: 'Nothing', from: { at: this.cast.headOf(id), speaker: FRIENDS[id] } });
  }

  private hand(id: Neighbour, gift: GiftId): void {
    let words = '';
    warm(this.world, id, before => {
      const given = give(before, id, gift);
      words = given.words;
      return given.state;
    });
    this.world.audio.cue('pop');
    this.signs.react(id, TASTE[tasteOf(id, gift)]);
    this.telling.say([{ by: id, text: words }], () => {});
  }

  private askFor(id: Neighbour, need: number): void {
    const perk = favours(this.world.state, id).find(({ hearts: at }) => at === need);
    if (!perk) return;
    const { world } = this;
    const done = (): void => {
      world.audio.cue('coin');
      world.float(gistOf(perk), 'good');
      this.telling.say([{ by: id, text: perk.says }], () => {});
    };
    if (!perk.minutes) {
      world.apply(state => ask(state, id, perk));
      return done();
    }
    world.occupy(true);
    world.pass(state => ask(state, id, perk), done);
  }
}
