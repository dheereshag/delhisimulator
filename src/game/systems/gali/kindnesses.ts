import type { NeighbourId } from '../../art/gali/neighbours.ts';
import type { Cue } from '../../audio.ts';
import { affords, type Effects } from '../../life/effects.ts';
import { didToday, digging, keep, keeps, kindness, lend, loanDue, respectBy, SHUTTER, takeBack, TIERS, waterOn } from '../../life/lane.ts';
import type { SimState } from '../../types.ts';
import type { Work } from './handwork.ts';
import { inClass } from './routine.ts';

/** A small thing that can be done for somebody, once a day, while they are standing there. */
export interface Kindness {
  id: string;
  who: NeighbourId;
  prompt: string;
  when?: (state: SimState) => boolean;
  work?: Work;
  points: number;
  effects?: Effects;
  say: string;
  /** What they say when it went wrong. It still counts for something. */
  spoilt?: string;
  /** For the few that change more than an opinion. They happen once, so the whole lane hears of it. */
  change?: (state: SimState) => SimState;
  /** Said before he puts down more than small change. */
  ask?: string;
  cue?: Cue;
}

const between = (from: number, to: number) => ({ minuteOfDay }: SimState): boolean => minuteOfDay >= from && minuteOfDay < to;
const known = (tier: 1 | 2 | 3) => ({ life }: SimState): boolean => life.gali.respect >= TIERS[tier].at;

export const KINDNESSES: readonly Kindness[] = [
  { id: 'bucket', who: 'kanta', prompt: 'Carry a bucket for Kanta', when: ({ minuteOfDay }) => waterOn(minuteOfDay), work: { verb: 'balance', seconds: 3 }, points: 3, cue: 'pour', effects: { xp: { fitness: 2 } },
    say: 'Upstairs, second door, Mrs Bose. She will pretend she did not need it.', spoilt: 'Half a bucket is also a bucket. The other half is the lane’s.' },
  { id: 'needle', who: 'qadir', prompt: 'Thread his needle', work: { verb: 'catch', times: 1 }, points: 3, cue: 'tick',
    say: 'First time! I have been asking that needle since morning. Sit, sit, you are making me look slow.', spoilt: 'It is a very small hole. Do not take it personally, I do.' },
  { id: 'ticket', who: 'harbans', prompt: 'Buy a ticket · ₹1', points: 2, effects: { cash: -1, fun: 0.02 }, cue: 'tick',
    say: 'One adult, to the main road. Keep it for the inspector. He is also me, but later.' },
  { id: 'grass', who: 'ramphal', prompt: 'Hold the grass for Curly', work: { verb: 'hold', seconds: 1.8 }, points: 2, effects: { fun: 0.04 }, cue: 'crunch',
    say: 'Flat hand. Flat. There. You have ten fingers, most people start with ten.' },
  { id: 'over', who: 'pinky', prompt: 'Bowl her an over', when: between(900, 1140), work: { verb: 'catch', times: 3 }, points: 3, effects: { fun: 0.08, xp: { fitness: 5 } }, cue: 'bat-hit',
    say: 'That one turned! It hit a brick, but it turned. Same time tomorrow.', spoilt: 'Nineteen off the over. I am not saying the number again. Nineteen.' },
  { id: 'class', who: 'baldev', prompt: 'Take the class for him', when: ({ day, minuteOfDay }) => inClass(day, minuteOfDay), work: { verb: 'calls', count: 5, memory: true }, points: 3, effects: { xp: { smarts: 8 } }, cue: 'cheer',
    say: 'Twelve nines, and nobody cried. Pinky asked if there is a thirteen. You have started something.', spoilt: 'They have corrected you. All three of them. It is the best lesson they have had this month.' },
  { id: 'books', who: 'baldev', prompt: 'Sort the books with him', when: between(540, 1130), work: { verb: 'turns', count: 10 }, points: 3, effects: { xp: { smarts: 6 } }, cue: 'pop',
    say: 'Novels here, law there, and this one has a pressed flower in it, so it goes nowhere.', spoilt: 'You have put poetry under iron. It has happened to better poets.' },
  { id: 'shutter', who: 'shabnam', prompt: `Lend her ₹${SHUTTER.amount.toLocaleString('en-US')} for a shutter`, when: state => !state.life.gali.loan && known(1)(state), points: 0, effects: { cash: -SHUTTER.amount }, change: lend, cue: 'coin',
    ask: 'A shutter is two thousand. I have the wall, the shop and the customers. I am only missing the part that goes up and down.',
    say: `Three weeks. I have written it on the wall, where I can see it and so can you.` },
  { id: 'repaid', who: 'shabnam', prompt: 'Ask how the shop is', when: loanDue, points: 3, change: takeBack, cue: 'coin',
    say: 'All of it. Count it. No, count it, I want to watch somebody count money I paid back.' },
  { id: 'photo', who: 'lovely', prompt: 'Sit for her signboard', when: state => known(1)(state) && !keeps(state, 'photo'), work: { verb: 'creep', seconds: 3 }, points: 5, change: state => keep(state, 'photo'), cue: 'shutter',
    say: 'Do not smile. Do not NOT smile. There. You are outside my shop for ever now, before and after.', spoilt: 'You blinked. I like it. Everybody blinks in this light.' },
  { id: 'curtain', who: 'lovely', prompt: 'Hold the mirror for a bride', when: between(960, 1230), work: { verb: 'hold', seconds: 2.4 }, points: 2, cue: 'tick',
    say: 'Higher. She has stopped crying. Either it is the mirror or it is your face, and I do not mind which.' },
  { id: 'ask-ashok', who: 'ashok', prompt: 'Take a message to Alok', points: 1, cue: 'tick', say: 'Tell him his pipe drips on my side. Tell him politely. Tell him it is not from me.' },
  { id: 'tell-alok', who: 'alok', prompt: 'Pass on the message', when: state => didToday(state, 'ask-ashok'), points: 3, effects: { xp: { charm: 4 } }, cue: 'tick',
    say: 'Politely? He said politely? Is he ill? Go back and ask if he is ill. No, do not. I will send tea.' },
  { id: 'bag', who: 'leela', prompt: 'Carry her bag to the door', work: { verb: 'hold', seconds: 1.4 }, points: 3, cue: 'stamp',
    say: 'Twelve hours, and the only person who carried anything for me is you. Good night. Good morning. Whichever.' },
  { id: 'instalment', who: 'firoz', prompt: 'Look at the last receipt with him', when: state => state.day >= 30 && !keeps(state, 'paid'), points: 5, effects: { fun: 0.08, mood: 'happy' }, change: state => keep(state, 'paid'), cue: 'stamp',
    say: 'Nil. Read it to me. Balance, nil. Read it again, slower, my wife is listening from upstairs.' },
  { id: 'wash', who: 'firoz', prompt: 'Help him wash the rickshaw', when: between(400, 500), work: { verb: 'turns', count: 10 }, points: 2, cue: 'splash',
    say: 'She shines. Six people are going to sit on it and not one will say so. I will know.' },
  { id: 'lamp', who: 'omprakash', prompt: 'Hold the ladder for the dead lamp', when: state => known(2)(state) && !keeps(state, 'bulb'), work: { verb: 'hold', seconds: 4 }, points: 7, change: state => keep(state, 'bulb'), cue: 'tick',
    say: 'There. Forty watts. Do you know, I had forgotten that the wall is green.' },
  { id: 'tea', who: 'omprakash', prompt: 'Bring him a tea · ₹10', when: ({ minuteOfDay }) => minuteOfDay >= 1230 || minuteOfDay < 300, points: 2, effects: { cash: -10 }, cue: 'slurp',
    say: 'Hot. Good. That is two hours of staying awake, in a glass.' },
  { id: 'crew-tea', who: 'rekha', prompt: 'Tea for the crew · ₹40', when: ({ day }) => digging(day), points: 4, effects: { cash: -40 }, cue: 'pour',
    say: 'Four glasses. Nobody has ever brought four. They usually bring one, and give it to me.' },
  { id: 'shirt', who: 'presser', prompt: 'Have your shirt ironed · ₹6', points: 1, effects: { cash: -6, fun: 0.03, mood: 'happy' }, cue: 'sizzle',
    say: 'Stand still, I will do it on you. That was the joke. Take it off. Behind the tree, please, this is a street.' },
  { id: 'trim', who: 'barber', prompt: 'Have your neck shaved · ₹20', points: 1, effects: { cash: -20, fun: 0.04 }, cue: 'tick',
    say: 'Clean. Do not turn your head quickly for an hour, or it will look like everybody else’s.' },
  { id: 'count', who: 'gudiya', prompt: 'Play one round of hide and seek', when: between(950, 1110), work: { verb: 'creep', seconds: 3 }, points: 2, effects: { fun: 0.07 }, cue: 'cheer',
    say: 'Found you! You hid behind me! Nobody has ever hidden behind me!', spoilt: 'I can see your bag. Your bag is very bad at this.' },
];

/** What could be done for somebody right now, if anything. Whatever costs money waits until he has said good morning. */
export function offerFrom(who: NeighbourId, state: SimState): Kindness | null {
  const ready = ({ id, when, effects = {} }: Kindness): boolean =>
    !didToday(state, id) && (when?.(state) ?? true) && affords(state, effects) && (!effects.cash || didToday(state, 'talk-' + who));
  return KINDNESSES.find(each => each.who === who && ready(each)) ?? null;
}

export function giveTo(state: SimState, { id, points, effects, change }: Kindness, clean: boolean): SimState {
  const earned = clean ? points : Math.min(1, points);
  if (!change) return kindness(state, id, earned, effects);
  // The loan moves its own money.
  return respectBy(kindness(change(state), id, 0, id === 'shutter' ? {} : effects), earned);
}
