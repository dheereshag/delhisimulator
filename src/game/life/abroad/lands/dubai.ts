import type { Content } from '../content.ts';
import { ARABIC } from './words.ts';

export const dubai: Content = {
  words: ARABIC,
  manners: [
    {
      id: 'coffee', title: 'How to stop the coffee',
      wrong: [
        { '*': 'He fills my tiny cup. I drink. He fills it. I drink. I do not want to be rude. After the ninth I can hear colours.' },
        'My friend, you must shake it! A little, like this, left and right. An empty cup that stands still is asking.',
        { me: 'Nobody told me!' },
        'We thought you were very thirsty. We had begun to admire you.',
      ],
      ask: 'You have had enough coffee', options: ['Shake the little cup from side to side', 'Hold a hand over it', 'Drink faster, so that the pot is empty'],
      praise: 'A small shake, left and right. The pot goes past me. The old man with the pot looks a little sad, and very proud.', again: 'That was the wrong sign. That was, apparently, the sign for “more”.',
    },
    {
      id: 'offer', title: 'The first price',
      wrong: [
        { '*': 'He says eighty. I say “All right”, and hold out the money. He looks at it as if I had hung up in the middle of a call.' },
        'No, no. I say eighty, you hold your heart. You say thirty, I hold mine. Then we have tea. What do you want to do with the whole afternoon otherwise?',
        { me: 'Thirty?' },
        'Thirty! My children! ... You see? Now it is a conversation.',
      ],
      ask: 'A brass camel. “For you, eighty”', options: ['Hold your heart, and say thirty', 'Pay eighty', 'Say that you have seen it cheaper on the phone'],
      praise: 'Thirty. He staggers. Fifty. I stagger. We meet at thirty-five, both of us ruined, and he pours the tea.', again: 'He has taken the camel off the counter, and is comforting it.',
    },
    {
      id: 'right', title: 'The right hand',
      wrong: [
        { '*': 'I take the dates with my left hand, because the right one is holding my phone. The merchant goes on smiling, but a little further back in his face.' },
        'The right one, for giving and taking. The left one can look after the telephone.',
        { me: 'My mother says exactly the same. I left her at home for four days, and look at me.' },
        'Then the rule is all right, and only the telephone is new.',
      ],
      ask: 'He holds out a date. Your phone is in your right hand', options: ['Put the phone away, take it with the right', 'Take it with the left, but smile', 'Open your mouth'],
      praise: 'Right hand, small nod. He puts a second one into it, and shuts my fingers over it, as my grandmother used to with coins.', again: 'The smile has moved back into the next room.',
    },
  ],
  counters: [
    { id: 'spice', title: 'Everything that smells', prompt: 'Taste something at the spice stall', at: [174, 170], from: [170, 146], who: 'Yusuf', hours: [9, 22], manner: 'right', dishes: [
      { id: 'dates', name: 'Dates, with an almond in them', price: 12, icon: 'ab-dates', minutes: 5, rich: 1, protein: 0, fun: 7, hp: 4, line: 'Somebody took out the stone and put in an almond. For strangers. That is all I need to know about a people.' },
      { id: 'saffrontea', name: 'Saffron tea', price: 5, icon: 'tea', minutes: 8, rich: 0.3, protein: 0, fun: 6, hp: 2, line: 'Three threads of saffron. He counted them aloud, like a bank.' },
    ] },
    { id: 'cafeteria', title: 'Cafeteria, open always', prompt: 'Tea for one coin, and more', at: [780, 170], from: [780, 146], who: 'Kunju uncle', hours: [5, 27], dishes: [
      { id: 'karak', name: 'Strong tea with cardamom', price: 1, icon: 'tea', minutes: 5, rich: 0.6, protein: 0, fun: 6, hp: 2, line: 'One dirham. In the shadow of the tallest house in the world, tea costs one coin, and it is the best thing here.' },
      { id: 'wrap', name: 'Egg and cheese in a flatbread', price: 6, icon: 'food-flatbread', minutes: 8, rich: 1.5, protein: 1, meal: true, fun: 7, hp: 9, line: 'He puts crisps in it. IN it. I have lived for all these years next to that idea, and never had it.' },
      { id: 'fish', name: 'Fish curry and rice', price: 14, icon: 'ab-curry', minutes: 20, rich: 1.5, protein: 2, meal: true, fun: 10, hp: 15, line: 'Sour, red, and as it is made on another coast. All the men at the long table eat it with their eyes shut.' },
    ] },
    { id: 'camp', title: 'Bread from the sand', prompt: 'Sit down by the fire and eat', at: [930, 236], from: [908, 206], who: 'Salem', hours: [17, 25], manner: 'coffee', dishes: [
      { id: 'sandbread', name: 'Bread baked in the embers', price: 10, icon: 'food-flatbread', minutes: 20, rich: 0.5, protein: 0, meal: true, fun: 11, hp: 9, line: 'He digs it out of the sand, beats it, and it is bread. I have an oven with nine settings that cannot do this.' },
      { id: 'grill', name: 'A plate from the fire', price: 45, icon: 'ab-satay', minutes: 40, rich: 2.5, protein: 3, meal: true, fun: 15, hp: 16, line: 'We ate with our hands, out of one dish, eight people, and my corner was always full. I never saw who did it.' },
    ] },
    { id: 'juice', title: 'Juice with too many names', prompt: 'A juice as tall as a boat', at: [396, 206], from: [396, 186], who: 'Rafiq', hours: [8, 26], dishes: [
      { id: 'avocado', name: 'Avocado, honey, nuts, more nuts', price: 15, icon: 'food-shake', minutes: 8, rich: 2, protein: 1, fun: 9, hp: 6, line: 'It is called “Titanic”. The next size up is called “Titanic Again”. I stood there, and it stood in me.' },
      { id: 'mint', name: 'Lemon and mint, mostly ice', price: 8, icon: 'food-shake', minutes: 5, rich: 0.3, protein: 0, fun: 7, hp: 3, line: 'It is green, and so cold that I saw my own forehead from the inside.' },
    ] },
  ],
  deeds: [
    { id: 'dhow', title: 'Load a wooden boat for Zanzibar', prompt: 'Help to load the boat', at: [456, 226], hours: [6, 18.5], minutes: 35, act: 'dhow', effects: { cash: 400, fun: 18, energy: -10, xp: { fitness: 12, smarts: 6 } }, lines: ['Fridges low, tyres left, biscuits on top. She floats as straight as a table. The captain touched his forehead.', 'Tomorrow all of this will be in another country. I have personally sent somebody a fan.'], sorry: 'She leans. The captain walked round her once and moved exactly one sack. Now she does not lean.' },
    { id: 'falcon', title: 'Swing the lure for a falcon', prompt: 'Let Salem put the glove on you', at: [868, 226], hours: [6, 18], minutes: 25, act: 'falcon', effects: { fun: 24, xp: { charm: 6, fitness: 6 } }, lines: ['She came out of the sun, and I heard the air tear. Then she sat on my fist and weighed nothing, and looked at me with enormous disappointment.', 'She is called Moza, she has a passport, and it has more stamps in it than mine.'], sorry: 'Moza looked at my lure, then at me, and sat down on the car.' },
    { id: 'abra', title: 'Cross the creek for one coin', prompt: 'Cross the creek and back, AED 2', at: [560, 202], price: 2, minutes: 20, hours: [5, 25], cue: 'splash', effects: { fun: 10, energy: 4 }, lines: ['Twenty people on a bench, knee to knee, across black water, for one dirham. It is the cheapest great journey in the world.', 'The boatman is from Chittagong, the engine from Japan, the tea from Kerala. The seagull, I think, is local.'] },
    { id: 'gold', title: 'Only look at the gold', prompt: 'Look at the gold', at: [262, 170], hours: [9.5, 22], minutes: 12, effects: { fun: 8 }, lines: ['A whole vest, made of gold. I asked what it weighs. “Three kilos.” I asked how you sit in it. “One stands.”', 'My reflection stood among all that and looked like something that had been left behind by the cleaner.'] },
    { id: 'dune', title: 'Climb the dune and run down', prompt: 'Climb the big dune', at: [980, 270], minutes: 25, effects: { fun: 14, energy: -8, xp: { fitness: 12 } }, lines: ['Two steps up, one step back, like my career. Then down, with arms like a windmill, and nobody can be serious while doing that.', 'The sand hums when you slide. I am not making this up. It is a very deep, contented hum.'] },
    { id: 'camel', title: 'Have your photograph taken with a camel', prompt: 'Stand next to the camel', at: [1002, 236], hours: [7, 20], minutes: 8, cue: 'groan', effects: { fun: 8 }, lines: ['Her name is Diana. She put her chin on my head, and breathed out. I still smell of it, and I think of her.', 'In the picture, one of us looks bored and noble. It is not me.'] },
    { id: 'tower', title: 'See the sun set twice', prompt: 'Go up the tall tower, AED 149', at: [640, 206], price: 149, hours: [15, 19.5], minutes: 80, effects: { fun: 20 }, lines: ['The sun went down. We took the lift, sixty floors in fifty seconds, and there it was again, a little embarrassed. It set for a second time. I clapped.'] },
    { id: 'cricket', title: 'Play cricket in the car park', prompt: 'Join the cricket', at: [330, 262], hours: [16, 22], minutes: 40, effects: { fun: 16, energy: -8, xp: { fitness: 10, charm: 5 } }, lines: ['Eleven men, seven countries, one bat, a bin for a wicket. The rules are agreed upon by shouting. I have never felt so far away, and so little abroad.'] },
    { id: 'parcel', title: 'Help pack a parcel for home', prompt: 'Hold the tape for the porters', at: [534, 238], hours: [15, 18.5], minutes: 25, effects: { fun: 11, xp: { charm: 8, smarts: 3 } }, say: ['Brother, one finger, here. Hard. No, on the KNOT.', { me: 'What is in it?' }, 'Soap. Milk powder. A lamp like a duck. And a shirt for my father, he will say it is too good to wear.'], lines: ['Thirty kilos exactly. He stood on the scales with it, and without it, and with it, and then he took out one soap.', 'He wrote the address in three alphabets. In every one of them the village is only one word long.'] },
    { id: 'walkdown', title: 'Walk on the beach of sand that was brought here', prompt: 'Take off your shoes and walk', at: [848, 272], hours: [5, 9], minutes: 25, effects: { fun: 12, energy: 5, mood: 'happy' }, lines: ['Before the heat gets up, the sand is as cool as a plate. Mine are the only footprints, apart from those of somebody with four legs and no worries.', 'A man was raking the desert smooth. For the hotel, he said. The desert waited until he had gone, and then went on.'] },
  ],
  people: [
    {
      id: 'shanthi', name: 'Shanthi', look: 'shanthi', at: [604, 222], act: 'sit', hours: [16, 22],
      chapters: [
        { title: 'Night shift, and a bench', say: [
          'Is this seat free? I have forty minutes. Then I have to be cheerful again for twelve hours.',
          { me: 'What do you do?' },
          'Nurse. Heart ward. Nine years. I came for two. I had a list: a roof for my mother, my brother’s college, my own wedding. The roof is lovely. My brother is an engineer. He sends me videos about investing.',
          { me: 'And the third one?' },
          'The list was in the wrong order.',
        ] },
        { title: 'What she sends', after: 'abra', hint: 'Take the little boat across, once. I always do, before a shift. Then you will know what I am talking about.', say: [
          'You were on the boat. Did you see the men with the big parcels? On Fridays they send them home. Soap, milk powder, a doll. In mine there was always a dress. I guessed the size of my niece. For six years I was always one size behind.',
          { ask: 'Do you know what my mother asks, every time? Not “how are you”.', replies: [
            ['“When are you coming?”', 'Yes. Always. And I say: “After the summer.” There are a great many summers here. It is mostly summer.'],
            ['“Have you eaten?”', 'Every time! They must all go to the same school for it. I once ate a biscuit on the phone, only so that I did not have to lie.'],
          ] },
        ], effects: { fun: 6, xp: { charm: 10 } } },
        { title: 'After the summer', after: 'quiet:desert', hint: 'Go to where the lamps stop. At night. Stand there until it is quiet in your head. Then come and tell me if I am mad.', say: [
          'I was out there last night, where the lamps stop. And it was so quiet that I heard myself. Do you know what I said? I said: “It is after the summer now.”',
          { '*': 'She takes a paper out of her bag. It is a ticket. One way. It has been folded and unfolded many times.' },
          { me: 'You are going home.' },
          'There is a hospital in our town now. They need somebody who can run a heart ward. The money is a third. I counted, and then I stopped counting, and that was the first time in nine years.',
          'I bought the dress already. In MY size.',
        ], effects: { fun: 18, xp: { charm: 14 } }, board: 'ribbon' },
      ],
      small: ['Eleven days. I am giving away my kettle. Do you need a kettle?', 'Yesterday, a patient asked who will be cheerful now. I said: you will. He looked very worried.'],
      letters: [[6, 'I am home. My niece is one size bigger than the dress. Of course she is. I am wearing mine. The roof does not leak. I lay under it, and listened to it not leaking. Shanthi'], [19, 'First week on the new ward. Four beds, one machine, everybody knows everybody’s aunt. A man asked me who I am. I said: “I am from here.” It took me nine years to be able to say that. Shanthi']],
    },
    {
      id: 'yusuf', name: 'Yusuf', look: 'yusuf', at: [206, 186], act: 'sell', hours: [9, 22],
      chapters: [
        { title: 'He guesses where people are from', say: [
          'Marhaba! Wait. Do not speak. Give me your hand. … Cardamom on the thumb. You drink tea at a stall. Delhi. West side.',
          { me: 'How do you do that?' },
          'Forty years. The nose knows, the face only confirms. A lady comes and says “I am French”. I say: “Your grandmother was from Aleppo.” She weeps, she buys a kilo.',
          { ask: 'Now you. Shut your eyes. What is this one?', replies: [
            ['“Something burnt. A lemon?”', 'Dried lime! Black, ugly, sour, and without it there is no stew. I have a cousin like that. Very good. You may stay.'],
            ['“My grandmother’s cupboard”', '… Yes. That is the correct answer. It is always the correct answer.'],
          ] },
        ] },
        { title: 'The empty drawer', after: 'food:dates', hint: 'You talk, but you have not tasted. First a date. A man without a date in him cannot listen.', say: [
          'You see the drawers? Two hundred and eight. All of them full, except one. Third row, on the left. My wife used to put her keys into it.',
          { '*': 'He opens it. It smells of nothing at all.' },
          'I have tried to put something in. Saffron, the best. It did not want to. So now I tell people that it is reserved.',
          { me: 'For whom?' },
          'I have not decided how long I will go on not knowing.',
        ], effects: { fun: 8, xp: { charm: 12 } } },
      ],
      small: ['Your hand! … Office. Printer. And something fried. I say no more.', 'Somebody asked for the empty drawer today. I said reserved. He said: “I will wait.” I like him.'],
      letters: [[9, 'My friend. There are two keys in the drawer. My sister has moved in with me. She talks all day, she has reordered the pepper, I cannot find anything. It is wonderful. Yusuf']],
    },
    {
      id: 'salem', name: 'Salem', look: 'salem', at: [888, 226], act: 'stand', hours: [6, 24],
      chapters: [
        { title: 'Moza has a passport', say: [
          'Slowly from the front. She does not like surprises, and she does not like yellow.',
          { me: 'Is it true that she has a passport?' },
          'Three years valid, with photograph. She flies in the cabin, in seat 14 C, I sit in 14 B and hold the bag. She is not afraid of flying. But she thinks that they do it badly.',
        ] },
        { title: 'His grandfather’s road', after: 'falcon', hint: 'Let her come to your hand once. Then we have something to talk about.', say: [
          'She came to you. She does not do this for everybody. My cousin she has bitten twice. He is a judge.',
          'My grandfather crossed from here to the coast with camels. Nine nights. He knew it by the stars and by the taste of the sand. I drive it in two hours, and need a satellite.',
          { ask: 'He is ninety-four. Last month I drove him along the road. Guess what he said.', replies: [
            ['“How fast it is”', 'That is what I thought too. No. He said: “Stop here.” There was nothing there. Sand. He got out, and walked thirty steps, and there was the well.'],
            ['“You have taken the wrong way”', 'Ha! Yes. Four times. And he was right four times. The satellite said sorry, in English.'],
          ] },
          'I go with him every Friday now. I leave the telephone in the car. I am on the third star.',
        ], effects: { fun: 14, xp: { smarts: 10, charm: 8 } }, board: 'jess' },
      ],
      small: ['The fourth star now. He says I am slow. He says my father was slower.', 'Moza is in a mood. She has seen a yellow kite.'],
      letters: [[13, 'We have done it. Grandfather and I and two camels, nine nights. On the sixth I led. He slept on the camel, and I did not wake him, and we came out at the well. I have never been so quiet in my life. Salem']],
    },
    {
      id: 'kunju', name: 'Kunju uncle', look: 'kunju', at: [806, 192], act: 'stand', hours: [5, 26], uncle: true,
      chapters: [
        { title: 'His theory: gold', say: [
          'How many grams?',
          { me: 'Of what?' },
          'Good! Very good. Never say it aloud. But I see how you walk. Stiff. In the belt? In the shoe? My wife’s brother put it into a cake.',
          { me: 'I have a fridge magnet, uncle.' },
          '“A fridge magnet.” Excellent. Stay with that.',
        ] },
        { title: 'The long table', say: [
          'This table is for people whose company has “forgotten” the salary. They eat, I write it down. When the money comes, they pay.',
          { me: 'And if it does not come?' },
          'In 1998 I slept in a pipe for five weeks. On the building site, over there, where the hotel is now. A man brought me fish curry every evening. I never knew his name. I wanted to pay. He said: “Do not pay me. Buy a longer table.”',
          { '*': 'He wipes it, all six metres, from one end to the other.' },
          'It is the longest that goes through the door.',
        ], effects: { fun: 12, xp: { charm: 12 } } },
      ],
      small: ['Still the magnet? Good. Consistency.', 'Two new ones at the long table today. They eat like people who have been told not to hope. By Friday, they will be complaining about the salt.'],
    },
    {
      id: 'rafiq', name: 'Rafiq', look: 'rafiq', at: [420, 222], act: 'stand', hours: [8, 24],
      chapters: [
        { title: 'Captain of the car park', say: [
          'You have looked at my bat for two minutes. That is not a tourist. That is a middle order.',
          { me: 'I bat at six. When somebody is ill.' },
          'Then you are in. We have a driver, two cooks, a pilot and a man who does not say what he does. On the bins, nobody is anything. If the pilot is out, he is out. He still argues every time.',
        ] },
        { title: 'The World Cup of the car park', after: 'cricket', hint: 'Play first. I do not discuss tactics with somebody who has not yet been hit on the shin by a cook.', say: [
          'We had a real cup made. Eleven dirhams each. On the last evening the police car stops. Two policemen. Everybody goes very quiet. One takes the bat.',
          { ask: 'What do you think he said?', replies: [
            ['“Playing is forbidden here”', 'That is what the sign says! He stood right in front of the sign. He said: “Who is bowling?”'],
            ['“Is there room for two?”', 'You know people. Yes. The other one kept the score, in the notebook for fines.'],
          ] },
          'He was out first ball. Nobody dared to say so. Then the pilot said it. The policeman thought about it for a long time, and he walked. We gave him the cup for that.',
        ], effects: { fun: 14, xp: { charm: 10 } } },
      ],
      small: ['The pilot is out again. He has asked for a replay. We have no camera. He has offered to buy one.', 'You could open today. The cook has burnt his hand. On a cricket ball.'],
      letters: [[8, 'They have painted new lines in the car park. White, very straight. Twenty-two yards apart. Nobody knows who ordered it. There is a police car standing next to it, and it looks innocent. Rafiq']],
    },
  ],
  wares: [
    { id: 'camelbell', name: 'Brass camel, slightly surprised', price: 35, kg: 0.6, for: 'uncle', note: 'It has the same expression as Mishra uncle when somebody else is right.', board: true },
    { id: 'saffron', name: 'Five grams of saffron', price: 40, kg: 0.1, for: 'mom', note: 'She will lock it up with the papers for the house.' },
    { id: 'perfume', name: 'Perfume without a famous name', price: 28, kg: 0.2, for: 'priya', note: 'Yusuf mixed it. He asked me three questions about her, and then smiled at the bottle.' },
    { id: 'sandbottle', name: 'Bottle with a camel in sand', price: 20, kg: 0.5, for: 'guddi', note: 'With her name in it, in seven colours. She will find the mistake.' },
    { id: 'datesbox', name: 'Kilo of stuffed dates', price: 38, kg: 1, for: 'boss', note: 'For the office. It will last until eleven, or until Rohit.' },
  ],
  shop: { at: [342, 172], prompt: 'Look at cloth and brass', who: 'The man with the ladder' },
  card: { at: [384, 200], price: 3, words: 'I have not bought any gold. I have only looked at it. Uncle here does not believe me either.', reply: 'You could have bought a LITTLE gold. Papa says the sand looks like our street in May. I miss you. Wear a cap.' },
  quiet: [
    { id: 'desert', title: 'Where the lamps stop', text: 'I went to where the last lamp gives up. After a while I heard my own ears. After another while, not even those.', at: [990, 274], radius: 50, seconds: 9, hours: [20, 28.5], effects: { fun: 18, mood: 'happy' }, cue: 'quest' },
    { id: 'call', title: 'Five voices', text: 'The sun goes. From one side of the creek somebody begins to call, then from the other, then from everywhere, none of them quite together. The whole market puts down what it is holding.', at: [500, 238], radius: 60, seconds: 7, hours: [17.8, 19], effects: { fun: 12, mood: 'happy' } },
    { id: 'boatmen', title: 'The last boat', text: 'The last boatman turns off his engine in the middle of the creek and lets himself drift. For a while he sings, not loudly. Then he starts the engine again and is somebody who works.', at: [620, 212], radius: 50, seconds: 7, hours: [23, 28], effects: { fun: 14, mood: 'happy' }, cue: 'splash' },
  ],
  bed: { name: 'Bed space, upper', price: 48, at: [725, 172], prompt: 'Sleep at Bed Space, AED 48', line: 'Six men, six beds, six telephones that say good night in six languages.', early: 'The man below me irons a uniform at four, and hums very softly, so that nobody wakes. I am awake. I like the song.' },
  groups: [
    { id: 'porters', hours: [[6, 18.5]], cast: [['porterBlue', 520, 216, 'carry'], ['porterGrey', 548, 224, 'carry']], calls: ['Mind your back!', 'Who sends eleven fridges?', 'This one says fragile. They all say fragile.'] },
    { id: 'buyers', roof: true, hours: [[10, 22]], cast: [['abaya', 246, 172, 'browse'], ['thobe', 282, 176, 'talk'], ['shirtMan', 294, 178, 'talk']], calls: ['For my daughter. All of it.', 'That is your last price?', 'It was his last price an hour ago.'] },
    { id: 'match', hours: [[16, 22]], cast: [['shirtMan', 300, 256, 'sell'], ['porterBlue', 368, 250, 'run'], ['kurtaMan', 346, 280, 'strum']], calls: ['Out!', 'That was the car’s fault.', 'Not out! Ask the camel!'] },
    { id: 'table', roof: true, hours: [[5, 26]], cast: [['porterGrey', 764, 186, 'stool'], ['shirtMan', 792, 188, 'stool']], calls: ['One more tea. Friday I pay.', 'It rained in my village!'] },
    { id: 'fire', hours: [[18, 25]], cast: [['thobe', 906, 236, 'ground'], ['abaya', 954, 236, 'ground'], ['kidSand', 966, 242, 'ground']], calls: ['And then the camel said no.', 'Ssh, he is telling it again.', 'More coffee? You did not shake it.'] },
  ],
  lanes: [[206, 214], [238, 286], [188, 200]], busy: 16,
};
