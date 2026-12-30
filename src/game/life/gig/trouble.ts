import type { IconId } from '../../art/icons.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { applyEffects, type Effects } from '../effects.ts';
import type { Job } from '../gig.ts';
import { patchLife } from '../index.ts';
import { owns } from '../flat.ts';
import { effort } from '../needs.ts';
import { mastery } from '../skills.ts';
import { DROPS, openAt, type Drop, type DropId } from './goods.ts';
import { isRegular } from './regulars.ts';
import { PACE, roadDistance } from './roads.ts';

/** How an answer changes the order. Anything left out stays as it was. */
interface Turn {
  /** Aman's own words, or somebody else's when they stand in double quotes. `{name}` is the customer. */
  says: string;
  /** Minutes gone, and minutes added to the deadline. */
  minutes?: number;
  grace?: number;
  damage?: number;
  rupees?: number;
  /** Multiplies the tip. */
  tip?: number;
  effects?: Effects;
  /** A favour or a friend that lasts. `@` stands for the place. */
  keep?: string;
  toffees?: number;
  /** The customer turns out to be somewhere else. */
  moves?: true;
  /** The order ends here: left with someone, or closed by support for half the fare. */
  ends?: 'left' | 'half';
}

export interface Answer extends Turn {
  id: string;
  label: string;
  icon: IconId;
  /** Can go wrong. Charm helps. */
  chance?: number;
  otherwise?: Turn;
  shown?: (state: SimState) => boolean;
}

interface Trouble {
  stage: Job['stage'];
  /** At places that have one of these. */
  at?: 'lift' | 'guard' | 'dog';
  /** Different ways to run into the same thing. */
  titles: readonly string[];
  answers: readonly Answer[];
  /** Regulars know where they live and answer the phone. */
  strangers?: true;
  /** Something he owns or somebody he knows that makes it go away. */
  unless?: (state: SimState, job: Job) => boolean;
}

const keeps = (state: SimState, id: string): boolean => state.life.gig.keepsakes.includes(id);

export const TROUBLES = {
  kitchen: {
    stage: 'fetch',
    titles: ['"Two minutes. A real two, not a wedding two."', '"The gas ran out. The boy ran for gas. Now we’re waiting for both."', '"It’s ready. Emotionally. The onions need a moment."'],
    unless: (state, job) => keeps(state, 'apron-' + job.from),
    answers: [
      { id: 'wait', label: 'Wait · 8 min', icon: 'snooze', minutes: 8, grace: 4, says: 'Eight minutes. The app has noticed. The app thinks it was me.' },
      { id: 'help', label: 'Tie an apron and help pack · 3 min · −3 energy', icon: 'gig-apron', minutes: 3, keep: 'apron-@', effects: { energy: -3, xp: { cooking: 10 } }, says: '"You fold like my mother. From now on yours goes first, always."' },
      { id: 'call', label: 'Call support for more time · 2 min', icon: 'gig-support', minutes: 2, grace: 14, chance: 0.55, says: '“Your concern is important to us. We have added fourteen minutes.” A miracle, with hold music.',
        otherwise: { minutes: 5, says: '“You are number nineteen in the queue.” I hummed along. I know the tune now.' } },
    ],
  },
  swap: {
    stage: 'fetch',
    titles: ['"Thirty-one, and thirty-one. One’s yours, one’s that boy’s. Don’t ask me."', '"Both say thirty-one. The printer likes that number."', '"Number thirty-one! … No, sit. The other thirty-one. … No. Both of you, come."'],
    answers: [
      { id: 'check', label: 'Open both and check · 2 min', icon: 'gig-search', minutes: 2, says: 'His had a birthday candle in it. Good thing we looked.' },
      { id: 'guess', label: 'Take the heavier one', icon: 'gig-bag', chance: 0.55, says: 'It was the right one. My wrist knows things.',
        otherwise: { tip: 0.5, rupees: -15, says: 'Wrong one. We met at the traffic light and swapped. He had already started on the pickle.' } },
      { id: 'ask', label: '“You take thirty-one, I’ll take thirty-one.” · 1 min', icon: 'gig-grin', minutes: 1, chance: 0.7, tip: 1.25, says: 'He laughed so hard he checked both bags himself.',
        otherwise: { minutes: 3, says: 'He’s new. He asked which one was thirty-one.' } },
    ],
  },
  pin: {
    stage: 'carry', strangers: true,
    titles: ['Nobody here. On the phone: “I’m at the OTHER one. I put the pin by hand.”', 'A locked gate and a pigeon. On the phone: “That’s my old address. I miss it sometimes.”', 'No such flat. On the phone: “Can you see a blue gate? Nor can I. That’s how I know you’re at the wrong one.”'],
    answers: [
      { id: 'go', label: 'Ride over there · +₹25', icon: 'gig-pin', rupees: 25, tip: 1.3, grace: 6, moves: true, says: 'That pin is less of an address and more of a mood. Fine, I’m coming.' },
      { id: 'come', label: '“Can you walk over?”', icon: 'gig-grin', chance: 0.45, minutes: 4, says: '{name} walked all the way over. First time since school, apparently. It suits people.',
        otherwise: { minutes: 3, grace: 8, moves: true, says: 'Not possible. One shoe is on. The other shoe is also at the other place.' } },
      { id: 'report', label: 'Report the pin · Half pay, dinner is mine · +12 HP', icon: 'gig-support', ends: 'half', effects: { hp: 12 }, says: '“We are sorry you had this experience.” I’m not. It’s delicious.' },
    ],
  },
  lift: {
    stage: 'carry', at: 'lift', strangers: true,
    titles: ['"Sixth floor, please. The lift is resting. It has been resting since Holi."', '"We’re on six. The lift is on a journey of its own. It reached four in March."', '"Sixth floor! Did you see the notice on the lift? “Back in five minutes.” We’ve framed it."'],
    answers: [
      { id: 'climb', label: 'Take the stairs · 3 min · −5 energy', icon: 'gig-stairs', minutes: 3, tip: 1.5, effects: { energy: -5, xp: { fitness: 14 } }, says: 'Six floors. On the fourth somebody clapped.' },
      { id: 'basket', label: 'Shout for the basket on a rope · 1 min', icon: 'gig-basket', minutes: 1, damage: 9, tip: 1.15, says: 'Down came a basket, a rope and advice from three balconies. Up went dinner, spinning.' },
      { id: 'down', label: '“Could you come down?”', icon: 'gig-grin', minutes: 1, chance: 0.5, says: '{name} came down. All six floors. We both stood there, quite proud.',
        otherwise: { minutes: 5, tip: 0.7, says: '“Coming, coming.” Six floors, at the speed of a committee. It took five minutes.' } },
    ],
  },
  guard: {
    stage: 'carry', at: 'guard',
    titles: ['“Riders use the service lift.” The service lift has a sofa in it.', '“Front lift is for residents and their dogs.” The other lift has a sofa in it.', '“Rule fourteen. Food goes up the back.” At the back is one lift, and it contains a sofa.'],
    unless: (state) => keeps(state, 'guard') || keeps(state, 'card'),
    answers: [
      { id: 'service', label: 'Wait for the sofa · 5 min', icon: 'snooze', minutes: 5, grace: 2, says: 'I rode up with the sofa. It’s a good sofa. It used the main door.' },
      { id: 'climb', label: 'Take the stairs · 3 min · −4 energy', icon: 'gig-stairs', minutes: 3, tip: 1.15, effects: { energy: -4, xp: { fitness: 12 } }, says: 'Stairs have no rules. Stairs have tea stains and a motivational poster.' },
      { id: 'talk', label: '“Do you like this rule?”', icon: 'gig-heart', minutes: 1, chance: 0.55, keep: 'guard', says: '"Nobody ever asked me. No. I hate it. Go, go, front lift. Any time. I’ll tell the others."',
        otherwise: { minutes: 4, says: '"I like my salary, son." That’s fair. I waited with him. He had peanuts.' } },
    ],
  },
  silent: {
    stage: 'carry', strangers: true,
    titles: ['It rings. It rings. “The customer you are calling is busy being hungry somewhere else.”', 'Two bells, one phone, no answer. Somewhere inside, a television is laughing at me.', 'The phone is off. The light is on. One of them is lying.'],
    answers: [
      { id: 'again', label: 'Ring once more · 2 min', icon: 'screen', minutes: 2, chance: 0.7, says: 'Shower. {name} opened with soap in one ear and the exact amount in the other hand.',
        otherwise: { minutes: 5, says: 'Nothing. Then a towel at a window, waving like a ship.' } },
      { id: 'shout', label: 'Shout the name from the gate', icon: 'gig-grin', chance: 0.5, tip: 1.3, says: 'Four windows opened. One of them was the right one.',
        otherwise: { minutes: 3, tip: 0.8, says: 'Four windows opened. None of them was the right one. All of them had opinions.' } },
      { id: 'leave', label: 'Leave it with the neighbour · Full fare, no tip', icon: 'gig-door', tip: 0, ends: 'left', says: 'She’ll pass it on. After she has looked inside. We both know this.' },
    ],
  },
  change: {
    stage: 'carry', strangers: true,
    titles: ['"I’m five rupees short. Take toffees? Two orange, one mint."', '"I have a five-hundred or nothing. Or toffees. I have a lot of toffees."', '"Five short. I can look for coins, or I can give you toffees and we both get on with our lives."'],
    answers: [
      { id: 'legend', label: 'Count out your own five toffees', icon: 'gig-toffee', tip: 2.2, toffees: -5, effects: { fun: 15 }, shown: state => state.life.gig.toffees >= 5, says: 'Five toffees. Legal tender. You people started it. … {name} bowed. Actually bowed.' },
      { id: 'take', label: 'Take the toffees · −₹5', icon: 'gig-toffee', rupees: -5, toffees: 1, says: 'Orange, orange, mint. The true currency of this city. I’m saving them for something.' },
      { id: 'coins', label: 'Ask for coins · 2 min', icon: 'cash', minutes: 2, says: '(A sigh. A drawer. Another sigh. A different drawer.) Five rupees, in ones, warm.' },
    ],
  },
  dog: {
    stage: 'carry', at: 'dog',
    titles: ['There’s a dog at the gate. He has read the app’s terms and he does not agree.', 'A dog is lying across the gate. He isn’t asleep. He wants me to think he’s asleep.', 'There’s a dog at the gate with one ear up. The ear would like a name and a purpose.'],
    unless: (state, job) => keeps(state, 'dog-' + job.to),
    answers: [
      { id: 'sit', label: 'Sit down and let him sniff · 3 min', icon: 'gig-dog', minutes: 3, keep: 'dog-@', effects: { fun: 8, stats: { petted: 1 } }, says: 'He sniffed the bag, the shoe, then my whole biography. Approved. For life, I think.' },
      { id: 'biscuit', label: 'Offer a biscuit · ₹5', icon: 'gig-biscuit', minutes: 1, keep: 'dog-@', effects: { cash: -5, stats: { petted: 1 } }, shown: state => state.balanceInr >= 5, says: 'One biscuit. He has moved from security to management.' },
      { id: 'call', label: 'Ask them to come to the gate · 2 min', icon: 'screen', minutes: 2, says: '“SHERU! He’s WORKING!” Sheru looked at me. Professional to professional.' },
    ],
  },
} as const satisfies Record<string, Trouble>;

export type TroubleId = keyof typeof TROUBLES;

export const troubleOf = (id: string): Trouble | undefined => (TROUBLES as Record<string, Trouble>)[id];

/** What could go wrong with this order today. */
export function possibleTroubles(state: SimState, job: Job): TroubleId[] {
  const here: Drop = DROPS[job.to];
  return (Object.keys(TROUBLES) as TroubleId[]).filter(id => {
    const { at, strangers, unless }: Trouble = TROUBLES[id];
    if (strangers && (isRegular(job.who) || here.about)) return false;
    if (id === 'pin' && job.kind === 'walk') return false;
    return (!at || !!here.has?.includes(at)) && !unless?.(state, job);
  });
}

export function answersFor(state: SimState, id: string): Answer[] {
  return (troubleOf(id)?.answers ?? []).filter(({ shown }) => shown?.(state) ?? true);
}

/** Between 5 and 95 out of 100, and better with Charm. */
export function odds(state: SimState, chance: number): number {
  return Math.max(0.05, Math.min(0.95, chance + 0.35 * mastery(state, 'charm')));
}

/** The nearest other gate that is open, for when the pin was wrong. */
function elsewhere({ minuteOfDay }: SimState, { to, at }: Job): { to: DropId; px: number } {
  return (Object.keys(DROPS) as DropId[])
    .filter(id => id !== to && id !== 'tree' && openAt(DROPS[id].hours, minuteOfDay))
    .map(id => ({ to: id, px: roadDistance(at, DROPS[id].at) }))
    .reduce((a, b) => b.px < a.px ? b : a);
}

function moveAway(state: SimState, job: Job, minutes: number): Job {
  const { to, px } = elsewhere(state, job);
  return { ...job, to, at: DROPS[to].at, due: job.due + minutes + Math.round(px / PACE.ride) };
}

function changeJob(job: Job, { grace = 0, damage = 0, rupees = 0, tip = 1 }: Turn): Job {
  return {
    ...job, trouble: null, damage: Math.min(100, job.damage + damage),
    due: job.due + grace, extra: job.extra + rupees, tipBoost: job.tipBoost * tip,
  };
}

function remember(state: SimState, job: Job, { keep, toffees = 0 }: Turn): SimState {
  const { gig } = state.life;
  const favour = keep?.replace('@', job.stage === 'fetch' ? job.from : job.to);
  return patchLife(state, 'gig', {
    toffees: Math.max(0, gig.toffees + toffees),
    keepsakes: favour && !gig.keepsakes.includes(favour) ? [...gig.keepsakes, favour] : gig.keepsakes,
  });
}

/** Being fit makes stairs cheaper, and the insulated box makes the basket safer. */
function feel(state: SimState, turn: Turn): Turn {
  const energy = turn.effects?.energy ? -effort(state, -turn.effects.energy) : undefined;
  return { ...turn, damage: (turn.damage ?? 0) * (owns(state, 'box') ? 0.5 : 1), effects: energy ? { ...turn.effects, energy } : turn.effects };
}

export function settleTrouble(state: SimState, jobId: number, answerId: string, roll: number): { state: SimState; says: string; ends?: Turn['ends'] } {
  const job = state.life.gig.bag.find(({ id }) => id === jobId);
  const answer = job?.trouble && answersFor(state, job.trouble).find(({ id }) => id === answerId);
  if (!job || !answer) return { state, says: '' };
  const lucky = answer.chance === undefined || roll < odds(state, answer.chance);
  const turn = feel(state, lucky ? answer : answer.otherwise!);
  let next = remember(applyEffects(advanceMinutes(state, turn.minutes ?? 0), turn.effects ?? {}), job, turn);
  const settled = changeJob(turn.moves ? moveAway(state, job, turn.minutes ?? 0) : job, turn);
  next = patchLife(next, 'gig', { bag: next.life.gig.bag.map(other => other.id === jobId ? settled : other) });
  return { state: next, says: turn.says, ends: turn.ends };
}
