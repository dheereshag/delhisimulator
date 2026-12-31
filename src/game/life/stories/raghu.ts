import type { Person } from './types.ts';

export const raghu: Person = {
  about: 'Eleven years at one kettle',
  birthday: 17,
  hello: {
    ask: 'New shirt, new bag, looking for a corner to stand in. Lane No. 9? I am Raghu. First cup is for free, the second one is for life.',
    replies: [
      ['I will take the first cup', 'Good. People who say no to tea are going to say no to other things.', 2],
      ['How did you know I am new?', 'You looked both ways before crossing. We only look the way it hurts.', 1],
    ],
  },
  talks: [
    { id: 'sugar', say: 'How many sugars? Think. This is not a small question. I will remember the answer longer than your mother.', replies: [
      ['One', 'One. A careful man. Careful men come back at eleven for the other one.', 1],
      ['Two', 'Two. Honest. The ones who say none have it at the next stall.', 2],
      ['Surprise me', 'I never surprise anybody. That is why there is a queue.', 1],
    ] },
    { id: 'stove', say: 'This stove is older than my marriage. It has gone out fewer times.', replies: [
      ['Does your wife know you say that?', 'She says it. I only borrow.', 2],
      ['Get a new stove', 'New stove. New flame. Then where does the taste come from? Sit down.', 0],
      ['What do you do when it goes out?', 'Same as with her. I say sorry and I wait.', 2],
    ] },
    { id: 'coffee', say: 'They have opened a coffee place by the metro. Two hundred and forty for a cup, and they write your name on it wrong.', replies: [
      ['Their chairs are nice', 'Yes. I sat on one. I came back here and my crate felt insulted.', 1],
      ['You never write my name', 'I know your name. Writing is for people who forget.', 2],
    ] },
    { id: 'news', say: 'Everybody tells me things. I am a tap that only runs one way. What do you want to know?', replies: [
      ['Nothing. I only want tea', 'That is what the last policeman said. He stayed an hour.', 1],
      ['Who is in love on this road?', 'The pharmacist. With the pharmacist opposite. They compare prices to have a reason.', 2],
      ['Who owes you money?', 'Six people. All of them walk past on the other side now. I miss them more than the money.', 1],
    ] },
    { id: 'rain', when: ({ sky }) => sky.rain > 0.12, say: 'Rain is my best salesman. Look at them, running past forty shops to stand under my one sheet of plastic.', replies: [
      ['Make it a bigger sheet', 'Then they would not have to stand close. Half of them only talk because of the drip.', 2],
      ['Your fire will go out', 'Eleven monsoons. It only spits.', 1],
    ] },
    { id: 'village', say: 'My brother keeps the fields. He asks me every winter when I am coming home. I ask him every winter what he would drink.', replies: [
      ['Do you miss it?', 'At four in the morning. Then the first bus comes and I have no time to.', 2],
      ['You could open a stall there', 'Who would come? Everybody there has a kitchen. A stall needs people who are far from one.', 1],
    ] },
    { id: 'hands', say: 'Look at my hands. Eleven years of holding hot glasses. I have no fingerprints left. The bank machine thinks I am a ghost.', replies: [
      ['Perfect for a robbery', 'And what would I say? Everybody in the bank calls me by my name.', 2],
      ['Does it hurt?', 'Not now. You are the first one this month who asked that and not about the ginger.', 2],
    ] },
    { id: 'son', say: 'My boy got forty out of a hundred in mathematics and explained to me why that is a good number. He will go far. Not in mathematics.', replies: [
      ['I could help him with sums', 'Sunday. He will pretend to be asleep. Bring a cricket ball, he wakes up for that.', 2],
      ['Forty is a pass', 'That is word for word what he said. Did he pay you?', 1],
    ] },
    { id: 'silence', when: ({ hour }) => hour >= 19, say: 'This is the hour I like. Everybody has gone home to somebody or they have come here. Same thing, nearly.', replies: [
      ['Which one am I?', 'You? You are standing closer to the kettle every week. Decide for yourself.', 2],
      ['I should go home', 'Finish the cup. Home will not get cold.', 1],
    ] },
  ],
  notices: {
    birthday: 'You have remembered. Do not tell the others, they will want the tea to be free as well.',
    festival: 'Holiday today. So everybody is here, being on holiday from sitting at home.',
    dirty: 'Stand on that side, would you? The milk has an opinion about how you smell.',
    formal: 'White shirt. Careful, careful. This stall has ended better shirts than that.',
    rain: 'Under the plastic. Not there, there is where it leaks. Here.',
    fog: 'Is that you? I heard the shoes. Nobody else drags the left one.',
    cold: 'Hold the glass first. Drinking is the second part.',
    heat: 'Forty-one degrees and you have come for something hot. I raised you well.',
    dog: 'That is the dog from your gate. She has never followed anybody. What did you put in your pockets?',
    tired: 'You are asleep standing up. That is a horse’s talent. Sit.',
  },
  idle: ['Drink. It is no use to anybody cold.', 'You have said enough for one glass. Tomorrow has its own.', 'Watch the kettle for me. No, do not touch it. Watch.', 'Ask me something tomorrow. Today I am out of answers and nearly out of milk.'],
  loves: ['radio', 'sweets'], likes: ['book', 'jasmine'],
  thanks: ['For me? People bring me money, or an empty glass. I do not know where to put my hands.', 'This goes on the shelf, behind the sugar. That is where I keep the things that are mine.', 'Thank you. I will find somebody who needs it more, and tell them it is from me.'],
  perks: [
    { hearts: 3, label: 'A tea on the house', note: 'Free tea every day · +5 energy, +4 fun', every: 1, says: 'Put your money away. It is embarrassing the glasses.', effects: { energy: 5, fun: 4, stats: { chaiDrunk: 1 } } },
    { hearts: 6, label: 'What are people saying?', note: 'News from the whole road, every 3 days · Charm goes up', every: 3, says: 'Sit. The landlord of number 4 has bought a treadmill. He hangs shirts on it. That is only the first item.', effects: { xp: { charm: 35 }, fun: 6 } },
    { hearts: 9, label: 'The crate with my name on it', note: 'Twenty minutes nobody may disturb, every 2 days · +22 energy', every: 2, says: 'Sit there. I will tell them you have gone to another city.', effects: { energy: 22, fun: 5 } },
  ],
  story: [
    {
      title: 'A letter with a stamp on it', hearts: 1, invite: 'Raghu here, on the shop phone of Raju. A letter came. When you pass by, pass by here.',
      steps: [
        { do: 'meet', at: 'stall', hours: [8, 21], goal: 'Look at Raghu’s letter', beats: [
          'This came. Government paper, you can tell, it is thinner than ours. You read it. I have my hands full.',
          { me: 'It is from the Permit House. “The space occupied by the tea vendor is to be re-allotted.”' },
          'Re-allotted. That sounds clean. What does it do?',
          { ask: 'It is a good word, no? You can say it and nobody has to move.', replies: [
            ['It means they want your corner', 'My corner. I have swept it four thousand times. You would think that is long enough to be introduced.', 2],
            ['It is only the first letter', 'So there will be a second. They have more paper than I have milk.', 1],
          ] },
          { me: 'It says you can keep it, if you can prove you have been here ten years without a break.' },
          'Prove it. I should have asked the tea for a receipt. All right. Say nothing to the others. They will only be kind.',
        ] },
      ],
    },
    {
      title: 'Proof', hearts: 4, invite: 'Eleven years I stand here and nobody wrote it down. Come. You have the kind of face people show papers to.',
      steps: [
        { do: 'meet', at: 'stall', hours: [8, 21], goal: 'Talk to Raghu about proof', beats: [
          'They want paper from every year. I have a stove, a stool and a scar. None of them has a date on it.',
          { me: 'Somebody must have sold you your first bag of sugar.' },
          'Gupta. He writes everything down. And Raju takes pictures of everything that stands still. Go and ask. If I go, they will ask why.',
        ] },
        { do: 'search', goal: 'Ask along the market for proof of Raghu’s years', prompt: 'Ask about Raghu', hours: [8, 21], places: [
          { at: 'repairs', line: 'Raju has nine thousand photographs of this road. Raghu is in all of them, and he is always just behind a bus.' },
          { at: 'store', line: 'Mr. Gupta opens a ledger the size of a door. “Sugar, two kilos. On credit. To a boy with a new kettle.” Eleven years ago, in March.' },
        ] },
        { do: 'meet', at: 'stall', hours: [8, 21], goal: 'Bring Raghu the page', beats: [
          { '*': 'He holds the page a long way from his face, and then a short way.' },
          'What does it say? The light is bad here.',
          { ask: 'It is noon and the light is not bad.', replies: [
            ['Read it aloud to him', '“To a boy with a new kettle.” Gupta wrote that? He told me I would not last until the rains.', 2],
            ['“Do you want me to read things for you?”', 'Letters, yes. Numbers I know. Faces I know. The rest I never got round to. You will not make a story of it.', 2],
          ] },
          'He paid himself back, you know. The two kilos. He said I had. I had not.',
        ] },
      ],
      gives: { friends: { general_store: 25 } },
    },
    {
      title: 'Two hundred paper cups', hearts: 6, invite: 'Neha the lawyer says one page is a page and two hundred people is a crowd. She has a plan. It needs cups.',
      steps: [
        { do: 'meet', at: 'stall', hours: [19, 21], with: ['neha'], goal: 'Hear Neha’s plan at the stall, after 7 PM', beats: [
          { neha: 'A signature on paper goes in a file. A signature on a paper cup has to be put somewhere. They will have to buy a cupboard for him.' },
          'She talks like this for free. I have stopped charging her.',
          { neha: 'Everybody who drinks here signs a cup and writes the year they started. Take a stack to the rickshaw rank and one to the temple. I am not allowed to hold a pen this week, my hand has cramp.' },
          { ask: 'What if nobody signs?', replies: [
            ['They will. They owe you for half their mornings', 'Mornings I do not charge for.', 2],
            ['Then we drink a lot of tea', 'Two hundred cups. At last a plan I understand.', 1],
          ] },
        ] },
        { do: 'errand', at: 'autos', prompt: 'Hand round the cups', goal: 'Get cups signed at the rickshaw rank', icon: 'soc-cups', minutes: 12, beats: [{ '*': 'Nineteen drivers. One writes “since before he could make it properly”. Another draws a small kettle and will not explain it.' }] },
        { do: 'errand', at: 'temple', prompt: 'Hand round the cups', goal: 'Get cups signed at the Sikh temple', icon: 'soc-cups', minutes: 12, beats: [{ '*': 'An old man from the kitchen signs four times. “Once for each of my knees,” he says, “and once for each of his.”' }] },
        { do: 'meet', at: 'stall', hours: [8, 21], goal: 'Carry the cups back to Raghu', beats: [
          { '*': 'He puts the cups in rows on the counter, on the crate and along the kerb. He turns every name to face the front.' },
          'I do not have to read them. I can see who pressed hard.',
        ] },
      ],
      gives: { friends: { neha: 25 } },
    },
    {
      title: 'The man with the ink pad', hearts: 8, invite: 'Tomorrow, or any morning before the stall opens. The officer comes through the metro gate at seven. I have ironed something.',
      steps: [
        { do: 'meet', at: 'gate', hours: [5.5, 8], goal: 'Meet Raghu at the station gate, before 8 AM', beats: [
          { '*': 'He is wearing a white shirt with the shop’s folds still in it. He has brought the kettle. He does not seem to know why.' },
          'That is him. With the umbrella. He says there is a fee of two thousand, and that there is no receipt for it because it is “only for tea”.',
          { ask: 'For tea. He said it to me. To me!', replies: [
            ['“Then give him tea”', 'He looked at the glass. He looked at the cups, two hundred of them, in a sack. He drank it. He asked for the ink pad.', 2],
            ['“We will wait for the honest counter”', 'Four hours. The lady there had signed a cup herself. She had to stamp her own evidence.', 2],
            ['“Neha would like his name and rank”', 'He gave both, and then the stamp, very quickly. People should be more afraid of polite women.', 2],
          ] },
          { '*': 'Permit number 118. One tea stall, to stand where it has always stood.' },
          'It has my name on it. Show me which part is my name.',
        ] },
      ],
      gives: { mood: 'happy' },
    },
    {
      title: 'The sign', hearts: 10, invite: 'Come after nine, when I have closed. Bring nobody. Bring your eyes.',
      steps: [
        { do: 'errand', at: 'works', prompt: 'Ask for the rest of a tin · ₹60', price: 60, icon: 'soc-paint', hours: [8, 20], goal: 'Get a little red paint from the building site', beats: [{ '*': '“For a sign?” says the foreman. “Take the good brush. Bring it back clean, or bring it back never.”' }] },
        { do: 'meet', at: 'stall', hours: [21, 24], goal: 'Raghu is waiting at the stall, after 9 PM', beats: [
          'Do not help. Whatever happens, do not help. My son has been teaching me. He is very strict. He gets it from the school.',
          { '*': 'He paints for a long time. The R takes four breaths. The G goes the wrong way, and is told so, and comes back.' },
          { '*': 'RAGHU, it says, in red, over the kettle. A little downhill.' },
          { ask: 'Well?', replies: [
            ['“It says Raghu”', 'I know what it says.', 2],
            ['“Who is it for? Everybody knows you”', 'It is not for them. Eleven years I have stood under somebody else’s soap advertisement.', 2],
          ] },
          'Turn the crate over. No, look underneath. I did that one first, so I could practise on something small.',
          { '*': 'Under the crate, in the same red, there is another name. It is yours. All the letters are the right way round.' },
        ] },
      ],
      gives: { fun: 25, mood: 'happy' },
    },
  ],
};
