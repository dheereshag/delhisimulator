import type { Person } from './types.ts';

export const kavya: Person = {
  about: 'Photographs the city and sells it back on Sundays',
  birthday: 38,
  hello: {
    ask: 'Do not move. Do not look as if you were not moving. ...Too late. You had such a good face, a moment ago. Kavya. I wait for things, and then people say hello.',
    replies: [
      ['“What was I doing?”', 'You were looking at the kettle like someone who had been promised something. It was wonderful. Now you are looking at me like someone who has been photographed.', 2],
      ['“Shall I go back and come again?”', 'It never works. But nobody has ever offered before. Come again anyway.', 2],
    ],
  },
  talks: [
    { id: 'wait', say: 'Forty minutes I have waited for an empty street. And then you came. ...No, it is better with you. Do not let it go to your head. It is mostly the shoes.', replies: [
      ['What is it with my shoes?', 'One of them is always a little behind the other. As though it had seen something.', 2],
      ['Sorry', 'Why sorry? Empty streets are for people who sell flats.', 2],
    ] },
    { id: 'waiter', say: 'I left a café today, because the man at the next table snapped his fingers. At a boy with a tray. The coffee was good. Let it be good somewhere else.', replies: [
      ['Did you say anything?', 'I took his picture. With the fingers up. Then I showed it to him. That was enough, he looked at it for a long while.', 2],
      ['Not every fight is yours', 'No. But I was sitting right next to it.', 0],
      ['What did the boy say?', '“Sugar, madam?” As if nothing had happened. That is what made me angriest.', 2],
    ] },
    { id: 'light', say: 'There are eleven minutes a day when this city is beautiful without trying. The rest of the time it is beautiful, but you can hear it trying.', replies: [
      ['Which eleven?', 'Every day different ones. That is my whole job. The clicking is nothing, a pigeon could do it.', 2],
      ['I am in the office then', 'I know. I have a picture of your window. There is somebody standing at it, looking out. I hope that was you.', 2],
    ] },
    { id: 'film', say: 'People say, why film? You cannot see what you have got. I say: just so. For three days everything on that roll is still good.', replies: [
      ['And after three days?', 'Then two are good. But I have had the three days.', 2],
      ['I would want to know at once', 'You also shake presents, don’t you?', 1],
    ] },
    { id: 'father', say: 'My father asks when I will be photographing weddings. I say, Papa, at weddings everybody is looking at the camera. He says: yes, that is what is nice about it.', replies: [
      ['He has a point', 'He always has. It is always the same one. But he has kept it very well.', 1],
      ['Has he seen your pictures?', 'He says that he has. He says “very sharp”. That is what he says about knives.', 2],
    ] },
    { id: 'bazaar', say: 'On Sunday a man wanted to know if I had this one without the old woman. I said that without the old woman it is a wall.', replies: [
      ['Did he buy it?', 'He bought the wall. I have photographed the wall for him specially. On Monday I gave the money to the old woman. She has laughed so much.', 2],
      ['People are odd', 'People are fine. They have only been told that it should go with the sofa.', 2],
    ] },
    { id: 'see', say: 'What did you see today? Not what happened. What you saw.', replies: [
      ['A man asleep on forty sacks of onions', 'Smiling? They always smile. I think it is the only bed that nobody can take away from under you before it is sold.', 2],
      ['A crow stealing a spoon', 'WHERE? No. Do not tell me. If I go there, it will not be there. Keep it. It is yours.', 2],
      ['Mostly my telephone', 'Honest. Tomorrow look up once, for me. At any corner. You need not tell me what it was.', 1],
    ] },
    { id: 'priya', say: 'Priya has asked me for a picture for her application. Of sleep. How do you photograph sleep? I have been walking round for three nights now. I look at windows where nothing is on.', replies: [
      ['A dark window is a good start', 'With one curtain that moves. Yes. Yes! Nobody buys that. It is exactly right.', 2],
      ['Photograph Priya', 'She has never been asleep long enough.', 2],
    ] },
    { id: 'hills', when: ({ told }) => told('kavya', 5), say: 'I have still got the hills in my bag. A stone and a bus ticket. I keep thinking that I will photograph them, and then I just hold them.', replies: [
      ['Would you go back?', 'Yes. But I would also come back. I had not known that before. It is worth more than the pictures.', 2],
      ['Show me the stone', 'It is quite an ordinary one. That is what I like. It did not have to do anything to be taken along.', 2],
    ] },
  ],
  notices: {
    birthday: 'I am thirty tomorrow, every year. How did you know? Stay there. I want to have that face, the one where you were not sure.',
    festival: 'On holidays everybody photographs the same lamp. I turn round, and photograph the people photographing it.',
    dirty: 'You have an interesting texture today. I will leave it at that.',
    rain: 'RAIN. Look at the road! There are two cities now, and one of them is upside down. Hold this, I have to lie down.',
    fog: 'Do not say anything. Fog. Everything that is too much has gone.',
    formal: 'You have dressed up as somebody. He is quite nice. Where did you leave the other one?',
    kurta: 'That yellow against that wall. Did you do that on purpose? Please say no.',
    cold: 'My fingers are so cold that I took a picture of my own foot. It is not bad.',
    tired: 'You have good shadows today. Under the eyes. Forgive me. I only have the one way of being concerned.',
    dog: 'Wait. She is looking at you and you are looking at the biscuit. Got it.',
    happy: 'There. That. What was that? You had a face just now that I have never seen on you.',
  },
  idle: ['Wait. The light is thinking.', 'I am not ignoring you. I am looking at something behind you.', 'Go on through the picture. Slowly. No, as you always do.', 'Come back when it is worse weather.'],
  loves: ['film', 'jasmine'], likes: ['book', 'scarf'],
  thanks: ['You have noticed what I like. That is my trick. It is quite odd from this side. Thank you.', 'That is lovely. May I photograph it before I like it too much?', 'Thank you. It has nice corners.'],
  perks: [
    { hearts: 3, label: 'What are you looking at?', note: 'She shows you, every 2 days · +10 fun, charm goes up', every: 2, says: 'There, the barber. He is holding up the mirror, and the man is nodding, and neither of them is looking at the hair. Now you will see it everywhere.', effects: { fun: 10, xp: { charm: 20 } } },
    { hearts: 6, label: 'Do you need a pair of hands?', note: 'Carrying and hanging, once a week · 60 min · +₹200', every: 7, minutes: 60, says: 'You hold it straight, I tell you it is not. That is the whole job. Here, and take the one with the crow for yourself.', effects: { cash: 200, energy: -5 } },
    { hearts: 9, label: 'Take one of me', note: 'A portrait, once a week · +25 fun', every: 7, says: 'No, do not smile. Think of the lane, at the hour when the light goes on. ...There you are. Hello.', effects: { fun: 25, mood: 'happy' } },
  ],
  story: [
    {
      title: 'Hold this', hearts: 2, invite: 'Do you get up early? I need somebody at six who can stand still, and does not want anything. Under the metro line, on the grass. Kavya.',
      steps: [
        { do: 'work', at: 'viaduct', hours: [5, 9], prompt: 'Hold the reflector for Kavya', work: { verb: 'hold', seconds: 7 }, goal: 'Meet Kavya under the metro line, before 9 AM', beats: [
          'It is a windscreen cover. It says “Garuda Lite” on it. Do not tell anybody. Up a little. More. Now you are the sun.',
          { '*': 'The first train of the day comes over. For four seconds each window throws a square of light on the pillars, on the grass, and on a man asleep on his cart.' },
          { ask: 'Have you got it? No, you, I mean. Did you see it?', replies: [
            ['“Yes”', 'Then there are two of us. That makes it less likely that I only wanted it to be there.', 2],
            ['“I was looking at the reflector”', 'You really were. You were so careful with it. That is the other picture. I have taken that as well.', 2],
          ] },
          'He never woke up. He has been in the most beautiful light in Delhi, and he will never know. I will bring him a print. I will put it under the brick.',
        ] },
      ],
    },
    {
      title: 'The viaduct at sunset', hearts: 4, invite: 'The other end of the day, this time. Have you still got the scooter? I would need to be there in the right minute. I will not tell you how to drive. I may gasp.',
      steps: [
        { do: 'along', from: 'gardenGate', at: 'viaduct', hours: [18, 19.5], goal: 'Meet Kavya at the garden gate and take her to the metro line, from 6 PM', lines: ['Slowly here. No, there is nothing. I just wanted to look at it slowly.', 'You brake before you see the hole. How do you do that? It is like photography, only with bones.', 'Left! No. It was only a shadow. It was a very GOOD shadow.'], onFoot: ['On foot. Good. A scooter only ever sees the ends of streets.', 'Walk on that side. No, the other one. You have a nicer shadow over there.', 'Everybody walks faster when the sun goes. As if it had said something to them.'], beats: [
          { '*': 'The sun is standing exactly between two pillars. It has perhaps two minutes left. She takes the camera out, looks through it, and lowers it again.' },
          { ask: 'Do you know, I have come here nineteen times for this. And now I do not want to click.', replies: [
            ['“Then don’t”', 'Then I won’t. ...It is strange. It goes in quite differently, without the noise.', 2],
            ['“I will remember it for you”', 'You? What will you remember? ...No, tell me later. In a year. I want to know what is still there.', 2],
          ] },
          { '*': 'A train goes across. It is red from end to end, and full of people who are all looking at their telephones, apart from one child.' },
          'That one. Did you see? That one saw us.',
        ] },
      ],
      gives: { fun: 14 },
    },
    {
      title: 'A picture on their wall', hearts: 6, invite: 'There is a new café by the tech park. My old woman is hanging there. Three metres wide. Nobody asked me. Nobody asked HER. Come, please. I am afraid that I will be polite.',
      steps: [
        { do: 'errand', at: 'prints', prompt: 'Find the negative in Kavya’s box', icon: 'soc-film', goal: 'Fetch the negative from her box at the end of the bazaar', beats: [{ '*': 'It is in a biscuit tin, in an envelope. “Mrs. Devi, Tuesday, she had just told me a joke.” It has a date on it. You hold it up to the sky, and there she is, dark where she was light.' }] },
        { do: 'meet', at: 'metro', hours: [10, 21], goal: 'Meet Kavya outside the café by the tech park, after 6 PM', beats: [
          { '*': 'Behind the glass, over the cake: an old woman, laughing, three metres wide. Someone has written over her in white: SLOW DOWN. SIP. SMILE.' },
          'They have cut off the hand. She had a hand up in front of her mouth, because of the tooth. It was the whole picture.',
          { ask: 'The manager says it came “from the internet”. As if it had grown there.', replies: [
            ['“Show him the negative”', 'He has never seen one before. He held it the wrong way round. Then he went quiet, and then he went to get the owner.', 2],
            ['“Let us ask for Mrs. Devi’s share as well”', 'HER share. Oh. I had only thought of mine. ...Yes. Hers first.', 2],
            ['“I can be impolite for you”', 'You? You said “excuse me” to a door earlier. But stand next to me. You need not say anything.', 2],
          ] },
          { '*': 'They pay. For both. The next Sunday the picture is hanging there again, whole, with the hand, and without the words. Underneath, very small: Mrs. Devi, by Kavya. Mrs. Devi comes in to look. She orders a cake. She does not pay for it.' },
        ] },
      ],
      gives: { cash: 300 },
    },
    {
      title: 'Eleven people and a father', hearts: 8, invite: 'I am hanging my pictures. My own. In the old pavilion, on Sunday, on washing lines. It is called “With the Old Woman”. My father has said that he will see.',
      steps: [
        { do: 'work', at: 'pavilion', on: 'sunday', hours: [9, 21], prompt: 'Hang the prints with Kavya', work: { verb: 'balance', seconds: 7 }, goal: 'Help Kavya at the old pavilion, on Sunday', beats: [
          'Higher. No. Lower. That is it. No. Now you are straight, but the city is crooked.',
          { '*': 'Eleven people come. Priya is one of them, and Raghu, who has never shut the stall on a Sunday before. The man with the cart stands for a long time in front of himself, asleep.' },
          { ask: 'He is not coming. He has a cough. He always has a cough when it is about me. It is all right. It is a very reliable cough.', replies: [
            ['“It is only five o’clock”', 'You are one of those people who sit through the names at the end of a film.', 2],
            ['“They are the best pictures I have ever seen”', 'How many have you seen? ...It does not matter. Say it again, please.', 2],
          ] },
          { '*': 'At ten to eight, when they are taking down the first line, there is an old man standing in the door, in a wedding suit. He has come by the wrong bus. He looks at every single one. It takes him an hour and a half. He does not say that they are sharp.' },
          { '*': 'In front of the last one he stops. It is a kitchen, early, with nobody in it, and one cup. “That is ours,” he says. “That is my cup.” “Yes, Papa.” “Nobody is looking at the camera.” “No, Papa.” “No,” he says. “It is nice.”' },
        ] },
      ],
      gives: { mood: 'happy', fun: 12 },
    },
    {
      title: 'Fourteen days', hearts: 10, invite: 'I have come back from the hills. I had been going to tell you that I was going, and then I had gone. I am at the pond. I have brought you something ugly.',
      steps: [
        { do: 'meet', at: 'pond', hours: [18, 22], goal: 'Kavya is at the pond in Pavilion Garden, after 6 PM', beats: [
          'Fourteen days. They offered me a year of it. Snow, and a stove, and a book with my name on it. I took one picture on the first day, and then I saw that I was looking for a kettle.',
          { ask: 'There is nothing there that does not want to be there, do you see? It is all in the right place already. I was not needed.', replies: [
            ['“And here?”', 'Here a crow is stealing a spoon, and if I do not see it, nobody has seen it.', 2],
            ['“You could have done both”', 'I am going to. Fourteen days a year. I have told them that is as much beauty as I can stand.', 2],
          ] },
          'Here. The ugly thing. It is a print. I had been carrying the film about with me since that morning with the reflector.',
          { '*': 'It is not the man with the cart. It is you, holding up a windscreen cover with both arms, squinting, terribly serious, making the sun for somebody who is asleep.' },
          'It is the only one I am never going to sell. On the back I have written what it is called.',
          { '*': 'You turn it over. “With you,” it says. “Mostly the shoes.”' },
        ] },
      ],
      gives: { fun: 28, mood: 'happy' },
    },
  ],
};
