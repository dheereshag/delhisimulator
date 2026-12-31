import type { Person } from './types.ts';

export const sushma: Person = {
  about: 'Owns the house, the terrace key and the last word',
  birthday: 10,
  hello: {
    ask: 'Room 11. I am Sushma. Everybody says aunty, so you may as well start now. No music after ten, no guests who cry, and the drum in the passage is not a swimming pool. Questions?',
    replies: [
      ['“Has anybody used it as one?”', 'In 2019. He is in insurance now.', 2],
      ['“No questions, aunty”', 'Good. That is the first rule. The other thirteen you will find out by breaking them.', 1],
    ],
  },
  talks: [
    { id: 'eat', say: 'What did you eat last night? Do not say noodles. I can smell noodles through a wall, and I heard you apologise to them.', replies: [
      ['Noodles', 'At least you are honest. There is rice on the stairs. It is not for you. It is for the plate, which needs to come back empty.', 2],
      ['Nothing much', 'Nothing much is what thin men say in films, just before the hospital.', 1],
      ['Something with vegetables', 'Name one. You see. Come at eight.', 1],
    ] },
    { id: 'water', say: 'Water comes at five and leaves at five forty. In my own house I live by the timetable of a pipe.', replies: [
      ['I can fill your drum too', 'You will be asleep. But you said it, and that goes on your side of the book.', 2],
      ['Buy a bigger tank', 'And who will carry it up? You? With those arms? I am asking seriously.', 1],
    ] },
    { id: 'stairs', say: 'Somebody has walked on my wet stairs. One shoe is smaller than the other. I am not accusing. I am measuring.', replies: [
      ['Show her both feet', 'Hm. Not you. You have the face of somebody it could have been.', 1],
      ['It was me. Sorry', 'I know it was you. I wanted to see how long it takes. Eleven seconds. My son took nine years.', 2],
    ] },
    { id: 'serial', say: 'In my soap opera the husband has come back from the dead for the third time. She has not even changed the curtains.', replies: [
      ['Does she still love him?', 'She is asking him for the cooker instalments. Yes. That is what it looks like.', 2],
      ['Why do you watch it?', 'Because at eight o’clock there are voices in the house. Do not make that face, it is only a television.', 2],
    ] },
    { id: 'tenants', say: 'Twenty-six tenants I have had in Room 11. Engineers, a clarinet, a man who bred fish. Only four said goodbye properly.', replies: [
      ['How do you say it properly?', 'You return the key in my hand. Not on the shelf. A shelf does not know what you are giving it.', 2],
      ['What happened to the fish?', 'They got the deposit. He got the smell.', 1],
    ] },
    { id: 'pickle', say: 'My lemons have eleven days of sun. They need twelve. Mr. Sharma’s television aerial takes one hour of it every afternoon, and he knows.', replies: [
      ['Move the jar', 'Move the jar. In 1994 my husband said that also.', 1],
      ['I will talk to the aerial', 'Turn it a little. If his cricket goes, it goes. There are higher things.', 2],
    ] },
    { id: 'marry', say: 'My cousin’s daughter is a dentist. I am not saying anything. I am only saying that teeth are a steady business.', replies: [
      ['I am not looking, aunty', 'Nobody is looking. That is how they get found.', 1],
      ['Does she know about this?', 'She knows as much as you do. She also made that face. You have the same face. I am only saying.', 2],
      ['I will think about it', 'He will think about it. Write down the date.', 1],
    ] },
    { id: 'light', when: ({ hour }) => hour >= 19 || hour < 6, say: 'I leave the passage light on until everybody is in. It is eleven rupees a month. I have never told anybody what it is for, so now you know.', replies: [
      ['I saw it last night from the lane', 'It is meant to be seen from the lane.', 2],
      ['I could pay for half', 'Five rupees fifty. Sit down before you hurt yourself. It is my light.', 2],
    ] },
  ],
  notices: {
    birthday: 'Who told you? It was the gas man. He has it from the ration card. Come in, there is something sweet, it is an accident.',
    festival: 'Holiday. So nobody will fix anything today, and everybody will ring the bell.',
    leg: 'What have you done to that leg? No, do not tell me. Sit. Tell me sitting.',
    dirty: 'There is a drum of water behind you, and a bucket, and soap was invented. I will look the other way.',
    sick: 'You are the colour of the wall. Before I had it painted. Go and lie down.',
    rain: 'Shoes. SHOES. The rain can stay outside, it does not pay rent either.',
    cold: 'Where is your sweater? I am cold only from looking at you.',
    formal: 'Look at you, in a shirt with a collar. Your mother should see that. Send her a picture, stand by the good wall.',
    late: 'It is after eleven. I was not waiting. I was checking the bulb.',
    dog: 'She stays outside. Outside means the mat. All right, the inside of the mat.',
    broke: 'You have that walk. The end-of-the-month walk. The rent I will take on the day, but eat first.',
  },
  idle: ['I have said what I had to say. Wipe your feet anyway.', 'You are standing in my light. Stand a little more to the left, then you may stay.', 'If anybody asks, I was strict with you.', 'Go, go. And shut the gate like a human being.'],
  loves: ['plant', 'tea'], likes: ['jasmine', 'scarf'],
  thanks: ['You should not have. Where did you get it? What did you pay? They cheated you. It is beautiful.', 'Put it there. No, there. So that people can see it when they come about the rent.', 'You spent money. On this. All right. I will keep it for the box I keep such things in.'],
  perks: [
    { hearts: 3, label: 'Three more days for the rent?', note: 'The rent waits 3 days longer, once every 2 weeks', every: 14, says: 'Three days. I am writing four in the book, because I know you.', does: 'grace' },
    { hearts: 6, label: 'Is there anything left over?', note: 'A steel box of dinner, every 2 days · +8 HP, +1 meal', every: 2, says: 'It is only what was left. I made it to be left.', effects: { hp: 8, groceries: 1, fun: 4 } },
    { hearts: 9, label: 'The light bill, aunty', note: 'She gives back ₹300 of the rent, once every 2 weeks', every: 14, says: 'The passage light is in your bill. That was a mistake. It has been a mistake since you came. Here.', effects: { cash: 300 } },
  ],
  story: [
    {
      title: 'The fourteen rules', hearts: 2, invite: 'The bulb in the passage has died. You are tall. Come and see me. This is Sushma, on the telephone.',
      steps: [
        { do: 'errand', at: 'store', prompt: 'Buy a bulb · ₹40', price: 40, icon: 'soc-bulb', hours: [8, 21], goal: 'Buy a bulb at Mr. Gupta’s store', beats: [{ '*': 'Mr. Gupta gives you the good one without being asked. “For her? Yes. She brings back the other kind.”' }] },
        { do: 'work', at: 'lane', prompt: 'Change the bulb over the gate', work: { verb: 'turns', count: 8 }, goal: 'Put the bulb in, at your gate in Lane No. 9', beats: [
          'Left to open, right to close. You did it the other way first. Everybody does. My husband did, for thirty years.',
          { ask: 'Now. The rules. There are fourteen. Do you want them all, or the ones that matter?', replies: [
            ['“All of them”', 'Number one, the gate. Number two, the gate, at night. You see where it is going. I like a man who asks for all fourteen.', 2],
            ['“The ones that matter”', 'Eat. Come home. The other twelve are so that nobody notices those two.', 2],
          ] },
        ] },
      ],
    },
    {
      title: 'Operation mango', hearts: 4, invite: 'The green mangoes have come to Food Street. They will be gone by evening. Three kilos. HARD ones. Press them like a doctor.',
      steps: [
        { do: 'errand', at: 'stalls', prompt: 'Press the mangoes and buy three kilos · ₹150', price: 150, minutes: 10, icon: 'soc-mango', hours: [9, 22], goal: 'Get three kilos of hard mangoes on Food Street', beats: [{ '*': '“You press them like a policeman,” says the woman at the cart. She picks the last six herself and does not weigh them.' }] },
        { do: 'work', at: 'lane', prompt: 'Cut mangoes with Sushma aunty', work: { verb: 'catch', times: 5 }, goal: 'Take them to Sushma aunty at the gate', beats: [
          'Not like that. Smaller. You are cutting them as if they had done something to you.',
          { ask: 'My son hated this day. He said the whole house smelled of vinegar and duty. Now he pays nine dollars for a jar in Toronto.', replies: [
            ['“Do you send him yours?”', 'It leaked on somebody’s documents in 2016. Now I send him photographs of it.', 2],
            ['“Nine dollars is a lot”', 'It is not even good. He sent me a photograph of that as well.', 1],
          ] },
          'Twelve days of sun. Then one jar is yours. You are on the list. There is a list.',
        ] },
      ],
    },
    {
      title: 'Four minutes', hearts: 6, invite: 'My son calls on Sunday at eleven. The telephone shows only the ceiling. Come before that. You need not mention it to anybody.',
      steps: [
        { do: 'meet', at: 'lane', hours: [8, 13], on: 'sunday', goal: 'Help Sushma aunty with the call, Sunday from 8 AM', beats: [
          { '*': 'She is wearing the green sari with the gold edge, and earrings, and house slippers.' },
          'The slippers he cannot see. I am not mad.',
          { me: 'You are holding it upside down, aunty. And that is the calculator.' },
          { ask: 'He calls for four minutes. He is very busy. I make a list, so that I do not waste any of it on the weather.', replies: [
            ['“What is on the list?”', 'Is he eating. Is he warm. Has he cut his hair. And then there are always two and a half minutes left over, and we look at each other.', 2],
            ['“Tell him you miss him”', 'That is not a thing for the list. He would think that somebody has died.', 2],
          ] },
          { '*': 'It rings. A man of forty with her chin says “Mum, are you all right? You look so nice, is something wrong?”' },
          { '*': 'The call lasts twenty-six minutes. Nobody mentions the weather. When he asks who fixed the camera, she says: “The boy from Room 11. He eats nothing.”' },
        ] },
      ],
      gives: { friends: { mobile_shop: 10 } },
    },
    {
      title: 'No music after ten', hearts: 8, invite: 'There is a cupboard upstairs that wants moving. In the evening. I will explain it when you are holding it.',
      steps: [
        { do: 'work', at: 'lane', prompt: 'Carry the box down with her', work: { verb: 'balance', seconds: 6 }, hours: [18, 23], goal: 'Help Sushma aunty in the evening, after 6 PM', beats: [
          { '*': 'It is not a cupboard. It is a harmonium, in a box, in a blanket, in another blanket.' },
          'My husband bought it the week we were married. He played it every night from ten o’clock. Every night. He had one song, and he did not have all of it.',
          { ask: 'The whole lane complained. I made the rule for him. No music after ten. He laughed so much he had to sit down.', replies: [
            ['“Did he keep it?”', 'He started at nine fifty-five. Thirty years, at nine fifty-five.', 2],
            ['“And nobody has played it since”', 'Six years. The rule has been very well kept.', 2],
          ] },
          { '*': 'She opens it, and presses one key with one finger. It is a little flat. She lets it go on for as long as it wants.' },
          'What time is it?',
          { me: 'Eight minutes to ten.' },
          'Then there is time. He got as far as here. I always knew the rest, you know. I never told him.',
        ] },
      ],
      gives: { fun: 12 },
    },
    {
      title: 'Rule fifteen', hearts: 10, invite: 'Come to the gate when you are home. It is nothing. It is a small thing. Come today.',
      steps: [
        { do: 'meet', at: 'lane', hours: [17, 24], goal: 'Sushma aunty is at the gate, after 5 PM', beats: [
          'My son says I should sell. A man came with a tape. He measured the terrace, and he measured me.',
          { ask: 'I told him the house is full. He said it has one tenant. I said yes, that is what I said.', replies: [
            ['“What did your son say?”', 'He said: then who will change the bulb? I said it has been changed. He was quiet, and then he said all right.', 2],
            ['“I will not be here for ever, aunty”', 'I know that. Twenty-six went before you. I am not asking for ever. I am telling you about the light.', 2],
          ] },
          { '*': 'She takes your hand, puts a key in it and closes your fingers, one at a time, as if you might drop it.' },
          'Terrace, front gate and the cupboard with the good glasses. Rule fifteen: wherever you go and live, with whoever it is, you come here for the mangoes.',
          'And do not get sentimental in my passage. I have just had it washed.',
        ] },
      ],
      gives: { fun: 25, mood: 'happy' },
    },
  ],
};
