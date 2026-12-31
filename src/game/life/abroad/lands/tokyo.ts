import type { Content } from '../content.ts';
import { JAPANESE } from './words.ts';

export const tokyo: Content = {
  words: JAPANESE,
  manners: [
    {
      id: 'walkeat', title: 'Eating while walking',
      wrong: [
        { '*': 'I walk off with the riceball in my mouth. Eleven people look at the pavement at the same time, very kindly.' },
        'It is not forbidden. It is only that nobody does it. You stand beside the shop, you finish, you carry your paper home.',
        { me: 'There is no bin?' },
        'There is never a bin. This is how you find out who you are.',
      ],
      ask: 'A warm riceball, and a street full of people', options: ['Stand by the wall and eat it there', 'Eat it on the way, but look sorry', 'Finish it inside the shop, in one bite'],
      praise: 'I stand by the wall with three office workers. We chew. It is the most company I have had all day.', again: 'The pavement is being looked at again. I know that pavement by now.',
    },
    {
      id: 'chopsticks', title: 'Where the chopsticks go',
      wrong: [
        { '*': 'I stick both chopsticks upright into the rice, so as to have my hands free. The man next to me stops breathing.' },
        'We do that at funerals. For the one who has died.',
        { me: 'I am so sorry. Nobody has died.' },
        'Good. Then across the bowl, please, and he can go on living.',
      ],
      ask: 'You need both hands for a moment. The chopsticks go', options: ['Flat, across the bowl', 'Upright, in the rice', 'Behind the ear'],
      praise: 'Flat across the bowl. The cook sees it and gives me an egg I have not paid for.', again: 'The man next to me has stopped breathing. I take them out again.',
    },
    {
      id: 'quiet', title: 'Phones on the train',
      wrong: [
        { '*': 'Mum rings. I answer the way I answer on the Blue Line. Forty people discover their shoes.' },
        { me: 'Mum. I will ring back. No, nobody is ill. They are only quiet.' },
        { '*': 'A small sign shows a telephone, asleep. It looks happier than mine.' },
      ],
      ask: 'The phone rings on the train, and it is Mum', options: ['Reject it, and write “on the train”', 'Answer, and whisper', 'Hold it up, so that everybody can say hello'],
      praise: '“On the train,” I write. “Good,” she writes. “Do not talk to anybody.” It is the first time that she and a country agree.', again: 'Whispering is louder. I had no idea.',
    },
  ],
  counters: [
    { id: 'noodles', title: 'Sakamoto’s, eight stools', prompt: 'Press a button for noodles', at: [908, 172], from: [868, 150], who: 'Sakamoto', hours: [11, 26], manner: 'chopsticks', dishes: [
      { id: 'soy', name: 'Noodles in soy broth', price: 850, icon: 'ab-ramen', minutes: 20, rich: 1.5, protein: 1, meal: true, fun: 9, hp: 12, line: 'It is allowed to slurp. It is expected. All my life I have been training for this.' },
      { id: 'miso', name: 'The one with butter and corn', price: 980, icon: 'ab-ramen', minutes: 25, rich: 2.5, protein: 1, meal: true, fun: 12, hp: 14, line: 'Butter, in soup. Somewhere a cardiologist has sat up in bed.' },
      { id: 'dumplings', name: 'Five fried dumplings', price: 420, icon: 'ab-dumplings', minutes: 10, rich: 1, protein: 1, fun: 7, hp: 5, line: 'Momos, with a better tailor. I will never say this aloud in Delhi.' },
    ] },
    { id: 'store', title: 'Day and night and day', prompt: 'Go into the bright shop', at: [776, 168], from: [798, 144], who: 'The night clerk', hours: [0, 24], manner: 'walkeat', cheap: 20, dishes: [
      { id: 'riceball', name: 'Riceball in paper', price: 160, icon: 'ab-riceball', minutes: 4, rich: 0, protein: 1, fun: 4, hp: 5, line: 'The wrapper has three numbered steps. I did them in the wrong order, and now I am wearing the seaweed.' },
      { id: 'egg', name: 'Egg sandwich', price: 280, icon: 'food-toast', minutes: 5, rich: 1, protein: 1, meal: true, fun: 6, hp: 8, line: 'Three hundred yen, no crust, and better than my last relationship.' },
      { id: 'cutlet', name: 'Cutlet and rice in a box', price: 540, icon: 'ab-bento', minutes: 12, rich: 1.5, protein: 2, meal: true, fun: 7, hp: 12, line: 'Every pickle has its own little room. I have lived in flats with worse planning.' },
      { id: 'coffee', name: 'Hot coffee, in a tin', price: 130, icon: 'ab-tin', minutes: 3, rich: 0.2, protein: 0, fun: 3, hp: 1, line: 'I held it in both hands for a while before I opened it. That may be what it is for.' },
    ] },
    { id: 'curry', title: 'Curry Palace, twelve seats', prompt: 'Curry Palace: smell of home', at: [963, 170], from: [963, 148], who: 'Balu uncle', hours: [11, 23], dishes: [
      { id: 'lentils', name: 'Lentils and rice', price: 900, icon: 'food-stew', minutes: 20, rich: 1, protein: 1, meal: true, fun: 8, hp: 13, line: 'Less chilli than at home, and then a small dish of chilli, pushed across the counter without a word.' },
      { id: 'katsu', name: 'Butter curry, local style', price: 1100, icon: 'ab-curry', minutes: 25, rich: 3, protein: 2, meal: true, fun: 12, hp: 14, line: 'It is sweet. It is wrong. I had a second one, to be sure.' },
    ] },
  ],
  deeds: [
    { id: 'cross', title: 'Cross with two thousand people', prompt: 'Cross, and take the photograph in the middle', at: [476, 190], radius: 34, minutes: 12, act: 'cross', effects: { fun: 22, xp: { fitness: 6, charm: 4 } }, lines: ['Nobody bumped into me. I have a photograph, and forty strangers in it who all look as if they know where they are going.', 'I came out on the wrong side. Everybody was very nice about it. I crossed again, for the pleasure.'], sorry: 'I was carried to a department store. I had not planned to buy towels.' },
    { id: 'crane', title: 'Win something from the claw', prompt: 'Try the claw, ¥300', at: [654, 170], price: 300, minutes: 15, act: 'crane', effects: { fun: 20, xp: { smarts: 6 } }, lines: ['It is a seal, asleep on a slice of bread. It cost me three hundred yen and an old part of my pride.', 'Nudge, do not grab. This would have helped me in several other areas of life.'], sorry: 'The claw is a philosopher. It touches everything, and holds on to nothing.' },
    { id: 'shrine', title: 'Wash hands, bow, clap, be quiet', prompt: 'Stand before the little shrine', at: [1181, 172], minutes: 10, cue: 'bell', effects: { fun: 9, mood: 'happy' }, lines: ['Two bows, two claps, one bow. In between, one thing to ask for. I asked that Mum’s knee gets better, and felt that it was filed correctly.', 'The bell rope is worn smooth at the height of a hand. That is a lot of people, all hoping.', 'I came to look at it. After a minute, I noticed that I was the one being quiet.'] },
    { id: 'tea', title: 'Watch the crossing from above', prompt: 'Coffee on the second floor, ¥620', at: [216, 170], price: 620, minutes: 35, cue: 'pour', hours: [8, 23], effects: { fun: 11, energy: 8 }, lines: ['From up here it is not a crowd. It is a cloth, being folded and unfolded.', 'One lady goes against everybody, with a small dog. They let her. In the middle of two thousand people there is a path exactly as wide as a small dog.'] },
    { id: 'vending', title: 'Buy a hot drink from a wall', prompt: 'Vending machine: something hot, ¥140', at: [1000, 178], price: 140, minutes: 4, cue: 'clank', effects: { fun: 5, energy: 4 }, lines: ['Corn soup. In a tin. From a wall. I pressed that button by mistake, and I would do it again.', 'It played a small tune, and thanked me. At home the machine keeps the coin and nobody plays anything.', 'There is one on every corner, full of coins, all night, and nobody has ever hit one with a brick. I stood there and thought about that.'] },
    { id: 'train', title: 'Ride the loop line once round', prompt: 'Go once round the city by train, ¥200', at: [40, 170], price: 200, minutes: 62, hours: [5, 24], cue: 'metro', manner: 'quiet', effects: { fun: 12, energy: 6 }, lines: ['Sixty-one minutes, thirty stations, and I am back where I began, but sitting down. My week at the office is similar, without the view.', 'Each station has its own little melody, so that sleeping people know when to wake. A whole city that sings to those who are late.'] },
    { id: 'umbrella', title: 'Borrow an umbrella and bring it back', prompt: 'Take one of the umbrellas', at: [688, 176], sky: 'wet', minutes: 8, effects: { fun: 8, xp: { charm: 5 } }, lines: ['The sign says: “Take one. Bring one.” There is no guard. I looked for the guard for five minutes. It turned out to be me.', 'I brought it back dry. An old man nodded at me as if I had returned a library.'] },
    { id: 'snowman', title: 'Build a snowman with strangers', prompt: 'Help with the snowman', at: [1172, 240], seasons: ['winter'], minutes: 20, effects: { fun: 14, energy: -4 }, lines: ['Two balls here, not three. I said that it has no waist. A boy of six looked at me, and then at my waist.'] },
    { id: 'blossom', title: 'Sit under the blossom', prompt: 'Sit under the tree for a while', at: [1200, 262], seasons: ['spring'], minutes: 40, effects: { fun: 16, mood: 'happy' }, lines: ['A petal landed in somebody’s cup. The whole blanket said “ah”. They have ten days of this a year, and go to bed on time anyway.'] },
  ],
  people: [
    {
      id: 'haruka', name: 'Mori Haruka', look: 'haruka', at: [1052, 206], act: 'still', hours: [7, 21],
      chapters: [
        { title: 'The woman with the furry microphone', say: [
          'Please. Eleven seconds.',
          { '*': 'She holds something that looks like a cat on a stick towards the railway. A train goes over. She smiles at it.' },
          'Thank you. You breathe very quietly for a tourist. I am Mori Haruka. I collect sounds that are going to stop.',
          { me: 'Trains are going to stop?' },
          'This one. The old green one has a motor that sings, and next spring there will be new ones that do not. My father drove it. He says it is only a motor. He says it in a certain way.',
          { ask: 'What sound does your home make? The first one you think of. Do not be polite.', replies: [
            ['“Mum’s pressure cooker”', 'How many whistles? … Three for lentils? You see, nobody would ever have told me that. Please do not let it stop.'],
            ['“A bull, on Mondays”', 'On Mondays only? I have been doing this for nine years, and I have never had to write “bull, on Mondays”.'],
          ] },
        ] },
        { title: 'The station’s melody', after: 'quiet:melody', hint: 'Stand very still by the station when it is quiet, for as long as one song. Then come and tell me what you heard under it.', say: [
          { me: 'I stood at the station. There was the melody, and under it somebody was sweeping.' },
          'Yes! You heard the broom. Nobody hears the broom. He is Mr. Abe, he sweeps in time with it. He does not know that he does.',
          'I have a day job. I count passengers. In the evening I sit with my father, and we listen to the ones I have saved. He names the stations with his eyes shut.',
          { me: 'And when he gets one wrong?' },
          'He has started to. That is why I hurry.',
        ], effects: { fun: 10, xp: { charm: 8 } } },
        { title: 'Three whistles', after: 'quiet:bamboo', hint: 'In Kyoto the bamboo knocks when the wind comes over the hill. Go, and stand still. I cannot leave my father this week.', say: [
          { me: 'I went to the bamboo for you. It knocks. It creaks like a ship. I recorded it on my phone, and a lady sneezed at the end.' },
          { '*': 'She listens with both hands over the earphones. At the sneeze she laughs out loud, and then she wipes her eyes with her sleeve.' },
          'I will keep the sneeze. It is the best part. My father will ask me who she was, and we will invent her.',
          'Now I need one more, and only you can bring it. Three whistles. When your mother cooks next, telephone me, and put the telephone next to the stove, and say nothing.',
          { me: 'She will want to say something.' },
          'I am counting on it.',
        ], effects: { fun: 16, xp: { charm: 12 } }, board: 'sound' },
      ],
      small: ['Ssh. There. That was a crow landing on a tin roof. Wonderful, no?', 'My father asks after the man who breathes quietly.', 'I have your lentils in a folder of their own.'],
      letters: [
        [2, 'The recording has arrived. Three whistles, and then your mother says “Is it on? Is she listening? Tell her she should eat.” My father has played it eleven times. He has eaten. Haruka'],
        [9, 'Today was the last day of the green train. We stood on the platform, forty people with microphones, and nobody spoke. My father bowed to a motor. Then he said: “Now play me the lentils.” Haruka'],
        [20, 'There is a sound museum in a school that has closed, two rooms. Yours is number 114: Delhi, kitchen, evening, with mother. People stand there longer than at the waterfalls. Come and hear yourself being called to dinner. Haruka'],
      ],
    },
    {
      id: 'sakamoto', name: 'Sakamoto', look: 'sakamoto', at: [892, 190], act: 'stand', hours: [15, 17],
      chapters: [
        { title: 'Five minutes before the evening', say: [
          'We open at five. I stand here at four fifty and am afraid.',
          { me: 'Of what?' },
          'That nobody comes. That everybody comes. Thirty-one years. It is the same fear, it has only got to know me better.',
          'You were a banker? A student? You eat like a man who reads the bill first.',
          { me: 'I am from Delhi. I count in momos.' },
          'What is a momo worth?',
          { me: 'Ten rupees each. It is a very stable currency.' },
        ] },
        { title: 'The broth of a stranger', after: 'food:soy', hint: 'You have not had the plain one yet. Order the plain one. The plain one is where a cook has nowhere to hide.', say: [
          { me: 'I had the plain one.' },
          'And?',
          { ask: 'Do not say “good”. My wife says “good”. She says it about the weather.', replies: [
            ['“It tastes as if somebody had waited for me”', 'Eighteen hours. Somebody did. … Sit down. You are the first person to order the waiting.'],
            ['“There is something burnt in it. I liked that”', 'The onions! I burnt them by mistake in 1994, and I have burnt them by mistake every day since. You are the second to notice. The first one I married.'],
          ] },
          'I will tell you how it is done. Not the amounts. The amounts are different every day, like people. Slow, and never boiling. When it wants to boil, you talk to it.',
          { me: 'What do you say?' },
          'I tell it who is coming.',
        ], effects: { xp: { cooking: 45 }, fun: 8 } },
        { title: 'The ninth stool', say: [
          'There are eight stools. People ask why I do not put a ninth. There is room.',
          { '*': 'He points with his chin. In the corner hangs a small apron, for somebody about twelve years old.' },
          'My daughter stood there and washed bowls. Now she builds bridges, in Chile. Real ones. She rings on Sundays, and I hold the telephone over the pot, and she says what is missing.',
          { me: 'And is something missing?' },
          'Every Sunday. It is never the soup.',
        ], effects: { fun: 10, xp: { cooking: 15 } } },
      ],
      small: ['Four fifty. Still afraid. Good. The day I am not, I will sell the pot.', 'You have cooked it at home? And talked to it? What did your neighbours say?'],
      letters: [[5, 'My daughter wrote your address for me. Do you burn the onions? You must burn them and be sorry. Both. Sakamoto']],
    },
    {
      id: 'devika', name: 'Devika Rao', look: 'devika', at: [152, 188], act: 'stand', hours: [18, 23],
      chapters: [
        { title: 'Somebody else’s accent', say: [
          'You said “excuse me” with your whole head. That is a Delhi excuse me. I am from Pune, and I have not heard one for eight months. Say it again.',
          { me: 'Excuse me.' },
          'Terrible. Lovely. Devika. I write software that decides how lifts think. When you wait less than twenty seconds up there, that was me.',
          { ask: 'What do you do? And do not say “engineer”, everybody at my mother’s table says engineer.', replies: [
            ['“I fix tickets until they stop coming back”', 'So, lifts. You would like lifts. A ticket that goes up and down.'],
            ['“Mostly I sit near a computer and look worried”', 'You are overqualified. I have a team of nine who only do the first half.'],
          ] },
        ] },
        { title: 'What it costs', say: [
          'Everybody asks what I earn. Nobody asks what it costs.',
          { me: 'What does it cost?' },
          'My niece calls me “the telephone”. She kissed the screen on her birthday. I came home from work, and I had a kiss on me from four time zones away, and I had to go and buy detergent.',
          'But then I stand here at nine in the evening, alone, with my bag open, and I am not afraid. I had not known how much work that was until I could put it down.',
          { me: 'You would do it again?' },
          'Ask me at nine in the evening, yes. Ask me on her birthday.',
        ], effects: { fun: 6, xp: { charm: 8 } } },
        { title: 'A page from her notebook', say: [
          'I have written you something. It is not a job. It is what I would have wanted somebody to give me: five things to learn, in the right order, and which three to ignore.',
          { '*': 'Two pages, squared paper, small letters. At the bottom: “Number six: ring your mother before you are homesick, not after.”' },
          { me: 'Why me?' },
          'Because you asked what it costs. Send me an email when you have done number three. I am always looking for somebody who looks worried in the right way.',
        ], effects: { xp: { smarts: 60 }, fun: 8 }, board: 'notes' },
      ],
      small: ['The lift in that tower is late. I can feel it from here.', 'My niece can say “elevator” now. She says it to everybody. She thinks it is my name.'],
      letters: [[6, 'Have you done number three? I can tell from here that you are on number two and calling it “nearly”. Devika'], [18, 'We are hiring in spring, from home, two evenings a week, for someone who is good at worrying. I have put your name on a list. The list has one name. Devika']],
    },
    {
      id: 'okada', name: 'Okada', look: 'okada', at: [630, 186], act: 'stand', hours: [12, 24],
      chapters: [
        { title: 'He mends the claws', say: [
          'Do not grab. Everybody grabs. Look at the label, the little loop. Then think about a door that will not open.',
          { me: 'You work here?' },
          'I mend them. Forty machines. When one gives too much, the boss calls. When it gives nothing, children cry, and I hear it upstairs. I set them in between. It is a very narrow place, in between.',
        ] },
        { title: 'Machine eleven', after: 'crane', hint: 'First lose some money. It is hard to explain to somebody who has not lost any.', say: [
          'So. You have met her. Eleven is my favourite. She is from 1989, she has her own ideas.',
          'A boy came every day after school, for a year. Never won. One evening I had the glass open, and I could have just given him one. He said no. He said: “Then it would only be a toy.”',
          { me: 'What became of him?' },
          { '*': 'Okada wipes his hands very thoroughly on a cloth that is dirtier than they are.' },
          'He mends them.',
        ], effects: { fun: 9, xp: { smarts: 10 } } },
      ],
      small: ['Eleven is in a good mood today. I would try a little left of where you think.', 'The seal on bread? It is a bestseller. Nobody knows why. I think everybody is tired.'],
    },
    {
      id: 'balu', name: 'Balu uncle', look: 'balu', at: [984, 194], act: 'stand', hours: [9, 24], uncle: true,
      chapters: [
        { title: 'His theory: you ran away from a wedding', say: [
          'Delhi? Sit! Eat! Which wedding?',
          { me: 'What wedding?' },
          'That you are running away from. Thirty-four years I have this place. Every boy who reads the menu twice has a wedding behind him. I came for the same reason. Lovely girl. Very loud uncles.',
          { me: 'I am on holiday.' },
          'That is what I told immigration.',
        ] },
        { title: 'The girl with the loud uncles', say: [
          'I will tell you, because you left nothing on your plate. She came after me. Two years later, with one suitcase and a pressure cooker. She stood exactly there, in the rain, and said: “You forgot to ask me.”',
          { me: 'And?' },
          'And she is in the kitchen, and if you say one word about the salt, you will hear where the loudness in that family comes from.',
        ], effects: { fun: 10 } },
      ],
      small: ['Any news from the wedding? No? Then eat.', 'My wife says you are too thin to be a runaway. She has sent out another bread.'],
    },
  ],
  wares: [
    { id: 'cat', name: 'China cat that waves', price: 900, kg: 0.4, for: 'mom', note: 'It waves at whoever comes in. At home that is mostly Papa, looking for his glasses.', board: true },
    { id: 'pens', name: 'Set of twelve gel pens', price: 1100, kg: 0.2, for: 'guddi', note: 'So thin that she can write her rumours between the lines.' },
    { id: 'knife', name: 'Small kitchen knife', price: 2400, kg: 0.3, for: 'chai_tapri', note: 'For ginger. It cuts so well that you hear nothing. In the case, not in the cabin.' },
    { id: 'socks', name: 'Socks with separate toes', price: 600, kg: 0.1, for: 'rohit', note: 'He will say something about them for a year. That is what they are for.' },
    { id: 'snacks', name: 'Box of odd-flavoured wafers', price: 750, kg: 0.5, for: 'boss', note: 'One is green tea. One is, I think, a potato pretending to be a prawn.' },
    { id: 'tape', name: 'Roll of paper tape with cranes', price: 350, kg: 0.1, for: 'kavya', note: 'Too pretty to use. She will use it at once.' },
  ],
  shop: { at: [304, 170], prompt: 'Look at presents', who: 'The lady who wraps everything' },
  card: { at: [316, 180], price: 150, words: 'The crossing at night, wet. I am the third umbrella from the left.', reply: 'We have found the third umbrella from the left. Papa says it is a lady. I say I know my son’s shoulders. It is on the fridge. Everybody who wants milk must look at Tokyo first.' },
  quiet: [
    { id: 'melody', title: 'What is under the melody', text: 'The station plays eight notes. Under them, exactly in time, somebody is sweeping.', at: [112, 196], radius: 40, seconds: 8, needs: 'haruka', effects: { fun: 8, mood: 'happy' }, cue: 'metro-chime' },
    { id: 'empty', title: 'Nobody at all', text: 'Ten past four in the morning. The biggest crossing in the world, all its lights changing, and nobody. It was green for me alone.', at: [476, 236], radius: 60, seconds: 6, hours: [2.5, 4.8], effects: { fun: 18, xp: { charm: 6 }, mood: 'happy' }, cue: 'quest' },
  ],
  bed: { name: 'A box with a curtain', price: 2400, at: [1032, 172], prompt: 'Sleep in a box, ¥2,400', line: 'Two metres long, one metre high, a light, a shelf and a curtain. It is my room in Delhi with everything I do not need taken out.', early: 'Half the boxes are breathing. The other half are at work already.' },
  groups: [
    { id: 'wait', roof: true, hours: [[7, 23.5]], cast: [['suitGrey', 118, 164, 'sit'], ['schoolGirl', 134, 188, 'talk'], ['schoolBoy', 146, 190, 'talk']], calls: ['Four minutes late!', 'He bowed for four minutes late.', 'Did you do the maths?'] },
    { id: 'window', roof: true, hours: [[10, 22]], cast: [['coatRed', 262, 170, 'browse'], ['gran', 282, 176, 'browse']], calls: ['For my sister. Or for me.', 'It waves. I need it.'] },
    { id: 'players', roof: true, hours: [[12, 24]], cast: [['punk', 672, 170, 'back'], ['schoolBoy', 640, 172, 'strum']], calls: ['Left. Left! My left!', 'One more. Last one. Again.'] },
    { id: 'line', roof: true, hours: [[11.5, 14], [17, 24]], cast: [['suitDark', 846, 180, 'queue'], ['coatBeige', 860, 184, 'queue'], ['suitGrey', 830, 186, 'queue']], calls: ['It is worth it.', 'Is it moving? It moved.', 'Smell that.'] },
    { id: 'pray', roof: true, hours: [[6, 19]], cast: [['elder', 1200, 170, 'applaud']], calls: ['For the exam. Not mine.'] },
  ],
  lanes: [[164, 188], [168, 186], [204, 226], [240, 284]], busy: 34,
};
