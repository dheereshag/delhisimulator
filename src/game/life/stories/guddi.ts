import type { Person } from './types.ts';

export const guddi: Person = {
  about: 'Your sister, 18. Has opinions about typefaces',
  birthday: 52,
  hello: {
    ask: 'WHO IS THIS. just kidding i have you saved as “landline”. are you famous yet. what does delhi smell like. send me every sign you see. ALL of them',
    replies: [
      ['“Hello to you too”', 'you type like a bank. i missed you. delete that', 2],
      ['Send a photo of the gym sign', 'THEY USED FOUR FONTS. this is the best day of my life', 2],
    ],
  },
  talks: [
    { id: 'font', say: 'be honest. do i look like a serif person', replies: [
      ['Yes', 'I KNEW IT. little feet. i have always had little feet', 2],
      ['What is a serif?', 'you share a bathroom with someone for sixteen years and then THIS', 1],
    ] },
    { id: 'goat', say: 'the goat has eaten my homework. this is not an excuse. i have it on video. the teacher gave the GOAT an A', replies: [
      ['What was the homework?', '“an object from your surroundings”. i mean. it was thorough', 2],
      ['Send the video', 'sent. look at her face at 0:14. that is a critic', 2],
    ] },
    { id: 'kerning', say: 'mum has written LUNCH IS READY on a piece of paper and stuck it on the fridge and the gap between the L and the U is so sad that i could not eat', replies: [
      ['Did you tell her?', 'i moved the U. she said “who has been at my note”. she can SEE it. it is genetic', 2],
      ['Eat your lunch', 'you sound like the note', 1],
    ] },
    { id: 'bus', say: 'i am on the bus. a man is wearing a hat that says HAT. i have to get off here but i cannot leave this', replies: [
      ['Follow the hat', 'he got off where i get off!! he teaches MATHS. my whole life is ahead of me', 2],
      ['Get off the bus, Guddi', 'ok DAD. dad says hi by the way. he did not say it. he looked at the phone', 2],
    ] },
    { id: 'scared', when: ({ hour }) => hour >= 20, say: 'question. not a big one. were you scared. when you went', replies: [
      ['The whole way', 'you waved like a film star. i told everybody. ok. good. so that is allowed. night', 2],
      ['A bit', '“a bit”. you had two different shoes on. ok. good to know that it works in two different shoes', 2],
    ] },
    { id: 'room', say: 'i have moved into your room. temporarily. i have painted one wall. temporarily. it is orange', replies: [
      ['MY room?', 'your half is still white. there is a line. your cricket bat is in there and nobody may touch it, i have made a sign', 2],
      ['Which orange?', 'THANK you. nobody has asked. it is the orange of the bus you left on. dont be weird about it', 2],
    ] },
    { id: 'logo', say: 'emergency. the tyre man wants a logo. budget: one (1) tyre', replies: [
      ['A tyre with little feet', 'a serif tyre. oh my god. you are wasted on whatever it is that you do', 2],
      ['Ask for two tyres', 'i asked for FOUR and he said deal. i dont have a car. i have not thought this through', 2],
    ] },
    { id: 'mum', say: 'dont say i told you but she has your voicemail. the old one. where you say “not now mum”. she plays it when she cooks', replies: [
      ['I will ring her tonight', 'yes. but dont say WHY. just say “hello”. and then let her do the shouting', 2],
      ['I had no idea', 'nobody has any idea, that is how this family works. we find things out from the goat', 2],
    ] },
    { id: 'college', when: ({ told }) => told('guddi', 4), say: 'they have given me a desk. with a LAMP on it. it bends. i have bent it eleven times. there is a girl next to me who also cannot stand the elevator buttons', replies: [
      ['You have found your people', 'there are FORTY of us. at lunch we were quiet for ten minutes because of the menu. it was beautiful', 2],
      ['Are you eating?', 'who gave you mum’s phone', 2],
    ] },
  ],
  notices: {
    birthday: 'YOU REMEMBERED. i am nineteen. i feel exactly the same but with better margins',
    festival: 'everybody here is being a family. it is so loud. i am sitting under the table with the good sweets. there is a place free',
    leg: 'mum says you have broken your leg. can i design the cast',
    sick: 'mum says you “sound yellow”. drink something. not coffee. i am telling on you',
    rain: 'it is raining into the soup pot and into the hat. dad says that the hat is flat. he means the note',
    late: 'why are you awake. why am I awake. ok do not answer that, we both know. it is the family. we should have it looked at',
    happy: 'you used a full stop AND you sound happy. what is going on over there',
  },
  idle: ['cant talk i am looking at a T', 'brb the goat has a pen', 'we have talked today. save some for tomorrow, we are not rich', 'ok love you delete this'],
  loves: ['notebook', 'film'], likes: ['kite', 'book'],
  thanks: ['A PARCEL. FOR ME. WITH MY NAME ON IT. in your handwriting, which, we will talk about that. i am crying on it. it is fine it is wipeable', 'this is so good. i have shown it to the goat (from a distance)', 'thank you!! i dont know what it is but i am going to stand it on something'],
  perks: [
    { hearts: 3, label: 'Send me something funny', note: 'Every day · +8 fun', every: 1, says: 'ok. there is a dentist here called TOOTH FAIRLY. he is quite good apparently. but not very', effects: { fun: 8 } },
    { hearts: 6, label: 'Which shirt should I wear?', note: 'She decides, every 3 days · Charm goes up', every: 3, says: 'the blue. sleeves up twice. not three times, three times is a waiter. and stand as if you had not asked me', effects: { xp: { charm: 45 } } },
    { hearts: 9, label: 'Do you have any work for me?', note: 'You write the words for one of her signs, once a week · +₹150', every: 7, says: 'client is a barber. he wants “modern but like his uncle”. i do the letters you do the words. half each. i have already spent mine', effects: { cash: 150, xp: { smarts: 15 } } },
  ],
  story: [
    {
      title: 'Font emergency', hearts: 2, invite: 'NOT A DRILL. i want to apply to a design college. IN DELHI. do NOT tell mum. ring me. i am in the wardrobe',
      steps: [
        { do: 'phone', goal: 'Ring Guddi, who is in the wardrobe', beats: [
          'i have to whisper. there are moths. ok so. there is a college. they teach you LETTERS. for four years. nobody can stop you',
          'they take forty people. three thousand apply. and you need a portfolio and i have eleven drawings of the goat and a tyre',
          { ask: 'say something sensible. but not too sensible', replies: [
            ['“Send me the goat”', 'all eleven? ok. look at number six. you can see that she KNOWS', 2],
            ['“You have to tell Mum”', 'i know. i KNOW. i will tell her. when i am twenty-six. or on tuesday', 1],
            ['“Three thousand and forty is only a number”', 'it is TWO numbers. thats the problem with it. ...but ok. ok. that helped. i dont know why', 2],
          ] },
          'she just opened the wardrobe. she said “dinner” and closed it again. do you think that she knows',
        ] },
      ],
    },
    {
      title: 'Portfolio', hearts: 4, invite: 'it has to be PRINTED. on PAPER. by the end of the week. our printer only does pink. you are my hands in delhi. are you ready to be hands',
      steps: [
        { do: 'errand', at: 'repairs', prompt: 'Print Guddi’s portfolio · ₹180', price: 180, icon: 'soc-folder', minutes: 15, hours: [8, 21], goal: 'Get the portfolio printed at Raju’s shop', beats: [
          { mobile_shop: 'Which one is that? The goat? She looks like my uncle. I will print it on the good paper. No, keep it. That is, no, you pay for it. But I will print it on the good paper.' },
        ], with: [] },
        { do: 'errand', at: 'store', prompt: 'Ask for an old folder · ₹60', price: 60, icon: 'soc-folder', hours: [8, 21], goal: 'Find a folder at Mr. Gupta’s', beats: [{ '*': 'A red one, with a ribbon. Inside there is still a slip: “Architecture, 2nd year. Do not bend.” Somebody has already been somewhere with it.' }] },
        { do: 'errand', at: 'gate', prompt: 'Send it off by courier · ₹90', price: 90, icon: 'soc-folder', hours: [8, 21], goal: 'Hand it to the courier at the metro station', beats: [{ '*': 'The courier weighs it. “What is in there?” Eleven goats, a tyre and a sister, you say. He writes: “Documents.” Then he puts it, after a moment, on the top.' }] },
      ],
      gives: { fun: 10 },
    },
    {
      title: 'So, tell us about yourself', hearts: 6, invite: 'THEY WANT TO TALK TO ME. tomorrow. on video. i have to say who i am. who AM i. ring me and be a professor',
      steps: [
        { do: 'phone', goal: 'Ring Guddi and practise the interview', beats: [
          'ok. go. you are a professor. have you got a beard on. i need you to sound as if you had a beard',
          { ask: 'you have to ask me something hard', replies: [
            ['“Why do you want to do this?”', 'because... ok so. when you had gone there was a letter from you. and dad could not read your writing, and he was too proud to say. so i wrote it out for him. big. clear. and he sat there with it and did not say anything. and i thought. it was only LETTERS. but i had made them so that he could get in', 2],
            ['“Miss, what is the goat about?”', 'the goat is about being looked at by somebody who does not care what you are supposed to be. ...wow. where did that come from. did you hear that. WRITE IT DOWN', 2],
          ] },
          'ok i dont need the beard any more. you can take it off',
          { ask: 'what if they dont want me', replies: [
            ['“Then they have bad taste, and you have a tyre”', 'FOUR tyres. ok. ok ok ok. going to sleep now. i am not going to sleep now', 2],
            ['“Then we try again. I know someone who sells insurance”', 'what does that MEAN. ...is he bad at it. ok i feel better', 2],
          ] },
        ] },
      ],
      gives: { xp: { charm: 25 } },
    },
    {
      title: 'Forty', hearts: 8, invite: '......................ring me',
      steps: [
        { do: 'phone', goal: 'Ring Guddi', beats: [
          { '*': 'For a while there is nothing but breathing. Then a sort of squeak, and then the goat.' },
          'number thirty-eight. of forty. THIRTY-EIGHT. i am the thirty-eighth best at letters in the whole COUNTRY',
          'and now i have to tell mum. she is standing behind me. she has been standing behind me since “ring me”',
          { ask: 'she has taken the phone away wait', replies: [
            ['“Mum? Did you know?”', 'I have known since the wardrobe. Do you think that I send somebody dinner in a wardrobe without a reason? She can have your room until you need it, I said. She said, I am already in it. So. Now they are both in Delhi.', 2],
            ['“Mum, she can stay with me at first”', 'In that room? With the damp? She will have the bed, you will have the floor, you have always liked the floor. ...You are a good boy. Somebody has got to tell your father. He is at the well.', 2],
          ] },
          'its me again. dad came in. he had my letter. the BIG one. he has kept it. he has kept it in his good shoes. i have to go i have something in my serif',
        ] },
      ],
      gives: { fun: 25, mood: 'happy', friends: { mom: 30 } },
    },
  ],
};
