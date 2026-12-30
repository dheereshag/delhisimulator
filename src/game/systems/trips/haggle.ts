import { haggle, OFFERS, offerOf, open, skill, tell, type Deal, type Mood, type Seller, type Tactic, type Temper } from '../../life/outings/bargain.ts';
import { rupees } from '../../format.ts';
import type { Menu, MenuOption } from '../../types.ts';
import type { Voice } from './teller.ts';
import type { World } from '../world.ts';

type Lines = readonly [string, string?, string?];

/** What they say, by who they are and what he has just done. `{p}` is the price. */
const SAID: Readonly<Record<Temper, Readonly<Record<Mood, Lines>>>> = {
  proud: {
    opening: ['{p}. It is not a price, it is a biography.'], gives: ['{p}. Do not tell my son.', 'Fine. {p}. The spine is a little tired. So is mine.'],
    touched: ['...You have an eye. {p}, for the eye.', 'People do not say that any more. {p}.'], hurt: ['Sir, there is nothing wrong with it. There may be something wrong with you. {p}.'],
    caught: ['Your friend got it for less? Then your friend has a very small conscience. {p}.'], firm: ['{p}. I have said it slowly. I can say it more slowly.'],
    back: ['Wait. WAIT. ...I have carried it out every morning for nine years. {p}, and it stops being my problem.'], sold: ['Good. Read the end first, it is sad otherwise.'], gone: ['It will still be here. Whether I shall is another question.'], angry: ['I would rather eat it. Good day.'],
  },
  lonely: {
    opening: ['{p}. Sit, sit. Nobody has sat here since lunch.'], gives: ['All right. {p}. You are good company.', '{p}. But you must tell me how it is getting on.'],
    touched: ['Your mother? You should have said so at once! {p}.', 'Ah, I know people like that. {p}, and greet them from me.'], hurt: ['That hurts a little. {p}. A little.'],
    caught: ['That is a sweet story. My sister tells it better. {p}.'], firm: ['{p}. Would you like tea while you think?'],
    back: ['No, do not go! It is so quiet when they go. {p}.'], sold: ['Take it. Take care of it. Take care of yourself.'], gone: ['Come again. You need not buy anything. Really.'], angry: ['I think you should go and look at something else for a while.'],
  },
  sly: {
    opening: ['{p}, last price. First price also. For you I have only one price.'], gives: ['{p}. I am making a loss. I make it on everything, it is how I live.', '{p}! My children are crying. I have no children, but {p}!'],
    touched: ['Sir has seen the scratch. Sir is a professional. {p}.', 'Why are you so quiet? Say something. ...{p}. Say something.'], hurt: ['For that I can sell you the bag. {p}.'],
    caught: ['Your friend bought it here? From me? I have never seen a friend of yours. {p}.'], firm: ['{p}. Beautiful words. I collect them. {p}.'],
    back: ['Boss! BOSS! Where are you going? {p}! Come back! We were just getting to know each other!'], sold: ['You have robbed me. Come again tomorrow.'], gone: ['Go, go! Look around! You will come back, and I will be more expensive!'], angry: ['Closed! For lunch! It is a long lunch!'],
  },
};

/** What the face and the hands say meanwhile. */
const TELLS: Readonly<Record<ReturnType<typeof tell>, string>> = {
  plenty: 'A very wide smile.', some: 'Still smiling. The eyes have started to calculate.', bottom: 'No smile now. Holding it with both hands.', 'fed up': 'Already looking at the next customer.',
};

const LABELS: Readonly<Record<Tactic, (deal: Deal) => string>> = {
  low: deal => `“${rupees(offerOf(deal, 'low'))}”`, fair: deal => `“${rupees(offerOf(deal, 'fair'))}”`,
  praise: () => '“It really is beautiful”', flaw: () => '“There is a scratch here”', friend: () => '“It is for somebody at home”', silence: () => 'Look at it, and say nothing', walk: () => 'Put it down and walk away', pay: ({ price }) => `Pay ${rupees(price)}`,
};
const MOVES: readonly Tactic[] = ['praise', 'flaw', 'friend', 'silence', 'low', 'fair', 'walk', 'pay'];

const ICONS: Partial<Record<Tactic, MenuOption['icon']>> = { praise: 'heart', flaw: 'bargain', friend: 'gift', silence: 'snooze', low: 'token', fair: 'token' };

const lineFor = ({ seller, mood, price, used }: Deal): string => {
  const lines = SAID[seller.temper][mood];
  return lines[used.length % lines.length]!.replaceAll('{p}', rupees(price));
};

function table(deal: Deal, balance: number): Menu {
  const { price } = deal;
  return {
    title: `${lineFor(deal)} (${TELLS[tell(deal)]})`,
    options: MOVES.map(id => ({ id, icon: ICONS[id], label: LABELS[id](deal), disabled: (id === 'pay' && balance < price) || (id in OFFERS && balance < offerOf(deal, id as 'low')) })),
  };
}

export interface Bargain { price: number; skill: number }

/** Talks until there is a price, or a back. Calls back with what he paid, or null. */
export function bargain(world: World, seller: Seller, at: Voice, done: (result: Bargain | null) => void, deal = open(seller)): void {
  if (deal.end) {
    world.shout(lineFor(deal), at.at, at.name, 4200);
    world.audio.cue(deal.end === 'bought' ? 'coin' : deal.end === 'left' ? 'tap' : 'groan', { volume: 0.12 });
    return done(deal.end === 'bought' ? { price: deal.price, skill: skill(deal) } : null);
  }
  world.menu(table(deal, world.state.balanceInr), (id) => {
    world.audio.cue('tap');
    bargain(world, seller, at, done, haggle(deal, id as Tactic, Math.random()));
  }, { cancel: null, from: { at: at.at, speaker: at.name } });
}
