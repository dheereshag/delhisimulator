import type { HowOut, Outcome } from './rally.ts';
import type { Tally } from './score.ts';

/** Something new each time, without repeating the last one. */
const last = new Map<readonly string[], string>();
export function oneOf(lines: readonly string[]): string {
  const fresh = lines.filter(line => line !== last.get(lines));
  const line = fresh[Math.floor(Math.random() * fresh.length)] ?? lines[0];
  last.set(lines, line);
  return line;
}

/** Shouted across the ground in very large letters. */
const OUT_SHOUTS: Record<HowOut, string> = {
  bowled: 'BOWLED!', caught: 'CAUGHT!', 'run out': 'RUN OUT!', 'six and out': 'SIX AND OUT!', 'broke 402': '402!', 'three dots': 'THREE DOTS!',
};

export function shoutFor({ boundary, window }: Outcome, { out, spared, runs }: Tally): string {
  if (window) return 'RUN!';
  if (spared === 'trial') return 'TRIAL BALL!';
  if (spared === 'owner') return 'HIS BAT!';
  if (out) return OUT_SHOUTS[out];
  if (boundary && runs) return boundary === 6 ? 'SIX!' : 'FOUR!';
  return runs >= 3 ? 'THREE!' : '';
}

/** With the baby asleep even a six is announced quietly. */
export const hush = (shout: string): string => shout && `(${shout.toLowerCase().replace('!', '')})`;

const OUR_OUT: Record<HowOut, readonly string[]> = {
  bowled: ['It kept low. It always keeps low.', 'The stumps were in the way.', 'I saw it. I just did not agree with it.'],
  caught: ['Straight to him. He was not even looking.', 'High, handsome, and in his hands.', 'I found the fielder. There are only five.'],
  'run out': ['There was a run there. For somebody.', 'We both said yes. We meant different things.', 'My fault. No, his fault. No, mine.'],
  'six and out': ['Six runs, one wicket, and a wall to climb.', 'Lovely shot. Now go and get it.'],
  'broke 402': ['Twelfth time this year. Nobody say my name.', 'She keeps the glass man on speed dial.'],
  'three dots': ['There is a queue, and I was in front of it.', 'Three dots. Like a message nobody finished.'],
};
const THEIR_OUT: Record<HowOut, readonly string[]> = {
  bowled: ['Through the gate, and the gate was shut.', 'Timber. The carpenter will be pleased.'],
  caught: ['Held it. My hands are more surprised than anybody.', 'Two hands, one ball, no argument.'],
  'run out': ['Direct, or near enough.', 'He said yes, then no, then nothing.'],
  'six and out': ['Six for them, and a wicket for us. I will take that.', 'Up he goes. Mind the wire.'],
  'broke 402': ['That was them, Mrs Khanna. Them.', 'For once it was not us.'],
  'three dots': ['Three in a row. Next, please.'],
};

const SIX = ['Somebody’s terrace has a ball now.', 'That is in another postcode.', 'Off the middle. I felt nothing at all.', 'It went over the wire. Even the pigeons moved.'];
const FOUR = ['Nobody moved. No need to.', 'Along the ground, as requested.', 'The wall says thank you.', 'Four, and I did not have to run.'];
const LEFT_ALONE = ['Well left. That is what I am calling it.', 'Watched it all the way. Watched it go.', 'Patience. That is what this is.'];
const MISSED = ['Good air. Nobody hits the air like I do.', 'The ball and I had different plans.', 'I was sure there was a ball in there somewhere.', 'Close. The bat went to the right place, on another day.'];
const STOPPED = ['Straight to somebody. There are only five of them.', 'Good shot, wrong address.', 'Hit well, stopped better.'];
const THEIR_SIX = ['That one is on the metro now.', 'I would like that ball back.'];

/** One line at the bottom about what just happened. */
export function remark(outcome: Outcome, tally: Tally, ours: boolean, swung: boolean): string {
  if (tally.spared === 'trial') return 'First ball is a trial. Everybody heard it agreed.';
  if (tally.spared === 'owner') return 'It is his bat, so he gets another go.';
  if (outcome.note) return `${outcome.note}.`;
  if (tally.out) return oneOf((ours ? OUR_OUT : THEIR_OUT)[tally.out]);
  if (outcome.window) return 'The window of 402. Nobody was ever here.';
  if (outcome.boundary === 6) return oneOf(ours ? SIX : THEIR_SIX);
  if (outcome.boundary === 4) return ours ? oneOf(FOUR) : 'Four. We were all looking at each other.';
  if (outcome.runs) return outcome.runs === 1 ? 'One.' : `${outcome.runs} runs.`;
  if (!ours) return 'Nothing off that one.';
  return oneOf(!swung ? LEFT_ALONE : outcome.way === null ? MISSED : STOPPED);
}

/** The other captain, when he has had enough of one shot. */
export const NOTICED = [
  'He goes there every time. You, stand there.', 'Left a bit. More. There. Now do not move.', 'We have seen that one. Somebody stand under it.', 'Same place again. Go and wait for it.',
] as const;
export const APPEALS = ['How was that?', 'Umpire!', 'That is out.', 'Did you see that?'] as const;
export const MRS_KHANNA = ['WHO WAS THAT?', 'I know your mothers!', 'Twelve windows! Twelve!', 'I can see you behind the car!'] as const;
export const BALCONY = ['Hit it, son!', 'Your food is getting cold!', 'Not towards the washing!', 'My grandson plays better!', 'Watch the plants!'] as const;
export const COLLIDED = ['“Mine!” “Mine!”', '“Yours!” “Yours!”', 'Both of them called for it.'] as const;
export const DROPPED = ['Butter fingers!', 'It was the sun!', 'Next one. Promise.', 'Sorry!'] as const;
