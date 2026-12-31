import type { Person } from './types.ts';

export const maa: Person = {
  about: 'Your mother. She knows from how you say hello',
  birthday: 5,
  hello: {
    ask: 'Hello? HELLO? Is it ringing or are you there? Say something. No, do not shout, I can hear you. Have you eaten?',
    replies: [
      ['“Yes, Mum”', 'What? You see. He has to think about it. Your father says hello. He is pretending to read.', 1],
      ['“Not yet, Mum”', 'Then I will be quick. Seven things. The first one is: eat.', 2],
    ],
  },
  talks: [
    { id: 'thin', say: 'You sound thin.', replies: [
      ['You cannot hear that', 'I could hear you being thin when you were in the next field.', 2],
      ['I had two helpings today', 'Of what? Hm. What was the second one? You see, I count the second one only.', 1],
    ] },
    { id: 'neighbour', say: 'Mrs. Pandey’s son has bought a car. I said, how nice. I said it in the voice that you know. She has noticed.', replies: [
      ['I will get there, Mum', 'I do not want a car. Where would we put it? I want Mrs. Pandey to have to say “how nice”.', 2],
      ['Be nice to her', 'I am. I have sent her pickles. The sour ones.', 2],
    ] },
    { id: 'father', say: 'Your father has asked how you are. That is to say, he asked if the telephone bill had come. It is the same question, you have to know him.', replies: [
      ['Tell him I am well', 'HE SAYS HE IS WELL. ...He nodded. He is still nodding. Now he has gone out to look at the well. He always goes and looks at the well.', 2],
      ['Tell him to ask me himself', 'He is afraid that he would say it wrong. He once practised it on the goat.', 2],
    ] },
    { id: 'recipe', say: 'What did you put in it? You have put the salt in first. I can hear it. In this family the salt goes in when you have stopped being angry.', replies: [
      ['How much salt?', 'As much as it takes. Do not write that down! One cannot write that down.', 2],
      ['I burnt it', 'Good. Now you know where the edge is. I burnt your father’s for two years. He said it was “smoky”. That is why I kept him.', 2],
    ] },
    { id: 'photo', say: 'I have shown your picture to the bus driver. The one in the shirt. He says that you have my nose. He has had to look at it for eleven stops.', replies: [
      ['Mum', 'What? He asked. That is to say, he could not get out.', 2],
      ['Which shirt?', 'The one you are leaning in. You always lean, in photographs. As if you were about to leave. I have noticed it only since you left.', 2],
    ] },
    { id: 'sleep', when: ({ hour }) => hour >= 21, say: 'So late? Has something happened? No? Then you have rung because you wanted to. ...Wait, I am sitting down.', replies: [
      ['I only wanted to hear your voice', 'There is not much to it. It says “eat” and “put something on”. But you may have it as often as you like.', 2],
      ['Did I wake you?', 'I was awake. I am always a little bit awake. That is not your fault. That came with you, it was in the box.', 2],
    ] },
    { id: 'delhi', say: 'What is it like there? Not the office. In the evening, when you shut the door. What do you hear?', replies: [
      ['A drip, a dog and somebody’s television', 'That is quite a lot. Here there is only the pump. Then you are not alone. I have told your father, and he says he knew that.', 2],
      ['Trains', 'You always liked trains. You used to wave to them. All of them. You said that somebody would be sad otherwise.', 2],
    ] },
    { id: 'money', say: 'If you are short, you say so. If you are not short, you say so as well. Otherwise I lie there and I do sums.', replies: [
      ['I am managing', 'Managing. That was my word, when you asked. So I know exactly how it is. There is something in the post. It is small. It is only so that you need not manage on Friday.', 2],
      ['We are fine, Mum. Sleep', '“We.” He says “we”. Did you hear that, he said “we”.', 2],
    ] },
  ],
  notices: {
    birthday: 'You have remembered! I said to your father, he will ring before nine. He said, before eight. Now he is unbearable.',
    festival: 'We have put a plate out for you. I know. It is only for the look of it. Your father ate it, so that it does not go to waste.',
    leg: 'What is wrong with you? You are breathing on one side. The LEG? And you tell me this at the END?',
    sick: 'You have a fever. I can hear it in the “hello”. Ginger, honey, bed. In that order. Do not argue with me from there.',
    rain: 'Is that rain, on your side? It was here this morning. I sent it on to you. Have you got the umbrella?',
    cold: 'Have you got something round your neck? Now? While you are talking? Then put it on, I will wait.',
    tired: 'You are tired. Do not tell me anything. I will tell you something, and you just go “hm”.',
    happy: 'You are smiling. I can hear it. Who is she? ...Or it was the salary. All right, all right, I am not asking. Who is she?',
  },
  idle: ['Still here? This is costing money. Say something else, then.', 'We have said everything, and it was lovely. Shall we do it again tomorrow?', 'Your father wants to know if that was you again. He is very pleased. He said “hm”.'],
  loves: ['scarf', 'sweets'], likes: ['tea', 'jasmine'],
  thanks: ['A parcel has come. I have not opened it for one whole day, so that I would have it. Then I had it on all through the cooking.', 'It has come! Your father has tested the string. He says that it is good string. He was moved.', 'What do you spend your money on? It is on the shelf, right in the middle. People ask about it. I bring it up, so that they ask.'],
  perks: [
    { hearts: 3, label: 'Ask what is in the parcel', note: 'A box from home, once a week · +3 meals', every: 7, says: 'Flour, lentils, the pickles, and a sock. The other sock comes next time, so that you will ring.', effects: { groceries: 3, fun: 4 } },
    { hearts: 6, label: 'Ask her to stay on the line a bit', note: 'She talks until it is better, every 2 days · +12 energy', every: 2, says: 'You need not say anything. I am shelling peas. Listen. That is one. That is another one. That is an empty one, there are always some.', effects: { energy: 12, fun: 5 } },
    { hearts: 9, label: 'Tell her everything', note: 'All of it, every 3 days · +25 fun', every: 3, says: 'Hm. ...Hm. ...Then he was a fool. ...Hm. And have you eaten? You see. And tomorrow it will be Tuesday. That has always helped so far.', effects: { fun: 25, mood: 'happy' } },
  ],
  story: [
    {
      title: 'What does your room look like?', hearts: 2, invite: 'Guddi has shown me how to do the pictures. Ring me and show me the room. ALL of it. Not only the good corner.',
      steps: [
        { do: 'phone', goal: 'Ring Mum and show her the room', beats: [
          'Turn it round. Slowly. Is that the bed? Who has made that? Did you make that? Hm. And that there? That on the floor?',
          { ask: 'What is that, behind the cooker? Do not turn it away.', replies: [
            ['Show her the damp patch', 'That is damp. Thank you for showing me. If it had only been the good corner, I would have lain awake thinking about the others.', 2],
            ['“Nothing, Mum”', 'It is a nothing with a green edge. We have one of those as well. You put salt on it and you do not talk about it.', 1],
          ] },
          'And the window, where does it look out on? ...On a wall. Is it a nice wall? No, I am asking. If you look at it every day, you ought to know.',
          { ask: 'Your father wants to see where you put your shoes.', replies: [
            ['Show him the shoes', 'They are side by side. He says that a man whose shoes stand side by side is all right. ...He has gone out. He has gone to look at the well.', 2],
            ['“They are at the door, Mum”', 'At the door! He says that is where he would have put them. He is telling it to the goat.', 2],
          ] },
        ] },
      ],
    },
    {
      title: 'The roof', hearts: 4, invite: 'It is nothing. It has only rained a little into the kitchen. In a way it is quite practical. Ring when you have time.',
      steps: [
        { do: 'phone', goal: 'Ring Mum about the roof', beats: [
          'I have put the big pot under it. And the small one. And the hat. It makes a sort of tune. Guddi has recorded it, she says that it is “ambient”.',
          { ask: 'Your father has been up there. At his age. He said, “It is only two tiles.” Then a third one came down past the window, and he was sitting on it.', replies: [
            ['“Is he hurt?”', 'Only in his opinion of himself. He landed in the hay. He says that he had planned it.', 2],
            ['“I will send something for the tiles”', 'You will do no such thing. ...What do tiles cost, in Delhi? No. Why do I ask. Forget that I asked.', 2],
          ] },
          'You used to sleep right under that place. You said that the drip was counting. You always got as far as sixty, and then you were gone.',
          'It still counts. I got as far as four hundred last night. Good night, my son. Shut your window.',
        ] },
      ],
    },
    {
      title: 'What your father says', hearts: 6, invite: 'I am going to the wedding of the Pandeys’ daughter tonight. If you ring after eight, he will have to pick up HIMSELF. I have not told him.',
      steps: [
        { do: 'phone', hours: [20, 24], goal: 'Ring home after 8 PM, when Mum is out', beats: [
          { '*': 'It rings for a long time. Then it stops ringing, and somebody breathes.' },
          { '*': '“Your mother is not here,” says your father.' },
          { me: 'I know. I wanted to talk to you.' },
          { '*': 'A chair is moved. A door is shut. The goat is told something.' },
          { ask: '...Has something happened?', replies: [
            ['“No. How is the well?”', 'The well is good. Forty centimetres more than last year. I look at it in the evenings. From there you can see the road. ...The road that the bus comes on.', 2],
            ['“I miss you, Papa”', 'Hm. ...Hm. The line is bad. It is a very bad line. Say it again, please, so that I can hear if the line is bad.', 2],
          ] },
          { '*': '“I walked behind the bus,” he says. “When you left. As far as the bridge. I did not want to say it, because of your mother. She walked on the other side. She did not want to say it either.”' },
          { '*': '“So,” he says. “Now you have rung. I will write it down. What is the day today?”' },
        ] },
      ],
      gives: { fun: 15 },
    },
    {
      title: 'Nobody is ill', hearts: 8, invite: 'Do not be alarmed. Nobody is ill. I only write that so that you are not alarmed. Ring me. There is no hurry. Today.',
      steps: [
        { do: 'phone', goal: 'Ring Mum', beats: [
          'First: nobody is ill. Second: your sister has had an idea.',
          'I am to have a shop. I! She has painted a sign for it, it is hanging in the kitchen. “MUM’S PICKLES. SOUR ON PURPOSE.” The bus driver has ordered nine jars.',
          { ask: 'I have only ever cooked for four people. And I am fifty-one. What do people say, when somebody like me begins something?', replies: [
            ['“They say: how nice”', 'In the voice? Mrs. Pandey HAS said it. In the VOICE! I had to sit down. It was better than the wedding.', 2],
            ['“I began again as well, Mum”', 'You did. With a tin trunk. I stood there and I thought: where does he get that from? He does not get it from the goat. ...Oh. You think that I...', 2],
          ] },
          'I have bought a book, for the money. On the first page I have written: “One: my son.” Your father asked what I had sold there. I said, nothing. That one I am only noting down.',
        ] },
      ],
      gives: { fun: 20, mood: 'happy' },
    },
    {
      title: 'One place more', hearts: 10, invite: 'I was laying the table just now. Ring me, then I will tell you.',
      steps: [
        { do: 'phone', goal: 'Ring Mum', beats: [
          'For seven months I have been putting out four plates. Then I remember, and I take one away again. I have never told you, because it is silly.',
          'Today I put out three. All by myself, without thinking. And I stood there and thought: so it has happened. Now he has gone. And I had to go outside for a moment.',
          { ask: 'And then I thought: no. He has not gone. He lives somewhere. That is something quite different. He has shoes there. They stand side by side.', replies: [
            ['“There is always a plate for you here”', 'Have you got two? ...You have got TWO. He has bought a second plate. Listen to that, he has bought a second plate.', 2],
            ['“Put the fourth one out again, Mum. I am coming at the holidays”', 'I have already put it out again. What do you think of me? The goat can look at it until then.', 2],
          ] },
          'So, now eat. No, wait. Stay on for a moment. You eat, and I eat. We need not say anything.',
          { '*': 'You eat. Three hundred kilometres away somebody passes the salt. It is a good line tonight. You can hear everything.' },
        ] },
      ],
      gives: { fun: 28, energy: 10, mood: 'happy' },
    },
  ],
};
