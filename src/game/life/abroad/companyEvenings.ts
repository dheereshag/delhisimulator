import type { WomanId } from '../dating/state.ts';
import type { Evening } from './company.ts';

/** The second and the third journey with the same woman. After that the evenings begin again from the first. */
export const LATER: Readonly<Record<WomanId, readonly Evening[]>> = {
  anjali: [
    {
      title: 'Wait for a late train with Anjali',
      before: [
        { '*': 'The board says eleven minutes late. Everybody on the platform sighs. Anjali sits down and rubs her hands.' },
        'I have never waited for one. I am always inside the thing that they are waiting for. So this is what you all do. You look at the hole.',
        { '*': 'We look at the hole. She tells me what the driver is doing in there, second by second, and she is on his side.' },
      ],
      after: [
        { ask: 'There! Two lights. Is that how it feels, every time?', replies: [
          ['Only when it is yours', 'Mine has a scratch on the left lamp. You would know it. ...You do know it?'],
          ['Every time. Even when it is full', 'Then I will come in a little more slowly from now on. So that it lasts.'],
          ['It feels like being picked up', 'Nobody told me that. Six years, and nobody told me that.'],
        ] },
        { '*': 'We do not get on. She only wanted to see one arrive. The driver looks at us, and she shows him a thumb, and he shows one back.' },
      ],
    },
    {
      title: 'Get off at the wrong stop with Anjali',
      before: [
        'I want to do something forbidden. I want to get off where I have no reason to get off.',
        { '*': 'She chooses the stop by its name, which neither of us can say. Outside there is one shop, one cat and a great deal of evening.' },
        { '*': 'We walk round all of it twice. The second time the cat comes along.' },
      ],
      after: [
        { ask: 'I have announced stops like this ten thousand times, and I never asked who lives there. Would you?', replies: [
          ['With one shop? Gladly', 'And who would buy the second loaf of bread? ...Me. I see. That was a very smooth change of tracks.'],
          ['Only if the train stops', 'It would. I know somebody.'],
          ['The cat would have to agree', 'She has sat down on your shoe. I think that the papers are signed.'],
        ] },
        { '*': 'On the way back she says the name of the stop until it is right. The whole carriage helps her.' },
      ],
    },
  ],
  samira: [
    {
      title: 'Go to dinner with Samira. Really, this time',
      before: [
        'A table. Two chairs. No sleeve, no box, no gloves. I promised. I have even left the small torch in the room.',
        { '*': 'It goes well until the soup. Then a man at the next table says, not very loudly, that his dog has eaten a sock.' },
      ],
      after: [
        { '*': 'The dog is called Gustav. The sock comes back at half past nine, in the yard, to applause. The kitchen sends us everything that it has left.' },
        { ask: 'I did say really. I did mean it. Are you cross?', replies: [
          ['We got four puddings', 'We did. And a sock. He wanted us to have the sock.'],
          ['I like watching you work', 'My hair was in the soup. ...Then you have strange taste, and I am very glad about it.'],
          ['Gustav needed you more', 'Until half past nine. From half past nine it was my turn to need somebody.'],
        ] },
        { '*': 'She washes her hands for two whole minutes, as always, and then puts one of them in my pocket.' },
      ],
    },
    {
      title: 'Follow a hedge with Samira',
      before: [
        'Shh. In that hedge. Something with a cold is walking home.',
        { '*': 'We follow a small sneeze along a garden wall, bent over, past three front doors. At the fourth somebody opens and asks what we have lost.' },
        { '*': 'Samira explains it with her hands. The old lady fetches her coat, and then there are three of us.' },
      ],
      after: [
        { '*': 'It is a hedgehog. It is quite well. It simply sneezes. The old lady has thought for two years that it was her husband.' },
        { ask: 'Nobody needed me tonight. He was fine! I do not know what to do with my hands.', replies: [
          ['Give me one', 'Hm. Pulse a little fast. Nothing to worry about. I shall keep it under observation.'],
          ['Wave to him', 'He has waved back. That was the wind. Let me have it anyway.'],
          ['Then you have the evening off', 'I have never had one. How does it go? ...Oh. One just walks. That is nice.'],
        ] },
        { '*': 'She sneezes once herself on the way back. From behind the hedge somebody answers.' },
      ],
    },
  ],
  ishita: [
    {
      title: 'Walk down a street with Ishita',
      before: [
        'Firstly, we choose a street. Secondly, we do not check anything. No levels, no drains. I would like to know whether I can.',
        { '*': 'She gets as far as the ninth lamp. Then she stands still, with both hands in her pockets, and looks at the sky very hard.' },
      ],
      after: [
        { '*': 'It was a manhole cover. The pattern on it was a map of the street that we were standing in. She held out for an hour before she told me.' },
        { ask: 'Nine lamps. That is my record. Is it difficult, going for a walk with me?', replies: [
          ['I have never seen so much street', 'You looked at the kerb. On your own. I saw you. I said nothing, because it was private.'],
          ['Firstly, no', 'And secondly? ...There is no secondly. You have learnt that from me. I may have to sit on this kerb.'],
          ['Show me the cover again', 'You WANT to see it? It is four hundred steps back. I counted, in case you asked.'],
        ] },
        { '*': 'We go back. We kneel down in front of it like two people who have lost a ring. A taxi stops to help us look.' },
      ],
    },
    {
      title: 'Bring Ishita the green pen',
      before: [
        { '*': 'She has brought him this time. He lies on the table between the two cups, in a sock, so that he does not get cold.' },
        'He signed four bridges and one school. My father said that you only write in green what you will still believe when it rains.',
        { '*': 'She pulls a paper napkin towards her, smooths it flat, and covers it with her hand while she writes.' },
      ],
      after: [
        { ask: 'You may read it. It has been checked. By me. Three times.', replies: [
          ['Read it out loud', 'It says “This evening is sound.” It says it in GREEN. You read very nicely. Once more.'],
          ['Fold it up and keep it', 'Without reading it? You trust the report? ...That is what it says, more or less.'],
          ['Ask for the pen', 'Nobody has had him but us. ...Here. Press lightly. He is older than I am.'],
        ] },
        { '*': 'The waiter wants to clear the table. She explains to him that the napkin is a document. He brings a folder.' },
      ],
    },
  ],
  noor: [
    {
      title: 'Go to a cinema with Noor',
      before: [
        { '*': 'It has forty seats, and nine of them are taken. The film is old and the sound has given up. Noor whispers me the story as she thinks that it goes.' },
        'He is a baker. She is his sister, and does not know. The dog knows. Watch the dog.',
      ],
      after: [
        { '*': 'Later we read what it was about. He was a policeman, and she was his wife. We both agree that ours was better.' },
        { ask: 'The man up there changed the reels, and nobody noticed. I noticed. What does one say to him?', replies: [
          ['That you noticed', 'I knocked. I showed him my hands, with the same burn on the same thumb. He gave me a chair.'],
          ['Read his name in the credits', 'He is not in them. They never are. ...I have asked him for it. I shall read it at the next fair.'],
          ['Nothing. Clap at the window', 'Two people clapping at a wall. He bowed. I saw his shadow do it.'],
        ] },
        { '*': 'She walks home with eleven centimetres of a stranger’s film in her purse. There is half a dog on it.' },
      ],
    },
    {
      title: 'Watch a window with Noor',
      before: [
        'No projector tonight. Look up there. Third floor, light on, curtain open. Somebody is showing it for nothing.',
        { '*': 'A man is cooking for two, and looks at the clock. We sit down on a step opposite. She has brought peanuts.' },
        { '*': 'For half an hour nothing happens. It is almost too much to bear.' },
      ],
      after: [
        { '*': 'A bicycle. A door. The second plate. Noor lets out her breath and takes my arm. We leave before the end, because the rest belongs to them.' },
        { ask: 'If somebody sat opposite our window, what would they see?', replies: [
          ['A comedy', 'With a very slow first half. The audience would forgive it. I did.'],
          ['Two people and a bed sheet', 'And the sheet would be on the wall, and nobody would be able to sleep. Yes. That is us.'],
          ['You, reading out the credits', 'Of our dinner. Onions: Aman. Tears: also Aman. ...I would watch that one twice.'],
        ] },
        { '*': 'At the corner she turns round once more. The light on the third floor goes out. “The end,” she says, and waits for the names.' },
      ],
    },
  ],
  priya: [
    {
      title: 'Hear nothing with Priya',
      before: [
        'I have looked it up. There is a hill behind the last houses where there is NOTHING. I want to record it. You may come, if you do not breathe through your nose.',
        { '*': 'We climb for half an hour. She holds up the microphone. Far away, somebody drops a spoon.' },
      ],
      after: [
        { '*': 'Nineteen minutes. She listens to it again straight away, with one side for her and one for me.' },
        { ask: 'You can hear a heart on it. At minute four. I have checked, and it is not mine.', replies: [
          ['The hill was steep', 'We were sitting down by then. ...I am not going to press the point. I am only going to keep the file.'],
          ['Cut it out, if it disturbs', 'It is the only thing on there that is in time. I am building the rest round it.'],
          ['Then you know now', 'I had known since minute two. I wanted to hear you say it.'],
        ] },
        { '*': 'She saves it as “nothing, final, final 2”. On the way down she hums the one for the kettle, and it has a second voice.' },
      ],
    },
    {
      title: 'Ring a grandmother with Priya',
      before: [
        'It is late at home, but she does not sleep. She says that sleep is for people with nothing to listen to. Hold the phone. No, higher, she only has the one good ear.',
        { '*': 'Priya walks along the street and holds the phone out to everything. A bell. A kitchen. Some water. My shoes.' },
      ],
      after: [
        { '*': 'For a long time nobody at the other end says anything. Then somebody very old begins to hum. And then, quite calmly, she sings the words.' },
        { ask: 'She had lost them. For TWELVE years. It was your shoes. She says that my grandfather walked like that. What do I do now?', replies: [
          ['Did you record it?', 'I forgot. I FORGOT. ...I remember every word. So that is how it was meant to work.'],
          ['Keep walking', 'Up and down? For how long? ...She says until the second verse.'],
          ['Say good night to her', 'She says good night. And that you should have those heels repaired, but not yet.'],
        ] },
        { '*': 'It is ten past one. Priya looks at no clock at all.' },
      ],
    },
  ],
  kavya: [
    {
      title: 'Hold the lamp for Kavya',
      before: [
        'I have the camera today. I am sorry. There is a man over there who repairs umbrellas, and he has a face like a good street. I have asked him. He said: if it is quick.',
        { '*': 'It is not quick. I hold the lamp. My arm goes to sleep, and then my leg. He tells her about every umbrella, and she lowers the camera to listen.' },
      ],
      after: [
        { '*': 'In the end there is one picture. It was the last one on the film, and he has his eyes closed in it, because he was laughing.' },
        { ask: 'I nearly missed it. I was listening. Do you mind, that I always stop for people?', replies: [
          ['That is how you found me', 'You were only standing there, holding something for me. Like now. You have not changed hands since.'],
          ['My arm minds', 'Give it to me. ...There. It is a good arm. The light never shook once. I noticed.'],
          ['Ask me when it rains', 'He gave us one. Look. It has a blue patch. ...It is THE blue. Did you see that? Did you do that?'],
        ] },
        { '*': 'It does not rain all the way home. We walk under the umbrella anyway.' },
      ],
    },
    {
      title: 'Let Kavya photograph you',
      before: [
        'I have four hundred pictures of this trip, and you are in none of them. You are always beside me, that is why. Stand there. By the wall.',
        { '*': 'I do not know what to do with my face. She waits. She waits until I have forgotten that I have one.' },
      ],
      after: [
        { '*': 'She does not press the button. She winds the film back, puts the cap on the lens, and comes over to the wall.' },
        { ask: 'I had it. The light, the wall, you, everything. And I did not take it. You know what that means.', replies: [
          ['You keep it for yourself', 'Yes. That was the whole speech. You have just saved me three weeks.'],
          ['The film was full', 'It was not. ...You are a terrible liar, and you do it out of kindness. Come here.'],
          ['I had my eyes closed', 'You did. For a moment. I nearly walked into the wall, so I am telling you now.'],
        ] },
        { '*': 'A passer-by asks whether he should take one of the two of us. She thinks about it for a long time. “No, thank you,” she says. “We have it already.”' },
      ],
    },
  ],
};
