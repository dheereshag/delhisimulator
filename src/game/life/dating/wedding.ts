import type { OutfitId, SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { dressedUp } from '../enclave/wardrobe.ts';
import { tripOf } from '../journey.ts';
import { befriend, FRIENDS, hearts, type FriendId } from '../social.ts';
import type { SpotId } from '../stories/spots.ts';
import { awayFor } from './clock.ts';
import { feel } from './feelings.ts';
import { womanOf } from './people.ts';
import { ask, line, lines, type ActId, type Beat, type Part, type Script, type SetId } from './script.ts';
import { bondOf, datingOf, mark, patchDating, setBond, write, type Wedding, type WomanId } from './state.ts';

export type Size = Wedding['size'];
export interface Plan { name: string; about: string; guests: number; half: number; gifts: number; hour: number; at: SpotId; set: SetId; minutes: number }

/** Nobody looks back on the bill. The three are worth the same to everybody but the caterer. */
export const SIZES: Readonly<Record<Size, Plan>> = {
  court: { name: 'Court, and dinner for twelve', about: 'Three witnesses, one stamp, two tables pushed together', guests: 12, half: 7000, gifts: 4000, hour: 11, at: 'gate', set: 'court', minutes: 480 },
  garden: { name: 'Sixty people in the garden', about: 'String lights, one cook, chairs from the school', guests: 60, half: 30000, gifts: 16000, hour: 17, at: 'gardenGate', set: 'lawn', minutes: 660 },
  band: { name: 'A band, a horse and two hundred', about: 'You will be late to your own wedding. It is tradition', guests: 200, half: 70000, gifts: 38000, hour: 18, at: 'market', set: 'tent', minutes: 600 },
};
/** The court wants five days’ notice. So do the chairs. */
export const NOTICE = 5;
export const LONGEST = 21;

export interface Job { name: string; who: readonly FriendId[]; /** The one with whom it is certain to go wrong, and to be told for years. */ risky: FriendId; trouble: string; act: ActId; hint: string; sizes: readonly Size[]; saved: string; lost: string }
export const JOBS = {
  best: {
    name: 'Holds the rings', who: ['rohit', 'imran', 'chai_tapri', 'uncle'], risky: 'rohit', sizes: ['court', 'garden', 'band'], act: 'shelf', hint: 'The rings are in a book. Nobody knows which one',
    trouble: '{who} has turned white. He put the rings into a book, so that they would be safe. There are two hundred books.', saved: 'It was the cookery book. Page forty. “I knew it,” {who} says. He did not know it.', lost: 'You get married with two curtain rings. They are still in the drawer.',
  },
  food: {
    name: 'Looks after the food', who: ['aunty', 'chai_tapri', 'imran', 'general_store'], risky: 'chai_tapri', sizes: ['court', 'garden', 'band'], act: 'stoves', hint: 'The cook has gone home. The guests have not',
    trouble: '{who} has quarrelled with the cook about cardamom. The cook has left, and he has taken his hat. There are two pans on the fire.', saved: 'Nobody notices anything. An uncle asks for the name of the caterer. You give him your own.', lost: 'It is burned. {who} calls it “smoked”. By nine o’clock there is not a crumb of it left.',
  },
  photos: {
    name: 'Takes the photographs', who: ['kavya', 'mobile_shop', 'priya', 'neha'], risky: 'mobile_shop', sizes: ['court', 'garden', 'band'], act: 'photo', hint: 'Everybody in the picture, and everybody’s eyes open',
    trouble: '{who} has dropped the camera in the pudding. The spare one belongs to an uncle, and it is from 1987.', saved: 'It is the best picture of the entire day. A bit of pudding can be seen at the bottom left.', lost: 'It is a very good photograph of a tree. You can hear all of them laughing.',
  },
  music: {
    name: 'Looks after the music', who: ['imran', 'rohit', 'mobile_shop', 'neha'], risky: 'mobile_shop', sizes: ['garden', 'band'], act: 'dance', hint: 'The loudspeaker has died. There is still a drum',
    trouble: 'There is a bang, and it smells of toast. The loudspeaker is dead. {who} says that it was like that already. Two hundred eyes turn to you.', saved: 'You two began, and now everybody is clapping in time. {who} finds the fuse at midnight. Nobody wants it.', lost: 'You fall over the bride’s cousin. The bride’s cousin falls over the cake. It is the loudest applause of the evening.',
  },
} as const satisfies Record<string, Job>;
export type JobId = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as JobId[];
export const jobOf = (id: JobId): Job => JOBS[id];
export const jobsFor = (size: Size): JobId[] => JOB_IDS.filter(id => jobOf(id).sizes.includes(size));

/** Whoever knows him at all may be asked, except the bride. */
export const mayHelp = (state: SimState, id: JobId, bride: WomanId): FriendId[] =>
  jobOf(id).who.filter(friend => friend !== bride as string && (hearts(state, friend) >= 1 || friend === jobOf(id).who[0] || friend === jobOf(id).risky));

const nameOfFriend = (id: string): string => FRIENDS[id as FriendId] ?? id;

export function engage(state: SimState, who: WomanId): SimState {
  if (datingOf(state).wedding) return state;
  return patchDating(state, { wedding: { who, size: 'court', day: state.day + NOTICE, paid: 0, jobs: {}, part: 0, score: 0 } });
}

export function plan(state: SimState, change: Partial<Pick<Wedding, 'size' | 'day'>>): SimState {
  const { wedding } = datingOf(state);
  if (!wedding || wedding.paid) return state;
  const day = Math.max(state.day + NOTICE, Math.min(state.day + LONGEST, change.day ?? wedding.day));
  return patchDating(state, { wedding: { ...wedding, ...change, day } });
}

export function appoint(state: SimState, job: JobId, friend: FriendId): SimState {
  const { wedding } = datingOf(state);
  if (!wedding || !mayHelp(state, job, wedding.who).includes(friend)) return state;
  return patchDating(state, { wedding: { ...wedding, jobs: { ...wedding.jobs, [job]: friend } } });
}

/** The first day that is possible, or the one he has chosen. */
export const weddingDay = (state: SimState, { day }: Wedding): number => Math.max(day, state.day + NOTICE);

/** He has a plane ticket for that day already. */
export function abroadOn(state: SimState, day: number): boolean {
  const trip = tripOf(state);
  return !!trip && day >= trip.from && day <= trip.until;
}

/** What is missing before the cards can go out, or null. */
export function cannotInvite(state: SimState): string | null {
  const { wedding } = datingOf(state);
  if (!wedding) return 'Nobody has said yes yet';
  if (wedding.paid) return 'The cards are out';
  if (abroadOn(state, weddingDay(state, wedding))) return 'You are abroad on that day';
  const open = jobsFor(wedding.size).filter(id => !wedding.jobs[id]);
  if (open.length) return `Nobody ${jobOf(open[0]).name.toLowerCase()} yet`;
  return state.balanceInr < SIZES[wedding.size].half ? 'Your half is more than you have' : null;
}

/** His half is due with the cards. Hers has been paid since Tuesday. */
export function invite(state: SimState): SimState {
  if (cannotInvite(state)) return state;
  const wedding = datingOf(state).wedding!;
  const { half } = SIZES[wedding.size];
  const day = weddingDay(state, wedding);
  const paid = applyEffects(patchDating(state, { wedding: { ...wedding, day, paid: half } }), { cash: -half });
  return write(paid, wedding.who, 'I have paid my half and I have cried at the printer’s. The man gave me a discount. Our names are on it. Both of them. Next to each other.');
}

export const weddingToday = (state: SimState): boolean => {
  const { wedding } = datingOf(state);
  return !!wedding?.paid && wedding.day === state.day;
};
/** He was not there. It is moved by a week, and nobody lets him forget it. */
export function postpone(state: SimState): SimState {
  const { wedding } = datingOf(state);
  if (!wedding?.paid || state.day <= wedding.day) return state;
  const moved = patchDating(state, { wedding: { ...wedding, day: state.day + 7 } });
  return feel(write(moved, wedding.who, 'Everybody was there. I said that you were ill, and your mother said “since birth”. It is in a week. Same place. I am very hurt, and I am going to be there.'), wedding.who, { trust: -10, comfort: -8 });
}

// --- The day itself ---

/** The job that goes wrong is the one with the shakiest hands on it, and there is always one. */
export function trouble({ size, jobs }: Wedding): JobId {
  const all = jobsFor(size);
  return all.find(id => jobs[id] === jobOf(id).risky) ?? all[(Object.values(jobs).join('').length) % all.length];
}

const fill = (text: string, who: string): string => text.replaceAll('{who}', nameOfFriend(who));

const OPENING: Record<Size, readonly string[]> = {
  court: ['* The marriage office. Room 4. In front of you stands a couple in tracksuits, behind you a man who only wants to register a goat.', 'The clerk: Three witnesses. That is one, two... is the dog a witness?', '* Mum has come on the night train with a tin of sweets on her lap. She did not sleep, so that nobody would sit on it.'],
  garden: ['* There are lights in the trees. Mishra uncle has put the chairs in rows, and measured them. Mum is showing everybody a photograph of you in the bath.', 'Guddi: You look nice. I am only going to say it once, so listen. ...I am crying because of the onions.'],
  band: ['* Eighteen men in red, a generator on wheels, and a horse called Minister of Finance. You are supposed to be there at seven. It is seven.', 'Guddi: The horse has eaten your list. I think that it agrees with it.'],
};
const LENT = '* Rohit has lent you his suit. One pocket is sewn shut. He says that you are better off not knowing.';
const CHAIRS: Record<Size, readonly string[]> = {
  court: ['* Two tables have been pushed together at Food Street. There are twelve of you, and then there are thirty, because the entire street has heard.', '* Mum dances with the momo man. It gets late. In the end there are only two of you, and one plate.'],
  garden: ['* Four in the morning. The lights are still on. You two are stacking the chairs, because the school needs them back at eight.', '(warm) Fifty-eight. Fifty-nine. ...One is missing.', '* Raghu is asleep on it. You leave him the chair. You put a blanket over him.'],
  band: ['* Four in the morning. The band has gone, the horse has gone, somebody’s grandfather is still dancing. You two sit on the edge of the stage with your shoes off.', '(warm) I have shaken two hundred hands. I did not know eighty of them. Did you?', '> I thought that they were yours.'],
};

const STAMP: Record<Size, string> = {
  court: '* The stamp comes down. It is much louder than you had expected.',
  garden: '* The man from the marriage office has brought his stamp and his daughter. It comes down on a garden table, and two pigeons leave.',
  band: '* The stamp comes down. The trombone takes that for his sign.',
};

const vows = (woman: { name: string; vow: string }, size: Size): Beat[] => [
  { quiet: 4, text: 'It gets quiet, all the way to the back.' },
  line(`(warm) ${woman.vow}`),
  ask('vow', '* Now it is your turn. You had learned something by heart. It is gone.', [
    ['“I promise to say it when I am wrong, and to do the pan”', ['(laugh) Everybody heard that. There are witnesses.', '* Somewhere at the back, Mum says: “The PAN!”'], { trust: 6, comfort: 4 }],
    ['“I came to this city with one bag. I would like to go home with you”', ['* She does not say anything. She does up your top button, although it was done up already.'], { interest: 6, comfort: 6 }],
    ['“I had a speech. I would rather just look at you for a moment”', ['* She lets you. It is a long moment. The man with the stamp waits.'], { comfort: 8, trust: 4 }],
  ]),
  line(STAMP[size]),
  line('* She gives you a kiss on the cheek. Two hundred years of aunties breathe out.'),
];

/** What he stands there in. Nobody gets married in a T-shirt, even if somebody has to lend him something. */
export const groomIn = (state: SimState): OutfitId => dressedUp(state) ? state.outfit : 'suit';

/** The day in parts, so that it can be taken up again where it was left. */
export function ceremony(state: SimState): Script | null {
  const { wedding } = datingOf(state);
  if (!wedding) return null;
  const { size, who } = wedding;
  const woman = womanOf(who);
  const job = jobOf(trouble(wedding));
  const helper = wedding.jobs[trouble(wedding)] ?? job.risky;
  const parts: Part[] = [
    { talk: [...lines(OPENING[size]), ...(dressedUp(state) ? [] : [line(LENT)])] },
    ...(size === 'band' ? [{ act: 'procession', hint: 'Stay behind the band. Do not lose the horse, and do not ride over the trombone' } as Part] : []),
    { talk: lines(['* ' + fill(job.trouble, helper), '> Give me ten minutes.']) },
    { act: job.act, hint: job.hint },
    { talk: vows(woman, size) },
    ...(size === 'court' || job.act === 'dance' ? [] : [{ act: 'dance', hint: 'She leads. Then you do. Then nobody does' } as Part]),
    ...(job.act === 'photo' ? [] : [{ act: 'photo', hint: 'Everybody in the picture, and everybody’s eyes open' } as Part]),
    { talk: [...lines(CHAIRS[size]), { quiet: 8, text: 'It gets light over the roofs. Neither of you says anything.' }, line('(warm) So. ...What are we having for breakfast?')] },
  ];
  return { title: `${woman.name} and you`, place: SIZES[size].set, parts };
}

/** How the rescue went, for the album. */
export function rescued(wedding: Wedding, quality: number): string {
  const job = trouble(wedding);
  return fill(jobOf(job)[quality >= 0.45 ? 'saved' : 'lost'], wedding.jobs[job] ?? jobOf(job).risky);
}

export function wed(state: SimState, score: number): SimState {
  const { wedding } = datingOf(state);
  if (!wedding) return state;
  const { who, size, jobs } = wedding;
  const { gifts, minutes } = SIZES[size];
  const home = setBond(mark(state, who, 'home'), who, { stage: 'married', quarrel: null, datedOn: state.day, dates: bondOf(state, who).dates + 1 });
  const done = patchDating(home, { wedding: null, plan: null, married: { who, day: state.day, size, score } });
  const thanked = Object.values(jobs).reduce((next, friend) => befriend(next, friend as FriendId, 40), done);
  return applyEffects(awayFor(thanked, minutes), { cash: gifts, fun: 60, hp: 15, mood: 'happy', stats: { photos: 1 } });
}
