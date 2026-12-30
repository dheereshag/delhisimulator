import type { Person } from './types.ts';

export const neha: Person = {
  about: 'Best kite in Uttam Nagar. Studying for the bar',
  birthday: 45,
  hello: {
    ask: 'You are standing on my argument. The paper. Under your shoe. Section fourteen. I am Neha. I am going to be a lawyer in the spring, so be careful how you answer.',
    replies: [
      ['“I plead guilty to the shoe”', 'You plead first and ask afterwards. We are going to have to work on you.', 2],
      ['“What does section fourteen say?”', 'That everybody is equal. It has a footprint on it now. I might leave it. It is a good illustration.', 2],
    ],
  },
  talks: [
    { id: 'lease', say: 'Did you read your rental agreement before you signed it? All of it? Look at me. You are looking at a pigeon.', replies: [
      ['There was an agreement?', 'It is the piece of paper she hit the fly with. You signed the back.', 2],
      ['The first page', 'Good. Then you have rights up to the staple.', 2],
    ] },
    { id: 'win', say: 'I have cut eleven kites this week. Three belonged to children. Do not look at me like that. One day they will meet somebody who lets them win, and they will not know why it feels so bad.', replies: [
      ['Has anybody let you win?', 'Once. An uncle. I was seven. I have not spoken to him since, and he comes every winter.', 2],
      ['They are children', 'They are eight, they are out for my blood, and they use glass. Respect them.', 2],
      ['I would let you win', 'Take that back. No, really. Take it back now, and we will both forget it.', 0],
    ] },
    { id: 'rohit', say: 'Rohit? I have nothing to say about Rohit. He was run out for four on Sunday because he was shouting. I happened to be looking out of the window. For two hours.', replies: [
      ['Which window?', 'The one with the... It is a window. In a wall. Next question.', 2],
      ['You two should talk', 'He talks. The whole district can hear him talking. That is not where the gap is.', 2],
    ] },
    { id: 'chamber', say: 'My senior called me “young lady” in court today. The judge called me “young lady”. The stenographer has written it down twice. I have asked for a copy.', replies: [
      ['What do you do with it?', 'I am collecting them. When I have a hundred I will frame them and hang them over his chair. My chair. I meant my chair.', 2],
      ['Say something to him', 'I did. I won the case. It took him the entire lift to work out that that was my answer.', 2],
    ] },
    { id: 'string', say: 'Show me your hands. No cuts. So either you are very good or you have not tried yet. I can already guess which.', replies: [
      ['Teach me', 'Rule one: let go. Everybody pulls. The wind has more patience than you have, so let it do the pulling, and wait for the moment when it needs to breathe.', 2],
      ['I am careful', 'Careful. Hm. That is what it says on kites that never went up.', 1],
    ] },
    { id: 'coffee', say: 'I have learned three hundred pages, slept four hours and just put salt in my tea. I drank it. I did not want to give it the satisfaction.', replies: [
      ['That is very you', 'It is, isn’t it? I ought to be worried. Pass me the biscuits, please. I am in the middle of defeating something.', 2],
      ['Take one evening off', 'I will. In the spring. You may write it down. I have.', 1],
    ] },
    { id: 'mother', say: 'My mother always wanted a doctor. So I said to her: a lawyer is like a doctor, only that the patient is always the other one. She has told it to the whole building. She thinks it is a compliment.', replies: [
      ['Is it?', 'I have not decided. Ask me when I have had my first patient.', 2],
      ['Mine wanted an engineer', 'And what did she get? No. Do not say it like that. Say it again and stand up straight.', 2],
    ] },
    { id: 'kite', say: 'Do you know what is best about it? Not the cutting. After that. When it is loose, it is quiet for a second. Everybody looks up, and nobody owns it.', replies: [
      ['And then?', 'And then twelve children run for it across four roofs, and I have to go down and be sensible.', 2],
      ['I had not taken you for a poet', 'You may not quote me. I will deny it. I am trained for that.', 2],
    ] },
    { id: 'window', when: ({ told }) => told('rohit', 3), say: 'The glass is in. It is crooked. He put it in by himself, and whistled the whole time. You can see the cricket ground much too well now.', replies: [
      ['Crooked is a style', 'It is a draught. I have put a book against it. The one on family law. I do not want to hear anything about that.', 2],
      ['You could put it straight', 'I could.', 2],
    ] },
  ],
  notices: {
    birthday: 'You are the fourth to say it, and the first who did not say “already”. You may sit down.',
    festival: 'A public holiday. The courts are shut, justice is having a lie-in. So the roof is open.',
    dirty: 'I could have you removed under two different sections. Three, if the wind turns.',
    rain: 'Wet string, no wind and a chapter on drainage law. I have used up all of my luck for today.',
    formal: 'You look like a defendant whose mother is in the front row. It is a good look. Judges like that.',
    leg: 'Who was it? Do you have the number plate? Do you have WITNESSES? Sit down, I will get a pen.',
    broke: 'You are counting coins in your pocket. I can hear it. Tea is on me. It is not charity, it is a retainer.',
    happy: 'You have won. I can smell it. Against whom?',
    tired: 'You are swaying. If you go down, go down on the side with the notes, they are softer.',
    kurta: 'In that you look like somebody’s good cousin. It suits you. It is a trap, but it suits you.',
  },
  idle: ['Four hundred pages. I love you all. Go away.', 'Objection. I cannot remember to what. I am very tired.', 'You may stay if you hold this open. With your thumb. And do not breathe on the footnotes.', 'Tomorrow. I will argue with you tomorrow, as a treat.'],
  loves: ['kite', 'book'], likes: ['notebook', 'tea'],
  thanks: ['Is this a bribe? I would like it to be one. It is EXACTLY right. I am not going to cry, I am a professional.', 'Accepted. Exhibit A. It is going to go on the shelf where I can see it from the desk.', 'Thank you. I will be fair to it.'],
  perks: [
    { hearts: 3, label: 'What do I do with my hands?', note: 'Grip and string, every 2 days · Charm and smarts go up', every: 2, says: 'Two fingers. Not a fist, you are not hitting it. And let go before you want to. That is all there is to kites, and to most conversations.', effects: { xp: { charm: 20, smarts: 20 }, fun: 4 } },
    { hearts: 6, label: 'Read this letter for me', note: 'She finds money you were owed, once a week · +₹180', every: 7, says: 'They have charged you for a “convenience”. Whose? I have asked them that. In writing. Here is your money, and an apology. The apology was my idea.', effects: { cash: 180 } },
    { hearts: 9, label: 'My landlady and the calendar', note: 'The rent waits 3 days longer, once every 2 weeks', every: 14, says: 'Force majeure. I told her that it means “the boy has had a bad week”. She said that is what she had thought.', does: 'grace' },
  ],
  story: [
    {
      title: 'Case number one', hearts: 2, invite: 'I need a client. An invented one. My brother has run away, and the cat did not appear for the second hearing. Neha.',
      steps: [
        { do: 'meet', at: 'tables', hours: [19, 23], goal: 'Meet Neha at the Food Street tables, after 7 PM', beats: [
          'You are accused of having parked a buffalo on a public road. Do not laugh. I will get the prosecution as well. I am very good as the prosecution.',
          { ask: 'Accused! Where were you on the evening of the fourth?', replies: [
            ['“With the buffalo”', 'NO. Never say that! Never! ...Although. If you were with her, she was not parked. She was accompanied. Oh, that is excellent.', 2],
            ['“I would like to speak to my lawyer”', 'At last. Somebody has listened. I am so moved that I have forgotten the next question.', 2],
            ['“What buffalo?”', 'She is standing behind you, she is chewing your statement, and the judge has seen it. We are lost.', 1],
          ] },
          { '*': 'The next table begins to take sides. The dumpling man speaks for the buffalo. At half past nine a retired judge, who had only wanted chickpeas, acquits everybody.' },
          'You are a terrible client. You are far too honest, and you wave your hands about. Same time next week?',
        ] },
      ],
      gives: { fun: 10 },
    },
    {
      title: 'Forty questions', hearts: 4, invite: 'I learn best when I am walking and somebody is mean to me. You are not mean. We will make do. Bring shoes.',
      steps: [
        { do: 'along', from: 'tables', at: 'temple', hours: [17, 23], goal: 'Meet Neha at the Food Street tables and walk her to the Sikh temple, after 6 PM', lines: ['Contract! Offer, acceptance and a consideration. Like buying a samosa. Next!', 'Negligence. You owe your neighbour care. Who is my neighbour? Everybody I ought to have thought of. I find that lovely. Why does nobody tell people that? NEXT!', 'Do not nod. When you nod, I think that I know it.'], beats: [
          'Forty. All right. All forty! I have never had all forty! Did you help? Did you do something with your eyebrows?',
          { ask: 'Be honest with me. Do you think that I am going to pass?', replies: [
            ['“I do not know”', 'Good. Thank you. Everybody says “of course”. My mother has already told the milkman. You are the first one who has let me be afraid, for a moment.', 2],
            ['“Of course”', 'Yes. That is what they say. It weighs four kilos, that “of course”. Never mind. You meant well.', 0],
            ['“You argued a buffalo free”', 'I DID. Nobody can take that away from me. It was a unanimous verdict.', 2],
          ] },
        ] },
      ],
      gives: { xp: { smarts: 40 } },
    },
    {
      title: 'The night before', hearts: 6, invite: 'Tomorrow is the exam. I do not want to talk about it. I do not want to be told anything. But I should not mind if there was somebody there.',
      steps: [
        { do: 'errand', at: 'stalls', prompt: 'Buy two teas and something warm · ₹70', price: 70, icon: 'soc-tea', hours: [16, 23], goal: 'Get something warm from the Food Street stalls', beats: [{ '*': '“For the lawyer?” The man wraps up a third piece. “This one is for the judge,” he says. “You never know.”' }] },
        { do: 'meet', at: 'pavilion', hours: [18, 24], goal: 'Neha is at the old pavilion in the garden, after 6 PM', minutes: 40, beats: [
          { '*': 'She has no books with her. She looks at the tea, and moves over. You sit down. A frog says something. Nobody objects.' },
          { ask: 'Do not say anything.', replies: [
            ['(Say nothing)', '...', 2],
            ['“Okay”', 'That was something. ...It is all right. Stay.', 1],
          ] },
          { '*': 'After half an hour she takes a kite out of her bag, a small one, badly folded. She has written all the sections on it, in tiny letters. She lets it up on ten metres of string, and there it stands, over the water, in the dark.' },
          'So. Now I have let go of it. If I need it tomorrow, I will know where it is.',
        ] },
      ],
      gives: { fun: 10, energy: 4 },
    },
    {
      title: 'The first patient', hearts: 8, invite: 'I HAVE PASSED. I have passed, I have passed. And I have a client. A real one. He pays in tea. Come this evening, I need somebody to wave his hands about.',
      steps: [
        { do: 'meet', at: 'stall', hours: [18, 21], goal: 'Meet Neha at Raghu’s stall, after 6 PM', beats: [
          { chai_tapri: 'She says that I am her client. I have told her that I cannot pay. She says it is in the contract that I do not have to.' },
          'Every tea stall on this road has the same letter in a drawer. Nobody told them there was a counter where they could object. It closes in nine days. So I have brought a table.',
          { '*': 'It is a folding table. On the front is a piece of cardboard. ADVOCATE, it says. Under it, smaller: Sit down first.' },
          { ask: 'My senior says that you cannot make a living with that. He has a leather chair.', replies: [
            ['“And what do you say?”', 'That his chair has wheels and still he has not come here with it.', 2],
            ['“How many are there?”', 'Thirty-one. On this road alone. The first one brought his grandmother along, and a pumpkin. I do not know which one of them was the evidence.', 2],
          ] },
          { '*': 'By nine there is a queue as far as the sweet shop. Rohit is holding a lamp over the table. He has been holding it for two hours. He has not shouted once.' },
        ] },
      ],
      gives: { friends: { chai_tapri: 25, rohit: 15 } },
    },
    {
      title: 'Let go', hearts: 10, invite: 'On your roof, on mine, it does not matter. No: come to the garden, on Sunday. There is more sky. I want to see something, and I would like you to be there.',
      steps: [
        { do: 'work', at: 'lawn', on: 'sunday', hours: [10, 16.4], prompt: 'Take the string from Neha', work: { verb: 'balance', seconds: 9 }, goal: 'Neha is on the lawn in Pavilion Garden, Sunday from 10 AM', beats: [
          { '*': 'She has given you the string and stands beside you with her hands behind her back. It costs her a great deal.' },
          { ask: 'Do not look at me. Look at that. You feel it? That is not pulling. That is asking.', replies: [
            ['“There is a red one coming from the left”', 'I see it. I am not going to say anything. I am NOT going to say anything. LET GO! Now! Let it run!', 2],
            ['“You take it”', 'No. I have held a string since I was six years old. Do you know what it looks like from down here? I had no idea. It is beautiful.', 2],
          ] },
          { '*': 'The red one floats away without a string, over the roofs, over the trains. For one second everything is quiet.' },
          'Eleven years ago I would have cried because it was not me. That was the best cut that I have ever seen, and I did not lift a finger.',
          'You have been taking it easy on me all this time, with your eyebrows and your “I do not know”. Do not deny it. It is the only thing I ever let anybody get away with.',
        ] },
      ],
      gives: { fun: 26, mood: 'happy', xp: { charm: 30 } },
    },
  ],
};
