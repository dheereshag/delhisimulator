import type { Person } from './types.ts';

export const rohit: Person = {
  about: 'Captain of the cricket team. Sells insurance, in theory',
  birthday: 26,
  hello: {
    ask: 'You! You have arms. Two of them! Rohit. Captain. We are nine people and a dog. Can you catch, or do you at least look as though you could?',
    replies: [
      ['“I kept score at school”', 'A man who can COUNT! Do you know how many games we have lost because of that? No. That is just it.', 2],
      ['“What does the dog play?”', 'Deep cover. She has the best average.', 2],
    ],
  },
  talks: [
    { id: 'policy', say: 'Are you insured against being hit by a cricket ball? I am asking as a friend. I am also asking because I am bowling later.', replies: [
      ['What does it cost?', 'Four hundred. And if you ask me whether it is worth it, I go red. That is why I sell two a year.', 2],
      ['Against your bowling? There is no danger', 'You have seen me? You HAVE seen me. That is fair. That hurts. But it is fair.', 1],
    ] },
    { id: 'captain', say: 'As a captain you have to know when to shout. I shout all the time. That way I do not miss it.', replies: [
      ['Does it help?', 'Golu says it calms him. If I am quiet, he looks round to see who has died.', 2],
      ['Try saying it quietly', 'I did. Everybody came closer to hear, and nobody was at the boundary.', 2],
    ] },
    { id: 'neha', say: 'Neha? I do not talk about Neha. She lives over the lane, she flies kites, she is studying law, she has a new bag. I do not talk about her.', replies: [
      ['What happened?', 'A window. A kite. Seventeen years. That is all I am saying. She started it.', 2],
      ['You talk a lot about her', 'I give information. That is something quite different.', 2],
    ] },
    { id: 'father', say: 'My father has never come to a match. He asks, “Who won?” I say, “We did.” He says, “And what do you get?” I still have no answer to that.', replies: [
      ['Say: samosas', 'I DID. He laughed. It is the only time that he has laughed about cricket. Now I tell him the samosas first and the runs afterwards.', 2],
      ['Invite him', 'I have. Every Sunday, for eleven years. He says next Sunday. One day it is going to be next Sunday.', 2],
    ] },
    { id: 'office', say: 'By day I sit at Skyline and enter numbers. Good numbers. Nobody claps. Can you imagine, you do something right, and nobody runs up and jumps on you?', replies: [
      ['I will clap', 'Today, at my desk? Do it quietly. One clap. I will know.', 2],
      ['That is what salary is for', 'My salary has never once jumped on me.', 2],
    ] },
    { id: 'simran', say: 'Simran is nineteen, and she bowls as if she were posting a letter through a wall. In two years I will be saying that I knew her. I already practise the sentence.', replies: [
      ['Better than you?', 'Than me? A tree is better than me. She is better than Imran, and he does not know yet. Not a word.', 2],
      ['Who taught her?', 'I showed her how to hold it, once. She has shown me everything since.', 2],
    ] },
    { id: 'knee', say: 'Do you hear that? That is the knee. It clicks before rain, and before good news. Unfortunately it does not say which.', replies: [
      ['You should have it looked at', 'It was looked at. A long time ago. It is a short story, I will tell you some other time when I have a longer one after it.', 1],
      ['Mr. Gupta’s does that too', 'We have compared. He gets elections as well. He is more experienced.', 2],
    ] },
    { id: 'loss', say: 'We have lost by one run. By ONE. That is far worse than by eighty. With eighty you go for a meal. With one you lie awake.', replies: [
      ['Whose fault was it?', 'Mine. I am the captain. If we win, it was them. That is all there is to the job, really. The rest is shouting.', 2],
      ['There is always next Sunday', 'You sound like my father. But when YOU say it I believe it.', 2],
    ] },
    { id: 'peace', when: ({ told }) => told('rohit', 3), say: 'She said “good evening” to me yesterday. Neha. In front of people. I said, “Also.” ALSO! I have been awake all night because of that also.', replies: [
      ['“Also” is a start', 'It is, isn’t it? It leaves everything open. I have been told that she laughed. I have been told by her. By HER!', 2],
      ['Next time, say “good evening”', 'You make it sound so easy. Good evening. Good EVENING. No. That is the captain’s voice.', 2],
    ] },
  ],
  notices: {
    birthday: 'You know that it is my birthday! There are eleven of us in the team and nobody has said a word. They are planning something. They are bad at it. Golu has a cake under his shirt.',
    festival: 'Holiday! No office! The ground is ours from eight! I have been awake since four!',
    leg: 'The LEG? How long? No. First: does it hurt? THEN: how long?',
    dirty: 'That is an honest smell. That smells of overtime. But stand down the wind, Simran has a nose.',
    rain: 'Rain. I am not crying. It is raining on my face from the outside.',
    fog: 'Yesterday we played in the fog. I think that we won. There was somebody else there, in any case.',
    formal: 'White! You are wearing WHITE! Can you come right now? No? Is it for work? What a waste of white.',
    dog: 'DEEP COVER! She has come with you! Now we are ten!',
    happy: 'You have won something! I can see it. What? Do not tell me. WHAT?',
    sick: 'You look like our batting. Go home, eat something, that is an order.',
  },
  idle: ['Elbow up! No, in general. In life.', 'Think about the team. I am not saying anything. Only: think about it.', 'I have to shout at somebody. Nothing personal. GOLU!', 'If somebody asks: I was here selling insurance.'],
  loves: ['ball', 'sweets'], likes: ['kite', 'tea'],
  thanks: ['For ME? Can I shout? I am going to shout. LOOK WHAT I HAVE GOT!', 'That is a captain’s present, that is. The team gets half. I will tell them that it was a third.', 'Good! Very good! What is it? No, do not say. Good!'],
  perks: [
    { hearts: 3, label: 'Give me ten minutes of your shouting', note: 'Training, every 2 days · Fitness goes up', every: 2, says: 'KNEES! Other knees! Breathe! Not like that, like somebody who wants to live! ...Very nice. Same again on Thursday.', effects: { xp: { fitness: 45 }, energy: -5 } },
    { hearts: 6, label: 'Rohit, about that insurance', note: 'He finds a claim you can make, once a week · +₹150', every: 7, says: 'You have fallen off a scooter? You have a FORM for that! Nobody has ever let me fill it in! Sit down! Spell “pothole”!', effects: { cash: 150 } },
    { hearts: 9, label: 'Say something, captain', note: 'The speech, every 3 days · +20 fun', every: 3, says: 'Listen to me. You came here with a trunk and one shoe. Look at you! TWO shoes! I would open the batting with you every day of the week.', effects: { fun: 20, mood: 'happy' } },
  ],
  story: [
    {
      title: 'Samosas before six', hearts: 2, invite: 'EMERGENCY. Match at six. No samosas. Without samosas Golu does not run. HE HAS TOLD ME SO. Twelve! From Food Street! Rohit!',
      steps: [
        { do: 'errand', at: 'stalls', prompt: 'Buy twelve samosas · ₹180', price: 180, icon: 'soc-samosa', hours: [12, 21], goal: 'Buy twelve samosas on Food Street', beats: [{ '*': 'They are so hot that the paper turns to glass. You have about as long as it takes for the smell to cross the road.' }] },
        { do: 'meet', at: 'boundary', hours: [14, 21], goal: 'Bring them to the cricket ground, before 6 PM if you can', beats: [
          { '*': 'You hear him before you can see him. Then you see him run, with both arms up, as if the samosas were an aeroplane that had to be brought in.' },
          'TWELVE! He has brought twelve! We are nine! That is THREE SPARE ONES! Do you see, that is what I call planning!',
          { ask: 'Do you know what they said? They said that nobody would do it. “Somebody you hardly know”, they said. “For a team that has never won.” How much do we owe you?', replies: [
            ['“One of the spare ones”', 'Two! Take two! And stay! There is a chair! It is a brick! But it is the good brick!', 2],
            ['“A hundred and eighty”', 'Right. Yes. Of course. Everybody give twenty. Golu, that is a button.', 1],
            ['“Win for once”', 'We lost by forty. But Golu RAN. You should have seen it. He has not run since he was at school.', 2],
          ] },
        ] },
      ],
      gives: { fun: 8 },
    },
    {
      title: 'A policy for everybody', hearts: 4, invite: 'If I do not sell one policy by Friday, they are going to take away my lanyard. Come with me. You only have to stand there and look insurable.',
      steps: [
        { do: 'meet', at: 'arch', hours: [18, 23], goal: 'Meet Rohit at the Food Street arch, after 6 PM', beats: [
          'So. I say: “Good evening, have you ever thought of your own death?” How is that? As a beginning?',
          { ask: 'You are making a face. What? Too soft?', replies: [
            ['“Ask them what they would hate to lose”', 'What they would... Oh. OH. That is good. That is not selling at all! That is only asking!', 2],
            ['“Leave out the death”', 'Leave out the death. (He writes it down.) Leave. Out. Death. It is my whole second page!', 2],
          ] },
        ] },
        { do: 'along', at: 'flats', hours: [17, 23], goal: 'Go with him to Yamuna Apartments', lines: ['“What would you hate to lose?” “What would YOU hate to lose?” It works in every direction!', 'My father says I could not sell water in May. In May I once GAVE somebody water. That is probably what he means.', 'If they say no, I will say thank you. I have practised thank you. I am good at thank you.'], beats: [
          { '*': 'An old man listens to him at the door. What would he hate to lose? He thinks. Then he shows them a pigeon with one white wing. It is called Minister.' },
          { '*': 'They fill in the form together. It takes an hour. Under “occupation” it says: “Minister.”' },
          'I have insured a PIGEON! Against CATS! Head office wants to know if I am all right! I AM! I have never been so all right!',
        ] },
      ],
      gives: { xp: { charm: 30 } },
    },
    {
      title: 'The window', hearts: 6, invite: 'I have to tell somebody about the window. It is about the feud. You must promise me not to laugh. Or not first.',
      steps: [
        { do: 'meet', at: 'field', hours: [18, 23], goal: 'Meet Rohit at the edge of the cricket ground, after 6 PM', beats: [
          'We were nine. She had cut my kite. My BEST kite. So I hit a ball through her window. It was the best six of my life. It is still the best six of my life.',
          'And behind the window there was a jar with her father’s fish in it. Nothing happened to the fish! It lived to be eight! But she was crying, and I ran away.',
          { me: 'And in seventeen years you never said sorry?' },
          { ask: 'She thinks that I did it because of the kite. I have never told her that I only wanted her to LOOK. It was a six! I wanted her to see it.', replies: [
            ['“Tell her exactly that”', 'ME? To HER? With my MOUTH? ...You could go first. You could say that somebody is coming, and that he is a fool, and that he has brought glass.', 2],
            ['“That is the worst way to say hello I have ever heard”', 'I was NINE! I am twenty-seven, and I do not know a better one!', 2],
          ] },
        ] },
        { do: 'errand', at: 'store', prompt: 'Buy a pane of glass · ₹120', price: 120, icon: 'soc-glass', hours: [8, 21], goal: 'Buy a pane of glass at Mr. Gupta’s', beats: [{ '*': '“For Neha’s window?” says Mr. Gupta. “It has been cardboard since 2008. She would never let anybody change it. I have kept this one for them.” He knows the size by heart.' }] },
        { do: 'meet', at: 'tables', hours: [19.5, 23], with: ['neha'], goal: 'Bring the glass to the Food Street tables, after 7:30 PM', beats: [
          { neha: 'You have brought him, and he has brought glass. I am studying. I have four hundred pages. What is this?' },
          { rohit: 'It was a six.' },
          { neha: 'What?' },
          { rohit: 'It was the best six of my life, and I wanted you to see it. That is all. I am sorry about the window. And about the fish’s feelings.' },
          { neha: 'I did see it. I had already opened the curtain, you donkey. I always watched. Why do you think that I was so angry?' },
          { '*': 'Nobody says anything. It is the first time that Rohit has been quiet for longer than it takes to breathe in.' },
          { neha: 'You may put the glass in on Saturday. The curtain stays open. That is not a peace treaty. It is a window.' },
        ] },
      ],
      gives: { friends: { neha: 45 }, mood: 'happy' },
    },
    {
      title: 'The short story', hearts: 8, invite: 'You asked about the knee once. Or you did not ask, and I noticed. Come by when it is dark. There is nobody here then.',
      steps: [
        { do: 'meet', at: 'boundary', hours: [19.5, 24], goal: 'Rohit is at the far boundary, after 7:30 PM', beats: [
          { '*': 'He is sitting on the good brick. It is the first time that you have ever heard him speak at an ordinary volume.' },
          'I was nineteen. State trials. They had picked me. I had the letter, it had a lion on it. In that week my father fell ill, and somebody had to go to the shop. So I went to the shop.',
          'In winter there was another trial. By then I had the knee. From carrying sacks. That is all. It is really a very short story.',
          { ask: 'He does not know. My father. He still thinks that I was not picked. He was so nice about it. He bought me an ice cream.', replies: [
            ['“You should tell him”', 'And then? Then he has it, and I still have it as well. No. It is all right with me. It was good ice cream.', 2],
            ['“Is that why you shout?”', 'Somebody shouted for me once. The selector. “THAT ONE!” It was the loveliest thing. I thought, everybody ought to get that. Every day, if possible.', 2],
          ] },
          { '*': 'A ball is lying in the grass. He picks it up, looks to see whether anybody is there, and bowls it, once, into the dark. It is perfect. Then he claps you on the shoulder.' },
          'So! ENOUGH! Tomorrow at four! And bring your arms!',
        ] },
      ],
    },
    {
      title: 'Next Sunday', hearts: 10, invite: 'He is coming. My FATHER. On Sunday. He has asked what one wears. WHAT DOES ONE WEAR?',
      steps: [
        { do: 'meet', at: 'field', on: 'sunday', hours: [8, 19], goal: 'Be at the cricket ground on Sunday, before 7 PM', beats: [
          { '*': 'At the edge of the ground there is a small man in a tie, sitting on a chair he has brought himself. He has a lunch tin on his knees and holds it with both hands.' },
          'He has been here since seven! We play at TEN! He is asking everybody which one is out!',
          { ask: 'Simran is captain today. I have given it to her. I will bat at eleven. Do you think that he will be disappointed?', replies: [
            ['“I think he came to see you shout”', 'You are right. I can do that from anywhere!', 2],
            ['“Why Simran?”', 'Because somebody has to say “THAT ONE!” and mean it. It is a fine thing to be picked. It is an even better thing to pick.', 2],
          ] },
          { '*': 'They need two from the last ball. Rohit is at the crease, on one good knee. He swings, and misses it with everything that he has. The ball rolls off his pad, very slowly. They run. They run!' },
          { '*': 'They have won. By one run. Everybody jumps on everybody. When the dust settles, a small man in a tie is standing in the middle of the pitch.' },
          { '*': '“And what do you get for that?” he asks. Rohit opens his mouth. Nothing comes out. So his father opens the lunch tin. It is full of samosas. There are twelve.' },
        ] },
      ],
      gives: { fun: 28, mood: 'happy' },
    },
  ],
};
