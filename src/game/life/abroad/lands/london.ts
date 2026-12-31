import type { Content } from '../content.ts';
import { LONDONISH } from './words.ts';

export const london: Content = {
  words: LONDONISH,
  manners: [
    {
      id: 'queue', title: 'The queue',
      wrong: [
        { '*': 'There are four people at the stall, standing about loosely. I step up to the counter. Behind me, somebody coughs. I have never been coughed at so exactly.' },
        'There is a queue, love.',
        { me: 'Where?' },
        'There. From that lady to that gentleman, round the puddle, to the dog.',
        { me: 'The dog is in the queue?' },
        'The dog was here before you.',
      ],
      ask: 'Four people stand about near a counter', options: ['Ask who is last, and stand behind the dog', 'Go to the front with a friendly face', 'Start a second queue'],
      praise: 'I am behind the dog. Somebody comes in after me and asks if I am the end. I am. I am the end of a queue in London. I could weep.', again: 'The cough again. A family could be raised in that cough.',
    },
    {
      id: 'tube', title: 'Do not talk on the Underground',
      wrong: [
        { '*': 'I say good morning to the carriage. A man slowly lifts his newspaper until it covers all of him.' },
        { me: 'Good morning?' },
        { '*': 'A second newspaper goes up. The train stops in the tunnel for four minutes. They are the longest four minutes of anybody’s life.' },
      ],
      ask: 'A full carriage, and somebody’s elbow in your ribs', options: ['Read the same advertisement eleven times', 'Say good morning to everybody', 'Ask the elbow where it is from'],
      praise: 'I read about a vitamin eleven times. At my stop a stranger gave me a nod, one millimetre deep. We had been through something together.', again: 'The newspaper is going up again.',
    },
    {
      id: 'tea', title: 'Milk',
      wrong: [
        { '*': 'I say that at home we boil the milk together with the tea, for ten minutes, with sugar, ginger and force.' },
        'You BOIL it?',
        { '*': 'At the next table, a cup is put down. Somebody’s grandmother has turned her whole chair round.' },
        'No, go on, love. I want to hear this. Brenda, come and hear this.',
      ],
      ask: 'Tea. They ask whether you take milk', options: ['“Just a drop, please”', '“Half a litre, and turn up the gas”', '“Which one is the tea?”'],
      praise: 'Just a drop. They have a word for people like me: “a good boy”. I shall not tell Raghu.', again: 'Brenda has come back, with two friends and a notebook.',
    },
  ],
  counters: [
    { id: 'pies', title: 'Pies, by Gloria', prompt: 'Join the queue for pies', at: [236, 170], from: [236, 146], who: 'Gloria', hours: [9, 19], manner: 'queue', cheap: 18, dishes: [
      { id: 'pie', name: 'Chicken pie and gravy', price: 7.5, icon: 'ab-pie', minutes: 15, rich: 2.5, protein: 2, meal: true, fun: 10, hp: 14, line: 'It is a curry that has been brought up very strictly, and then put into a coat. I like it.' },
      { id: 'veg', name: 'Mushroom pie', price: 6.5, icon: 'ab-pie', minutes: 15, rich: 2, protein: 1, meal: true, fun: 9, hp: 11, line: 'Outside, rain. Inside the pie, weather from a better country.' },
    ] },
    { id: 'cheese', title: 'Cheese, with an opinion', prompt: 'Taste the cheese', at: [170, 170], from: [170, 146], who: 'Alistair', hours: [9, 18], manner: 'tea', dishes: [
      { id: 'toastie', name: 'Cheese toastie', price: 6, icon: 'food-toast', minutes: 10, rich: 2.5, protein: 1, meal: true, fun: 10, hp: 9, line: 'Three cheeses, one of them older than my nephew. It pulled a thread from my mouth to the river.' },
      { id: 'builders', name: 'A mug of tea', price: 2.2, icon: 'tea', minutes: 8, rich: 0.2, protein: 0, fun: 5, hp: 3, line: 'The colour of a brick, the strength of a brick. I feel that I could build something.' },
    ] },
    { id: 'bombay', title: 'The New Bombay (since 1971)', prompt: 'The New Bombay: table for one', at: [704, 170], from: [704, 146], who: 'Farrokh uncle', hours: [12, 23], dishes: [
      { id: 'masala', name: 'Orange curry, very famous', price: 11, icon: 'ab-curry', minutes: 25, rich: 3, protein: 2, meal: true, fun: 11, hp: 14, line: 'It does not exist at home. It exists here in every street. It is a bit like me, if I stayed.' },
      { id: 'breakfast', name: 'Breakfast, all day, with chilli', price: 9, icon: 'gig-eggs', minutes: 20, rich: 2, protein: 2, meal: true, fun: 10, hp: 13, line: 'Eggs, beans, toast, and a green chilli lying across it all like a signature.' },
    ] },
  ],
  deeds: [
    { id: 'mudlark', title: 'Search the river’s beach', prompt: 'Go down to the beach, the tide is out', at: [448, 220], minutes: 35, act: 'mudlark', hours: [6, 20], effects: { fun: 22, xp: { smarts: 12 } }, lines: ['A clay pipe, a button, and half a plate with a blue bridge on it. Somebody dropped it in 1780 and swore. I heard it quite clearly.', 'The river gives everything back in the end. It is only rather slow about the paperwork.'], sorry: 'The tide won. I have a wet left leg, and a bottle top from last Tuesday.' },
    { id: 'brolly', title: 'Cross the bridge under an umbrella', prompt: 'Walk an old lady across, under one umbrella', at: [620, 222], sky: 'wet', minutes: 15, act: 'brolly', effects: { fun: 20, xp: { charm: 14 } }, lines: ['She arrived dry. I did not. She patted my cheek and said that I had very good angles.', 'The umbrella turned inside out twice. She said her late husband used to do that too.'], sorry: 'We are both extremely wet. She says that it is good for the skin, and that she is eighty-nine, so she must know.' },
    { id: 'bus', title: 'Front seat, upper deck, in the rain', prompt: 'Take the bus, once round, £2', at: [744, 236], price: 2, minutes: 45, hours: [5, 25], cue: 'pour', effects: { fun: 14, energy: 6 }, lines: ['Upstairs, at the very front, you drive it yourself. Everybody knows that. A man in a suit was already steering, and he let me have the left half.', 'Drops race down the window. Mine won. Nobody else knew that there had been a race. Or everybody did.'] },
    { id: 'under', title: 'Ride the Underground in silence', prompt: 'One stop on the Underground, £2.80', at: [66, 170], price: 2.8, minutes: 18, hours: [5, 24], manner: 'tube', cue: 'metro', effects: { fun: 7 }, lines: ['A voice asks me to mind the gap. I have been minding it since I landed. It is five and a half hours wide.'] },
    { id: 'piano', title: 'Listen to whoever plays the piano', prompt: 'Sit down at the blue piano', at: [376, 194], hours: [8, 22], minutes: 15, effects: { fun: 12, xp: { charm: 5 } }, lines: ['I know four notes of our wedding song. I played them. A postman sat down beside me and knew the rest. We never found out how.', 'A girl in a school uniform played, and a whole market forgot what it had come to buy.'] },
    { id: 'chair', title: 'Sit in a deckchair in the rain', prompt: 'Sit down in a deckchair', at: [980, 230], minutes: 25, effects: { fun: 9, energy: 8 }, lines: ['The sun came out for nine minutes. Everybody in the park took off exactly one thing.', 'It is raining on the deckchairs. Nobody has got up. I admire this more than the palace.'] },
    { id: 'records', title: 'Dig for a record', prompt: 'Look through the old records', at: [302, 170], hours: [10, 19], minutes: 20, effects: { fun: 10, xp: { smarts: 4 } }, lines: ['Between two boy bands: a film song from home, 1968, with a coffee ring on it. Somebody brought that here in a suitcase. I put it back at the front.'] },
    { id: 'conkers', title: 'Collect chestnuts', prompt: 'Look for chestnuts under the tree', at: [852, 196], seasons: ['autumn'], minutes: 12, effects: { fun: 11 }, lines: ['Smooth, brown and good for nothing at all. I have eleven of them. I cannot stop.'] },
    { id: 'ice', title: 'Feed nobody at the frozen pond', prompt: 'Look at the frozen pond', at: [948, 212], seasons: ['winter'], minutes: 12, effects: { fun: 10 }, lines: ['The ducks walk over the ice, sit down where they used to swim, and wait for somebody to complain to.'] },
  ],
  people: [
    {
      id: 'gloria', name: 'Gloria', look: 'gloria', at: [262, 188], act: 'sell', hours: [9, 19],
      chapters: [
        { title: 'Pies, and her mother’s boat', say: [
          'You all right, darling? No, do not answer that, it is only hello. What can I get you? You look like steak and a sit-down.',
          { me: 'I do not eat beef.' },
          'Then chicken and a sit-down. My mum came on a boat from Kingston, in 1956, with one hat. They told her that the streets were wet, and that people were cold. She said: “Then they will want something hot.” And here we are. Same corner. Three generations of gravy.',
        ] },
        { title: 'The hat', after: 'food:pie', hint: 'You have not had one yet! I cannot discuss my mother with somebody who has not had a pie.', say: [
          'So? … I know. I know. It is the nutmeg.',
          'I will tell you about the hat. First winter, nobody would rent her a room. Signs in the windows. You know what sort of signs. She walked until midnight, in that hat. Then she knocked at a door without a sign. An old Irishwoman. She looked at Mum, and she looked at the hat, and she said: “You cannot be out in that, it is felt.”',
          { me: 'And let her in.' },
          'For eleven years. The hat hangs in my kitchen. When somebody new starts at the market, I look at what they have on their head, and I say: “You cannot be out in that.”',
          { '*': 'She looks at my jacket for some time. Then she goes to the back and returns with a scarf.' },
        ], effects: { fun: 14, hp: 4, xp: { charm: 12 } }, board: 'scarf' },
        { title: 'Friday', after: 'mudlark', hint: 'Go and have a look at the river’s beach, down the steps. Everybody finds something. Then show it to me, I am nosy.', say: [
          'Show me! Oh, that is a proper old one. Somebody smoked that and grumbled about the rain. Three hundred years, and we still have not finished.',
          'I am giving up the stall on Fridays. No, do not make that face. My granddaughter wants to try something. Pies with your lot’s spices in them. I said: “Over my dead body.” Then I tasted one.',
          { me: 'And?' },
          'I am giving up the stall on Fridays.',
        ], effects: { fun: 14, xp: { cooking: 20 } } },
      ],
      small: ['Still got the scarf on? Good lad.', 'Fridays are mad. She has a queue to the bridge. I stand in it, with sunglasses on.'],
      letters: [[4, 'Darling, Friday’s pie is called “The Delhi”. It is chicken, lime pickle and nutmeg. You are not getting any money for it. Come and complain in person. Gloria x'], [18, 'We put a photo of Mum’s hat over the counter. A lad came in off the night coach, soaked, stood there, read the whole thing. He starts on Monday. Gloria x']],
    },
    {
      id: 'winston', name: 'Mr. Pryce', look: 'pryce', at: [596, 226], act: 'back', hours: [7, 19],
      chapters: [
        { title: 'The tide tables of Mr. Pryce', say: [
          'Low water at eleven minutes past. One has about forty minutes. After that, one has a wet leg.',
          { me: 'You come here often?' },
          'Every low tide since I retired. I was a judge. For thirty years, people brought me the truth, washed and ironed. Down here, it comes with mud on it. I find that I prefer it.',
          { ask: 'What do you think one finds most?', replies: [
            ['“Coins”', 'So everybody hopes. No. Pins. Hundreds of thousands of pins. The whole of history was held together by pins, and nobody has ever mentioned it.'],
            ['“Bones”', 'You have a dark mind, I like that. Oyster shells. The poor ate oysters. One learns to be careful with the word “luxury”.'],
          ] },
        ] },
        { title: 'The ring', after: 'mudlark', hint: 'You must go down yourself. I never discuss finds with people who have clean shoes.', say: [
          'Mud up to the knee. Splendid. Now I can show you.',
          { '*': 'A little tin, and in it, in cotton wool, a thin ring. Inside it are letters, so small that I have to hold it against the sky: “I LIKE MY CHOYSE.”' },
          'About 1650. They wrote it inside, where only the finger could read it. Then it went into the river. Lost, thrown, slipped off in the washing. I judged people for thirty years, and I shall never know.',
          { me: 'Does it bother you?' },
          'It did. My wife died in March. Since then, I have found it a comfort. Somebody liked their choice, you see. That part is certain. The river cannot get at that part.',
        ], effects: { fun: 14, mood: 'happy', xp: { smarts: 14, charm: 8 } }, board: 'pipe' },
      ],
      small: ['Forty minutes, left leg first.', 'Pins, two. Buttons, one. A very good day.'],
      letters: [[10, 'The museum has taken the ring. It has a card now: “Found by J. Pryce.” I asked them to add “and shown to Mr. Aman, who had mud up to the knee”. They are considering it. J. P.']],
    },
    {
      id: 'maya', name: 'Maya', look: 'maya', at: [322, 188], act: 'stand', hours: [10, 20],
      chapters: [
        { title: 'She sells other people’s music', say: [
          'If you are looking for a birthday present for your dad, it is the third crate. It is always the third crate.',
          { me: 'How do you know?' },
          'You held a record like a tray. Maya. My gran is from Leeds, my grandad from Ludhiana, my mum from the Northern Line. I am from this crate, basically.',
          { ask: 'They keep asking me: “But where are you REALLY from?” What do you say to that?', replies: [
            ['“Aisle three”', 'I am having that on a badge.'],
            ['“My mum asks me the same when I am late”', 'Ha! Right. “Where have you REALLY been.” Now I will never be able to hear it any other way. Thank you.'],
          ] },
        ] },
        { title: 'Side B', after: 'records', hint: 'You have not even looked through the crates. There is one in there for you. There is one for everybody, that is the business model.', say: [
          'You found the 1968 one, and you put it back at the FRONT. I saw that. Nobody does that.',
          'It was my grandad’s. He brought eleven records and one shirt. He worked nights at the bread factory and played that one in the mornings, so quietly that he had to put his ear on the speaker. My gran lived upstairs. She thought that there was a very small man in the wall.',
          { me: 'And then?' },
          'She went down to complain. … I sell it every week. And then I say that it is scratched, and they take another one.',
          { '*': 'She puts it on. Side B. Two arches away, somebody stops chopping.' },
        ], effects: { fun: 16, mood: 'happy', xp: { charm: 10 } }, board: 'record' },
      ],
      small: ['Sold the badge to eleven people. “Aisle three.” I owe you a pound.', 'It rained in, crate four. Everything in it is jazz now.'],
      letters: [[12, 'I took the 1968 one to a studio, and they cleaned it. You can hear a kettle in the background at 2:14. IN THE ORIGINAL. My gran cried, then said that he had always been late with the tea. Maya, aisle three']],
    },
    {
      id: 'farrokh', name: 'Farrokh uncle', look: 'farrokh', at: [728, 194], act: 'stand', hours: [11, 23], uncle: true,
      chapters: [
        { title: 'His theory: a visa interview', say: [
          'How did it go?',
          { me: 'How did what go, uncle?' },
          'The interview. Do not be brave. They all come here afterwards. The ones who got it order the orange curry. The ones who did not order tea, and look at the wall. That is why I have such a nice wall.',
          { me: 'I only came to look round.' },
          '“Purpose of visit: to look round.” My boy. And you said that to them? With that face? … Tea. On the house.',
        ] },
        { title: 'The New Bombay is fifty-four years old', say: [
          'My father called it The New Bombay. I was going to call it something modern. Then they renamed the old one, over there. So I thought: well. Somebody ought to keep it.',
          'People come in who left in 1960. They sit there and tell me street names. I have a map, in the back, on which I write them down. There is not one of those streets that is still called that.',
          { me: 'So one can only go there in your back room.' },
          { '*': 'He polishes a glass that has been clean for some time.' },
          'Table six. Tuesdays. We walk from the station to the sea.',
        ], effects: { fun: 14, xp: { charm: 10 } } },
      ],
      small: ['Heard anything? It can take six weeks. Do not telephone them. They do not like it.', 'Tuesday, we got as far as the fish market. Mr. Mistry had to have a rest, he is ninety.'],
    },
  ],
  wares: [
    { id: 'busmoney', name: 'Money box, red bus', price: 9, kg: 0.4, for: 'mom', note: 'She will put the milk money into it, and never get it out again.', board: true },
    { id: 'biscuits', name: 'Tin of shortbread', price: 8, kg: 0.6, for: 'aunty', note: 'In ten years this tin will be full of needles and thread. It is the law, in every country.' },
    { id: 'mug', name: 'Mug that says “World’s Okayest Boss”', price: 10, kg: 0.4, for: 'boss', note: 'I have practised giving it to him. In one version, he laughs.' },
    { id: 'guard', name: 'Soldier with a tall hat', price: 6, kg: 0.2, for: 'guddi', note: 'He does not laugh. She has already accepted the challenge.' },
    { id: 'ball', name: 'Cricket ball from the famous ground', price: 24, kg: 0.2, for: 'rohit', note: 'He has asked for a handful of the grass as well. I have told him about customs.' },
    { id: 'teabags', name: 'Eighty tea bags', price: 4, kg: 0.3, for: 'chai_tapri', note: 'I want to see his face. That is the whole present.' },
  ],
  shop: { at: [140, 180], prompt: 'Look at things with buses on them', who: 'The man in the small kiosk' },
  card: { at: [130, 192], price: 1.2, words: 'A man said sorry because I stepped on his foot. I think I could live here, but I would never win an argument.', reply: 'You stepped on his FOOT? Which man? Did you bring him something? Papa has put your card into the good cabinet. We only open that one for guests.' },
  quiet: [
    { id: 'early', title: 'The river before the city', text: 'A quarter to six. Mist on the water, one gull, one light in the dome. A lorry driver puts down a pint of milk on a doorstep as if it were asleep.', at: [560, 232], radius: 60, seconds: 8, hours: [5, 6.8], effects: { fun: 18, mood: 'happy' }, cue: 'quest' },
    { id: 'whisper', title: 'What the arch keeps', text: 'Under the last arch, you can hear what is said under the first. “He is coming on Sunday,” says a woman to her pies. “I have bought a new blouse.”', at: [396, 200], radius: 18, seconds: 7, hours: [9, 19], effects: { fun: 16, xp: { charm: 6 } } },
  ],
  bed: { name: 'Bunk under the railway', price: 22, at: [368, 172], prompt: 'Sleep under the arches, £22', line: 'Eight bunks under a railway arch. Every train goes over us like a very large cat.', early: 'The market is putting up its tables. Gloria sings, and somebody down the line sings the second voice.' },
  groups: [
    { id: 'queue', roof: true, hours: [[11.5, 15]], cast: [['mac', 220, 180, 'queue'], ['brollyMan', 206, 184, 'queue'], ['student', 192, 188, 'queue']], calls: ['Is this the end?', 'Not that I am in a hurry.', 'Lovely. Lovely. Sorry.'] },
    { id: 'chat', roof: true, hours: [[9, 19]], cast: [['cardigan', 160, 184, 'talk'], ['flatcap', 174, 186, 'talk']], calls: ['Turned out nice.', 'It did not, though.', 'BOILS it, she says!'] },
    { id: 'music', roof: true, hours: [[10, 21]], cast: [['schoolKid', 380, 178, 'back']], calls: ['Hang on. From the top.'] },
    { id: 'stop', hours: [[6, 24]], cast: [['mac', 726, 220, 'sit'], ['punk', 758, 224, 'stand']], calls: ['Three at once, now.', 'It said two minutes. That was in spring.'] },
    { id: 'parkers', hours: [[9, 18]], cast: [['cardigan', 872, 208, 'sit'], ['runner', 900, 232, 'run'], ['kidCoat', 944, 226, 'chase']], calls: ['Do not feed them. Oh, go on.', 'Coat. COAT.'] },
  ],
  lanes: [[210, 228], [212, 226], [162, 186]], busy: 22,
};
