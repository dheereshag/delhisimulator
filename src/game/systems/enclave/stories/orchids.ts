import { isOpenDay } from '../../../life/enclave.ts';
import { vouch } from '../../../life/enclave/club.ts';
import { keep } from '../../../life/lane.ts';
import type { Beat } from './types.ts';

/** A hundred flowers, all with names, and one person who knows them. */
export const orchids: readonly Beat[] = [
  {
    who: 'shirin', next: 'The old lady at Number 7 is at her gate in the morning and before supper',
    says: [
      'You are looking at my gate. People usually look at the other ones.', '> There was a smell. A good one.',
      'That is Margaret. She opened this morning. I have told nobody, because there is nobody.',
      'I have a hundred of them. You may come in and see. Wipe your feet. It is not for the floor.',
    ],
    gain: { mood: 'happy', fun: 4 },
  },
  {
    who: 'shirin', next: 'Help Mrs. Vaid with the watering, in the glasshouse at Number 7',
    says: ['Good, you have hands. Mine have retired without me.', 'A little, then wait, then a little. They hate enthusiasm.'],
    work: { verb: 'catch', times: 3 },
    after: [
      'Margaret taught me bridge. The yellow one is Mr. Pinto, who ran the post office. That row is my old street.', '> They are all named after people?',
      'After people who left. One way or the other. The spotted one is my husband.', 'He also needed a great deal of light and never once said so.',
    ],
    gain: { fun: 5, xp: { charm: 6 } },
  },
  {
    who: 'shirin', next: 'Look in on Mrs. Vaid again',
    says: [
      'My son telephones on Sundays at four. He asks whether I need anything, and I say no.', 'It takes four minutes. We are both extremely polite.',
    ],
    ask: {
      title: 'She is looking at the telephone', options: [
        { label: 'Tell him about Margaret.', says: ['He would think I was lonely.', '> Are you?', 'Pass me the spray bottle, please.', 'Yes. Pass me the spray bottle.'], gain: { xp: { charm: 8 } } },
        { label: 'Ask him for a fifth minute.', says: ['What would one do with a fifth minute?', '> That is usually where the talking starts.', 'I shall write that down. I shall not use it. I shall write it down.'], gain: { xp: { charm: 6 } } },
        { label: 'Say nothing and hold the ladder.', says: ['You are restful. Most people fill a room with themselves.'], gain: { energy: 4, xp: { charm: 6 } } },
      ],
    },
  },
  {
    who: 'shirin', next: 'Number fifty-seven has fallen over in the glasshouse',
    says: ['Fifty-seven has gone over. Hold the roots and do as I say, exactly when I say it.'],
    work: { verb: 'calls', count: 5 },
    after: [
      'There. You came back, you know. People say that they will.', 'Where you live, how many would notice if you did not come home?',
      '> All of them. By nine. By ten there would be a search party and a meal.', 'And here thirty houses have cameras, and nobody has seen me since March.',
      'Is it very loud, your lane?', '> There is one tap and a great many opinions.', 'How lovely.',
    ],
    then: state => vouch(state, 'shirin'), gain: { fun: 6, xp: { charm: 6, smarts: 4 } },
  },
  {
    who: 'shirin', next: 'On an open day, bring the lane to the glasshouse', when: ({ day }) => isOpenDay(day),
    says: [
      'I opened the door as you said. I expected nobody, and I was a little afraid of being right.', 'kanta: Who planted these? They are too close together. So are we, and look at us.',
      'I did, madam.', 'kanta: This one is sulking. Give it cold tea and stop looking at it.', 'I have read a whole shelf of books, and none of them says that.',
      'kanta: Books live alone.', 'pinky: Is it true that this one is somebody’s husband?', 'It is. Say good afternoon to him. He likes to be asked.',
    ],
    after: ['There have been sixty people in here. I counted. I ran out of names.'],
    gain: { mood: 'happy', fun: 12 },
    news: { title: 'The glasshouse is full', text: 'Mrs. Vaid ran out of biscuits, and sent for more, and ran out again.' },
  },
  {
    who: 'shirin', next: 'Mrs. Vaid has kept one flower without a name',
    says: [
      'My son rang on Sunday. I told him about sixty strangers and a husband who drinks cold tea.', 'It took fifty minutes. He is coming in the spring. He asked what to bring, and I said shoes that can get wet.',
      'The hundredth never had a name. I was keeping it for somebody, and I did not know for whom.', 'It is called Lane No. 9. Your friend with the tea will know where to put it.', '> She will tell you that it is in the wrong pot.',
      'I am counting on it. I am expected on Tuesday, at the tap, at half past five. I have bought a bucket.',
    ],
    then: state => keep(state, 'orchid'), gain: { mood: 'happy', fun: 15, xp: { charm: 15 } },
    news: { title: 'Orchid no. 100', text: 'It stands on Kanta’s step now, in the wrong pot, and has never looked better.' },
  },
];
