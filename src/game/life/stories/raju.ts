import type { Person } from './types.ts';

export const raju: Person = {
  about: 'Mends telephones and other people’s passwords',
  birthday: 31,
  hello: {
    ask: 'Cracked, drowned or your mother-in-law? No? A new face. Raju. I fix telephones. I do not fix what is in them, please note.',
    replies: [
      ['“What do people have in them?”', 'Nine thousand photographs of the same baby. And one of a restaurant bill, that they do not want to talk about.', 2],
      ['“Mine is at 14 per cent”', 'Everybody’s is at 14 per cent. It is the natural state of man.', 2],
    ],
  },
  talks: [
    { id: 'password', say: 'Seven people today forgot their passwords. Five of them were the names of their children. One had to ring home and ask.', replies: [
      ['Ask what?', 'The names. I said nothing. I handed him the telephone very gently.', 2],
      ['Mine is quite safe', 'It is your birthday. I am not guessing. I can see it in how you are standing.', 1],
    ] },
    { id: 'rice', say: 'He dropped it in water, so he put it in rice, so now I am a chef. I have taken out eleven grains so far. Two of them are basmati.', replies: [
      ['Does rice even work?', 'It works for lunch.', 2],
      ['Keep the basmati', 'It is labelled. “Property of the customer.” I am not an animal.', 2],
    ] },
    { id: 'ringtone', say: 'I can tell who is coming up the road by the ringtone. That flute is the bank manager. When it stops in the middle, he has seen who it is.', replies: [
      ['And what is mine?', 'Yours is on silent. That says the most of all.', 2],
      ['You should be a detective', 'I am. The pay is ninety rupees and a screen protector.', 1],
    ] },
    { id: 'father', say: 'My father mended watches. In this same shop. He says that a telephone is a watch that never shuts up.', replies: [
      ['Is he proud of you?', 'He brings his friends and says, “My son. Electronics.” Then he asks me what the time is, and looks at his own watch.', 2],
      ['Do you still mend watches?', 'One. His. It has nothing wrong with it. He brings it every month.', 2],
    ] },
    { id: 'charger', say: 'Forty chargers in this drawer, and not one fits. I think they do it to each other, at night.', replies: [
      ['One of them must be mine', 'Third from the left. You left it in October. I have been charging a radio with it.', 1],
      ['Throw them away', 'The day after that, a man will come in with an old telephone and tears in his eyes. No.', 2],
    ] },
    { id: 'kite', say: 'You fly? I have a string with ground glass from my own lamp bulbs. Do not tell Neha. She is the law now.', replies: [
      ['She will cut you anyway', 'Three years running. I tell people that I let her. Nobody has believed it so far.', 2],
      ['Use plain string', 'And lose with honour? That is what people say who lose.', 1],
    ] },
    { id: 'exam', say: 'My uncle has filled in a government form for me again. Clerk, grade four. He says that there I would have a chair.', replies: [
      ['You have a stool', 'A stool of my own. It turns. Tell that to my uncle, he does not see what is good about turning.', 2],
      ['A chair is a chair', 'You sound just like him. Do you want his number? You could be happy together.', 0],
    ] },
    { id: 'gallery', say: 'They say, wipe everything, sell it. And then they stand here. “Wait. Show me that one again.” I always leave the shop for five minutes, at that point.', replies: [
      ['Where do you go?', 'Behind the shutter. I count to three hundred. It is part of the service, but it is not on the board.', 2],
      ['Do they still sell?', 'Half of them. The other half buy a cable they do not need and go home.', 2],
    ] },
  ],
  notices: {
    birthday: 'Thirty-one messages. Twenty-nine are from shops. You are here on foot. That makes it two.',
    festival: 'Today everybody drops his telephone into something sweet. I should be paid by the festival.',
    dirty: 'Breathe that way, please. I am holding a camera lens.',
    rain: 'Is yours wet? Do not press anything. Do not shake it. Do not love it. Give it to me.',
    heat: 'Forty degrees. The batteries are swelling. I look at them, they look at me.',
    broke: 'Do not buy anything today. You are holding your wallet like a patient.',
    happy: 'You are smiling at a screen. Is it a person, or did something get delivered?',
    dog: 'She sat on my foot. Now I cannot go anywhere. I have closed the shop, in my head.',
  },
  idle: ['Hold the torch. Left. My left. We are working now, we can talk tomorrow.', 'If it is not broken, wait a week.', 'I am at the small screws. Talk to me and one of them is gone for ever.', 'Yours is charged. Go and ring somebody.'],
  loves: ['radio', 'kite'], likes: ['ball', 'film'],
  thanks: ['A thing with SCREWS in it. You understand me. I will not sleep tonight.', 'For me? Nobody gives me anything that works. What do I do with it now?', 'Thank you. It has no buttons. I will find out what it wants.'],
  perks: [
    { hearts: 3, label: 'My phone, Raju', note: 'A broken screen mended for nothing, once a week', every: 7, says: 'You have dropped it on its face. It has a nice face now, look. No, no money. I had the glass lying about.', does: 'phone' },
    { hearts: 6, label: 'Look at the scooter for me', note: 'Lamp, mirror and belt put right and some wear taken off, once a week · −₹120', every: 7, says: 'It is only a telephone with wheels. Do not tell the mechanic I said that. Or that I did this.', effects: { cash: -120 }, does: 'scooter' },
    { hearts: 9, label: 'Is there a bench free?', note: 'An evening of soldering, once a week · 90 min · +₹220', every: 7, minutes: 90, says: 'Sit there. Small screws in the lid, big screws in the other lid. If it smokes, we smile.', effects: { cash: 220, energy: -8, xp: { smarts: 30 } } },
  ],
  story: [
    {
      title: 'The drawer', hearts: 2, invite: 'Raju. I am clearing out the drawer of telephones that nobody came back for. One of them rang today. Come and see.',
      steps: [
        { do: 'meet', at: 'repairs', hours: [8, 21], goal: 'Look into Raju’s drawer', beats: [
          'Nineteen mended telephones. Paid for, even, some of them. People buy a new one and forget. And then this morning number seven went off. “Good morning, teacher.”',
          { ask: 'I have three addresses. My uncle says to sell them. He says that the law allows it after a year.', replies: [
            ['“Give me the three”', 'I knew it. You have the legs, I have the drawer. Between us we are nearly a post office.', 2],
            ['“What does your father say?”', 'He says a watch belongs to whoever looks at it. I think that is a yes.', 2],
          ] },
        ] },
        { do: 'errand', at: 'flats', prompt: 'Ask for the owner of number seven', icon: 'soc-phone', goal: 'Take a telephone to Yamuna Apartments', beats: [{ '*': 'A retired teacher. Four hundred and six messages from one class of 1994. She reads the first one standing in the door, and then she asks for a chair.' }] },
        { do: 'errand', at: 'works', prompt: 'Ask for the owner of number twelve', icon: 'soc-phone', goal: 'Take a telephone to the building site', beats: [{ '*': 'A man up on the scaffolding shouts “KEEP IT!” Then he sees which one it is, and he is down in nine seconds. “My wedding is in that.”' }] },
        { do: 'meet', at: 'repairs', hours: [8, 21], goal: 'Tell Raju', beats: [
          'Both of them? And they were glad? I charged that man forty rupees in 2021. I should have charged the wedding.',
          'The third one has no address. Only voice messages. I have not listened. All right, I listened to one. Do you know an old man who walks up and down this road?',
        ] },
      ],
    },
    {
      title: 'Father’s watch', hearts: 4, invite: 'My father’s watch has stopped. Really stopped. He has not noticed yet. I need a part, and I need you to keep him talking.',
      steps: [
        { do: 'errand', at: 'prints', prompt: 'Look for a watch spring · ₹90', price: 90, icon: 'soc-watch', on: 'sunday', hours: [9, 20], goal: 'Find a mainspring at the Sunday bazaar', beats: [{ '*': 'A tray of dead watches, sold by weight. The man bites one, for reasons of his own, and says: “This is your spring.” It is.' }] },
        { do: 'work', at: 'repairs', hours: [8, 21], prompt: 'Hold the tweezers for Raju', work: { verb: 'balance', seconds: 7 }, goal: 'Take the spring to Raju', beats: [
          'Do not breathe. All right, breathe. Not on it.',
          { ask: 'Every month he brings me this watch. Every month I open it, blow on it and shut it. This is the first time it was ever broken. My hands are shaking, look.', replies: [
            ['“Tell him you mended it”', 'I will tell him that it was dust. He would not sleep, otherwise. Mended is for telephones.', 2],
            ['“He brings it so that he can sit here”', 'I know. I have always known. I only never said it to anybody with a screwdriver in my hand.', 2],
          ] },
          { '*': 'It ticks. Raju puts it to his ear, and then, because it is only fair, to yours.' },
        ] },
      ],
      gives: { xp: { smarts: 30 } },
    },
    {
      title: 'Voice message, 0:41', hearts: 6, invite: 'That third telephone. I know whose it is. I do not want to do this by myself. Come in the evening, please.',
      steps: [
        { do: 'meet', at: 'repairs', hours: [16, 21], with: ['uncle'], goal: 'Be there with Raju, after 4 PM', beats: [
          { uncle: 'You have found my old telephone? That was her telephone. Mine had the big buttons.' },
          'Uncle, there are some messages on it. That she recorded and did not send. I have put them on yours. You press here. Or you do not press. Both is all right.',
          { '*': 'He presses. A woman’s voice, a little out of breath: “It is me. I am at the bus stop. You have forgotten your scarf again. I am not going to run after you.” Then forty seconds of somebody running.' },
          { uncle: 'She caught me at the corner. I had thought that I had only dreamed the running.' },
          { ask: 'I did not know what to say, so I sold him a cable. For nothing. What do people say?', replies: [
            ['“You left the shop for five minutes”', 'I counted to three hundred. I counted it twice.', 2],
            ['“You said the right thing. Both is all right”', 'My father says that about clocks. Fast, slow. Both is all right, it is only time.', 2],
          ] },
        ] },
      ],
      gives: { friends: { uncle: 40 } },
    },
    {
      title: 'RAJU AND FATHER', hearts: 8, invite: 'The form from my uncle has to be posted by tonight. Come and hold it. I want to do it in front of a witness.',
      steps: [
        { do: 'meet', at: 'repairs', hours: [18, 21], goal: 'Raju wants a witness, after 6 PM', beats: [
          'Clerk, grade four. Ten to five. Pension. A chair. I have filled it in. Look how neatly. That is my best handwriting, it is a waste.',
          { ask: 'If I post it and I get it, then I have done as I was told. If I do not post it, I have to be good at this.', replies: [
            ['“You are good at this”', 'You say that because your telephone works. No, wait. Yes. That is it. That is all I wanted to be told.', 2],
            ['“What would you do in that chair?”', 'I would take it apart by lunch. To see how it turns.', 2],
          ] },
          { '*': 'He folds the form very small and puts it under the short leg of the counter. The counter has wobbled since 1987. It stops.' },
          'My father ordered a new sign on Monday. He did not even ask me. He says it was cheaper for two names. RAJU AND FATHER. The man told him that it goes the other way round. He said no, it does not.',
        ] },
      ],
      gives: { fun: 18, mood: 'happy' },
    },
  ],
};
