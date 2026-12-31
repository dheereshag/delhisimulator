import type { Content } from '../content.ts';
import { JAPANESE } from './words.ts';

export const kyoto: Content = {
  words: JAPANESE,
  manners: [
    {
      id: 'washfirst', title: 'First wash, then bathe',
      wrong: [
        { '*': 'Hot water, at last. I walk straight towards it. Seven old men raise one hand each.' },
        'First you wash. There, on the little stool. All of you. Then you may sit in the water with us. It is a bath for people who are already clean.',
        { me: 'Then what is it for?' },
        'For everything else.',
      ],
      ask: 'The big bath steams. You', options: ['Sit on the little stool and scrub first', 'Get in, and wash in there', 'Test it with one foot, loudly'],
      praise: 'I scrub until I am a different colour. One of the seven moves over by exactly one person.', again: 'Seven hands go up. I go back to the little stool.',
    },
    {
      id: 'shoes', title: 'Shoes stay at the step',
      wrong: [
        { '*': 'I am one and a half steps into the tea room when I notice that everybody is looking at my feet. My shoes have brought half of the street with them.' },
        'The floor is made of grass. It has never met a shoe before. It will recover.',
        { me: 'At home we do exactly the same. I do not know what came over me.' },
        'You were looking at the light. People do. Then they walk into the wall.',
      ],
      ask: 'One step up, and the floor changes', options: ['Shoes off, toes towards the door', 'Wipe them very thoroughly', 'Walk on the edges'],
      praise: 'Shoes off, side by side, looking at the door. Mum would have wept. My socks match, too. She would not have believed it.', again: 'The grass floor has met another shoe. Mine.',
    },
  ],
  counters: [
    { id: 'sweets', title: 'Sweets since 1802', prompt: 'Look at the little sweets', at: [220, 172], from: [236, 148], who: 'Mrs. Ono', hours: [9, 18], dishes: [
      { id: 'mochi', name: 'Soft rice cake, pink', price: 220, icon: 'ab-mochi', minutes: 5, rich: 1, protein: 0, fun: 7, hp: 2, line: 'It is like biting a very polite cheek.' },
      { id: 'maple', name: 'Fried leaf. A real leaf', price: 300, icon: 'ab-leaf', minutes: 5, rich: 1.5, protein: 0, fun: 7, hp: 1, line: 'They pickle it for a year, and then they fry it. For a leaf, that is a career.' },
      { id: 'matcha', name: 'Green tea ice', price: 380, icon: 'food-cone', minutes: 8, rich: 1, protein: 0, fun: 8, hp: 1, line: 'It tastes of a lawn. An expensive, well-educated lawn.' },
    ] },
    { id: 'mohan', title: 'Uncle Mohan, sit anywhere', prompt: 'Uncle Mohan’s kitchen', at: [974, 172], from: [972, 148], who: 'Mohan uncle', hours: [11, 22], dishes: [
      { id: 'tofu', name: 'Spinach with tofu', price: 950, icon: 'ab-curry', minutes: 25, rich: 1.5, protein: 2, meal: true, fun: 8, hp: 14, line: 'He could not get our cheese here. For eleven years nobody has noticed. I noticed. I kept quiet.' },
      { id: 'dosa', name: 'Crepe with potatoes', price: 1000, icon: 'food-crepe', minutes: 25, rich: 1.5, protein: 1, meal: true, fun: 10, hp: 12, line: 'As long as my arm, and crisp to the end. In a wooden house, in Kyoto. I am very well looked after by this planet.' },
    ] },
  ],
  deeds: [
    { id: 'rake', title: 'Rake the gravel garden', prompt: 'Take the rake', at: [904, 238], minutes: 30, act: 'rake', hours: [6, 18], effects: { fun: 20, mood: 'happy', xp: { smarts: 6 } }, lines: ['Every line without lifting the rake, and out backwards without a footprint. Then a crow landed in it. The monk laughed until he had to sit down.', 'For half an hour I thought about nothing but where not to stand.'], sorry: 'I have raked myself into a corner. The monk brought me tea there. He says that he spent most of his first year in that corner.' },
    { id: 'bath', title: 'Boil gently with seven old men', prompt: 'Go into the bath house, ¥520', at: [430, 172], price: 520, minutes: 60, hours: [14, 24], manner: 'washfirst', cue: 'splash', effects: { fun: 16, energy: 14, hp: 8, mood: 'happy' }, lines: ['Forty-two degrees. For the first minute I was a tea bag. After that I had no edges at all.', 'Nobody talks. Somebody sighs, and it goes once round the bath like a wave in a stadium.', 'There is a mountain painted on the wall, so that people have something to look at besides each other. It works.'] },
    { id: 'tea', title: 'Sit for a bowl of tea', prompt: 'Go into the tea room, ¥900', at: [331, 172], price: 900, minutes: 45, hours: [10, 17], manner: 'shoes', cue: 'pour', effects: { fun: 13, mood: 'happy', xp: { charm: 6 } }, lines: ['She turned the bowl twice, so that its best side looked at me. I turned it back, so that it looked at her. Nobody had told me to. She put a hand on her heart.', 'Three and a half sips. The preparation took forty minutes. Raghu does it the other way round, and is also right.'] },
    { id: 'feet', title: 'Put your feet in hot water', prompt: 'Sit down and put your feet in', at: [456, 222], minutes: 20, effects: { fun: 9, energy: 8, hp: 2 }, lines: ['Free of charge, day and night, for anybody with feet. I am moving here from the ankles down.', 'A businessman, two children and I, all looking at our toes. It is hard to be important with your trousers rolled up.'] },
    { id: 'bell', title: 'Strike the old bell once', prompt: 'Strike the bell', at: [1016, 222], minutes: 5, cue: 'bell', hours: [6, 18], effects: { fun: 7, mood: 'happy' }, lines: ['One stroke. It goes on for so long that you start to wonder whether it is still the bell, or already you.', 'You are supposed to listen until you cannot hear it any more. I am not sure that I have finished.'] },
    { id: 'path', title: 'Walk into the bamboo', prompt: 'Follow the path a little way', at: [79, 170], minutes: 25, effects: { fun: 9, xp: { fitness: 6 } }, lines: ['Green above, green beside, green light on my hands. I look like a ghost who eats his vegetables.', 'It grows a metre a day in May, a sign says. You could sit down with a sandwich and be overtaken.'] },
    { id: 'leaves', title: 'Look at red leaves properly', prompt: 'Stand under the red tree', at: [564, 262], seasons: ['autumn'], minutes: 25, effects: { fun: 14, mood: 'happy' }, lines: ['There is a word for going out only to look at leaves, and trains with extra carriages for it. In Delhi I would need a reason.'] },
    { id: 'petals', title: 'Try to catch a petal', prompt: 'Try to catch a petal', at: [564, 262], seasons: ['spring'], minutes: 15, effects: { fun: 14 }, lines: ['It is harder than cricket. A small girl caught four, looked at me, and gave me one. I have put it into my passport.'] },
    { id: 'snowbridge', title: 'Listen to snow on the bridge', prompt: 'Stand on the bridge in the snow', at: [654, 216], seasons: ['winter'], minutes: 15, effects: { fun: 14, mood: 'happy' }, lines: ['The river goes on talking, and everything else has stopped. I had not known that snow was mostly a sound that is missing.'] },
  ],
  people: [
    {
      id: 'setsuko', name: 'Nakahara Setsuko', look: 'setsuko', at: [500, 188], act: 'sweep', hours: [8, 24],
      chapters: [
        { title: 'She used to drive the 205', say: [
          'You looked left and right before crossing my doorstep. I approve. I drove the number 205 bus for thirty-three years.',
          { me: 'And now you have a bath house?' },
          'It was my father’s. When he died, there were four baths in this quarter. Now there is mine. I had a pension, and a bad hip, and I thought: who will heat the water? So I looked round. There was nobody else in the room.',
          { ask: 'Do you know why a bath house must have a tall chimney?', replies: [
            ['“For the smoke”', 'So say the engineers. It is so that an old man, three streets away, with nobody to talk to, can look out and see that it is warm somewhere.'],
            ['“So that people find it”', 'You would have made a good driver. Yes. So that they find it.'],
          ] },
        ] },
        { title: 'Mr. Hoshino’s slippers', after: 'bath', hint: 'You are still dusty. First go in. Then we talk.', say: [
          'Better. Now you look like somebody’s son.',
          'See the slippers on the top shelf? Mr. Hoshino’s. Every day at four. One day he did not come at four. At ten past four I put on my coat.',
          { me: 'And?' },
          'On his kitchen floor. Two ribs, and very angry. If I had closed the bath when they told me to close it, nobody would have known what four o’clock was.',
          { '*': 'She sweeps for a while. There is nothing left there to sweep.' },
          'They ask me what it earns. I say: it earns four o’clock.',
        ], effects: { fun: 8, xp: { charm: 10 } } },
        { title: 'Next stop', after: 'feet', hint: 'My hip wants to sit, and so do you. Try the foot bath, and then come back.', say: [
          'Sit, sit. I will show you something that I do when nobody is here.',
          { '*': 'She stands behind the counter, takes hold of an invisible wheel, and says with a deep, calm voice that fills the whole room:' },
          '“Next stop, Willow Bridge. Please mind the step. Please do not forget your umbrella. Please take care of yourself on the way home.”',
          { me: 'Did you always say that last one?' },
          'It was not in the rules. In thirty-three years, one complaint. He said that it had made him cry before a meeting.',
          'You will say it to somebody. In your office. On that scooter. It costs nothing, and there is always a next stop.',
        ], effects: { fun: 14, xp: { charm: 14 } }, board: 'ticket' },
      ],
      small: ['Five to four. Watch the corner. … There. Mr. Hoshino. Good.', 'The water is forty-two degrees, and the news is on in the changing room. We argue about it. It keeps the heart going.'],
      letters: [[4, 'Willow Bridge writes to Delhi. Somebody has left a sock here, size 42. I have hung it on the wall with a sign: “Will come back for it.” Please mind the step. Setsuko'], [16, 'A young couple want to learn how to heat the water. He is afraid of the boiler, and she is not. So it will work. I have told them about the four o’clock. Setsuko']],
    },
    {
      id: 'ritsu', name: 'Brother Ritsu', look: 'ritsu', at: [812, 206], act: 'sweep', hours: [6, 18],
      chapters: [
        { title: 'He rakes the gravel', say: [
          'Good morning. Please do not admire it yet. It is not finished.',
          { me: 'When is it finished?' },
          'In about eleven minutes. Then a leaf falls. Then I start again. It is a very safe job.',
          { ask: 'There are fifteen stones. Everybody counts. How many do you see?', replies: [
            ['“Fourteen”', 'Everybody sees fourteen, wherever they stand. One is always behind another. People get quite angry about it. Accountants above all.'],
            ['“I have not counted”', 'Then you are further than I was in my third year.'],
          ] },
        ] },
        { title: 'Before this he sold insurance', after: 'rake', hint: 'Take the rake once. I will tell you more when you have been in the corner.', say: [
          'I sold life insurance. In Osaka. I was excellent. Nobody has ever left my office without being afraid.',
          { me: 'And then you were called?' },
          'I was rained on. I ran in here to keep my papers dry. An old man was raking gravel in the rain. In the rain! I told him that it made no sense. He said: “No. Would you hold this for a moment?”',
          'And he gave me the rake, and went in to have his soup. That was nineteen years ago.',
          { me: 'Did he come back?' },
          'He is standing behind the paper door and wants to know whether you would like some.',
        ], effects: { fun: 14, mood: 'happy', xp: { charm: 8 } } },
      ],
      small: ['The leaf has fallen. Good. I was beginning to feel proud.', 'Yes, yes, the crow. He does it on purpose. We are both learning.'],
      letters: [[12, 'A tourist told me today that she could see all fifteen. She was about four years old and lay on her back. I have written to the head temple. Ritsu']],
    },
    {
      id: 'mohan', name: 'Mohan uncle', look: 'mohan', at: [946, 196], act: 'stand', hours: [10, 23], uncle: true,
      chapters: [
        { title: 'His theory: your doctor sent you', say: [
          'Blood pressure?',
          { me: 'Sorry?' },
          'Or sugar. The young ones come to Kyoto when the doctor has said “go somewhere quiet”. I had both. I came for two weeks, in 2008. You see how quiet I am.',
          { me: 'I am only a tourist, uncle.' },
          'Good, good. Denial. I also had that. Spinach, for you.',
        ] },
        { title: 'The temple next door', say: [
          'Eleven years. The monks come on Thursdays. No onion, no garlic, no chilli. I thought: what is left? What am I, a hospital?',
          'And then I tasted a carrot. Do you understand? Forty-six years old, two restaurants, a diploma. And I had never tasted a carrot.',
          { me: 'And the blood pressure?' },
          'Gone. Now my wife has it. She has seen the bookkeeping.',
        ], effects: { fun: 9, xp: { cooking: 12 } } },
      ],
      small: ['Colour is better today. Tongue out. Good. Now eat.', 'You came back! For the carrot, I suppose.'],
    },
  ],
  wares: [
    { id: 'chime', name: 'Glass wind chime', price: 1400, kg: 0.3, for: 'mom', note: 'For the kitchen window. When it rings, somebody has left a door open, and she will know who.', board: true },
    { id: 'fan', name: 'Folding fan', price: 1200, kg: 0.1, for: 'aunty', note: 'She will never again need words to end a conversation.' },
    { id: 'teatin', name: 'Tin of green tea', price: 1500, kg: 0.3, for: 'chai_tapri', note: 'He will look at it for a long time and then ask where the milk goes.' },
    { id: 'brush', name: 'Writing brush and ink', price: 1300, kg: 0.3, for: 'neha', note: 'One stroke, and no undo. She will either love it or file a bug.' },
    { id: 'crane', name: 'Box of folding paper', price: 500, kg: 0.2, for: 'guddi', note: 'A thousand cranes grant one wish. She has three wishes, and has asked about a discount.' },
  ],
  shop: { at: [254, 176], prompt: 'Look at small beautiful things', who: 'Mrs. Ono’s grandson' },
  card: { at: [172, 180], price: 150, words: 'I have sat in a very hot bath with seven old men. I am fine. I am extremely clean.', reply: 'Seven old men? Whose fathers are they? Your Papa has read it twice, and now he wants a bigger bucket.' },
  quiet: [
    { id: 'bamboo', title: 'The bamboo knocks', text: 'The wind comes over the hill, and all of it leans and knocks and creaks, like a ship with a thousand masts. At the end, somebody sneezes.', at: [79, 188], radius: 48, seconds: 8, effects: { fun: 12, mood: 'happy' }, cue: 'whoosh' },
    { id: 'fifteen', title: 'The fifteenth stone', text: 'If you crouch at the corner post, very low, exactly here, the fifteenth stone looks out from behind the third. Brother Ritsu sees me see it. He puts a finger on his lips.', at: [734, 240], radius: 16, seconds: 6, needs: 'ritsu', effects: { fun: 18, xp: { smarts: 14 } }, cue: 'quest' },
  ],
  bed: { name: 'A mat above the bath house', price: 3200, at: [486, 174], prompt: 'Sleep above the bath house, ¥3,200', line: 'A mat, a quilt, a paper lamp. Below me the last bath runs out with a long, contented noise.', early: 'Setsuko is already splitting wood. She says good morning to each log.' },
  groups: [
    { id: 'steps', roof: true, hours: [[14, 23]], cast: [['elder', 412, 178, 'talk'], ['elder', 426, 180, 'talk']], calls: ['Hotter yesterday.', 'You say that every day.'] },
    { id: 'soak', roof: true, hours: [[9, 22]], cast: [['suitGrey', 442, 204, 'sit'], ['schoolGirl', 472, 204, 'sit']], calls: ['My feet are on holiday.', 'Do not look at my toes.'] },
    { id: 'visitors', hours: [[9, 18]], cast: [['robeBlue', 340, 206, 'pose'], ['robePink', 358, 210, 'pose'], ['coatBeige', 384, 224, 'back']], calls: ['One more. Eyes open.', 'I cannot sit down in this.', 'Now one with the bridge.'] },
    { id: 'garden', hours: [[8, 18]], cast: [['coatRed', 772, 262, 'back'], ['elder', 800, 260, 'sit']], calls: ['Fourteen. I counted twice.', 'Ssh.'] },
  ],
  lanes: [[196, 200], [232, 286], [250, 284]], busy: 16,
};
