import type { Person } from './types.ts';

export const priya: Person = {
  about: 'Writes software by day, and her own by night',
  birthday: 19,
  hello: {
    ask: 'You are the one who said “good morning” in the lift. To everybody. People are talking about it. I am Priya. Third desk, bad posture.',
    replies: [
      ['“What are they saying?”', 'That you are new. It will wear off. Mine took nine days.', 2],
      ['“It was a good morning”', 'It was a Tuesday. But go on, I like how you say it.', 1],
    ],
  },
  talks: [
    { id: 'sleep', say: 'If I am asleep, I am compiling. That is a joke. I have not slept since Thursday. That is not a joke, it only sounds like one.', replies: [
      ['What do you do all night?', 'I build something that helps people to fall asleep. Do not say it. Everybody says it.', 2],
      ['You should sleep', 'Thank you. I will add it to the list, under “drink water” and “ring grandmother”.', 0],
      ['Say nothing. Move over on the bench', '... That was the right answer. How did you know that? Nobody knows that.', 2],
    ] },
    { id: 'fine', say: 'How are you? And before you say “fine”: I have a filter for that. It goes to a folder that I do not read.', replies: [
      ['Tired, and a bit homesick', 'There we are. That goes in the good folder. What does home smell of, about now?', 2],
      ['Fine', 'Folder.', 0],
      ['Better than yesterday', 'That is a measurement. I respect a measurement.', 2],
    ] },
    { id: 'bug', say: 'I had a mistake in there for two weeks. I found it in the shower. It was a comma. I got shampoo in my eye and shouted at a comma.', replies: [
      ['Who won?', 'The comma took it well. It said that it had only done what I wrote. They are always like that.', 2],
      ['I once forgot my own phone number', 'In front of people? Tell me it was in front of people. Oh, I feel much better.', 2],
    ] },
    { id: 'mother', say: 'My mother tells people that I am “in computers”. As if I had fallen in, and they were still looking for me.', replies: [
      ['Does she know about your app?', 'I showed her. She was asleep in four minutes. She says it does not work.', 2],
      ['Mine says “in an office”', 'We should introduce them. They could be vague together.', 2],
    ] },
    { id: 'plant', say: 'I have killed my third cactus. A cactus. It is a plant that is made for being forgotten about, and I overdid it.', replies: [
      ['Maybe it was love', 'Every day a little water. Yes. That is what the internet says as well: “You have loved it to death.” It is a T-shirt, nearly.', 2],
      ['Try a plastic one', 'I have one. It is not doing well either.', 1],
    ] },
    { id: 'raghu', when: ({ hour }) => hour >= 19, say: 'Raghu does not ask me if it is work or not. He looks at the screen, says “too much blue”, and gives me ginger. He is the best designer I know.', replies: [
      ['Is it too much blue?', 'I changed it. Eleven per cent more people fall asleep. I have not told him, he would want a desk.', 2],
      ['He told me I drag my left shoe', 'You do. I thought that it was a style.', 1],
    ] },
    { id: 'joke', say: 'There are two kinds of people. Those who back up their work, and those who are going to. I say that at parties. I am not asked to many parties.', replies: [
      ['Which kind are you?', 'I back up everything three times. Except what I say. I would like a version of last Friday where I kept quiet.', 2],
      ['I would invite you', 'You would regret it about nine o’clock. But I would come. And I would be early, so be warned.', 2],
    ] },
    { id: 'sound', say: 'Listen. Do you hear that? The fan of the momo man, and the train, and somebody sweeping. I have recorded all of it. That is what is in the app. No waterfalls. Who sleeps next to a waterfall?', replies: [
      ['Record Lane No. 9', 'What is there at night? A dog, a drip and someone’s television? Oh, that is good. Can you hold a microphone still?', 2],
      ['I would take the waterfall', 'You are user research. I am writing it down. I am not hurt. I am writing it down quite hard.', 1],
    ] },
    { id: 'offer', when: ({ told }) => told('priya', 4), say: 'I still open the letter sometimes. The number has not changed. I look at it the way you look at a cake through a window. And then I go home and work.', replies: [
      ['Do you regret it?', 'On the first of the month, for about an hour. Then somebody writes to me that they have slept.', 2],
      ['It was a big cake', 'With my name spelled wrong on top. That is what made it easy, in the end.', 2],
    ] },
  ],
  notices: {
    birthday: 'I took it off the calendar at work so that nobody would sing. So you looked it up. On purpose. All right. You may hum.',
    festival: 'Everybody is on holiday, so all the servers are quiet. It is my favourite present.',
    dirty: 'I say this as someone who has worn the same hoodie since Monday: we both know it is not the hoodie.',
    formal: 'A collar. Do you have an interview, or have they found out about you?',
    kurta: 'That yellow suits you. I would not change anything. I change everything, so that means something.',
    rain: 'The rain on this roof is in version two. You are standing in my recording. No, stay. You breathe quite nicely.',
    cold: 'I warm my hands on the laptop. That is why I never close any windows.',
    tired: 'You have my eyes today. I want them back.',
    happy: 'You look like somebody whose code ran the first time. Suspicious. What have you done?',
    late: 'You are up. I am up. That makes this a meeting.',
  },
  idle: ['I have three words left for today and one of them is “goodnight”.', 'Shh. It is nearly working. It has been nearly working since March.', 'Come and be quiet over here, if you like. That is a real offer.', 'Tomorrow I will be charming. I have a note about it.'],
  loves: ['notebook', 'plant'], likes: ['tea', 'radio'],
  thanks: ['Squared... or green... you have LOOKED at me. That is slightly alarming. Thank you. I mean it, I am only bad at the face for it.', 'That is really kind. I am going to use it wrongly, and very often.', 'Thank you. I do not know what it is for yet, but I will read the manual.'],
  perks: [
    { hearts: 3, label: 'Explain something to me', note: 'A short lesson, every 2 days · Smarts go up', every: 2, says: 'Think of it as a kitchen. The database is the fridge. Nobody has labelled anything and somebody is always eating your yoghurt.', effects: { xp: { smarts: 40 } } },
    { hearts: 6, label: 'Put in a word for me at work', note: 'A good reference, once a week · The boss warms to you', every: 7, says: 'I told him you once read the manual. He had to sit down. I think that he is going to say hello to you.', effects: { friends: { boss: 45 }, fun: 4 } },
    { hearts: 9, label: 'Is there something I can test?', note: 'An hour of finding mistakes, once a week · 60 min · +₹250', every: 7, minutes: 60, says: 'Press everything. Be stupid with it. No, more. You are too careful with it. There! You broke it. I could hug you. Invoice me.', effects: { cash: 250, energy: -6 } },
  ],
  story: [
    {
      title: 'User number one', hearts: 2, invite: 'Hi, this is Priya. I need somebody who falls asleep easily. It is for science. I have heard about you in meetings.',
      steps: [
        { do: 'meet', at: 'lawn', hours: [18, 23], goal: 'Meet Priya on the lawn in Pavilion Garden, after 6 PM', minutes: 25, gives: { energy: 10 }, beats: [
          'Lie down. Not there, that is where the ducks have been. These are the headphones. It is called Lull. Close your eyes and tell me what you hear.',
          { me: 'A train. Somebody is sweeping. A pan. It is the road, isn’t it? It is only our road.' },
          'Only our road. Everybody else has whales. But nobody here grew up next to a whale.',
          { ask: 'What is it like? The truth, please. I have friends for the other thing. I had friends.', replies: [
            ['“It sounds like somebody else is awake”', 'That is it. That is what it is for. I have tried to write that on the first page for five months, and you do it lying down.', 2],
            ['“The sweeping is too loud”', 'Too loud. Good. Thank you. My friends all said “wow”. I cannot repair a wow.', 2],
          ] },
          { '*': 'You do not remember the next twenty minutes. When you wake up there is a hoodie over you, and she is writing very fast and trying not to look pleased.' },
        ] },
      ],
    },
    {
      title: 'Five strangers', hearts: 4, invite: 'I need five people who do not know me and will be honest. I know. Where do you even find that? You talk to people. Teach me.',
      steps: [
        { do: 'along', from: 'gate', at: 'park', hours: [17, 22], goal: 'Meet Priya at the station gate and take her to the children’s park, after 6 PM', lines: ['What do I say first? “Hello” is taken by the people who sell things.', 'I have made cards. It says “Hi” on them. It is a start.', 'If they say no, do we just stand there? Is there a protocol?'], beats: [
          { '*': 'She walks up to a father with a pram. She holds up the card. “Hi,” it says. The father has not slept since April. He would sign anything.' },
          'He cried a little. Is that a yes? I have put it down as a yes.',
        ] },
        { do: 'along', at: 'temple', hours: [17, 23], goal: 'On to the Sikh temple', lines: ['That one went well. Shall we stop? You should stop when it goes well.', 'My heart is at a hundred and thirty. I have a graph.', 'You just say things to people. Out loud. It is like watching somebody juggle.'], beats: [
          { '*': 'Three women who are peeling garlic for four hundred try it all at once, one ear each. The oldest one says: “My husband used to sweep like that.” Then nobody peels for a while.' },
          { ask: 'That was four. I need one more. And I want to ask the next one by myself. Stay where I can see you.', replies: [
            ['Stay where she can see you', 'I did it. I asked a policeman. He said that it was too much blue. DO THEY ALL KNOW RAGHU?', 2],
            ['“You will be good at it”', 'I was dreadful. He said yes. I did not know that you could be both.', 2],
          ] },
        ] },
      ],
      gives: { xp: { charm: 35 } },
    },
    {
      title: 'Four per cent', hearts: 6, invite: 'Emergency. A small one. No, a proper one. I am showing Lull to investors tomorrow at nine, and my laptop has just gone “plop”.',
      steps: [
        { do: 'errand', at: 'repairs', prompt: 'Ask Raju for a battery · ₹350', price: 350, icon: 'soc-battery', hours: [8, 21], goal: 'Get a laptop battery from Raju', beats: [{ mobile_shop: 'For Priya? She mended my cash register last year, and would not take anything. It is the one from my own laptop. Quickly, before I think.' }], with: [] },
        { do: 'meet', at: 'gate', hours: [6.5, 9], goal: 'Take it to Priya at the station gate, before 9 AM', beats: [
          { '*': 'She is wearing a blazer over the hoodie. She has “Hi” written on her hand.' },
          'It is running! Four per cent. That is enough for six minutes, I timed it. I am going to be sick. Or good. It is the same feeling, isn’t it? Say something. But not “you can do it”.',
          { ask: 'Quick, the train is coming.', replies: [
            ['“If it goes badly, there is tea”', 'There is tea. Yes. There is tea either way. That is... all right. I am going. I am on the train. No, I am not, that is a pillar.', 2],
            ['“Tell them about the garlic women”', 'Not the graph. The garlic. Oh, you are clever. You are much cleverer than how you walk.', 2],
          ] },
          { '*': 'At 9:52 there is a message: “One of them fell asleep. In the good way. They want to talk.” And another: “I have left my shoes on the train.”' },
        ] },
      ],
    },
    {
      title: 'A very good offer', hearts: 8, invite: 'They have made me an offer. I have looked up what the number is in cactuses. Can you come to Raghu’s? I need somebody who is bad at business.',
      steps: [
        { do: 'meet', at: 'stall', hours: [18, 21], goal: 'Meet Priya at Raghu’s stall, after 6 PM', beats: [
          'They want to buy it. All of it. I could get my mother a house. And then, page eleven, very small: “The product will be discontinued.”',
          { chai_tapri: 'What is discontinued?' },
          'It means they buy the lamp to have it dark, Raghu.',
          { ask: 'Three thousand people sleep with it. And I have forty rupees on this card. What would you do? Do not say what I want to hear. I have not told you what that is.', replies: [
            ['“Take the money. You can build another”', 'I could. That is quite true. It is the best argument there is. And when you said it, I got so sad that now I know. Thank you. That was useful.', 2],
            ['“Who would sweep for the garlic women?”', 'That is not fair. That is not an argument. That is a broom. Oh, damn you.', 2],
            ['“I would ask who sleeps better afterwards”', 'Not me. I do not sleep now, but at least I know what for.', 2],
          ] },
          { '*': 'She folds the offer into a small boat. Raghu puts it on the shelf, behind the sugar. “In case it comes back,” he says.' },
        ] },
      ],
    },
    {
      title: 'Asleep', hearts: 10, invite: 'Ten thousand people last night. I wanted to tell somebody, and then I noticed that it was you. I am on the lawn. No headphones.',
      steps: [
        { do: 'meet', at: 'lawn', hours: [19.5, 24], goal: 'Priya is on the lawn in Pavilion Garden, after 7:30 PM', minutes: 60, beats: [
          'Ten thousand. In Pune, and in Leeds, and one person on a ship. They all lie there at the same time and listen to our road. To you as well. You cough once, at minute eleven. I left it in.',
          { ask: 'I got letters asking who that is. I wrote: “A friend of mine.” That was the nicest thing I have typed this year, and it was not even code.', replies: [
            ['“You can cut the cough out”', 'Never. A man in Leeds waits for it.', 2],
            ['“When did you last sleep?”', 'Do you know, I have been wondering that my whole... it is so quiet here... tell me something boring. Tell me about your rent.', 2],
          ] },
          { me: 'It goes up whenever Sushma aunty reads the newspaper. It is due every thirty days. It includes the water, between five and five forty.' },
          { '*': 'She is asleep. Halfway through the water. With her mouth open, one hand in the grass and not a single thing running.' },
          { '*': 'You sit there for an hour and keep the ducks away. It is the most important work you have done all week.' },
        ] },
      ],
      gives: { fun: 25, energy: 8, mood: 'happy' },
    },
  ],
};
