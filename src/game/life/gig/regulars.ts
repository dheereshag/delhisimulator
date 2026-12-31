import type { IconId } from '../../art/icons.ts';
import type { Effects } from '../effects.ts';
import type { DishId, DropId } from './goods.ts';

export interface Reply {
  /** Warm always lands. Cheeky pays more, if it lands. */
  tone: 'warm' | 'cheeky';
  /** What Aman says. */
  label: string;
  reply: string;
}

export interface Beat { say: string; options: readonly [Reply, Reply] }

export interface Regular {
  name: string;
  role: string;
  home: DropId;
  likes: readonly DishId[];
  /** Rupees when everything is right, before Charm. */
  tip: number;
  hours?: readonly [open: number, close: number];
  /** The story, one scene each time they meet. */
  beats: readonly Beat[];
  /** For all the evenings after it. */
  after: readonly Beat[];
  /** When a joke falls flat. */
  flat: string;
  /** Handed over with the last scene. */
  gift: { id: string; label: string; icon: IconId; note: string; effects: Effects };
}

function beat(say: string, warm: string, warmReply: string, cheeky: string, cheekyReply: string): Beat {
  return { say, options: [{ tone: 'warm', label: warm, reply: warmReply }, { tone: 'cheeky', label: cheeky, reply: cheekyReply }] };
}

/** For the evenings when nobody should be funny. */
function quiet(say: string, first: string, firstReply: string, second: string, secondReply: string): Beat {
  return { say, options: [{ tone: 'warm', label: first, reply: firstReply }, { tone: 'warm', label: second, reply: secondReply }] };
}

const evening = [17 * 60, 23 * 60] as const;
const night = [19 * 60, 28 * 60] as const;

export const REGULARS = {
  joseph: {
    name: 'Joseph', role: 'The voice of the metro station', home: 'station', likes: ['jalebi', 'chai', 'rolls'], tip: 22,
    beats: [
      beat('Attention please. The breakfast for platform one has arrived. On time. We have no recording for on time.',
        'Then make one. I’ll wait.', 'The next delivery is this young man. Please stand clear of my packet.',
        'Mind the gap between the bill and the tip.', 'That is my line. Fine. Take it. Tell nobody.'),
      beat('Nineteen years I’ve told people which side the doors open. Do you know who says good morning back? The escalator.',
        'Good morning, Joseph.', 'Hm. Good morning. The, ah. Excuse me. Dust in the microphone.',
        'The escalator has been stuck since Diwali.', 'It’s on a break. One of us should be.'),
      beat('Next month they want a computer voice. It doesn’t cough. It also doesn’t know when somebody is lost.',
        'People know your voice. They’ll notice.', 'They’ll notice when it stops. That’s the whole job, son.',
        'Can it say Uttam Nagar?', 'It says Autumn Nagar. I’ve kept the recording for my old age.'),
      beat('There’s a petition. Four hundred signatures. A child wrote “the train uncle” and drew me as a train.',
        'Frame it.', 'It’s on the desk. I’m the blue one.',
        'It’s a good likeness.', 'I have fewer wheels. Otherwise, yes.'),
      beat('I’m staying. They’re keeping the computer for Sundays. Now stand here and listen to platform two.',
        'What’s on platform two?', '“Passenger Aman, thank you for travelling with us.” All four platforms. I practised.',
        'If it’s my full name I’ll faint.', '“Passenger Aman, please do not faint beyond the yellow line.” There. All four platforms.'),
    ],
    after: [
      beat('The next hunger is approaching platform one.', 'It’s hot. Mind your hands.', 'Please mind the hands. Good. I’ll use that.',
        'This meal terminates here.', 'All passengers, kindly alight. Ha.'),
      beat('A lady asked me today if I’m the computer. I said not on weekdays.', 'What did she say?', 'She said I sound kind. I’ve been useless since.',
        'And on Sundays?', 'On Sundays I sit on a bench and correct it.'),
    ],
    flat: 'This joke will not be stopping at this station.',
    gift: { id: 'tape', label: 'Joseph’s announcement', icon: 'gig-tape', note: 'All of platform two knows your name.', effects: { fun: 20, xp: { charm: 25 } } },
  },
  kulkarni: {
    name: 'Mrs. Kulkarni', role: 'Taught geography for 31 years', home: 'colony', likes: ['soup', 'kulfi', 'medicine'], tip: 18,
    beats: [
      beat('You came by the avenue. The ring road is flatter. I taught geography for thirty-one years, I notice.',
        'Yes ma’am. The ring next time.', 'Good. And tuck your shirt in. Not for marks. For me.',
        'The avenue has better potholes.', 'Potholes are landforms too. Full marks.'),
      beat('My daughter orders this for me from Toronto. It takes half an hour. She takes two years.',
        'Tell her the soup asked about her.', 'I’ll tell her. She’ll cry, and then she’ll send ice cream.',
        'I’m faster than the airlines, then.', 'You also don’t lose the luggage.'),
      beat('The ground-floor children have nobody to teach them maps. One of them thinks Rajasthan is a restaurant.',
        'They have a teacher on the fourth floor.', 'I’m retired. … What time do children wake up these days?',
        'To be fair, it’s a good restaurant.', 'Don’t you start.'),
      beat('Eleven students. My dining table is the Bay of Bengal now. Mind the island, that’s somebody’s rusk.',
        'I’m proud of you, ma’am.', 'That is my line. Go, or this will get cold.',
        'I’ll put the soup in the Indian Ocean.', 'It spilled there on Tuesday. We called it a cyclone.'),
      beat('My daughter landed this morning. She’s asleep in there, jet-lagged, in her school blanket. Here. I drew you something.',
        'Is this the whole of Delhi?', 'Every shortcut from here to the station. To scale. You won’t be late again.',
        'Where’s Rajasthan?', 'Next to the sweet shop. The children insisted.'),
    ],
    after: [
      beat('Capital of Meghalaya. Quickly.', 'Shillong, ma’am.', 'Good. Correct answers get the bigger tip.',
        'The one with the momos.', 'Shillong. But I’ll allow the reasoning.'),
      beat('The children made a map of this building. You are on it. A small scooter, going around and around.',
        'Did they draw the helmet?', 'I insisted. No helmet, no map.', 'Is it to scale?', 'They made you bigger than the lift. I let it stand.'),
    ],
    flat: 'See me after class.',
    gift: { id: 'map', label: 'Hand-drawn map', icon: 'gig-map', note: 'Every deadline is 4 minutes longer.', effects: { xp: { riding: 25, smarts: 25 } } },
  },
  colonel: {
    name: 'Colonel Bakshi', role: 'Retired. His stopwatch is not', home: 'garden', likes: ['rolls', 'chai', 'chole'], tip: 20,
    beats: [
      beat('Halt. I timed you. In my regiment that would be a court martial. Or lunch.',
        'I’ll shave a minute off, sir.', 'Don’t shave. Grow a moustache. It cuts the wind.',
        'The food stood at attention all the way.', 'Hm. The chutney has deserted. Dismissed. Good man.'),
      beat('The doctor has banned salt, sugar and shouting. I have given up salt.',
        'And the shouting, sir?', 'THIS IS NOT SHOUTING. … The mynahs have complained. I’ll look into it.',
        'I never saw any fried bread, sir.', 'Correct. There was no fried bread. Whose fried bread? Excellent.'),
      beat('I play chess here with the gardener. I have lost forty-one times. It’s called reconnaissance.',
        'He must be very good.', 'Best mind in the garden. Including the banyan.',
        'When does the attack begin?', 'It began in March. It’s a slow attack.'),
      beat('The gardener’s knees have gone. So now he sits and I water. Not a word to the regiment.',
        'I think they’d salute, sir.', 'Hm. The marigolds do. They stand in rows. Lovely discipline.',
        'Promoted to marigolds, sir?', 'Lateral transfer.'),
      beat('I won. Move thirty-four. Then I saw he’d left his queen out for me.',
        'What did you say to him?', 'Nothing. We set the board again. Here, I won’t be needing this. We don’t time it any more.',
        'A win is a win, sir.', 'No. It was better than a win. Take the watch. We’ve stopped timing things.'),
    ],
    after: [
      beat('No stopwatch. How long did you take?', 'I don’t know, sir.', 'Nor do I. Marvellous, isn’t it.', 'Long enough to miss you, sir.', 'Get out of here.'),
      beat('Score is now fifty-eight to one. He’s letting me have the white pieces.', 'It’s a good garden, sir.', 'It is. Sit a minute if the app allows. … It never does. Go.',
        'And the marigolds?', 'Eleven new recruits. One is a weed. We’re keeping him.'),
    ],
    flat: 'Twenty press-ups. In your mind. Go.',
    gift: { id: 'watch', label: 'The Colonel’s stopwatch', icon: 'gig-watch', note: 'Orders that wait a little longer for you.', effects: { fun: 10, xp: { riding: 40 } } },
  },
  tanvi: {
    name: 'Sister Tanvi', role: 'Night nurse, ward three', home: 'hospital', likes: ['soup', 'momos', 'chai'], tip: 14, hours: night,
    beats: [
      beat('Is it hot? Please say it’s hot. I’ve been standing since yesterday. Which one is today?',
        'It’s hot. Sit for two minutes.', 'Two minutes. … Nobody has offered me two minutes all week.',
        'Today is the one with dinner in it.', 'Then it’s a good one. Write that on the chart.'),
      beat('Bed nine won’t touch hospital food. Bed nine is six years old and has excellent taste. This is for him.',
        'I put an extra one in for him.', 'He says thank you. He says it with his mouth full.',
        'Tell him I accept reviews.', 'Four stars. The fifth is for dessert, he says.'),
      quiet('Don’t be funny tonight. We lost someone. Just stand here a second.',
        'Take your time.', '… Okay. Okay. Thank you. Go home safe. Wear that helmet properly.',
        '(Stand there. Say nothing.)', '… That was the right thing to say. Go home safe, Aman.'),
      beat('Bed nine went home. He walked. Out of the front door. He left his sticker on my card. I’m a Super Dinosaur.',
        'It suits you.', 'It does, doesn’t it. I’m wearing it to the staff meeting.',
        'What do dinosaurs eat?', 'Whatever is still hot at two in the morning.'),
      beat('They’ve made me head of the ward. First order of the ward: riders who come after dark sit down and drink something. Sit.',
        'Yes, Sister.', 'See, he listens. Take these too. Plasters, balm. Your knuckles are a disgrace.',
        'Is that a medical opinion?', 'It’s a dinosaur’s. Drink. And take this box, your knuckles are a disgrace.'),
    ],
    after: [
      beat('Quiet night. I shouldn’t say it. Now it won’t be. Give me that before the bell goes.', 'I hope it stays quiet.', 'It never does. But that’s a nice thing to hope.',
        'I’ll ride away quietly.', 'On that scooter? Bed four asked if it was a helicopter.'),
      beat('Bed nine sent a photo. He’s lost a tooth and he’s holding it like a trophy.', 'Tell him I’m glad.', 'I’ll tell him the momo man says well done.',
        'Tell him I take teeth as tips.', 'He says it’s already sold. Fifty rupees.'),
    ],
    flat: 'I’ve been up for twenty hours. Try that one on the wall.',
    gift: { id: 'kit', label: 'First-aid box', icon: 'gig-kit', note: '+2 HP at the end of every delivery.', effects: { hp: 25 } },
  },
  faizan: {
    name: 'Faizan', role: 'Preparing. Has been for three years', home: 'library', likes: ['rolls', 'chai', 'momos'], tip: 8,
    beats: [
      beat('Slide it under the newspaper. If the librarian sees food she makes a face. I’ve been reading that face for three years.',
        'How’s the studying?', 'Page forty. It has been page forty since August.',
        'One order of reference material.', 'Volume one, paneer. Volume two, chutney.'),
      beat('I can name every river in this country, in order. I haven’t sat next to one.',
        'Which one would you sit by?', 'Nobody has asked me that. It isn’t in the syllabus.',
        'The drain by the market counts.', 'It has a delta. I’ve checked.'),
      beat('The guard’s son couldn’t do fractions. I used my roll. Four equal parts. He got it in a minute. I got no roll.',
        'You’re a good teacher.', 'Don’t say that. I have a timetable. It has colours.',
        'So today you’re on zero-fourths.', 'See, now you’ve got it too.'),
      beat('There are nine of them now. We do maths by the cycle stand. I haven’t opened page forty all week. Should I feel bad?',
        'Do you?', '… No. That’s the strange part.',
        'Page forty isn’t going anywhere.', 'It really isn’t. Nor was I.'),
      beat('I told my father. A real class, with a real board. He went quiet. Then he asked what colour board.',
        'What did you say?', 'Green. He’s sending chalk. Three boxes. Here, my bookmark. I know the way now.',
        'You passed, then.', 'I set the exam now. Everybody passes. Take my bookmark, I’m done with page forty.'),
    ],
    after: [
      beat('Twenty-two students. One of them corrected me today. I went to the cycle stand and danced.', 'That’s the best kind of wrong.', 'I’m going to be wrong again tomorrow. On purpose.',
        'Did the cycles clap?', 'Two bells. A standing ovation, for cycles.'),
      beat('Quick, a scooter goes at forty. A teacher is hungry at a distance of two kilometres. How long?', 'Three minutes.', 'Correct. And you took four. Show your working.',
        'He should have eaten lunch.', 'That’s the answer I’m putting in the book.'),
    ],
    flat: 'Shh. She’s making the face.',
    gift: { id: 'page', label: 'Page forty', icon: 'gig-page', note: 'Folded twice. It worked out.', effects: { xp: { smarts: 60 } } },
  },
  lovely: {
    name: 'Lovely Arora', role: 'Bakes in a very small kitchen', home: 'pg', likes: ['cake', 'jalebi', 'kulfi'], tip: 16,
    beats: [
      beat('Is that the enemy’s cake? Don’t look at me like that, it’s research. I bake too.',
        'So what’s the verdict?', 'Dry. Beautiful, but dry. Like a speech at a wedding.',
        'I’ll put it under office supplies.', 'Put the ice cream there also.'),
      beat('My first real order. A birthday cake for a dog called Captain. I charged too little. I always charge too little.',
        'Charge what it’s worth.', 'Say it again, slower. I’m writing it on the wall.',
        'Did Captain leave a tip?', 'He licked the box flat. That’s five stars.'),
      beat('The oven has died. Three cakes tomorrow. I’m steaming one in a pressure cooker and lying to the other two.',
        'Sushma aunty has an oven. Ask her.', 'Your landlady? The one with the rules? … How nicely?',
        'Call it deconstructed. Add ₹200.', 'Two hundred for one word. You’re wasted on that scooter.'),
      beat('Aunty lent me the oven, and then her opinions. Less sugar. Lower shelf. The cakes are better. I hate it.',
        'She’s like that. It’s how she likes you.', 'I know. Yesterday she tasted one and said “hm”. I haven’t slept.',
        'She charges late fees on compliments.', 'I’m two behind already.'),
      beat('See this sticker? “Lovely’s Cakes”. From tomorrow I’m on your app. You’ll be picking up from me.',
        'I’ll ride like it’s glass.', 'The first slice is for whoever carried all that research. Eat. Tell me. No, don’t tell me.',
        'Do I get the enemy’s rate?', 'You get the first slice. Eat it before I start charging what it’s worth.'),
    ],
    after: [
      beat('Forty orders this week. I had to say no to somebody. I said it. My voice only went up a little.', 'I’m proud of you.', 'Stop, I’ve got icing on my hands and I can’t wipe my eyes.',
        'Say it to me. For practice.', 'No. … Oh, that was easy.'),
      beat('I hired a helper. She’s nineteen, and she charges too little.', 'You know what to tell her.', 'I pointed at the wall. It’s still written there.',
        'The circle of cake.', 'I’m putting that on a box.'),
    ],
    flat: 'I’ve got a knife and a cake here, and I only need one of them.',
    gift: { id: 'lovely', label: 'Lovely’s first sticker', icon: 'gig-sticker', note: 'Lovely’s Cakes is on Zaldi now.', effects: { hp: 15, xp: { charm: 25 } } },
  },
  raghavan: {
    name: 'Dr. Raghavan', role: 'Astronomer, waiting for a clear night', home: 'park', likes: ['chai', 'samosa', 'momos'], tip: 17, hours: evening,
    beats: [
      beat('Careful, that tripod is older than you. I’m looking for Saturn. So far I have smog, a kite and a man drying his vest.',
        'Can I look?', 'Please. That grey is Delhi. Behind it, allegedly, the universe.',
        'Maybe Saturn is on leave.', 'Four billion years of punctuality and it picks this week.'),
      beat('Thirty years at the observatory. They gave me a clock when I retired. As if I didn’t know what time it was.',
        'So what do you do now?', 'I point this at the sky and I wait. The pay is worse. The view is the same.',
        'Is the clock on time?', 'It loses a minute a day. I’m fond of it now.'),
      beat('A boy asked me if stars are the lights on aeroplanes. I said no, older. He said, older than you? I said, slightly.',
        'He sounds sharp.', 'He’s coming tomorrow with his sister. I’ve bought a stool.',
        'Slightly?', 'Only slightly. Some of us burn brighter earlier.'),
      beat('Wind tomorrow. Wind! The sky might open for an hour. I’ve told the children. I’ve told the ice-cream man.',
        'I hope you get your hour.', 'After so many nights an hour is greedy. I’ll take ten minutes.',
        'Shall I tell the smog to leave?', 'Tell it I have seniority.'),
      beat('Leave the food. Quick, here. No, the left eye. There. That’s it. That isn’t a picture, that’s really it.',
        'It has the rings.', 'It had them all along. Some nights you just can’t see through Delhi.',
        'It looks like a sticker.', 'Everybody says that. Then they go quiet. There. Like that.'),
    ],
    after: [
      beat('Nine children tonight, one telescope. I’ve invented the queue. It’s going badly.', 'They’ll remember this.', 'I do. I was in a queue like that, once. Same planet.',
        'Tell them it’s on a schedule.', 'It is on a schedule. It’s the only thing here that is.'),
      beat('Nothing to see tonight. Clouds. Sit, we’ll look at the clouds, then.', 'That one looks like a scooter.', 'That one is a scooter. It’s parked. Lovely thing.',
        'Is there a tip in the clouds?', 'There’s one in my pocket. Take it before it drifts.'),
    ],
    flat: 'That one will take years to reach us.',
    gift: { id: 'saturn', label: 'Sketch of Saturn', icon: 'gig-saturn', note: 'Drawn in pencil, dated, with your initials.', effects: { fun: 35, mood: 'happy' } },
  },
  golu: {
    name: 'Golu', role: 'Nine. Wicketkeeper’s assistant', home: 'maidan', likes: ['kulfi', 'samosa', 'jalebi'], tip: 7, hours: [15 * 60, 21 * 60],
    beats: [
      beat('It’s on my grandpa’s phone. He knows. He doesn’t know. How much is it in one-rupee coins?',
        'Count slowly. I’m in no hurry.', 'One, two, three, that one’s a button, four …',
        'Do you have a tax number?', 'I have a frog.'),
      beat('I’m saving for a bat. A real one, not the plank. I have two hundred and six rupees and a foreign coin.',
        'Put my tip in the bat fund.', 'Then you’re a sponsor. You can’t field but you can clap.',
        'Which country is the coin from?', 'Arcade.'),
      beat('They said I’m too small to open the batting. So I’m the wicketkeeper’s assistant. It’s not a real thing. I made the badge.',
        'It’s a very good badge.', 'I made one for you too. It says SPONSER. I ran out of space for the other O.',
        'What does an assistant do?', 'I stand behind the man who stands behind the man.'),
      beat('Only forty rupees left! And Grandpa found out about the phone. He wasn’t angry. He asked, what flavour?',
        'Your Grandpa sounds nice.', 'He had two. He said it’s for his knees.',
        'So he’s in the gang now.', 'He’s the treasurer.'),
      beat('I got the bat! I opened! I was out first ball! It was the best day of my life!',
        'What did it sound like?', 'Like this. Tok. Grandpa cried. He said it was dust. Here, I don’t need the foreign coin now.',
        'First ball? Very efficient.', 'That’s what Grandpa said! Here, take the arcade coin. For the next one who’s saving.'),
    ],
    after: [
      beat('I made eleven runs! Two were byes, but I ran them very well!', 'Well run, Golu.', 'Grandpa says running is the honest part.', 'Send me your autograph.', 'It’ll cost you an ice cream.'),
      beat('There’s a new kid. He’s small. I told him he can be my assistant.', 'You made him a badge?', 'It has both the Os.', 'The assistant’s assistant.', 'It’s a big department now.'),
    ],
    flat: 'My frog didn’t get it either.',
    gift: { id: 'coin', label: 'Golu’s foreign coin', icon: 'gig-coin', note: 'From the country of Arcade. Lucky.', effects: { fun: 25, mood: 'happy' } },
  },
  bhim: {
    name: 'Bhim', role: 'Wrestler. On almonds, officially', home: 'akhada', likes: ['cake', 'kulfi', 'jalebi'], tip: 19,
    beats: [
      beat('Not so loud. Walk past me. Now turn around. Is it the sweet one? The guru thinks I’m on almonds.',
        'Your secret is safe.', 'Good man. If anyone asks, it’s protein. Brown protein.',
        'It says HAPPY BIRTHDAY BHIM.', 'It’s nobody’s birthday. It just tastes better with writing.'),
      beat('I can lift a man over my head. At home I can’t lift a spoon without my mother weighing me.',
        'She worries.', 'She does. She weighs me and then she feeds me. There’s no strategy.',
        'Which of them is heavier?', 'The spoon. Emotionally.'),
      beat('Semi-final on Sunday. The other fellow has a neck like a gas cylinder. Do I look worried?',
        'You look ready.', 'Say it again. To my knees this time.',
        'You look like a man with a box.', 'If I lose, this is my comfort. If I win, it’s my trophy. Leave it here.'),
      beat('I won! I put him down like Monday morning. Then I helped him up, and he asked where I get my strength. I said, almonds.',
        'You helped him up. That’s the good part.', 'His knee was hurting. He’s a nice fellow. He sells curtains.',
        'And did he believe it?', 'He’s buying five kilos. I feel terrible.'),
      beat('The guru saw the box. He looked at me. I looked at him. He said … is there another fork?',
        'No.', 'Yes. Thirty years he’s been hiding ice cream. We cried a little. Then we did two hundred squats.',
        'So the almonds are a cover story.', 'For the whole wrestling pit. Everybody. It’s mostly cake in here.'),
    ],
    after: [
      beat('Order for eleven. We’ve stopped hiding. The guru calls it “carbohydrate day”.', 'How’s the training?', 'Better. A happy man falls lighter.',
        'Which day is it?', 'Mostly Tuesday. Mostly every day.'),
      beat('The curtain fellow came to train here. He brought cake. He’s one of us.', 'That’s good to hear.', 'Next month I’m helping him hang curtains. He says I’m tall like a ladder.',
        'And the almonds?', 'We throw them for the squirrels. Strong squirrels, now.'),
    ],
    flat: 'I could lift you, you know.',
    gift: { id: 'laddoo', label: 'The guru’s secret sweet', icon: 'gig-laddoo', note: 'Eaten on the spot. Officially an almond.', effects: { energy: 20, xp: { fitness: 60 } } },
  },
  shalini: {
    name: 'Advocate Shalini', role: 'Always on a call', home: 'bharat', likes: ['rolls', 'soup', 'chai'], tip: 21,
    beats: [
      beat('One second, milord. No, not you, you’re the food. Continue, milord.',
        '(No rush, with both hands.)', 'He says no rush. You see, milord? Reasonable men exist.',
        'Objection. It’s getting cold.', 'Sustained. … He’s good. What’s your name?'),
      beat('For the record, what time does your phone say? Louder, please. Thank you. The witness is also a very punctual boy.',
        'Happy to help the court.', 'The court is a man called Suresh, but he appreciates it.',
        'I’d like to see my lawyer.', 'You’re looking at her. That’ll be one roll.'),
      beat('Twelve years on one file. A lane, a wall and a buffalo. The buffalo has passed away. The case has not.',
        'I’m sorry about the buffalo.', 'So am I. She was the only one who turned up to every hearing.',
        'Who inherits the wall?', 'That’s a new case. Don’t say it near a clerk.'),
      beat('The other side’s lawyer orders from the same shop. We got each other’s packets. We’ve now agreed on everything but the wall.',
        'That’s how it should be done.', 'Twelve years, and it needed one wrong paneer roll.',
        'I accept full credit.', 'Noted. Without prejudice.'),
      beat('Look. It’s switched off. No calls. The wall is coming down, they’re putting in a gate. I don’t know what to do with my hands.',
        'Hold the food.', 'Oh. It’s warm. Is it always warm? Here, my card. For one argument, any size.',
        'Your client can plead hungry.', 'My client pleads guilty. Take my card. It’s good for one argument, any size.'),
    ],
    after: [
      beat('I take calls until six now. After that the phone goes in the drawer with the buffalo’s photograph.', 'She’d be proud.', 'She’d chew it. But yes.',
        'I rest my case.', 'You don’t have one. That’s what’s lovely about you.'),
      beat('They named the gate after the buffalo. Both families came. Both brought sweets. The same sweets.', 'I’d like to see that gate.', 'It’s a small gate. It opens both ways. I insisted.',
        'I delivered those sweets.', 'I know. I signed. Without prejudice.'),
    ],
    flat: 'Overruled.',
    gift: { id: 'card', label: 'Shalini’s card', icon: 'gig-card', note: 'Guards read it and wave you through.', effects: { xp: { charm: 60 } } },
  },
  vikram: {
    name: 'Vikram', role: 'Founder. Of something', home: 'chai', likes: ['rolls', 'soup', 'chai'], tip: 11,
    beats: [
      beat('Perfect timing. We’re disrupting walking. Would you pay ninety-nine rupees a month to walk?',
        'I already walk for free.', 'Free. Interesting. Free is a strong price point.',
        'Is there a family plan?', 'Somebody write that down. Family. Plan.'),
      beat('New idea. Delivery by pigeon. You must feel threatened. Be honest.',
        'Is anyone feeding them?', '… Nobody put feeding in the deck.',
        'I’ve met your pigeon. He’s on the tea stall.', 'He’s on a break. We’re a very flat organisation.'),
      beat('We’ve pivoted to silence. An app that does nothing, beautifully. Our best reviews yet. It crashed.',
        'Did you get any quiet?', 'For a minute, when it crashed. I heard a bird. Not one of ours.',
        'How would anyone know it crashed?', 'That was in the reviews.'),
      beat('So it’s only me now. And eleven beanbags. Everybody said scale. Would you take a tip in beanbags?',
        'Sit. Eat first.', 'Eleven advisers I had. Nobody said eat first.',
        'What’s the valuation of a beanbag?', 'Emotionally? High.'),
      beat('I’ve taken a job. In a bank. With a chair. I told them one idea and they clapped. One! I used to give those away.',
        'You look rested.', 'I slept, Aman. For eight hours. It’s incredible, nobody’s disrupting it. Here. For your loyalty.',
        'So you pivoted to a salary.', 'It comes every month! By itself! Here, a share certificate. You believed in us. Sort of.'),
    ],
    after: [
      beat('I suggested the bank give people chairs while they wait. They looked at me like I’d landed.', 'It’s a good idea.', 'It’s eleven beanbags. I had them delivered.',
        'Disruptive.', 'Please. I’m trying to quit.'),
      beat('The pigeon lives with me now. No equity. Just him and me and rice.', 'What’s his name?', 'Series A.', 'Is he full-time?', 'He’s a consultant.'),
    ],
    flat: 'That didn’t test well.',
    gift: { id: 'share', label: 'One share certificate', icon: 'gig-share', note: 'You own 0.1% of eleven beanbags.', effects: { cash: 101, fun: 15 } },
  },
  nani: {
    name: 'Asha and Mithu', role: 'Grandmother, and her parrot', home: 'flats', likes: ['jalebi', 'samosa', 'kulfi'], tip: 15,
    beats: [
      beat('Don’t mind Mithu. He learnt to talk from soap operas. Everything is a betrayal.',
        'Good evening, Mithu.', '“Where were you last night?” … You see. Every day, this.',
        'Tell him I can explain.', '“Too late!” Oh, he likes you. He told the gas man to pack his bags.'),
      beat('He’s learnt the pressure cooker. Three whistles. I’ve switched off the gas four times today. There’s nothing on the gas.',
        'At least the kitchen is safe.', 'Safest kitchen in Delhi, dear. Not one meal.',
        'Has he learnt the bill?', '“Four thousand rupees?!” Yes. He does it very well.'),
      quiet('He’s older than my marriage. My husband taught him hello. So he still says it, in that voice. Around seven, when the key used to turn.',
        'That’s a good voice to keep.', 'Isn’t it. … I say hello back. It’s only polite.',
        'I’ll try to come at seven sometimes.', 'Do. He’ll think it’s company. So will I.'),
      beat('Now he’s learnt your scooter. Phat-phat-phat, at five in the morning. The whole lane comes down for breakfast.',
        'I’m so sorry, Grandma.', 'Don’t be. We had tea. I met people from the third floor.',
        'Does he do the brakes?', 'He screams. So, yes.'),
      beat('Go on, Mithu. Say it. We’ve practised all week.',
        'Say what?', '“Aman! Mind the pothole!” … There. He only nags family. He dropped this for you.',
        'If it’s about last night, I can explain.', '“Aman! Mind the pothole!” … He forgives you. Here, he dropped a feather.'),
    ],
    after: [
      beat('“Too thin! Eat something!” That one’s mine. I say it, he keeps it.', 'He’s got a point.', 'He has. Take one for the road.', 'Tell him he’s one to talk.', '“Betrayal!” … You started that.'),
      beat('He did your scooter at seven today. And then hello. One after the other.', 'Hello, Mithu.', '“Hello.” … Same voice. You’d have liked him.',
        'That’s my whole evening, in one parrot.', 'Mine too, dear.'),
    ],
    flat: '“Betrayal!” … He speaks for both of us.',
    gift: { id: 'feather', label: 'Mithu’s feather', icon: 'gig-feather', note: 'Stuck in the mirror. It nags.', effects: { fun: 25, mood: 'happy' } },
  },
  savita: {
    name: 'Savita', role: 'Night guard and poet', home: 'skyline', likes: ['chai', 'momos', 'samosa'], tip: 12, hours: night,
    beats: [
      beat('Name here. Time here. Purpose here. You’ve written “samosa”. That’s the most honest purpose I’ve had all night.',
        'It’s for you, though.', 'Then I’ll sign it myself. Purpose of guard: samosa.',
        'I could write “mergers”.', 'They all write mergers. Then they ask where the toilet is.'),
      beat('Eleven floors and one chair. They get the floors. I write a little, at night. On the backs of visitor slips.',
        'Read me one.', '“The lift goes up, the lift comes down. It’s the only one here that goes home.” … First draft.',
        'Anything that rhymes with sofa?', 'Loafer. Don’t tempt me, I’m here till six.'),
      beat('The manager found my slips. I thought, there goes the job. He asked if I could do one about the car park.',
        'Will you?', '“Bay forty is empty. Bay forty is always empty. Who are you waiting for, bay forty?” He went very quiet.',
        'Car park is a lot to rhyme.', 'Dark. Bark. Shark. I’ve got a whole list.'),
      beat('I’ve sent six to the Sunday paper. Under my own name. If they don’t print them, you never heard about it.',
        'I heard nothing. Good luck.', 'You’re a bad liar and a good boy. Go.',
        'What’s your rate for autographs?', 'One flask of chai. It’s going up on Sunday.'),
      beat('Page seven. Between the crossword and a sofa sale. Read the name. No. Read it aloud.',
        '“Night Shift”, by Savita.', 'My daughter bought nine copies. The paper man thinks there’s news. This one’s yours.',
        'Fifty per cent off all recliners.', 'ABOVE that. … Yes. That one. That’s me. Keep it, I’ve got eight more.'),
    ],
    after: [
      beat('They want one every month. I’ve asked for a second chair. For the guests in my head.', 'And did they give it?', 'It came yesterday. It has wheels. The poems have got faster.',
        'Put the first poem on a visitor slip.', 'Purpose of visit: metaphor.'),
      beat('Listen. “A boy comes with the dinner, late or soon. He carries it like something from the moon.”', 'Is that me?', 'It’s about the soup. … Of course it’s you.',
        'Late or soon?', 'Soon didn’t rhyme with early.'),
    ],
    flat: 'I’ve written “purpose: jokes”. Entry denied.',
    gift: { id: 'poem', label: 'Page seven', icon: 'gig-poem', note: '“Night Shift”, by Savita. Folded in the wallet.', effects: { fun: 20, xp: { charm: 40 } } },
  },
  harpreet: {
    name: 'Harpreet', role: 'Truck driver, passing through', home: 'milestone', likes: ['chole', 'rolls', 'biryani'], tip: 24, hours: [17 * 60, 26 * 60],
    beats: [
      beat('You found me! I told the app, behind the big truck. There are four big trucks. Mine’s the good-looking one.',
        'I like the peacock on the door.', 'My wife painted it. The other door is mine. We don’t talk about the other door.',
        'The one with the flat tyre?', 'That’s its resting face.'),
      beat('Two days from the port. The sea is full of salt and the highway is full of my cousins.',
        'You must be tired.', 'I was. Then somebody brought me hot food in the middle of nowhere. That’s you.',
        'Which one of them owes you money?', 'Kilometre 200 to kilometre 640.'),
      beat('My girl is in class five. She draws my route every week. She puts our house at the end, and it’s always the same size as the truck.',
        'Which way are you headed?', 'Home. Thursday. I’ll be the one honking like a wedding.',
        'Is it a big truck or a small house?', 'It’s a very big house, my friend. It’s just got two rooms.'),
      beat('Road shut nine hours in the snow. Eleven trucks, one stove, no signal. We all got down and made tea. Best evening of my year.',
        'I wish I’d seen it.', 'I kept looking around for the boy with the bag. I’d have ordered.',
        'Zaldi says snow is no excuse.', 'Send Zaldi. We’ll give him tea too.'),
      beat('Hold out your arms. Apples. From the top of the crate, not the bottom. That’s friendship, that is.',
        'How’s your girl?', 'She drew the map again. There’s a small scooter on it now, halfway. This toy’s from her.',
        'I only carry orders with a receipt.', 'Ha! And this is from my girl. She drew you on the map. Halfway, on a scooter.'),
    ],
    after: [
      beat('Same truck, same spot, new peacock. The old one faded.', 'It looks lovely.', 'She gave it a hat. I didn’t ask.', 'He looks like you.', 'That’s what she said. I look like the tail.'),
      beat('Off to the hills tonight. If you see eleven trucks and one stove, that’s us.', 'Go slowly.', 'Always. There’s a house at the end of the drawing.', 'Bring me back a kilometre.', 'I’ll bring you a cousin.'),
    ],
    flat: 'I’ve heard better from the reverse horn.',
    gift: { id: 'truck', label: 'A small wooden truck', icon: 'gig-truck', note: 'And six apples from the top of the crate.', effects: { groceries: 2, fun: 15 } },
  },
  ira: {
    name: 'Ira', role: 'Puts everything in a chart', home: 'metro', likes: ['golgappa', 'momos', 'kulfi'], tip: 16,
    beats: [
      beat('You’re one point three deviations early. I have a chart of everyone who comes to this gate.',
        'Is it a good chart?', 'You’re the green dot. Try to stay a green dot.',
        'Who’s the worst dot?', 'The lift man. He’s more of a rumour than a dot.'),
      beat('I measured it. People here are eleven per cent happier on puff cart days. Management wants to know who approved the puffs.',
        'Who did?', 'The data. … Me. I did it with my own card.',
        'What happens on ice cream days?', 'We don’t have enough data. Hence the order.'),
      beat('They asked me to find who is least productive. It’s the printer. I wrote forty pages so nobody would notice it’s the printer.',
        'That was kind of you.', 'It’s a very old printer. It’s doing its best.',
        'Did you print them?', 'It took two days. It jammed on its own name.'),
      beat('I made one of myself. Hours here, hours home. It’s meant to be a pie chart. It’s just a circle, Aman.',
        'Then cut a slice tomorrow.', 'A slice. … What do people put in a slice?',
        'At least it’s round.', 'That’s what I told the review. They wrote it down.'),
      beat('It’s still daylight in my chart! I left on time. I walked round the whole ring. There’s a man with a telescope, did you know?',
        'How big is the slice now?', 'Three hours a day. It has colours in it. Here, I printed it. The printer managed.',
        'Did you measure him?', 'I forgot to. I just looked at the sky. Here, I printed you the new chart.'),
    ],
    after: [
      beat('Two slices now. The second one is dance class. I’m in the bottom quartile and I’m delighted.', 'I’d like to see that chart.', 'It goes up and then it falls over. Like me.',
        'Significant?', 'Extremely. P is less than my left foot.'),
      beat('We retired the printer. There was cake. It printed one last page by itself. It said “ready”.', 'That’s beautiful.', 'I’m fine. I’m fine. It’s the toner.',
        'Paper jam in the eyes?', '… Yes. That’s exactly what it is.'),
    ],
    flat: 'I’ll mark that as an outlier.',
    gift: { id: 'chart', label: 'Ira’s pie chart', icon: 'gig-chart', note: 'Three slices. One of them is “food, brought by Aman”.', effects: { xp: { smarts: 50 }, fun: 10 } },
  },
} as const satisfies Record<string, Regular>;

export type RegularId = keyof typeof REGULARS;

export const isRegular = (who: string): who is RegularId => Object.hasOwn(REGULARS, who);
