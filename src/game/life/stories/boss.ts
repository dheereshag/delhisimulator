import type { Person } from './types.ts';

export const boss: Person = {
  about: 'Runs Skyline’s twelfth floor. Has a secret with roots',
  birthday: 33,
  hello: {
    ask: 'You are out of your chair, so this must be the evening. I am not your boss after six. I am merely taller.',
    replies: [
      ['“Good evening, sir”', 'Good evening. You see, that worked. It can be done without a calendar invitation.', 2],
      ['“What do I call you after six?”', 'Nobody has asked before. I would have to look at my passport.', 2],
    ],
  },
  talks: [
    { id: 'tie', say: 'This tie has attended four hundred and eleven meetings. In two of them something was decided.', replies: [
      ['What was decided?', 'That there would be a further meeting. And a biscuit. The biscuit was carried out.', 2],
      ['You could leave it at home', 'I tried. On the stairs I felt as if somebody had taken my name off the door.', 1],
    ] },
    { id: 'mail', say: 'I write “noted” under every letter. My wife has begun to say it at home. I told her that I love her. “Noted,” she said. With a full stop.', replies: [
      ['What did you do?', 'I escalated. I have done the washing-up.', 2],
      ['She has a sense of humour', 'She has all of ours. I gave her mine to look after, in 2004.', 2],
    ] },
    { id: 'names', say: 'I have forty-one people on that floor, and I know the name of every one of them. I only say “you there” because I am afraid of getting it wrong. I got it wrong once. She was in tears. So was I, but in the lift.', replies: [
      ['Say it anyway', '[your name]. Is that right? ...There. That was not so bad. [your name]. Hm.', 2],
      ['I had thought you did not know', 'That is what they all think. It keeps the average down, on both sides.', 1],
    ] },
    { id: 'retire', say: 'Eleven years to my pension. I have a little counter for it on my telephone. It has a picture of a beach on it. I do not like the beach. It came with the counter.', replies: [
      ['What would you put there instead?', '... A shed. Quite a small one. With a window, and a smell. Forget that I said that.', 2],
      ['Eleven years go quickly', 'You are twenty-something. For you they do.', 1],
    ] },
    { id: 'young', say: 'When I was your age I wanted to be a botanist. My father asked what one earns with that. I said: “Ferns.” He did not laugh. It was not a joke, either.', replies: [
      ['It is a good answer', 'It was, wasn’t it? I have thought about it for thirty years, and I would say it again.', 2],
      ['It is not too late', 'It is exactly as late as it is. But thank you. Usually people say that with a brochure in their hand.', 2],
    ] },
    { id: 'lift', say: 'Yesterday I was stuck in the lift with nine colleagues. Forty minutes. It was the best meeting for years. Nobody had a slide.', replies: [
      ['What did you talk about?', 'Soup. For forty minutes. I have learned more about my staff than in eleven appraisals.', 2],
      ['Were you afraid?', 'Only when the doors opened. Then everybody was suddenly looking at his shoes again.', 2],
    ] },
    { id: 'raise', say: 'If you are about to ask about money: I have a face for that. I will show it to you, so that you know it. ...There.', replies: [
      ['It is a good face', 'I practise it in the mirror. It also works on dogs, and on my brother-in-law.', 2],
      ['I only wanted to say hello', 'Hello. ...Is that all? You are a dangerous man.', 2],
    ] },
    { id: 'soil', when: ({ told }) => told('boss', 1), say: 'You are looking at my fingernails. That is soil. If anybody asks, it is toner.', replies: [
      ['How is number seven?', 'Eleven centimetres. She has two leaves more than on Friday. I nearly announced it to the entire floor.', 2],
      ['Toner. Of course', 'Good man. You are going to go far. You will stay, I mean. Please.', 2],
    ] },
  ],
  notices: {
    birthday: 'There was a card. Forty-one signatures. One of them has signed twice, and I know who it was. You need not go red.',
    festival: 'A holiday. I got up at six, put on my tie, and stood in the hall. My wife took it off me again like a leash.',
    formal: 'A pressed shirt. After six. For whom are you making this difficult?',
    dirty: 'I have just learned something about open-plan offices. We ought to keep the windows.',
    rain: 'Rain. Do you know what that does for the roots? For the... routes. The routes to work. Bad for the routes.',
    late: 'It is late. If I write to you now, please do not read it until morning. I only write so that I can put it down.',
    tired: 'You are tired. Go home. That is not a trick. I know that it sounds like one.',
    sick: 'You are ill. You are not to come in tomorrow. I am saying that to your face, without a form.',
  },
  idle: ['Noted.', 'I have a very important appointment. With a bench.', 'We will take this further. In the lift.', 'Have a good evening. That is an instruction. No. A wish. I get them mixed up.'],
  loves: ['plant', 'notebook'], likes: ['tea', 'scarf'],
  thanks: ['For me? Without an occasion? (He looks round to see whether anybody from the office is about.) This is the nicest thing that has ever not been in the budget.', 'That is... I am going to put that on my desk, and if anyone asks I will say that it is equipment.', 'Thank you. I shall have to declare it. To my wife.'],
  perks: [
    { hearts: 3, label: 'How do you do that, a career?', note: 'Advice from the twelfth floor, every 3 days · Smarts go up', every: 3, says: 'Arrive five minutes early, and bring one sentence with you. Everybody else brings ten slides. They always remember the sentence.', effects: { xp: { smarts: 45 } } },
    { hearts: 6, label: 'About that report, sir', note: 'He approves the small bonus, once a week · +₹250', every: 7, says: 'I have looked at it. There was a full stop missing, and otherwise I was impressed. You will find something in your account. Do not thank me. I get a rash.', effects: { cash: 250 } },
    { hearts: 9, label: 'Is there anything ripe?', note: 'Tomatoes from the twelfth floor, once a week · +4 meals', every: 7, says: 'These are the small ones. They look like nothing, and then you bite. I say that about some of my staff.', effects: { groceries: 4, fun: 6 } },
  ],
  story: [
    {
      title: 'Strictly confidential', hearts: 2, invite: 'Please come to the plant nursery after office hours. This is not a work matter. Delete this message. Regards. (Skyline, 12th floor.)',
      steps: [
        { do: 'meet', at: 'plants', hours: [18, 22], goal: 'Meet the boss at the plant nursery, after 6 PM', beats: [
          { '*': 'He is standing behind a banana tree, in his suit, with a tray of seedlings in his arms. He has sunglasses on. It is evening.' },
          'You have not seen me. These are for a friend. He is also in management.',
          { me: 'Are those tomatoes, sir?' },
          { ask: 'They are eleven tomatoes. They have names. That is, numbers. They have numbers. I need somebody I can trust. Or somebody whose appraisal I have not signed yet.', replies: [
            ['“Which one is the favourite?”', 'One does not have favourites. Number seven. Do not let the others hear it.', 2],
            ['“What does your friend want with them?”', 'My friend has a glass roof on the twelfth floor that nobody has gone up to since the building was opened. And a watering can in the filing cabinet, under W.', 2],
          ] },
        ] },
      ],
    },
    {
      title: 'Under W', hearts: 4, invite: 'I am at a conference for one day. The subject is “synergy”. Somebody has to talk to number seven. You know where the can is. Delete this message.',
      steps: [
        { do: 'errand', at: 'plants', prompt: 'Buy a bag of good earth · ₹120', price: 120, icon: 'soc-soil', hours: [8, 21], goal: 'Get a bag of good earth from the nursery', beats: [{ '*': '“For the gentleman with the sunglasses?” says the gardener. “Tell him: not so much water. He is drowning them with affection.”' }] },
        { do: 'meet', at: 'metro', hours: [18, 22], goal: 'Report to him by the tech park, after 6 PM', beats: [
          'Well? How are they? You can speak openly, I have looked behind the pillar.',
          { me: 'Seven has a flower. The gardener says that you give them too much water.' },
          'A flower? While I was AWAY? I have been sitting for eight hours in front of a man who said “low-hanging fruit”, and all that time I had a flower.',
          { ask: 'Too much water. So. One means well, and then the leaves go yellow. Do you find that I do that at work?', replies: [
            ['“Sometimes. Eleven messages before nine”', 'Eleven. Yes. That is not water, that is a flood. ...Thank you. Nobody ever says that to me. They say “great point”.', 2],
            ['“Only with the reports, sir”', 'You are being polite. You have gone yellow too, I can see it from here.', 1],
          ] },
        ] },
      ],
      gives: { fun: 6 },
    },
    {
      title: 'The letter in the drawer', hearts: 6, invite: 'In case you should have a moment. The garden pavilion, after seven. I shall not be wearing a tie, so please do not walk past me.',
      steps: [
        { do: 'meet', at: 'pavilion', hours: [18.5, 23], goal: 'The boss is at the old pavilion in the garden, after 6:30 PM', beats: [
          { '*': 'Without a tie he looks like his own brother, who had an easier life.' },
          'I have been carrying this about since 2019. “I hereby resign.” It is a good letter. I have improved it every winter. By now it hardly has any adjectives.',
          { ask: 'I take it out, I read it, I put it back. Then I sign forty-one holiday forms. What does one do with a letter like that?', replies: [
            ['“Hand it in”', 'And who will sign the holiday forms then? They would get somebody with a dashboard. No. I have looked at them, up there, from the plants. They need me a little. It is annoying.', 2],
            ['“Maybe it is not about leaving”', 'What is it about, then? ... “I hereby.” I have never been there. By there, I mean. I have always been only in the meeting. Good heavens.', 2],
          ] },
          { '*': 'He takes a pen out of his jacket, crosses out a word, and holds the paper up to the lamp. “I hereby re-sign,” it says now. He laughs so suddenly that a duck complains.' },
        ] },
      ],
    },
    {
      title: 'Vegetable day', hearts: 8, invite: 'Sunday bazaar. I have a stand. I have a STAND. Everybody can know it now. You may keep this message.',
      steps: [
        { do: 'meet', at: 'bazaar', on: 'sunday', hours: [8, 20], goal: 'Visit the boss at the Sunday bazaar', beats: [
          { '*': 'A camping table with a tablecloth. Eleven boxes, labelled and in alphabetical order. Behind them there is a man in a full suit and an apron, more nervous than you have ever seen him in front of the board.' },
          'Grown on the twelfth floor. By forty-one people! I put up a list by the coffee machine, “Who would like to water?”, and it was full in an hour. Reception is in charge of the basil. I have been thrown out of the basil.',
          { ask: 'And they TALK up there. About soup. Nobody has a slide. I ought to have done it years ago, and I was hiding behind a banana.', replies: [
            ['“A kilo, please”', 'Eighty rupees. No. Wait. You do not pay. You held the can. ...What is your surname, actually? I would like to get it right on the box.', 2],
            ['“Did number seven come as well?”', 'She stays up there. She has retired. She has a window, and a smell.', 2],
          ] },
          { '*': 'A small girl holds out a coin, and he bends down and explains to her at length what the difference is between the red one and the very red one. He is not looking at his watch. He is not wearing it.' },
        ] },
      ],
      gives: { fun: 18, groceries: 2, mood: 'happy' },
    },
  ],
};
