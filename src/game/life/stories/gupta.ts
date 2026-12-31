import type { Person } from './types.ts';

export const gupta: Person = {
  about: 'General store, open since before the road was',
  birthday: 24,
  hello: {
    ask: 'Hands off the jar, that is for looking. Gupta. Everything you will ever need is in this shop. Finding it is my department.',
    replies: [
      ['“Do you have an umbrella?”', 'Behind the lentils. Under the calendars. It will take until the rain has stopped, but I have it.', 2],
      ['“How do you find anything?”', 'I do not find it. It knows where I left it.', 1],
    ],
  },
  talks: [
    { id: 'change', say: 'You gave me a hundred for a nine-rupee soap. This is how wars start. Do you have the nine?', replies: [
      ['Keep the change', 'Keep it? And then what do I write? No. Here is a toffee and your ninety. Now we can look at each other.', 2],
      ['Count out nine coins', 'Look at that. Exact. My wife should see this. My wife should have married this.', 1],
    ] },
    { id: 'credit', say: 'IN GOD WE TRUST, it says on that sign, everybody else pays today. My wife put it up. Then she gives the whole lane credit through the back door.', replies: [
      ['And who writes it down?', 'I do. So that she does not know that I know.', 2],
      ['Can I have credit?', 'You have an honest face. That is what all of them have. How much?', 1],
    ] },
    { id: 'app', say: 'There is an application now that brings you one onion in ten minutes. One. Onion. A man on a motorcycle, for an onion.', replies: [
      ['It is very convenient', 'So is falling down the stairs, if you want to go down.', 0],
      ['I would rather hear your prices', 'They are the same prices. But I ask about your mother.', 2],
      ['Did you ever try it?', 'I ordered a competitor’s onion, to see. It was a good onion. I have told nobody.', 2],
    ] },
    { id: 'knee', say: 'Left knee, rain. Right knee, visitors. Both together, elections. I am more reliable than the television.', replies: [
      ['And today?', 'Today only the stairs hurt. So, sunny.', 1],
      ['You should have it seen to', 'And be surprised by the weather like everybody else? No, thank you.', 2],
    ] },
    { id: 'calendar', say: 'Take a calendar. It is from two years ago, but the pictures are good, and it will be right again. Everything is right again, sooner or later.', replies: [
      ['Take one', 'The waterfall. Good choice. It is Switzerland. Or a shampoo.', 2],
      ['When will it be right again?', 'I looked it up. Four more years. I have kept worse things for longer.', 1],
    ] },
    { id: 'wife', say: 'Forty years married. People ask what the secret is. She talks and I weigh things.', replies: [
      ['What does she say?', 'That I do not listen. I weighed two kilos of sugar and thought about it.', 2],
      ['Is that the whole secret?', 'No. On the bad days I put in a little more than it says on the scale. You can tell your wife that, when you have one.', 2],
    ] },
    { id: 'children', say: 'The children come for one sweet and stay until I have forgotten to charge them. They think that I am old. I am very old. It is excellent for business.', replies: [
      ['How is that business?', 'They grow up. And then they buy rice.', 2],
      ['Were you strict once?', 'For one summer. The shop was so quiet that I could hear the biscuits.', 2],
    ] },
    { id: 'raghu', when: ({ told }) => told('chai_tapri', 2), say: 'So you have seen the page. Two kilos of sugar, to a boy with a kettle. You will not go telling people that I am soft.', replies: [
      ['“You wrote that he paid”', 'He did pay. Eleven years he brings me a glass at four o’clock, and takes no money. You work it out. I have.', 2],
      ['“Your secret is safe”', 'Good. It took me forty years to look like this.', 1],
    ] },
    { id: 'dust', say: 'My nephew says I should have a computer for the stock. I have dust. Where there is no dust, it sells. What does his computer know that dust does not?', replies: [
      ['It can order for you', 'Then it would order for everybody. And who would the salesman have tea with?', 1],
      ['The dust on that tin says 1998', 'That tin is not stock. That tin is a friend.', 2],
    ] },
  ],
  notices: {
    birthday: 'Sixty-four. Or sixty-three, if you go by the certificate. My mother told them whatever would get me into the school.',
    festival: 'Holiday prices today. The same prices, but I say them with more feeling.',
    dirty: 'Soap, third shelf. I say this to you as a shopkeeper. As a human being I say it louder.',
    rain: 'Both knees, since five in the morning. They knew before you did.',
    formal: 'Office people. Stand up straight in it, then it looks as though it was not on discount.',
    sick: 'You are grey. Take the salts, the orange ones. I will write it down, and I will lose the page.',
    dog: 'She may look at the biscuits. Looking is free. It is on the sign.',
    broke: 'Do not look at the price first, son. Look at the thing. Then we will talk about the price.',
  },
  idle: ['If you are staying, hold this string.', 'I am counting. Ninety, ninety-one. See, now I have to like you.', 'Come tomorrow. By tomorrow I will have found the thing you did not ask for.', 'Shut the lid of the rice. No, the other rice.'],
  loves: ['book', 'tea'], likes: ['notebook', 'sweets'],
  thanks: ['You bought this somewhere else. I can smell another shop on it. Give it here, it is wonderful.', 'Forty years I have wrapped presents for other people. You pull here, no? I had forgotten.', 'Very kind. I sell the same one. Now I have two.'],
  perks: [
    { hearts: 3, label: 'Anything that has to go today?', note: 'Two meals for the pantry, once a week', every: 7, says: 'The date is only an opinion. Rice, lentils, two eggs with a future. Take them.', effects: { groceries: 2 } },
    { hearts: 6, label: 'The old price, please', note: 'Six meals for ₹150, once a week', every: 7, says: 'Old price. Do not say it so loud. The old price has many friends.', effects: { groceries: 6, cash: -150 } },
    { hearts: 9, label: 'Do you need somebody for an hour?', note: 'An hour behind the counter, once a week · 60 min · +₹200', every: 7, minutes: 60, says: 'You count, I will sleep standing up. If anybody asks for an umbrella, say Thursday.', effects: { cash: 200, energy: -6, xp: { charm: 20 } } },
  ],
  story: [
    {
      title: 'The missing ledger', hearts: 2, invite: 'Gupta. Come when you can. The big ledger has gone for a walk. I have not told my wife. She has told me.',
      steps: [
        { do: 'meet', at: 'store', hours: [8, 21], goal: 'Ask Mr. Gupta about the ledger', beats: [
          'Green. This thick. Forty years. Yesterday I had it at the tea stall. Then at Raju’s, because the pen ran out. Then my wife wanted vegetables.',
          { ask: 'Everything that this neighbourhood owes me is in that book. If somebody finds it, he can ruin eleven families, or have a very dull evening.', replies: [
            ['“I will walk it backwards”', 'Backwards. Yes. Police work. But politely.', 2],
            ['“Is there a copy?”', 'Yes, here. In my head. It is in no order.', 1],
          ] },
        ] },
        { do: 'search', goal: 'Look for the green ledger', prompt: 'Look for the ledger', places: [
          { at: 'stall', line: 'Under the crate: three pens, a spoon and somebody’s reading glasses. No ledger. The dog from the corner looks guilty, but she always does.' },
          { at: 'repairs', line: 'There is a green rectangle in the dust on Raju’s counter. It was here. It has gone to buy vegetables.' },
          { at: 'stalls', line: 'The woman with the mangoes has been weighing things on it all day. “Very flat,” she says. “Where can I get one?”' },
        ] },
        { do: 'meet', at: 'store', hours: [8, 21], goal: 'Take the ledger home', beats: [
          { '*': 'He opens it in the middle, looks at one page for a while, and shuts it again like a door behind which somebody is asleep.' },
          'You did not look inside?',
          { ask: 'Tell me the truth. I sell vinegar, I can take it.', replies: [
            ['“One page. It said Mrs. Rana, 1996, milk powder”', 'She had twins. She is a head teacher now. She crosses the road when she sees me. I wish she would not.', 2],
            ['“No”', 'Then you are better than me. I read it every night. It is a better soap opera than my wife’s.', 1],
          ] },
        ] },
      ],
    },
    {
      title: 'One onion', hearts: 4, invite: 'That ten-minute application has written to me. It says I am “a pain point”. I have accepted the challenge. Come at once.',
      steps: [
        { do: 'meet', at: 'store', hours: [8, 21], goal: 'Hear about the challenge', beats: [
          'Mishra has ordered an onion on his telephone. Now. At the same time he has ordered an onion from me. May the better onion win.',
          { me: 'This is not going to prove anything.' },
          'It will prove an onion. Run!',
        ] },
        { do: 'errand', at: 'market', prompt: 'Hand over the onion', icon: 'soc-onion', goal: 'Run the onion to Mishra uncle on the market road', beats: [
          { uncle: 'Gupta’s onion. And no motorcycle. I declare the shop the winner. I also declare that I now have two onions, and live alone.' },
        ], with: ['uncle'] },
        { do: 'meet', at: 'store', hours: [8, 21], goal: 'Tell Mr. Gupta', beats: [
          'We won? By how much?',
          { ask: 'Do not tell me if it was close.', replies: [
            ['“He never even came”', 'He never came. You see, this is the thing. He never comes. Somebody else does, and tomorrow it is another somebody.', 2],
            ['“By a minute. He was very nice about it”', 'Nice. Hm. Is he thirsty? It is a hot helmet. Next time send him in.', 2],
          ] },
        ] },
      ],
      gives: { friends: { uncle: 25 }, xp: { fitness: 20 } },
    },
    {
      title: 'Closed on Sunday', hearts: 6, invite: 'My wife wants to see the garden. On a Sunday. TOGETHER. Somebody would have to keep the shop. I am asking for a friend. The friend is me.',
      steps: [
        { do: 'work', at: 'store', hours: [9, 20], on: 'sunday', prompt: 'Keep the shop for an hour', minutes: 60, work: { verb: 'calls', count: 5, memory: true }, goal: 'Mind the store on Sunday, after 9 AM', beats: [
          { '*': 'Rice left, soap right, and a boy who wants “the thing”. The thing turns out to be a balloon. The dust knew.' },
        ] },
        { do: 'meet', at: 'pond', hours: [9, 20], on: 'sunday', goal: 'Take him the takings, at the garden pond', beats: [
          { '*': 'He is on the bank in his shop apron. Beside him there are two paper plates and a very large handbag. She has gone to tell off a duck.' },
          'Twenty-two years it is, since I last sat down on grass. It is damp. Nobody had told me.',
          { ask: 'She asked me what I think about, all day, in there. I said: you. It was a joke. Then I saw that it was true, and I got such a fright.', replies: [
            ['“Did you tell her?”', 'I bought her a corn on the cob. She understood.', 2],
            ['“Come again next Sunday”', 'She has written it down already. In my own ledger. In pen.', 2],
          ] },
        ] },
      ],
      gives: { cash: 400, xp: { smarts: 25 } },
    },
    {
      title: 'What everybody owes', hearts: 8, invite: 'After closing today. Bring matches, or do not. I have not made up my mind.',
      steps: [
        { do: 'meet', at: 'store', hours: [21, 24], goal: 'Mr. Gupta is at his shop, after 9 PM', beats: [
          { '*': 'The shutter is half down. The ledger is on the counter, open at the first page, next to two glasses of tea.' },
          'My nephew has added it up. Six hundred and twelve thousand rupees. He nearly fell off the stool. He says that there are companies who collect it.',
          { ask: 'I read him the names instead. He fell asleep at 1989.', replies: [
            ['“Read them to me”', 'All of them? It will take until midnight. Sit on the rice.', 2],
            ['“Did you ever want it back?”', 'The first year. Then I saw what people buy when they cannot pay. Milk. A bulb. Chalk, for a school. Who collects chalk?', 2],
          ] },
          { '*': 'He reads. Sugar, two kilos, to a boy with a kettle. Milk powder. A wedding, on credit, in the rain. Some of the names he only says, and waits a moment.' },
          'I will not burn it. That would be theatre. I will put it with the calendars. One day it will be right again.',
          'And you are in it. Page nine hundred. “One bulb, the good one.” You paid for that? I wrote that you paid. Then you paid.',
        ] },
      ],
      gives: { fun: 18, mood: 'happy' },
    },
  ],
};
