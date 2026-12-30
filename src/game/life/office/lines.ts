import type { CompanyId } from '../../companies.ts';
import type { LeaveRequest } from './state.ts';

type Voice = 'base' | 'warm' | 'exact' | 'loud';

/** Bosses who sound alike share a drawer. */
const VOICES: Record<CompanyId, Voice> = {
  base: 'base', kettle: 'warm', northgate: 'exact', chai: 'loud', limitless: 'loud', metro: 'exact', papaya: 'loud',
  atlas: 'exact', sector: 'exact', sunrise: 'warm', bharat: 'warm', evening: 'warm',
};
export const voiceOf = (id: CompanyId | 'idle'): Voice => id === 'idle' ? 'base' : VOICES[id];

export const pick = <T>(list: readonly T[], roll: number): T => list[Math.min(list.length - 1, Math.floor(roll * list.length))];

const ANSWERS: Record<LeaveRequest['answer'], Record<Voice, readonly string[]>> = {
  approved: {
    base: ['Go. Bring sweets, not photographs.', 'Approved. I also had plans once.', 'Take it. If you answer one email I will be disappointed.'],
    warm: ['Of course. Why are you still here?', 'Go, go. The work will wait. It has nowhere to be.', 'Approved. Somebody should enjoy that weather.'],
    exact: ['Approved. The reason was adequate and the timing was good.', 'Yes. You asked early. More people should ask early.', 'Granted. I have moved two arrows.'],
    loud: ['Approved. If you open your laptop I will know.', 'Go! Be a person! Report back!', 'Yes. Take me with you. No, stay on the call.'],
  },
  half: {
    base: ['Half. Then everybody is unhappy, and that is fair.', 'I can give you half a yes.'],
    warm: ['Let us split it. You go late, I complain a little.', 'Half now. Do not tell the others I can be bargained with.'],
    exact: ['I can release fifty percent of you.', 'Half. I have done the sum twice.'],
    loud: ['Half! Final offer! I am terrible at this!', 'Meet me in the middle. The middle is after lunch.'],
  },
  refused: {
    base: ['Everyone wants that day. Even that day would like a day off.', 'No. I have a list, and you are underneath it.', 'Next month. It is a better month.'],
    warm: ['If you go, I am you. And I am bad at it.', 'Not this week. I am sorry. I mean that, which is rare here.', 'Find one person to cover, then ask me again.'],
    exact: ['Sound reason. Your timing is an outlier.', 'No. Three people are already not here.', 'Declined. You have leave. Think of it as a medal.'],
    loud: ['Launch week. Ask me when I have slept.', 'Can it not be some other week? Any other week?', 'No! And I hate that I am the person who says no!'],
  },
  discuss: {
    base: ['Let us discuss. My door is always open. It is a glass door.', 'Come and see me. Bring the calendar.'],
    warm: ['Come and talk. Bring tea, two sugars.', 'Hm. Sit down with me for a minute.'],
    exact: ['Your request raises questions. Bring answers.', 'We should align on this.'],
    loud: ['Quick chat? It is never quick, is it.', 'Let us circle back. I also do not know what it means.'],
  },
  lost: {
    base: ['The system has no record of a request, or of you.', 'It was sent to an Aman in Accounts. He is delighted.'],
    warm: ['It is somewhere between two trays. Send it again?', 'My screen says “pending since 1974”.'],
    exact: ['Attachment missing. The attachment was the request.', 'Your form was the old form. The new form is also old.'],
    loud: ['We changed the leave tool this morning. Sorry. New tool!', 'It went to spam. So did my own.'],
  },
};

export const refusalLines = (id: CompanyId | 'idle', answer: LeaveRequest['answer'], roll: number): string => pick(ANSWERS[answer][voiceOf(id)], (roll * 7.3) % 1);

const LATE: Record<Voice, readonly string[]> = {
  base: ['Good morning. In which country?', 'There was traffic yesterday as well.', 'I also came by traffic. I came on time by traffic.', 'You are early for tomorrow.'],
  warm: ['Sit down, breathe. Then tell me it was the bridge.', 'I was worried. Then I was annoyed. I am back to worried.', 'Your chair asked about you.'],
  exact: ['The truck left at eight. It also lives far away.', 'Eleven minutes. I am not angry. I am only counting.', 'You are late with ninety-five percent confidence.'],
  loud: ['You missed stand-up. We stood.', 'Late! Fine! Run!', 'I told them you were in the building. I did not say which building.'],
};
const SUNNY: Record<Voice, readonly string[]> = {
  base: ['Sit, sit. Biscuit?', 'I noticed nothing wrong this week. I looked.'],
  warm: ['You look like a man who slept. Good.', 'I have told head office you exist. It was a compliment.'],
  exact: ['Six days, six on time. I noticed. That is all.', 'I have no comments. Please frame this.'],
  loud: ['Zero bugs. I checked twice, out of fear.', 'You are my favourite. Do not tell the favourites.'],
};
const WORD: Record<Voice, readonly string[]> = {
  base: ['This is not a warning. That is next week.'],
  warm: ['Between us. Somebody is counting, and it is not me. Yet.'],
  exact: ['I would prefer not to finish writing this. Help me.'],
  loud: ['I argued for you for an hour. Help me win.'],
};

export const lateLine = (id: CompanyId | 'idle', roll: number): string => pick(LATE[voiceOf(id)], roll);
export const sunnyLine = (id: CompanyId | 'idle', roll: number): string => pick(SUNNY[voiceOf(id)], roll);
export const quietWord = (id: CompanyId | 'idle'): string => WORD[voiceOf(id)][0];
