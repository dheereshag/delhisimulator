import type { Who } from '../cast.ts';

/** What people say when he has filled their pot: the first time, the second, and the third, when something comes back. */
export const THANKS: Partial<Record<Who, readonly [string, string, string]>> = {
  phoolwati: ['Up to the brim. You listened to it on the way up, I saw you.', 'Again? Careful. Do a thing twice in this village and it is your job.', 'Here. Two onions and a lemon. I do not take water from a boy without giving him lunch.'],
  kamla: ['On the ground there. Not on the onions. Good.', 'You pull like somebody who has thought about it. My son pulls like the bucket owes him money.', 'Take these, they are the good ones. I sell the others.'],
  bimla: ['Thank you. I would write you a certificate, but the printer is thirsty as well.', 'I have told the council that somebody from the city carries water. They have asked for a photograph.', 'A bag of beans, from my own yard. It is not a bribe. I have looked it up.'],
  harpal: ['Thank you, young man. “Fewer drops”, not “less drops”. You spilt four.', 'A full bucket makes no noise. I have said that to children for forty-one years. You are the first who brought one.', 'My wife has sent potatoes. She says that anybody who draws water for a teacher must be hungry.'],
  dharampal: ['Put it in the shade. No, the other shade. That one is mine.', 'My brother and I used to race with two buckets. He won by spilling.', 'Radishes. Do not thank me. They came up by themselves.'],
};

export const DRANK = ['So cold that my teeth have introduced themselves.', 'It tastes of stone and of nothing else. I had forgotten that water could do that.', 'No filter, no bottle, no app. Just a rope.'] as const;
export const DRANK_HOT = ['Forty degrees up here and winter down there. I drank some winter.', 'I heard it go all the way down. I think that it hissed.'] as const;

/** The well gives everything back, a little edited. */
export const ECHOES = [
  ['Hello', 'Hello. Hello. Oh, it is you.'], ['Monday', 'Monday. Monday. No.'], ['Will it be all right?', 'All right. All right. Right.'], ['Promotion', 'Motion. Ocean. Shun.'], ['Rent', 'Rent. Rent. Rent. Rent.'],
] as const;

/** His own opinion of the job, by how much came up. */
export const verdict = (full: number): string => full >= 0.95 ? 'Not a drop over the edge. Somewhere a grandfather has nodded.' : full > 0.7 ? 'Most of it came with me.' : 'The well has kept its share. Slower next time.';
