import { FRIENDS, message, readFrom, unread, type FriendId } from '../../life/social.ts';
import { acquainted, hangUp, morningPost, sendHome } from '../../life/stories/family.ts';
import { GIFTS, type GiftId } from '../../life/stories/gifts.ts';
import { give, mayGive, inPocket, POSTAGE, canBuy } from '../../life/stories/giving.ts';
import { invite, openNow, replied, sceneOf, stepOf } from '../../life/stories/story.ts';
import { ask, favours } from '../../life/stories/perks.ts';
import { answered, nextTalk } from '../../life/stories/talk.ts';
import type { Question } from '../../life/stories/types.ts';
import { applyEffects } from '../../life/effects.ts';
import type { World } from '../world.ts';
import type { Stories } from './stories.ts';

type Order = (arg: string) => void;

/** Everything that Contacts can ask for. */
function orders(world: World, stories: Stories): Record<string, Order> {
  return {
    read: from => world.apply(state => readFrom(state, from)),
    follow: id => stories.follow(id as FriendId),
    answer: arg => {
      const [id, answer] = arg.split(':') as [FriendId, string];
      const talk = nextTalk(world.state, id);
      if (talk) world.apply(state => answered(state, id, talk, Number(answer)));
    },
    reply: arg => {
      const [id, question, answer] = arg.split(':') as [FriendId, string, string];
      const step = stepOf(world.state, id);
      const asked = step?.beats?.filter((beat): beat is Question => typeof beat === 'object' && 'ask' in beat)[Number(question)];
      if (asked && step?.do === 'phone' && openNow(world.state, id)) world.apply(state => replied(state, id, Number(question), Number(answer), asked.replies[Number(answer)]));
    },
    scene: id => stories.hungUp(id as FriendId),
    call: () => {
      world.apply(hangUp);
      world.audio.cue('tap');
    },
    send: amount => {
      const before = world.state.balanceInr;
      world.apply(state => sendHome(state, Number(amount)));
      if (world.state.balanceInr < before) world.audio.cue('coin');
    },
    ask: arg => {
      const [id, need] = arg.split(':') as [FriendId, string];
      const perk = favours(world.state, id).find(({ hearts }) => hearts === Number(need));
      if (!perk) return;
      world.apply(state => message(ask(state, id, perk), FRIENDS[id], perk.says));
      world.audio.cue('coin');
    },
    parcel: arg => {
      const [id, gift] = arg.split(':') as [FriendId, GiftId];
      if (!(gift in GIFTS) || !mayGive(world.state, id) || !inPocket(world.state).includes(gift) || !canBuy(world.state, POSTAGE)) return;
      world.apply(state => {
        const { state: given, words } = give(applyEffects(state, { cash: -POSTAGE }), id, gift);
        return message(given, FRIENDS[id], words);
      });
      world.audio.cue('stamp');
    },
  };
}

/** Messages in, and orders out. */
export class Line {
  private readonly world: World;
  private readonly orders: Record<string, Order>;

  constructor(world: World, stories: Stories) {
    this.world = world;
    this.orders = orders(world, stories);
    world.apply(acquainted);
  }

  command(action: string, arg = ''): boolean {
    if (!action.startsWith('social:')) return false;
    this.orders[action.slice('social:'.length)]?.(arg);
    return true;
  }

  /** The post: news from home, chaos, birthdays, and friends who want something. */
  time(): void {
    const { world } = this;
    const before = unread(world.state);
    world.apply(morningPost);
    const { from } = invite(world.state);
    if (from.length) world.apply(state => invite(state).state);
    if (unread(world.state) <= before) return;
    world.audio.cue('message');
    if (!from.length) return;
    const [id] = from;
    world.toast(`Message from ${FRIENDS[id]}`, { text: `“${sceneOf(world.state, id)!.title}”. Read it in Contacts.`, icon: 'contacts', tone: 'gold' });
  }
}
