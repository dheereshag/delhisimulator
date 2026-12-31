import type { Content } from '../content.ts';
import { SWISS } from './words.ts';

export const alps: Content = {
  words: SWISS,
  manners: [
    {
      id: 'late', title: 'Three minutes are a long time',
      wrong: [
        { '*': 'I arrive three minutes after the time we had agreed. There is a coffee waiting for me. It has been waiting for three minutes, and so has everybody.' },
        'We were worried.',
        { me: 'It was three minutes.' },
        'The train to Milan leaves in three minutes. One can miss Milan in three minutes.',
      ],
      ask: 'You are invited for two o’clock. You ring the bell', options: ['At two o’clock', 'At ten past, so that they can finish tidying', 'At half past, as a compliment'],
      praise: 'Two o’clock. The church bell and I rang at the same time. The door was open before either of us had finished.', again: 'They were not angry. They had only already eaten my share of the worry.',
    },
    {
      id: 'cheers', title: 'Look them in the eye',
      wrong: [
        { '*': 'Everybody lifts a glass. I lift mine, look at the cheese, and drink. The table goes silent.' },
        'In the eyes! One looks each other in the eyes. Otherwise it is seven years of bad luck in love.',
        { me: 'I have looked at cheese all my life.' },
        'Ah. Well. Then we know.',
      ],
      ask: 'Six people raise their glasses', options: ['Look each of them in the eye, one by one', 'Clink with everybody at once', 'Drink quickly, before somebody makes a speech'],
      praise: 'Six pairs of eyes, one after the other. It takes a while. By the fourth I had the feeling that I had known them for years.', again: 'Seven more years. I am now booked until I am fifty.',
    },
    {
      id: 'bottles', title: 'Green glass is not brown glass',
      wrong: [
        { '*': 'I put a bottle into the first hole that I see. It is Sunday. It is also the wrong hole.' },
        'Green to green. Brown to brown. And never on a Sunday, the glass wants to sleep. And so does Mrs. Frei.',
        { me: 'And blue?' },
        { '*': 'He thinks about it for a long time. I believe I have ruined his weekend.' },
      ],
      ask: 'An empty green bottle, on a weekday', options: ['Into the hole marked green', 'Into the nearest hole', 'Next to the hole, for somebody who knows'],
      praise: 'Green to green. An old gentleman on a balcony raised his hat. I had not known that anybody was watching. Somebody is always watching. It is very restful.', again: 'On the balcony a hat has been put back on.',
    },
  ],
  counters: [
    { id: 'cheese', title: 'Melted cheese, and that is all', prompt: 'Go in to the melted cheese', at: [278, 172], from: [278, 150], who: 'Vreni', hours: [11, 23], manner: 'cheers', dishes: [
      { id: 'pot', name: 'A pot of cheese, with bread', price: 26, icon: 'ab-cheesepot', minutes: 50, rich: 4, protein: 2, meal: true, fun: 15, hp: 14, line: 'If your bread falls in, you must sing. My bread fell in four times. By the end they were requesting songs.' },
      { id: 'potatoes', name: 'Fried potatoes with an egg', price: 19, icon: 'ab-rosti', minutes: 25, rich: 2, protein: 1, meal: true, fun: 9, hp: 13, line: 'A potato pancake the size of a steering wheel. Two thousand rupees. I drove it home slowly.' },
    ] },
    { id: 'chocolate', title: 'Chocolate, by the gram', prompt: 'Only look at the chocolate', at: [196, 172], from: [214, 150], who: 'Mr. Brunner', hours: [9, 18.5], dishes: [
      { id: 'hot', name: 'Hot chocolate', price: 6.5, icon: 'ab-cocoa', minutes: 15, rich: 2, protein: 0, fun: 11, hp: 3, line: 'It is not a drink. It is a pudding that has decided to travel.' },
      { id: 'bar', name: 'The bar with the hazelnuts', price: 3.5, icon: 'ab-chocolate', minutes: 5, rich: 1.5, protein: 0, fun: 8, hp: 1, line: 'I meant to keep half of it for later. Later was four minutes.' },
    ] },
    { id: 'curry', title: 'Mountain Curry', prompt: 'Mountain Curry: something with chilli', at: [362, 172], from: [360, 150], who: 'Prakash uncle', hours: [11, 22], dishes: [
      { id: 'lentils', name: 'Lentils, rice, and a view', price: 17, icon: 'food-stew', minutes: 20, rich: 1, protein: 1, meal: true, fun: 9, hp: 14, line: 'Eighteen hundred rupees for lentils. Mum would like to speak to the mountain.' },
      { id: 'fusion', name: 'Chilli cheese on flatbread', price: 13, icon: 'food-flatbread', minutes: 15, rich: 3, protein: 1, meal: true, fun: 12, hp: 9, line: 'Two great peoples, one hot plate. I believe this is what the United Nations is for.' },
    ] },
    { id: 'hut', title: 'The hut, 2,970 metres', prompt: 'Soup at the top of the world', at: [812, 172], from: [812, 152], who: 'Annemarie', hours: [7, 21], dishes: [
      { id: 'barley', name: 'Barley soup', price: 9.5, icon: 'food-stew', minutes: 20, rich: 0.5, protein: 1, meal: true, fun: 9, hp: 14, line: 'At this height the soup boils sooner and tastes better. I asked for the reason. “You are hungry,” she said.' },
      { id: 'tea', name: 'Tea from a very large pot', price: 4.5, icon: 'tea', minutes: 8, rich: 0.2, protein: 0, fun: 5, hp: 3, line: 'No milk, no ginger, and I still felt it in my knees.' },
    ] },
  ],
  deeds: [
    { id: 'sledge', title: 'Take the sledge down the run', prompt: 'Take the red sledge, CHF 8', at: [884, 204], price: 8, minutes: 25, act: 'sledge', hours: [7, 21], effects: { fun: 26, energy: -8, xp: { fitness: 10, riding: 8 } }, lines: ['Down, without brakes, shouting. A child of five overtook me and said good day.', 'I stopped in a snowdrift, upside down, and it was quiet in there, and I was laughing.'], sorry: 'I came down. The sledge came down too. We met again at the bottom and did not discuss it.' },
    { id: 'horn', title: 'Blow the long horn', prompt: 'Try the long horn', at: [952, 200], minutes: 15, act: 'horn', hours: [8, 20], effects: { fun: 20, xp: { charm: 8 } }, lines: ['The mountain gave it back to me, a little lower and much better played.', 'Down in the valley, a second horn answered. We had a short conversation. I believe we agreed about supper.'], sorry: 'It sounded like Mishra uncle’s scooter in January. A cow stood up.' },
    { id: 'up', title: 'Ride the cable car to the snow', prompt: 'Cable car up, CHF 24 return', at: [646, 174], price: 24, minutes: 18, hours: [6, 30], effects: { fun: 12 }, lines: ['The town gets small, then the lake, then I do.'] },
    { id: 'steamer', title: 'Cross the lake by paddle steamer', prompt: 'Take the paddle steamer, CHF 14', at: [499, 196], price: 14, minutes: 70, hours: [9, 18], cue: 'splash', effects: { fun: 15, energy: 6 }, lines: ['It was built in 1901, and it still leaves to the second. You can look down at the engine. It is cleaner than my kitchen.', 'A boy waved from the shore. The whole ship waved back, the captain too. Then we were all a bit embarrassed.'] },
    { id: 'swim', title: 'Jump into the lake', prompt: 'Jump in, like everybody else', at: [540, 200], seasons: ['summer'], hours: [9, 20], minutes: 25, cue: 'splash', effects: { fun: 18, energy: -4, xp: { fitness: 8 } }, lines: ['It was melted snow until this morning. I made a noise that brought out the lifeboat.'] },
    { id: 'choir', title: 'Listen to the choir practise', prompt: 'Sit down near the choir', at: [446, 222], hours: [18, 21], minutes: 25, cue: 'applause', effects: { fun: 11, mood: 'happy' }, lines: ['The baker, the policeman and the dentist, singing about a cow that comes home. I did not understand one word, and I had something in my eye.'] },
    { id: 'windows', title: 'Air the room, like a local', prompt: 'Open all the windows for five minutes', at: [780, 178], hours: [6, 10], minutes: 6, effects: { fun: 5, energy: 8, hp: 2 }, lines: ['Annemarie does it every morning, in every weather, both windows at once. The night goes out on one side, and the mountain comes in on the other.'] },
    { id: 'bottles', title: 'Return a bottle correctly', prompt: 'The bottle bank', at: [234, 180], minutes: 5, manner: 'bottles', cue: 'clank', effects: { fun: 5 }, lines: ['Clink. I have never thrown anything away so carefully.'] },
  ],
  people: [
    {
      id: 'regula', name: 'Regula', look: 'regula', at: [124, 186], act: 'stand', hours: [6, 20],
      chapters: [
        { title: 'She held a train once', say: [
          'Your train is on time. I say so because you were about to ask.',
          { me: 'I was about to ask where the toilet is.' },
          'Also on time. Left. I am Regula. I have been a guard for twenty-six years, and I have held one train. One.',
          { me: 'What happened?' },
          'That is not a story for the platform. Come back when you have been somewhere.',
        ] },
        { title: 'Forty seconds', after: 'up', hint: 'You have only seen the bottom of this country. Go up first.', say: [
          'So you have been up. Then I can tell you. 14 February, 2003. The 17:04.',
          'A boy came running, with a cake. Down there, by the clock. He had perhaps a hundred metres. The rule is: doors at 17:04. I had my hand on the button. I looked at the cake.',
          { ask: 'What would you have done?', replies: [
            ['“Held it”', 'Of course you would. You are from Delhi. For you that would not even have been a decision. For me it was the longest forty seconds of my life.'],
            ['“Rules are rules”', 'So I had always said. Then my hand did not move. It is still a good hand. I looked at it for quite a while that evening.'],
          ] },
          'Forty seconds. I wrote it into the book myself, with the reason. Under “Reason” I wrote: “Cake.”',
          { me: 'Did they punish you?' },
          'They sent somebody from the head office, with a folder. He read it. He shut the folder. He asked which kind.',
        ], effects: { fun: 14, xp: { charm: 10 } } },
        { title: 'The 17:04', say: [
          { '*': 'She is holding a square box with a ribbon, and looking at the clock in a way that has nothing to do with trains.' },
          'They married. The one with the cake, and the one who was on the train. They run the bakery in the next valley. Every year on that day they give one to the guard of the 17:04. Every year I arrange to be the guard of the 17:04.',
          'Take a piece. It is hazelnut. And take this too, it is only an old whistle. One day you will have your hand on some button.',
          { me: 'What do I write under “Reason”?' },
          'You will know. It should be short.',
        ], effects: { fun: 14, xp: { charm: 10 } }, board: 'whistle' },
      ],
      small: ['On time. All of them. It is a great pleasure, and I tell nobody.', 'Forty seconds in twenty-six years. I have a colleague in the south who says that this is a very sad number.'],
      letters: [[3, 'Your train to the airport left at 07:41:00. I thought you would like to know. Regula'], [15, 'Today a man ran, with a goldfish in a bag. I will not tell you what I did. I had to write very small, there is not much room under “Reason”. Regula']],
    },
    {
      id: 'annemarie', name: 'Annemarie', look: 'annemarie', at: [852, 192], act: 'stand', hours: [6, 21],
      chapters: [
        { title: 'She carries the bread up', say: [
          'You breathe like a pair of bellows. Slowly. Up here, one has to ask the air twice.',
          { me: 'How long have you been here?' },
          'Since the last hut warden went down to have his tooth done. 1987. He must have had very bad teeth.',
          { ask: 'Everybody asks if I am lonely. You may ask it as well, I have an answer ready.', replies: [
            ['“Are you lonely?”', 'I have a mountain, a radio and forty strangers for supper. Down in the town, I had a lift with a mirror in it. That was lonely.'],
            ['“What do you miss?”', 'Now that is a new one. … Trees. The noise of leaves. In October I go down for a day, sit under one, and come up again.'],
          ] },
        ] },
        { title: 'The hut book', after: 'bed', hint: 'You have only been here by day. That is like having met half a person. Sleep up here one night.', say: [
          'You slept well. I heard it. Everybody heard it.',
          'Here is the hut book. Whoever sleeps here writes in it. From 1911. Look, a wedding. Look, a man who writes: “Turned back 200 metres below the top. Glad.”',
          { me: 'Why glad?' },
          'There were three on the rope. The page before is about another rope, on the same day. … We do not say “he did not make it to the top”. We say “he came back for supper”. It is by far the better sentence.',
          { '*': 'She gives me the pen. I think for a long time. Then I write: “Came for the view. Stayed for the soup. Aman, Delhi.”' },
        ], effects: { fun: 12, mood: 'happy', xp: { smarts: 8, charm: 8 } } },
      ],
      small: ['Weather turns at three. The left knee says so, and the left knee has never been wrong.', 'Page 214, that is you. Somebody from Peru has drawn a small soup next to it.'],
      letters: [[10, 'A lady from Delhi was here and found your page! She asked whether you are always so short. I said: only in writing. Annemarie']],
    },
    {
      id: 'beat', name: 'Beat', look: 'beat', at: [560, 200], act: 'back', hours: [7, 19],
      chapters: [
        { title: 'He counts the swans', say: [
          'Forty-one. Yesterday forty-two. One should not worry. One worries.',
          { me: 'You count the swans?' },
          'It is an official post. Swan warden. There has been one here since 1690. It is paid with a small sum and a large hat, which I do not wear, because the swans laugh.',
        ] },
        { title: 'Number forty-two', after: 'steamer', hint: 'From the steamer one sees the reeds on the other side. If you should go across, look for a white one that sits alone.', say: [
          { me: 'I looked, from the steamer. In the reeds, on the far side. One white one, sitting. And something small and grey, looking out of it.' },
          'Something small and grey?',
          { me: 'Five of them, I think.' },
          { '*': 'He takes out the notebook. He crosses out “42”. He writes “47”. Then he has to look at the lake for a while, with his back to me.' },
          'My wife always did the reeds. I did the open water. She had better eyes. This is the first year that I … Well. Forty-seven. She would have said forty-eight, to annoy me.',
        ], effects: { fun: 14, xp: { charm: 12 } }, board: 'feather' },
      ],
      small: ['Forty-seven, and all of them ill-mannered. A wonderful year.', 'Do not give them bread. Give them respect, and two metres.'],
      letters: [[8, 'All five can swim. One of them swims only backwards. I have named him after you. I hope that is all right. Beat, swan warden']],
    },
    {
      id: 'prakash', name: 'Prakash uncle', look: 'prakash', at: [386, 190], act: 'stand', hours: [10, 23], uncle: true,
      chapters: [
        { title: 'His theory: it was a film', say: [
          'Which film?',
          { me: 'What do you mean, which film?' },
          'The song on the meadow. She runs from the left, he runs from the right, a cow in the middle. Everybody from home comes because of a film. I had a bus company. I drove them all to that meadow, for eleven years. They danced. In sandals! In the snow!',
          { me: 'I came for the mountains.' },
          'Yes. The mountains behind which film?',
        ] },
        { title: 'The cow in the middle', say: [
          'I will tell you what I have told nobody. I was in one. In 1995. They needed somebody to hold the cow.',
          'Nine takes. She ran, he ran, and I lay flat in the grass and held a cow by the leg. When the film came to our town, my mother went to it four times. She said to the whole row: “That leg is held by my son.”',
          { me: 'That is why you stayed?' },
          'No, no. The cow stayed. I married the owner.',
        ], effects: { fun: 13 } },
      ],
      small: ['A bus from home today. Forty-four people, one meadow, no cow. I lent them ours.', 'Your mother has seen that film? Tell her: minute 94, bottom left.'],
    },
  ],
  wares: [
    { id: 'bell', name: 'Small cow bell', price: 18, kg: 0.4, for: 'mom', note: 'For the kitchen. One ring: food. Two rings: food, now.', board: true },
    { id: 'choc', name: 'Two kilos of chocolate', price: 34, kg: 2, for: 'general_store', note: 'Mr. Gupta wants to know what it really costs there. He will not enjoy the answer.' },
    { id: 'penknife', name: 'Red penknife', price: 29, kg: 0.1, for: 'imran', note: 'Eleven tools, one of them for stones in hooves. In the case, not in the cabin.' },
    { id: 'clock', name: 'Alarm clock, very exact', price: 24, kg: 0.3, for: 'boss', note: 'He already believes that he owns time. Now it ticks.' },
    { id: 'poster', name: 'Poster of a mountain', price: 9, kg: 0.1, for: 'uncle', note: 'Mishra uncle will explain it to me.' },
  ],
  shop: { at: [216, 178], prompt: 'Buy something to take home', who: 'Mr. Brunner' },
  card: { at: [152, 180], price: 2, words: 'This is not a painting. I have checked. I touched the lake.', reply: 'Papa has held your card next to the calendar from the bank. It is the same mountain! He is telling everybody that the bank has copied you.' },
  quiet: [
    { id: 'answer', title: 'The valley answers', text: 'Sunset, 2,970 metres. The last cable car has gone down, and the snow turns pink, then blue. Far below, all the cow bells go home at once.', at: [992, 208], radius: 44, seconds: 8, hours: [17.5, 19.5], effects: { fun: 18, mood: 'happy' }, cue: 'bell' },
    { id: 'stars', title: 'All of them', text: 'I always thought that the sky had about forty stars. It turns out that Delhi has been keeping something from me.', at: [1000, 236], radius: 60, seconds: 8, hours: [21, 28.5], effects: { fun: 20, mood: 'happy', xp: { smarts: 6 } }, cue: 'quest' },
  ],
  bed: { name: 'A bunk in the hut', price: 32, at: [838, 178], prompt: 'Sleep in the hut, CHF 32', line: 'Twelve bunks, one quilt each, and a rule on the door: “Boots out, stories in, light off at ten.”', early: 'Two climbers left at four with lamps on their heads. From the window they are two stars that go uphill.' },
  groups: [
    { id: 'choir', hours: [[18, 21]], cast: [['loden', 418, 208, 'strum'], ['apron', 432, 206, 'applaud'], ['uniform', 462, 206, 'strum'], ['elder', 476, 208, 'applaud']], calls: ['La la la, the cow comes home.', 'From the top. Hans, you are flat.', 'I am a dentist, not a tenor.'] },
    { id: 'terrace', roof: true, hours: [[11, 22]], cast: [['hiker', 256, 186, 'sit'], ['apron', 272, 188, 'sit']], calls: ['It fell in! Sing!', 'More bread, please.'] },
    { id: 'skiers', hours: [[8, 18]], cast: [['skier', 900, 226, 'talk'], ['skierBlue', 914, 228, 'talk'], ['kidSnow', 934, 240, 'chase']], calls: ['Again! Again!', 'My nose has left me.', 'Breathe in. That is free.'] },
    { id: 'benches', hours: [[9, 19]], cast: [['elder', 552, 206, 'sit']], calls: ['Forty-one, he says. Forty-one!'] },
  ],
  lanes: [[228, 252], [164, 190], [232, 280]], busy: 12,
};
