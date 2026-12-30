import type { HouseId } from '../../life/gym.ts';
import type { Beat } from './drill.ts';
import type { MoveId } from './stations.ts';

/** Hari counts in tens. He has never got past forty, and it is always ten when he stops. */
const HARI = ['Ten.', 'Twenty.', 'Thirty. Who wants tea?', 'Where was I? Ten.', 'Twenty.', 'That was a good one. Ten.', 'Thirty. Forty.', 'Ten. Good place to stop.'] as const;
const TANVI = ['One.', 'Two. Same speed.', 'Three.', 'Four. Breathe.', 'Five.', 'Six. Look at you.', 'Seven.', 'Eight. And we are done.'] as const;

const COUNTS: Partial<Record<HouseId, readonly string[]>> = { popular: HARI, fittown: TANVI };

/** Every so many repetitions, where there are too many to count aloud. */
const EVERY: Partial<Record<MoveId, number>> = { row: 3, treadmill: 12, cycle: 1, rope: 8, battle: 11, plank: 1000, spot: 1000 };

/** After somebody has said eleven. */
const HARI_PAST_TEN = ['Eight.', 'Nine.', 'Ten.', 'Eleven.', 'Twelve. Look at that.', 'Thirteen.', 'Fourteen. She would have stopped me by now.', 'Fifteen.'] as const;

export function counted(house: HouseId, move: MoveId, reps: number, past = false): string | null {
  const every = EVERY[move] ?? 1;
  const list = past && house === 'popular' ? HARI_PAST_TEN : COUNTS[house];
  return list && reps % every === 0 ? list[(reps / every - 1) % list.length] : null;
}

const FAULTS: Partial<Record<Beat['type'], Record<HouseId, string>>> = {
  half: { popular: 'Half a lift is a whole mistake.', fittown: 'All the way. That one was a rumour.', twentyfour: 'That was half.' },
  jerk: { popular: 'You are not starting a scooter. Slack first.', fittown: 'Take the slack out, then stand up.', twentyfour: 'Slack first.' },
  spot: { popular: 'I have it. You have it. We have it.', fittown: 'I am only touching it. This is you.', twentyfour: 'Got you. I am on my break anyway.' },
};
export const onFault = (house: HouseId, { type, words }: Beat): string | null => FAULTS[type]?.[house] ?? words ?? null;

const ENDS: Record<HouseId, readonly [bad: string, fair: string, good: string]> = {
  popular: ['Take some off. The iron is not offended.', 'That will hold. It is not pretty, but neither is a gate.', 'Clean weld. Nothing to file.'],
  fittown: ['Half the weight, twice the care. Tomorrow.', 'Good work. Slower on the way down and it is great.', 'I would put that in a video, if I made videos.'],
  twentyfour: ['Nobody saw that.', 'Not bad for this hour.', 'The machine says well done. It says that to everybody. I mean it.'],
};
export const verdict = (house: HouseId, value: number): string => ENDS[house][value > 0.72 ? 2 : value > 0.4 ? 1 : 0];

/** His mother, on the floor, on speaker. He is not going to win this. */
export const MOTHER: readonly (readonly [at: number, words: string])[] = [
  [0.3, 'Why are you breathing like that?'], [3, 'Exercise? Lying down? I have been doing that for years.'], [6.5, 'All right. Put your hips down before your back hurts.'],
];

export const VICKY = ['Do not film it.', 'I did not know it went this low.', 'My arms never told me about legs.', 'That one was me. Was it me?', 'Again tomorrow? Without the phone.'] as const;

/** What the bar thinks of his plans, before he has picked it up. */
export const feelOf = (strain: number): string => strain < 0.5 ? 'a warm-up' : strain < 0.72 ? 'about right' : strain < 0.92 ? 'heavy' : strain < 1.08 ? 'very heavy' : 'a brave idea';
