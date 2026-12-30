import type { Person } from './types.ts';

export const mishra: Person = {
  about: 'Retired postman, still on his round',
  birthday: 3,
  hello: {
    ask: 'Mishra. Thirty-four years with the post office. I know every door on this road, and which of them bites. You are Room 11. Nobody has ever written to Room 11.',
    replies: [
      ['“My mother might”', 'Then I will look out for it. I do not deliver any more, you understand. I only look out.', 2],
      ['“People send messages now”', 'Yes. And has one of them ever smelled of the kitchen it was written in?', 1],
    ],
  },
  talks: [
    { id: 'roses', say: 'I sent two hundred and fourteen people a rose this morning. With a poem. Eleven of them have blocked me. The poem was by me.', replies: [
      ['Which poem?', '“The sun has risen. So have I. Do not forget your vitamin D.” It is meant to be read slowly.', 2],
      ['Maybe send fewer', 'Fewer. Hm. And how does one decide who does not get a good morning?', 1],
    ] },
    { id: 'round', say: 'Eleven kilometres, every day but Sunday. My legs still go. I only come along to see that they do not get lost.', replies: [
      ['What is the best street?', 'The one with the fewest letters. There, they still ask you in.', 2],
      ['Do you never rest?', 'I tried. I sat in a chair for one whole week in 2017. My wife asked me who the man in the chair was.', 2],
    ] },
    { id: 'dogs', say: 'Nine bites in thirty-four years. The tenth dog walked with me for six years. You never know which one it is going to be, so you have to greet them all.', replies: [
      ['Good advice for people too', 'It was about people. The dogs are only there so that nobody feels meant.', 2],
      ['Did it hurt?', 'Only the trousers. The post office replaces the trousers. It is the last thing they still do well.', 1],
    ] },
    { id: 'handwriting', say: 'From the handwriting you know everything. Round letters, good news. Pressed hard, money. And if it leans, somebody was crying and has written it on their knee.', replies: [
      ['What did you do with those?', 'I knocked. Instead of the slot. So that somebody was standing there when it was opened.', 2],
      ['What does mine say?', 'You have written nothing for months except your name on forms. It has begun to look like a form.', 2],
    ] },
    { id: 'grandson', say: 'My grandson is four. In Melbourne. He thinks I live in the telephone. He said to his mother: let Grandpa out, he is hungry.', replies: [
      ['What did you say to him?', 'That I have a very nice view from in here.', 2],
      ['You should visit him', 'Nineteen hours. I have looked it up. I look it up on Fridays.', 1],
    ] },
    { id: 'bench', say: 'My wife used to say that I have walked to the moon by now, and never brought anything back.', replies: [
      ['Is it true? The moon?', 'I worked it out. A third of the way. I told her, I have only gone for milk.', 2],
      ['She sounds funny', 'She was the funny one. I only repeat it. I repeat it as well as I can.', 2],
    ] },
    { id: 'uniform', say: 'I still have the bag. Leather. It holds eleven kilos of other people. Now it holds my umbrella, and the umbrella is not even grateful.', replies: [
      ['Lend it to me for work', 'You would put a computer into it. It would not understand. But it was kind of you to ask, it likes to be asked for.', 1],
      ['What was the oddest thing in it?', 'A live chicken. Correct stamps, correct address. She got the letter as well.', 2],
    ] },
    { id: 'voice', when: ({ told }) => told('mobile_shop', 3), say: 'I have listened to it again. Forty-one seconds. Now I hear a bus in it as well. The 47A. She must have let it go, to catch me.', replies: [
      ['That is a long run', 'In house slippers! Every time I hear it, I walk a little slower. In case.', 2],
      ['Say nothing and walk with him a little', 'Yes. That way. That is the corner.', 2],
    ] },
  ],
  notices: {
    birthday: 'My birthday! You know who else remembers? The bank. They sent me a rose. I know now how that feels.',
    festival: 'On holidays there were always twice as many letters, and at every door something to eat. I went home sideways.',
    dirty: 'I have carried cheese through a heatwave, young man. And still I notice you.',
    rain: 'Neither snow nor rain. That was the Americans. Ours said: “If it is raining, use your judgement.”',
    fog: 'In fog like this I once delivered a whole street to the wrong street. They got to know each other.',
    formal: 'Buttons! A man with buttons can knock at any door.',
    leg: 'A stick! Now you are a colleague. Left foot first, then the news.',
    dog: 'Ah, she has chosen her round. Good evening, madam.',
    early: 'Up before the milk. That is when the road belongs to us.',
  },
  idle: ['I must be getting on. Nobody is waiting, but one never knows.', 'Good morning. I have already said it, but it keeps.', 'Number 38 has painted the door. I do not approve. I will get used to it.', 'Walk on the shady side. That is all the philosophy I have for today.'],
  loves: ['notebook', 'scarf'], likes: ['tea', 'book'],
  thanks: ['A parcel! For ME. Do you know how many I have carried? Wait. I want to do this slowly.', 'With paper and everything. I will keep the paper. My wife kept the paper.', 'Thank you. It is the hand it came by. I always said so.'],
  perks: [
    { hearts: 3, label: 'What would you do, uncle?', note: 'A piece of advice every 2 days · Smarts go up', every: 2, says: 'Knock twice. The first time they think it is the wind. That goes for everything.', effects: { xp: { smarts: 25 }, fun: 4 } },
    { hearts: 6, label: 'Which way would you walk?', note: 'The old postman’s round, every 3 days · Fitness goes up', every: 3, says: 'Behind the water tank, along the wall, never the front. My calves were famous, in the department.', effects: { xp: { fitness: 45 }, energy: -5 } },
    { hearts: 9, label: 'Is there any post for me?', note: 'He has kept something for you, once a week · +₹100', every: 7, says: 'An envelope. No sender. I would say that somebody pressed hard, and that he has round letters. Do not look at me.', effects: { cash: 100, fun: 8 } },
  ],
  story: [
    {
      title: 'Good morning, everybody', hearts: 2, invite: 'Good morning! May your day be like a clean window. P.S. Is this thing working? P.P.S. Can you come? Mishra.',
      steps: [
        { do: 'meet', at: 'market', hours: [7, 20], goal: 'Look at Mishra uncle’s telephone, on the market road', beats: [
          'Two hundred and fourteen people. I press here and they all have a rose. It is the same as my old round, and I do not even have to put on shoes.',
          { me: 'And who writes back?' },
          'The bank. And a man called Unknown. He writes “stop”. I send him an extra one.',
          { ask: 'You have a face as though something was wrong with it.', replies: [
            ['“Try writing to only one”', 'One. With the name on it. Like a letter. Who? Wait. The lady from number 12, she had the operation. I will ask about the operation.', 2],
            ['“They might be busy, uncle”', 'Two hundred and fourteen busy people. In my time there was always one at home.', 1],
          ] },
          { '*': 'He types with one finger, looking up between the words, the way other people cross a road. Four minutes later it hums.' },
          'She has answered. She has answered with WORDS.',
        ] },
      ],
    },
    {
      title: 'How to be seen', hearts: 4, invite: 'My grandson wants to SEE me. I have pressed something and now I am a potato. Help.',
      steps: [
        { do: 'work', at: 'park', hours: [8, 20], prompt: 'Teach Mishra uncle to make a video call', work: { verb: 'calls', count: 5 }, goal: 'Meet him at the children’s park and teach him to video call', beats: [
          { me: 'Not the ear, uncle. You are showing him your ear.' },
          'It is a good ear. It has listened to a great deal.',
          { '*': 'Melbourne appears. A very small boy looks at them for a long time. “Grandpa,” he says, “you have got LEGS.”' },
          { ask: 'What do I do now? What do people DO on this thing?', replies: [
            ['“Show him where you are”', 'This is a slide. This is a crow. That is a man who has lost his shoe. Yes! A real one! I will ask him.', 2],
            ['“Tell him a story”', 'Once there was a chicken who had correct stamps. No, it is true. Sit down. Are you sitting?', 2],
          ] },
          { '*': 'They go twice round the park. The boy steers. “Left, Grandpa. Now down. Now see the crow again.”' },
        ] },
      ],
      gives: { xp: { charm: 25 }, fun: 8 },
    },
    {
      title: 'The one I did not deliver', hearts: 6, invite: 'There is something in the bag that I should have shown to somebody long ago. Early is best. Before I think better of it.',
      steps: [
        { do: 'meet', at: 'market', hours: [6, 12], goal: 'Meet Mishra uncle in the morning, before noon', beats: [
          'One letter. In thirty-four years, one. August 1991. The ink had run and I could not read the number. I thought: tomorrow. And then there was a tomorrow every day.',
          { ask: 'I dried it on the stove. I know the street now, I have known it since about 1995. By then I was ashamed.', replies: [
            ['“Then let us take it there”', 'Now? With you? On foot. It has to be on foot.', 2],
            ['“They may have moved”', 'That is what I told myself. It is a very comfortable sentence. I have sat in it for thirty years.', 2],
          ] },
        ] },
        { do: 'along', at: 'flats', hours: [6, 21], goal: 'Go with him to Yamuna Apartments', lines: ['Not so fast. It has waited since 1991, it can wait for my knee.', 'That used to be a well. That used to be a cinema. That used to be me, on a bicycle.', 'If nobody opens, we go home and have tried. If somebody opens, you talk.'], beats: [
          { '*': 'A woman of about fifty opens. She reads the envelope before he can say anything. “That is my sister’s writing,” she says. “From the hostel.”' },
          { '*': 'She laughs at the second line. “She owes me eleven rupees, it says here.” And then: “She is coming on Sunday. I am going to ask her for it.”' },
          'She laughed. All these years I have been carrying it like a stone, and there were eleven rupees in it.',
        ] },
      ],
      gives: { mood: 'happy' },
    },
    {
      title: 'The round', hearts: 8, invite: 'Would you walk with me this evening? I will explain when we have got there. It is not far. It was never far.',
      steps: [
        { do: 'along', from: 'market', at: 'busStop', hours: [15, 22], goal: 'Walk with Mishra uncle to the bus stop, after 3 PM', lines: ['She came out at ten past five. I came round the corner at ten past five. For four months we were both surprised.', 'I never had a letter for her. I had to buy a newspaper and pretend that it was post.', 'Here. This was the kerb. It was lower. Or I was higher.'], beats: [
          { '*': 'He sits down on the left side of the bench, and puts the scarf on the right.' },
          'You thought that I walk up and down because I cannot stop. But you see, it goes past here. Twice a day. That is all it is.',
          { ask: 'Do you find that foolish?', replies: [
            ['“No”', 'No. She would have. She would have said: Mishra, get a hobby. And then she would have come out at ten past five.', 2],
            ['Sit down with him, beside the scarf', 'Not there, that is taken. Here. Yes. Now the bus comes, and we do not get on.', 2],
          ] },
          { '*': 'The 47A comes. The driver raises one hand from the wheel, as he does every day. The doors open. The doors close.' },
        ] },
      ],
      gives: { fun: 8 },
    },
    {
      title: 'Room 11', hearts: 10, invite: 'I have been made aware of an irregularity. In thirty-four years and seven more, Room 11 has not had one letter. I am looking into it.',
      steps: [
        { do: 'errand', at: 'store', prompt: 'Buy paper, an envelope and a stamp · ₹15', price: 15, icon: 'soc-letter', hours: [8, 21], goal: 'Get him there first: buy something to write on, at Mr. Gupta’s', beats: [{ '*': 'You write it on the counter, between the soap and the scales. It takes four tries. It leans a little.' }] },
        { do: 'meet', at: 'market', hours: [7, 20], goal: 'Give Mishra uncle his letter', beats: [
          { '*': 'He looks at the envelope. Mr. R. K. Mishra, The Market Road. He turns it over, and back again, and weighs it in his hand.' },
          'Correctly stamped. Pressed hard. And it leans.',
          { ask: 'I will not open it here. One does not open it in front of the postman.', replies: [
            ['“I am not the postman”', 'You brought it by hand, on foot, to the right man. What else is there to it?', 2],
            ['“Take your time”', 'I have carried four million of these. Do you know, I never once knew what it is like at the other end.', 2],
          ] },
          'Here. This came for you. I had been going to put it through the door, but then I thought: no. Knock.',
          { '*': 'To Room 11, Lane No. 9. In round letters. Inside there is one sentence. “Good morning, my boy.” It is addressed to only one person.' },
        ] },
      ],
      gives: { fun: 25, mood: 'happy' },
    },
  ],
};
