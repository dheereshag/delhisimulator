import type { Person } from './types.ts';

export const imran: Person = {
  about: 'Accounts by day, Zaldi by night. Knows every shortcut',
  birthday: 12,
  hello: {
    ask: 'That is your scooter? The one that coughs? It is not the engine. It is shy. Imran. Nine years on these roads, and I have never once been late with something hot.',
    replies: [
      ['“How do you cure shyness?”', 'You talk to it before you kick. People laugh. People also push theirs home.', 2],
      ['“Never? Not once?”', 'Once. There was a wedding, and it was mine.', 2],
    ],
  },
  talks: [
    { id: 'zoya', say: 'My daughter is eight. She has asked me what I do. I said: I bring people their dinner. She said: so you are the waiter of the whole city. I am having it printed on a shirt.', replies: [
      ['She sounds clever', 'Too clever. She has begun to correct my directions. From the back seat. With her eyes shut.', 2],
      ['What does she want to be?', 'On Monday a judge, on Tuesday a goat. She says that she wants to keep it open.', 2],
    ] },
    { id: 'map', say: 'The application says left. Left there has been a wall since 2015. I send them a photograph of the wall, every month. We are pen friends by now.', replies: [
      ['Do they answer?', '“We value your feedback.” It is signed by somebody called Team. Decent man. Bit repetitive.', 2],
      ['So how do you go?', 'Through the car wash. Eyes shut, mouth shut, and out on the other side you are on the ring road and clean.', 2],
    ] },
    { id: 'tip', say: 'The big houses round up to the next ten. The small ones give you water. In May I would rather go to the small ones.', replies: [
      ['Who gives the most?', 'A lady on the fourth floor, no lift. She calls down: “Do not come up! I am letting down a basket!” There is always a mango in it.', 2],
      ['You should say something', 'To whom? The app has a button for everything. There is none for “it was forty-four degrees”.', 1],
    ] },
    { id: 'two', say: 'From nine to six I write down other people’s money. From seven to eleven I drive after my own. In between I have one hour. In that I am very important. I sign homework.', replies: [
      ['When do you sleep?', 'At red lights. No. It is a joke! ...Say it is a joke, if anybody asks.', 2],
      ['It is a lot', 'It is. But look, she is learning to swim. That is two hundred kilometres a week, in butterfly.', 2],
    ] },
    { id: 'rain', when: ({ sky }) => sky.rain > 0.12, say: 'In the rain everybody orders soup. Do you know what soup does in a bend? It thinks for itself.', replies: [
      ['How do you carry soup?', 'Between the knees, and you hum. The humming is for you, not for the soup.', 2],
      ['Stay under here for a bit', 'Three minutes. Then I will have to go and be brave for a hundred and twenty rupees.', 2],
    ] },
    { id: 'rating', say: 'Four point nine. For nine years. Do you know what it is like to live with a point one? I lie there and I think: who?', replies: [
      ['Nobody is five', 'That is what my wife says. And then she says that I am a four point six at home, and that it is trending up.', 2],
      ['What did you do?', 'I once brought somebody a cake, and it had arrived in more pieces than it had left in. It said “Happy B” on it. That is still a nice message.', 2],
    ] },
    { id: 'bat', say: 'Rohit says that I bat like a man with a bus to catch. I said: I HAVE a bus to catch. He said: that is just what I mean.', replies: [
      ['Do you like it, the cricket?', 'It is the only hour in the week when somebody throws something at me and I may hit it back.', 2],
      ['He told me Simran is better than you', 'Everybody has been told that Simran is better than me. I act as though I did not know. It makes them all so happy.', 2],
    ] },
    { id: 'learn', say: 'You ride as if the road were an exam. Loosen your shoulders. The road does not know you. It is not against you. It is just full.', replies: [
      ['Show me', 'Look two cars ahead, never at the one in front. The one in front does not know anything either.', 2],
      ['I have not crashed today', 'Today! He says it like a man who is keeping a list.', 1],
    ] },
    { id: 'map2', when: ({ told }) => told('imran', 5), say: 'She has brought out a second edition. There is a new road on it. I said to her that there is no road there. She said: “Not yet, Papa.”', replies: [
      ['Follow it anyway', 'I did. It goes to a wall with a very good ice cream man in front of it. I do not know how she does it.', 2],
      ['Am I on it?', 'You are a small scooter with smoke coming out. She says that it is a likeness.', 2],
    ] },
  ],
  notices: {
    birthday: 'She has told you! She tells everybody. This morning she has given me a voucher: “One hour of nobody asking you anything.” It does not say when it runs out.',
    festival: 'Holiday. The whole city sits at home and gets hungry. I ought to have it framed.',
    leg: 'What was it, a pothole? Which one? By the pharmacy? I KNOW that one. That one has had three of us.',
    dirty: 'You smell like the back of a clutch. I mean that kindly. But I would air it.',
    rain: 'Come under, come under! The box is dry. I have carried a kitten in it. And a birthday.',
    fog: 'In fog I ride by smell. Bread is left, drains are right, and if it smells of coffee you have gone too far.',
    heat: 'Forty-three degrees. The tar is holding on to me. It says: stay a little.',
    cold: 'Newspaper, under the jacket. Sports pages at the front, politics at the back. Nothing gets through that.',
    broke: 'Zaldi. Press O. After seven they pay more, and if it is raining, twice. I will show you the roads that are not on there.',
    dog: 'She sits like a passenger! Has she got a helmet? We should talk about that.',
  },
  idle: ['Order. I have to go. If I am not back in ten minutes, it was soup.', 'Shoulders down. Yes. And now ride like that as well.', 'My knees are still on the ring road. The rest of me is listening.', 'Two cars ahead. Always.'],
  loves: ['sweets', 'scarf'], likes: ['notebook', 'tea'],
  thanks: ['Eleven sweets. Zoya will count, then she will make a list of who gets what. You are going to be on it. This is... thank you, my friend.', 'Good present. That can ride in the box. Not everybody may ride in the box.', 'Very kind of you. I will find a place for it that does not shake.'],
  perks: [
    { hearts: 3, label: 'Tell me a road that is not on the map', note: 'A shortcut, every 2 days · Riding goes up', every: 2, says: 'Behind the temple, between the two walls, and breathe in. Nobody has ever measured it. Those who fit through do not talk about it.', effects: { xp: { riding: 45 } } },
    { hearts: 6, label: 'Do you have a drop to spare?', note: 'A litre and a half from his can, once a week', every: 7, says: 'Always keep a can. Not for you. For the one who is standing at the kerb with his helmet in his hand. Today that is you.', does: 'petrol' },
    { hearts: 9, label: 'Do you need a second rider tonight?', note: 'An evening’s run together, once a week · 90 min · +₹250', every: 7, minutes: 90, says: 'You take the soup, I take the cakes. If we lose each other: the lady with the basket. Fourth floor. Whistle.', effects: { cash: 250, energy: -10, xp: { riding: 30 } } },
  ],
  story: [
    {
      title: 'Not on the map', hearts: 2, invite: 'You take the main road every day. I see you, and it hurts me. Come to the Food Street arch when it is dark. Fill the tank.',
      steps: [
        { do: 'along', from: 'arch', at: 'tank', hours: [18, 24], goal: 'Meet Imran at the Food Street arch and ride to the water tank behind the park, after 6 PM', lines: ['Look two cars ahead. What is he doing? Exactly. He does not know either. So go round.', 'That was a kerb. It was a kerb yesterday as well. Get to know each other.', 'Good! You have breathed! I counted. Twice, since the lights.'], onFoot: ['On foot? Then you will see it properly. I have only ever seen it at thirty.', 'Look two people ahead. It works for people as well. That one is going to stop for a samosa.', 'My knees do not know what this is. They keep feeling for the brake.'], beats: [
          'Here. Now switch off and listen.',
          { '*': 'Behind the tank there is a gap in the wall. Through the gap you can see the whole ring road, all its lights, and hear almost nothing.' },
          { ask: 'In the first year I cried here. The bag was full, the phone was dead, and four people were waiting for their dinner. Then a boy came out of the wall. Out of the WALL. And I said: is there a way through?', replies: [
            ['“And there was”', 'There always is. That is all that I know. In nine years I have not learned anything else, only more examples.', 2],
            ['“Did they get their dinner?”', 'Cold! All four of them! One man said that cold pizza is his favourite. I have never forgotten him. Third floor, blue door.', 2],
          ] },
        ] },
      ],
      gives: { xp: { riding: 60 } },
    },
    {
      title: 'One star', hearts: 4, invite: 'Something terrible has happened. Four point eight. Somebody has given me ONE STAR. No comment. Nothing. I cannot eat.',
      steps: [
        { do: 'meet', at: 'arch', hours: [19, 24], goal: 'Meet Imran at the Food Street arch, after 7 PM', beats: [
          'Three orders on Tuesday. A lamp at the metro. A birthday cake at the flats. Insulin for the temple kitchen. All of them on time! One of the three hates me.',
          { ask: 'I know I ought not to go and ask. It is against the rules. But YOU could go and ask. You have no rating.', replies: [
            ['“I will be very subtle”', 'You? You wave when you lie. But go. Go!', 2],
            ['“It is only a star”', 'It is only a star. Yes. A sun is also only a star.', 1],
          ] },
        ] },
        { do: 'search', goal: 'Find out who gave Imran one star', prompt: 'Ask about Tuesday’s delivery', hours: [7, 24], places: [
          { at: 'metro', line: '“The man with the lamp? He carried it up. Then he changed the bulb. I gave him five.” She shows you. Five.' },
          { at: 'temple', line: 'The cook takes your hand in both of his. “He got here before the ambulance did. Is there no way to give more than five?”' },
          { at: 'flats', line: 'The cake was “perfect, apart from one corner”. Five stars. “But his little girl was with him. She was holding the phone.”' },
        ] },
        { do: 'meet', at: 'arch', hours: [19, 24], goal: 'Tell Imran who it was', beats: [
          { me: 'It was Zoya.' },
          'ZOYA? My own... She said to me that day: “Papa, I have given you a star.” I said, thank you, my heart. I had my eyes on the road.',
          { ask: 'One star. She thought that you GET a star.', replies: [
            ['“She gave you the first one she had”', 'Oh. Now you have said it. Now I have something in my eye. It is a mosquito. It is a very big one.', 2],
            ['“You could complain to Team”', 'I have written to them. “Please do not remove it.” They value my feedback.', 2],
          ] },
        ] },
      ],
      gives: { fun: 10 },
    },
    {
      title: 'Account blocked', hearts: 6, invite: 'They have blocked me. Nine years, and this morning a grey square. “Unusual activity.” Neha is on her way. She has a folder. Please come as well.',
      steps: [
        { do: 'meet', at: 'metro', hours: [19, 23], with: ['neha'], goal: 'Meet Imran and Neha by the tech park, after 7 PM', beats: [
          'The bike taxi people have a new computer. It has noticed that I am never late. It thinks that I must be two people.',
          { neha: 'I have asked for a human being. They have sent me a chat window. It is called Tina. Tina is sorry to hear that. Tina has been sorry to hear that eleven times.' },
          { ask: 'There is a man in there behind the glass. He is looking at us. He is eating a sandwich.', replies: [
            ['“I know that sandwich. You brought it to him”', 'I did! Tuesday! No onions! ...He has seen it too. He is getting up. He is coming OUT!', 2],
            ['Hold the grey square up to the glass', 'He is reading it. He is going red. He is looking for his shoes.', 2],
          ] },
          { '*': '“Oh,” says the man with the sandwich, “you are both of them.” It takes him forty seconds. Then he asks if he may ask something. “How do you do it?”' },
          'Two cars ahead, I told him. He has written it down. Now perhaps the computer will learn it as well.',
          { neha: 'I had eleven pages prepared. Eleven! I am almost sorry.' },
        ] },
      ],
      gives: { friends: { neha: 25 } },
    },
    {
      title: 'A tree in the second act', hearts: 8, invite: 'Zoya is a tree tonight. At school. At eight. And I have one last order that I cannot give back. I am asking you. I do not ask often.',
      steps: [
        { do: 'errand', at: 'arch', prompt: 'Take the last order from Imran', icon: 'soc-parcel', hours: [18, 22], with: ['imran'], goal: 'Take over Imran’s last order at the Food Street arch, after 6 PM', beats: [
          { imran: 'Fourth floor, no lift, flats. Whistle. She lets down a basket. It is soup. Between the knees. And hum!' },
        ] },
        { do: 'errand', at: 'flats', prompt: 'Whistle for the basket', icon: 'soc-parcel', goal: 'Bring the soup to Yamuna Apartments', beats: [{ '*': 'A basket comes down out of the dark. There is a mango in it, and a note: “For the one who is always on time.” You hum all the way back. It is not for the soup.' }] },
        { do: 'meet', at: 'park', hours: [19, 24], goal: 'Meet Imran at the park afterwards', beats: [
          { '*': 'He is still in his jacket. In his lap there is a crown of paper leaves. He is holding it as though it might spill.' },
          'She had one sentence. “I have seen many summers.” She looked for me first, before she said it. The whole hall had to wait. And then she saw me, and she said it as if it had only happened to be me she was telling.',
          { ask: 'Nine years I have missed those. “Papa has to work.” She has never complained. She once wrote it on a list, that is all.', replies: [
            ['“You were there tonight”', 'I was there. Second row, on the aisle. In case of an order. And then I switched it off. I SWITCHED IT OFF. I did not know where the button was.', 2],
            ['Give him the mango', 'From the basket? She has sent... Tonight of all nights! We will cut it in three. No. In four. You are coming home with me.', 2],
          ] },
        ] },
      ],
      gives: { mood: 'happy', hp: 5 },
    },
    {
      title: 'A day off', hearts: 10, invite: 'It is not a message about work. I have a voucher, for one hour of nobody asking me anything. I would like to use it up. With you, and with her map. Sunday, after the cricket.',
      steps: [
        { do: 'along', from: 'gardenGate', at: 'bridge', on: 'sunday', hours: [19, 23], goal: 'Meet Imran at the garden gate and follow Zoya’s map to the little bridge, Sunday after 7 PM', lines: ['She has drawn it herself. This is the river. It is a drain, but she has seen the good in it.', 'There, the blue door! Third floor! He is on it! “Man who likes cold pizza.”', 'I have been riding down this road for nine years, and I have never once stopped. Did you know that there are ducks here?'], beats: [
          { '*': 'On the map there is a cross. The cross is a small bridge, just wide enough for two people and a goat. Somebody has written next to it: “Papa sits here.”' },
          'I have never sat here in my life.',
          { ask: 'She must have seen it from behind, going past. And she thought: that would be somewhere for him.', replies: [
            ['Sit down', 'Yes. Shift up a little. Look at that. The whole road goes past, and not one of them is me.', 2],
            ['“Then it was time”', 'Nine years late. Still hot, though.', 2],
          ] },
          { '*': 'The phone buzzes. He takes it out, looks at it, and lays it face down on the wall. After a while a duck comes and looks at it too.' },
          'You know, you ride quite well by now. Shoulders down. I was going to tell you some time when we were not moving.',
        ] },
      ],
      gives: { fun: 26, mood: 'happy', xp: { riding: 60 } },
    },
  ],
};
