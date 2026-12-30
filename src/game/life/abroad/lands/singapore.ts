import type { Content } from '../content.ts';
import { SINGLISH } from './words.ts';

export const singapore: Content = {
  words: SINGLISH,
  manners: [
    {
      id: 'tissue', title: 'The packet of tissues',
      wrong: [
        { '*': 'A free table! There is only a packet of tissues on it. I give it to the cleaner, sit down, and become the most hated man in Asia.' },
        'Brother. The tissue is a person.',
        { me: 'It is a packet of tissues.' },
        'It is Mr. Tan. He is in the queue for the noodles. He has reserved. This is stronger than a passport.',
      ],
      ask: 'One table is free, except for a packet of tissues', options: ['Look for another table', 'Sit down, and move it a little', 'Blow your nose'],
      praise: 'I put my own packet on the next table and queue with a light heart. I own land in Singapore.', again: 'Mr. Tan is standing behind me, with noodles. He does not say anything. The noodles do.',
    },
    {
      id: 'tray', title: 'Return your tray',
      wrong: [
        { '*': 'I leave the tray on the table and walk off, full and happy. Behind me, a grandmother rises slowly, like the moon.' },
        'Who is your mother?',
        { me: 'I am sorry, auntie. She raised me better. It is over there?' },
        'It is over there. She did raise you better. I can hear it.',
      ],
      ask: 'Empty bowl, sticky tray', options: ['Carry it to the rack', 'Push it to the edge, so that the cleaner sees it', 'Leave it, and look foreign'],
      praise: 'Bowls left, cups right, chopsticks in the bucket. The grandmother nods. I feel like a citizen.', again: 'The moon is rising again, behind my left shoulder.',
    },
    {
      id: 'left', title: 'Stand on the left',
      wrong: [
        { '*': 'I stand in the middle of the escalator and admire it. Behind me, somebody breathes. Then somebody else. When I turn round there are sixty of them.' },
        'Stand left, walk right, think later.',
      ],
      ask: 'The longest escalator that you have ever seen', options: ['Stand on the left', 'Stand in the middle, for safety', 'Walk down the one that goes up'],
      praise: 'I stand on the left, and the whole city flows past me on the right like a very well-dressed river.', again: 'Sixty people. I can feel their appointments on my neck.',
    },
  ],
  counters: [
    { id: 'noodles', title: 'Lim Noodles, stall 1', prompt: 'Queue for Mdm. Lim’s noodles', at: [326, 160], from: [326, 142], who: 'Mdm. Lim', hours: [7, 21], manner: 'tissue', dishes: [
      { id: 'black', name: 'Fried black noodles', price: 5, icon: 'noodles', minutes: 15, rich: 2, protein: 1, meal: true, fun: 11, hp: 12, line: 'Smoke, sweet, chilli and something that only happens in a pan older than me. I went back to look at the pan.' },
      { id: 'laksa', name: 'Coconut noodle soup', price: 6, icon: 'food-stew', minutes: 18, rich: 2.5, protein: 1, meal: true, fun: 12, hp: 13, line: 'My nose is running, my shirt is ruined, and I would like to propose to a soup.' },
    ] },
    { id: 'rice', title: 'Rice, and nothing to prove', prompt: 'Chicken rice, stall 2', at: [376, 160], from: [376, 142], who: 'Mr. Tan’s cousin', hours: [10, 20], manner: 'tray', dishes: [
      { id: 'chicken', name: 'Chicken rice', price: 4.5, icon: 'ab-bento', minutes: 15, rich: 1, protein: 2, meal: true, fun: 9, hp: 14, line: 'White chicken on white rice. It looks like a hospital and tastes like a wedding.' },
      { id: 'satay', name: 'Six sticks from next door', price: 6, icon: 'ab-satay', minutes: 12, rich: 1.5, protein: 2, fun: 9, hp: 7, line: 'You keep the sticks, and they count them at the end. It is a system based on honesty and wood.' },
    ] },
    { id: 'ice', title: 'Ice mountain and juice', prompt: 'Something with a lot of ice', at: [526, 160], from: [526, 142], who: 'Siti', hours: [10, 22], dishes: [
      { id: 'kachang', name: 'Mountain of coloured ice', price: 3, icon: 'food-ice', minutes: 10, rich: 1.5, protein: 0, fun: 10, hp: 1, line: 'Beans, corn, jelly, syrup, ice. It is as if somebody had cleaned out a fridge in heaven.' },
      { id: 'lime', name: 'Lime juice, no regrets', price: 2, icon: 'food-shake', minutes: 5, rich: 0.3, protein: 0, fun: 6, hp: 3, line: 'I drank it, and could see again.' },
      { id: 'coffee', name: 'Coffee with thick milk, in a bag', price: 1.6, icon: 'tea', minutes: 5, rich: 0.8, protein: 0, fun: 6, hp: 2, line: 'Coffee, in a plastic bag, on a string. I walk about with it like a man who has won a goldfish.' },
    ] },
    { id: 'leaf', title: 'Banana Leaf, since the harbour was wood', prompt: 'Banana Leaf: rice until you surrender', at: [254, 170], from: [254, 148], who: 'Mani uncle', hours: [10, 22], dishes: [
      { id: 'leafmeal', name: 'Rice on a leaf, no end', price: 9, icon: 'ab-leafmeal', minutes: 30, rich: 1.5, protein: 1, meal: true, fun: 13, hp: 16, line: 'They stop when you fold the leaf towards you. Nobody told me about the leaf. I had four lunches.' },
      { id: 'flatbread', name: 'Thrown flatbread and curry', price: 2.4, icon: 'food-flatbread', minutes: 10, rich: 1.5, protein: 0, meal: true, fun: 9, hp: 8, line: 'He throws it, turns it, slaps it, and it lands in front of me with a sigh. Eleven at night. A hundred and sixty rupees. Home.' },
    ] },
  ],
  deeds: [
    { id: 'tray', title: 'Carry lunch for six through the lunch hour', prompt: 'Help carry a tray for table nine', at: [430, 172], hours: [10, 21], minutes: 12, act: 'tray', effects: { cash: 200, fun: 18, xp: { charm: 6, fitness: 4 } }, lines: ['Six bowls, one tray, four hundred people, no drop on anybody. Table nine applauded. I have rarely been so proud of a soup.', 'Paid in coins, and one hard-boiled egg.'], sorry: 'Table nine had soup. So did tables seven and eight.' },
    { id: 'wok', title: 'Learn to toss with Mdm. Lim', prompt: 'Stand at the big pan', at: [312, 172], hours: [14, 21], minutes: 25, act: 'wok', effects: { fun: 22, energy: -6, xp: { cooking: 40 } }, lines: ['“Not bad,” she said. A man in the queue took off his cap. It seems that she says it about once in ten years.', 'The fire has to lick it. Not kiss it. Lick it. I have it on a piece of paper now.'], sorry: 'Half of it is on the ceiling. She looked up, and said that the ceiling was also hungry.' },
    { id: 'trees', title: 'See the steel trees sing', prompt: 'Lie down on the grass and look up', at: [930, 258], hours: [19.5, 21.5], minutes: 20, effects: { fun: 18, mood: 'happy' }, lines: ['Trees of steel, forty metres high, singing opera in purple. Three hundred people lying on their backs, and a baby conducting.', 'Somebody planned this. Somebody sat in an office and said: “And then the trees sing.” And the others said: “Good. Next item.”'] },
    { id: 'dome', title: 'Stand in a cloud, on purpose', prompt: 'Go into the glass dome, S$16', at: [950, 172], price: 16, hours: [9, 21], minutes: 45, effects: { fun: 15, energy: 6, mood: 'happy' }, lines: ['Outside, thirty-two degrees. In here is a mountain, a waterfall and a cardigan. They have built cold weather, and sell tickets for it. In January, I could supply them from my bathroom.'] },
    { id: 'boat', title: 'Cross the harbour by bumboat', prompt: 'Take the little boat, S$4', at: [668, 204], price: 4, hours: [8, 22], minutes: 25, cue: 'splash', effects: { fun: 11, energy: 4 }, lines: ['All the banks stand along the water and look at their own reflections. They look fine. They have checked.', 'The boatman steers with one foot, and with his hands he peels a mango. He gave me the stone side. That is the good side.'] },
    { id: 'storm', title: 'Wait out the four o’clock storm', prompt: 'Wait under the roof with everybody', at: [560, 176], sky: 'wet', minutes: 25, cue: 'thunder', effects: { fun: 12, xp: { charm: 6 } }, lines: ['At four o’clock the sky falls down. Nobody runs. Everybody moves two metres to the left, under a roof, and goes on talking. At half past it is over. They have made an appointment with it.', 'A man offered me half of his newspaper. Not to read. For my head.'] },
    { id: 'escalator', title: 'Ride the very long escalator', prompt: 'Go down and up again', at: [40, 170], minutes: 8, manner: 'left', hours: [6, 24], effects: { fun: 6 }, lines: ['Down below it is as cold as a dairy. I went for the air, and stayed for the air.', 'Two minutes on one staircase. I have had shorter jobs.'] },
    { id: 'fold', title: 'Fold dumplings with the aunties', prompt: 'Sit down with the aunties and fold', at: [482, 224], hours: [9, 12], minutes: 30, effects: { fun: 12, xp: { cooking: 14, charm: 4 } }, lines: ['Mine look like socks. They put them at the edge of the plate, facing the wall.'] },
    { id: 'plants', title: 'Water the pots of a whole block', prompt: 'Help with the watering cans', at: [222, 190], hours: [6.5, 10], minutes: 20, effects: { fun: 11, energy: 3, mood: 'happy' }, say: ['You are standing about. Good. Standing about is a qualification. Here, the small can.', { me: 'Are all these yours, uncle?' }, 'None. Mine died in 1996. These belong to people who go to work.'], lines: ['Forty-one pots along one corridor, and a list of who likes how much. The fern on the third floor gets water, and an apology.', 'One pot has a sign: “I am plastic. Thank you for asking.” He waters it as well. It would notice.'] },
    { id: 'chess', title: 'Lose at chess to a retired judge', prompt: 'Sit down at the chess table', at: [396, 218], hours: [15, 20], minutes: 30, effects: { fun: 10, xp: { smarts: 14 } }, lines: ['He needed eleven moves. After each one he said “Interesting”. By the ninth I had understood that it was a sentence.', 'I took his knight. Four old men stood up to look at it. Then he took everything else, politely, in order of size.'] },
    { id: 'pier', title: 'Watch the city switch itself on', prompt: 'Stand at the railing and wait', at: [620, 208], hours: [18.5, 20], minutes: 15, effects: { fun: 12, mood: 'happy' }, lines: ['The towers come on one floor at a time. Somewhere up there a cleaner goes from room to room, and I can see exactly how far she has got.', 'The water has all of it a second time, only softer. I like the second city better. Nobody has an appointment in it.'] },
  ],
  people: [
    {
      id: 'lim', name: 'Mdm. Lim', look: 'lim', at: [302, 186], act: 'stand', hours: [13.5, 17],
      chapters: [
        { title: 'Sixty-one years at one pan', say: [
          'You eat first, you talk after. … Eaten already? Good. Now talk.',
          { me: 'How long have you been here, auntie?' },
          'Here, eleven years. Before that on the street, with my mother, fifty years. Then the government says: too dirty, everybody inside. I cried. Then I saw the tap. Hot water! Out of the wall! I stopped crying.',
          { ask: 'My son has a big office. He says: Ma, stop already, I pay. What do you say?', replies: [
            ['“Stop, and rest your arm”', 'Hah. And then I sit at home and watch other people cook, on television. My arm would be fine. The rest of me would be dead by Tuesday.'],
            ['“Who would make the noodles?”', 'You see! Finally somebody who asks the correct question. Nobody asks it. They all ask how much is the rent.'],
          ] },
        ] },
        { title: 'Nobody wants the pan', after: 'wok', hint: 'You want the story, you hold the pan first. Afternoon, when it is quiet. Bring your arms.', say: [
          'Your wrist is wrong, your feet are good. My mother always said: feet first, wrist comes.',
          'Three people came to learn. One wanted a recipe. I said: there is no recipe, there is the pan. One wanted to make a video. One was good. She went to be a dentist.',
          { me: 'And if nobody comes?' },
          'Then one day it is closed. The sign will say “Family matter”. After a week, people will know. That is how it goes with stalls. One does not die, one is a sign.',
          { '*': 'She oils the pan. It takes longer than it needs to.' },
        ], effects: { fun: 6, xp: { cooking: 12 } } },
        { title: 'The dentist', after: 'tray', hint: 'Lunch hour is terrible today. Carry something for me, and I give you the end of the story.', say: [
          'You are late. We have a new apron. Look.',
          { '*': 'Behind the counter stands a young woman with very clean hands, sweating, and tossing noodles. One of them is on her glasses.' },
          'The dentist. She came on Monday. She says: “Auntie, teeth are all the same.” I said: you earn four times as much there. She said: “Yes. And nobody has ever closed his eyes and said Shiok.”',
          { me: 'So it will not be a sign.' },
          'It will be a sign. It will say: “Lim Noodles. No appointments.”',
        ], effects: { fun: 18, xp: { charm: 10, cooking: 12 } }, board: 'apron' },
      ],
      small: ['The dentist burnt the garlic today. I was very happy. Everybody must burn the garlic.', 'You are too thin again. Is there no food on that aeroplane?'],
      letters: [[3, 'My son types this. Auntie asks: have you eaten? She asks also: feet first? He should send a photo of the feet. Not of the noodles. The feet.'], [17, 'Mdm. Lim took a Sunday off. The first since 1974. She sat at table four, ordered from the dentist, tasted, and said “Not bad”. We have all been crying since lunch. Her son']],
    },
    {
      id: 'faiz', name: 'Faiz', look: 'faiz', at: [700, 206], act: 'back', hours: [6.5, 11],
      chapters: [
        { title: 'He knows every otter by name', say: [
          'Ssh. Do not move. There! … No. That was a plastic bag. I am so sorry. I have been here since five.',
          { me: 'What are you waiting for?' },
          'Otters. A family of eleven. They come past the banks at breakfast time, in a line, like a delegation. I drive a night bus. After work I cannot sleep. Then I found out that something else here is also awake and has no appointment.',
          'If you stand quite still at the edge, just after seven, you might be introduced.',
        ] },
        { title: 'Eleven, and one behind', after: 'quiet:otters', hint: 'You have not met them yet. A little after seven, at the water’s edge. And you must stand still, properly still.', say: [
          { me: 'I have met them. Eleven, and one a long way behind, with a fish that was bigger than itself.' },
          'That is Number Twelve! She is always late. She always has a fish. I wrote to the newspaper about her, and they printed it. A bank has now put up a sign: “Otters have right of way.” A BANK.',
          { me: 'You must be proud.' },
          'My daughter is. She used to say at school: my father drives a bus. Now she says: my father is the one with the otters. Both are true. But the second one gets her a seat at lunch.',
        ], effects: { fun: 14, xp: { charm: 10 } }, board: 'otter' },
      ],
      small: ['A bag again. I have photographed forty of them. I am thinking of an exhibition.', 'Number Twelve says good morning. Well. She looked at me, and ate a head.'],
      letters: [[7, 'Number Twelve has a boyfriend! He carries the fish now. My daughter has drawn it for you, he is the one with the tie. Faiz, bus 63 and otters']],
    },
    {
      id: 'joy', name: 'Joy', look: 'joy', at: [906, 236], act: 'sit', hours: [15, 21],
      chapters: [
        { title: 'Sunday, and the other days', say: [
          'You can sit. The bench is for everybody. That is the nice thing about it.',
          { me: 'You come here often?' },
          'When Grandma sleeps. I look after a grandma, on the ninth floor. Not mine. Mine is in Iloilo, and somebody else looks after her, and I pay for that. And that one has a grandma too. It goes round the whole world, I think. Everybody holds somebody else’s grandma.',
          { ask: 'You send money home?', replies: [
            ['“Yes. Not enough”', 'It is never enough. My brother told me: “Enough is when you stop counting how much is missing.” He is a priest, he does not pay rent.'],
            ['“I send photographs”', 'That is also money. My mother has a wall of them. She shows it to the tax man.'],
          ] },
        ] },
        { title: 'The song for the ninth floor', after: 'trees', hint: 'Look at the trees first, in the evening, when they sing. Then I can explain it to you.', say: [
          'You have seen them. Good. Every evening at a quarter to nine I push her to the window, up there. She cannot remember my name any more. She calls me Sister, or Nurse, or Boat.',
          { me: 'Boat?' },
          'I do not know why either. But when the trees sing, she knows every word. In Italian! She sang, when she was young, in a hotel. Nobody in the family knew. Her son stood in the door and dropped the shopping.',
          'So now I know something about her that she has forgotten. I keep it for her. It is a bit like having a key.',
        ], effects: { fun: 12, mood: 'happy', xp: { charm: 10 } } },
      ],
      small: ['Today I was Boat again. I have decided that it is a compliment.', 'My daughter will be a nurse. A real one, with a certificate. She has already bandaged the dog.'],
      letters: [[11, 'I went home for two weeks! My daughter is taller than I am. She looked me up and down and said: “Is that you?” I said: “Yes. I am only smaller than the telephone.” Joy']],
    },
    {
      id: 'mani', name: 'Mani uncle', look: 'mani', at: [276, 194], act: 'stand', hours: [9, 23], uncle: true,
      chapters: [
        { title: 'His theory: a deal that fell through', say: [
          'So. What are you selling?',
          { me: 'Nothing, uncle. Holiday.' },
          'Nobody comes here for a holiday. My grandfather came with peppercorns. My father came with a bicycle. You come with an empty bag and a tired face: import-export, and the partner has not turned up. Correct?',
          { me: 'I really only wanted to see the trees that sing.' },
          'Yes, yes. That is what we shall tell your father-in-law.',
        ] },
        { title: 'The bicycle', say: [
          'My father’s bicycle hangs in the back. He sold bread from it. When he had money, he bought a van. He never drove it. He parked the van, polished it, and took the bicycle.',
          { me: 'Why?' },
          'I asked him. He said: “On the bicycle, they call out to me.” … I have three branches now, and an accountant. But on Saturdays I throw the bread myself. In the front, where they can call out.',
        ], effects: { fun: 11, xp: { charm: 6 } } },
      ],
      small: ['Has the partner turned up? No? Eat. A man should not wait on an empty stomach.', 'I have asked around about your import-export. People say you are very discreet.'],
    },
    {
      id: 'siva', name: 'Mr. Siva', look: 'siva', at: [416, 206], act: 'stand', hours: [14.5, 20.5],
      chapters: [
        { title: 'He judges everybody still', say: [
          'Sit. White or black? ... Hm. You looked at the clock before you answered. A witness who looks at the clock has a train.',
          { me: 'You were a judge?' },
          'Thirty-one years. Small claims. Neighbours, dogs, a piano. People think that justice is about murderers. It is about pianos.',
          { ask: 'A man plays every evening from seven to eight. Badly. The neighbour works nights, and sleeps then. Who is right?', replies: [
            ['The one who sleeps', 'So I ruled as well. In 1988. The man sold the piano. I have thought about it ever since.'],
            ['The one who plays', 'Oho. Then nobody sleeps, and nobody can prove that it is music. But I like you for it.'],
          ] },
        ] },
        { title: 'The matter of the piano', after: 'chess', hint: 'First you lose against me. Afterwards people listen better. I have thirty-one years of experience with that.', say: [
          'After I retired I looked him up. The man with the piano. One may do that, when one is nobody again.',
          { me: 'And?' },
          'He opens the door, he knows me at once. He says: “Your Honour, it is ten past seven.” And I thought, now I shall hear something. Then he says: “I was really very bad.” And he puts the kettle on.',
          'He is the one over there, who coughs whenever I am about to lose. Every day since then. We have bought a small piano, for downstairs. It is played from three to four. I checked who works nights.',
        ], effects: { fun: 14, xp: { smarts: 8, charm: 10 } } },
      ],
      small: ['Interesting.', 'He has practised the same waltz for two years. I have adjourned my opinion.'],
      letters: [[10, 'In the matter of the waltz: it was played to the end yesterday, without stopping. The neighbours came out. One of them works nights. She had set an alarm for it. No further questions. Siva']],
    },
  ],
  wares: [
    { id: 'otterdoll', name: 'Otter with a briefcase', price: 14, kg: 0.3, for: 'guddi', note: 'She will name it after somebody in the family, and not say whom.', board: true },
    { id: 'orchid', name: 'Orchid dipped in gold', price: 22, kg: 0.1, for: 'mom', note: 'She will say “why so expensive” and wear it to buy onions.' },
    { id: 'balm', name: 'Six jars of tiger balm', price: 15, kg: 0.4, for: 'uncle', note: 'For the knee, the head, the back and as a topic.' },
    { id: 'jam', name: 'Coconut jam', price: 8, kg: 0.7, for: 'aunty', note: 'It is green. Sushma aunty will have a theory.' },
    { id: 'cable', name: 'Bag of very good cables', price: 19, kg: 0.5, for: 'mobile_shop', note: 'Raju held one up to the light and was silent for a whole minute.' },
  ],
  shop: { at: [290, 182], prompt: 'Look for presents', who: 'The man with the calculator' },
  card: { at: [292, 186], price: 1, words: 'It is thirty-two degrees, and the trees sing. I have not been out in the sun for long. Honestly.', reply: 'The trees sing? Papa asks who pays the electricity. Guddi asks which song. I ask whether you have a hat.' },
  quiet: [
    { id: 'otters', title: 'The delegation', text: 'Eleven heads in a row, past all the banks. They get out, shake themselves dry on somebody’s marble, and look at me as if I had an appointment. A long way behind: one more, with a fish.', at: [650, 192], radius: 80, seconds: 7, hours: [6.9, 9.2], effects: { fun: 20, mood: 'happy' }, cue: 'splash' },
    { id: 'rain', title: 'Behind the rain', text: 'The storm stops as if somebody had turned a tap. For one minute the whole city drips, and nobody has started to talk again.', at: [430, 208], radius: 90, seconds: 6, hours: [17.1, 17.9], effects: { fun: 12, mood: 'happy' }, cue: 'pop' },
    { id: 'market', title: 'Before the shutters', text: 'Ten to six. One shutter goes up, then a second. Somebody puts two hundred stools on the floor, one after the other, and every one of them says the same small word.', at: [470, 200], radius: 80, seconds: 7, hours: [5.3, 6.6], effects: { fun: 14, mood: 'happy' }, cue: 'clank' },
  ],
  bed: { name: 'Bunk four of ten', price: 24, at: [178, 172], prompt: 'Sleep at Ten Bunks, S$24', line: 'Ten bunks, one fan, and nine people who are all pretending to sleep. The tenth is me.', early: 'Bunk seven is already up, and is ironing a shirt by the light of his phone.' },
  groups: [
    { id: 'lunch', roof: true, hours: [[10, 22]], cast: [['officeWhite', 316, 176, 'sit'], ['officeBlue', 344, 176, 'sit'], ['auntieRed', 436, 176, 'sit'], ['uncleShorts', 464, 176, 'sit'], ['student', 498, 176, 'sit']], calls: ['Who took my tissue?', 'Shiok!', 'I am on a diet. After this.', 'Mr. Tan is in the queue.'] },
    { id: 'queue', roof: true, hours: [[11.5, 14.5], [17.5, 21]], cast: [['officeWhite', 340, 166, 'queue'], ['uncleShorts', 352, 170, 'queue'], ['officeBlue', 390, 168, 'queue'], ['student', 402, 172, 'queue']], calls: ['Long queue means good.', 'I do not know what for. I joined.'] },
    { id: 'folders', roof: true, hours: [[9, 12]], cast: [['auntieRed', 466, 208, 'sit'], ['auntieGreen', 498, 208, 'sit']], calls: ['His look like socks.', 'Wash your ears.', 'My grandson, doctor. Still single.'] },
    { id: 'runners', hours: [[6, 9], [18, 21]], cast: [['runner', 620, 232, 'run']], calls: ['Last round!', 'It is only thirty degrees.'] },
    { id: 'lawn', hours: [[19, 21.5]], cast: [['student', 880, 262, 'ground'], ['officeBlue', 900, 268, 'ground'], ['auntieGreen', 968, 264, 'ground']], calls: ['Ssh. Now the purple.', 'I am not crying. It is humid.'] },
  ],
  lanes: [[204, 224], [232, 284], [190, 200]], busy: 22,
};
