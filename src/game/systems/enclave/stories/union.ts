import { enclaveOf, everDid } from '../../../life/enclave.ts';
import { vouch } from '../../../life/enclave/club.ts';
import type { SimState } from '../../../types.ts';
import type { Beat, Who } from './types.ts';

/** Whose names Hemlata needs, and what they say while they look for a pen. */
export const SIGNERS: Partial<Record<Who, readonly [says: string, more: string]>> = {
  savita: ['My feet have been here longer than the fountain. Where do I sign?', 'I have polished nine hundred chairs. I would like to try one.'],
  joyce: ['The boy asked me why I eat standing up. I said it was good for the heart.', 'Give me the pen.'],
  bashir: ['I have a seat. It has a steering wheel in front of it, but it is a seat. I will sign for the others.', 'Put me twice. Nobody checks but me.'],
  rukmini: ['I hold the register of everybody who may come in. I am not in it.', 'There. Now I am in yours.'],
  irfan: ['I park two hundred chairs a day with engines on them.', 'With pleasure, and with my good signature.'],
};
export const NAMES_NEEDED = 4;
export const signed = (state: SimState): number => Object.keys(enclaveOf(state).did).filter(id => id.startsWith('sign-')).length;
export const hasSigned = (state: SimState, who: Who): boolean => everDid(state, 'sign-' + who);

/** A hundred and forty people keep this place shining, and there is nowhere for one of them to sit down. */
export const union: readonly Beat[] = [
  {
    who: 'hemlata', next: 'The housekeepers stand in the service lane at midday and before supper',
    says: [
      'Do not sit there. Nobody may sit there. That is more or less the whole story.', '> It is a wall.', 'It is a resident’s wall. There are a hundred and forty of us, one tap, and a rule about shade.',
      'Kevin at Number 1 has a pass for the residents’ lift. Kevin is a dog.', '> What do you want them to do?', 'Chairs. Water. One gate for everybody. I have a sheet of paper, and it has one name on it, and it is mine.',
      'You talk to everybody. Four more names, and it stops being a complaint and starts being a letter.',
    ],
    gain: { xp: { smarts: 4 } },
  },
  {
    who: 'hemlata', next: state => signed(state) < NAMES_NEEDED
      ? `Names for Hemlata’s letter: ${signed(state)} of ${NAMES_NEEDED}. Ask people who work here` : 'Take the names back to Hemlata, in the service lane', when: state => signed(state) >= NAMES_NEEDED,
    says: ['Five names. I have read it over and over, and it still says five.', 'There is one more I want, and he will be difficult, because he agrees with us.', 'He has stood at that gate for thirty-one years. Ask the captain of the guard.'],
    gain: { xp: { charm: 8 } },
  },
  {
    who: 'mahipal', next: 'Ask the guard at the main gate to sign Hemlata’s letter',
    says: ['A chair. For me.', 'I have stood since before the wall was dry. I should not know what to do with a chair.'],
    ask: {
      title: 'He has read the letter twice, holding it far away', options: [
        { label: 'You could begin by looking at it.', says: ['Hm.', 'My father was a farmer. He sat down in the evening, and that was how we knew it was evening.', 'Give me that pen.'], gain: { xp: { charm: 10 } } },
        { label: 'Your knees would know.', says: ['My knees are not authorised to speak to the public.', 'They say thank you. Give me that pen.'], gain: { xp: { charm: 8 } } },
      ],
    },
  },
  {
    who: 'pearls', next: 'Somebody has to put the letter before the residents’ committee. Mrs. Talwar walks Kevin by the dog garden',
    says: [
      'Chairs? For whom?', '> For Savita. Who works for you.', 'Savita has been with me for nineteen years. She has never mentioned a chair.', '> She polishes eleven of them.',
      'Kevin has a chair. It has his name on it.', 'Nineteen years, and I do not know where she sits. What an ugly thing to learn from a man with a delivery bag.', 'Leave the letter with me. The committee is afraid of me, and it is time that was useful.',
    ],
    then: state => vouch(state, 'talwar'), gain: { xp: { charm: 10 } },
  },
  {
    who: 'hemlata', next: 'Hemlata has news in the service lane',
    says: [
      'Passed. Eleven to two. The two were worried about the look of it.', 'One gate for everybody. One register. A bench, a roof over it, and a machine that makes cold water.', 'And chairs. Look at them. We have been standing around them for an hour.',
      '> Why is nobody sitting?', 'savita: You first.', 'No, you.', 'Oh, for goodness’ sake. All together, then.',
    ],
    gain: { mood: 'happy', fun: 15, xp: { charm: 15, smarts: 5 } },
    news: { title: 'One gate', text: 'Riders and housekeepers come in by the front now. The guard has a chair, and visits it.' },
  },
];
