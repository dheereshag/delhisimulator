import type { DropId } from './goods.ts';

export interface Trip {
  /** On getting on. */
  hop: string;
  /** Said along the way, in order. */
  talk: readonly string[];
  /** On getting off, if it was a good ride and if it wasn't. */
  good: string;
  bad: string;
}

export interface Passenger {
  name: string;
  /** Where they usually want to go. */
  to: readonly DropId[];
  from: readonly DropId[];
  /** Up to this much on top for a smooth ride. */
  tip: number;
  /** What a bump, a fright and a red light bring out of them. */
  jolt: readonly string[];
  scare: readonly string[];
  red: string;
  trips: readonly Trip[];
  /** Every ride after those. Three of the lines at a time. */
  usual: Trip;
}

const offices = ['chai', 'metro', 'sector', 'bharat', 'skyline'] as const;
const homes = ['colony', 'pg', 'flats'] as const;

export const PASSENGERS = {
  khanna: {
    name: 'Mr. Khanna', from: homes, to: ['station', 'library', 'garden'], tip: 28,
    jolt: ['That one I’d have gone around.', 'Left! It was on the LEFT!', 'In 1979 this was a smooth road. I was also smooth.'],
    scare: ['BRAKES! Oh. You did. Good boy.', 'I’ve closed my eyes. Tell me when.'], red: 'That was red! Red! I’m a taxpayer!',
    trips: [
      { hop: 'I know a shorter way. I’ll guide you. Go.', talk: ['Left from here. No? All right. The longer way.', 'I drove for forty years. Never one scratch. Some dents.', 'You’re in the wrong gear. You don’t have gears? That’s the problem.', 'My wife says I shouldn’t comment. She said it for eleven kilometres.', 'That building used to be a field. That field used to be a pond. I used to be thin.'], good: 'Not bad. Next time we’ll take my way. It’s shorter.', bad: 'You see? This is what happens when nobody takes the left.' },
      { hop: 'You again! Good. I’ve drawn the route. On a napkin.', talk: ['The napkin says straight. I agree with the napkin.', 'I’ve told the building about you. I said, he listens. Mostly.', 'My son sends me a car with a driver. The driver doesn’t say a word. It’s like being posted.', 'Faster? No. Slower. No. This is right. Keep it like this.'], good: 'Eleven minutes! The napkin said fourteen. I’m keeping this napkin.', bad: 'The napkin was right. The napkin is always right.' },
      { hop: 'No directions today. I promised my wife. Drive.', talk: ['…', '… Hm.', '… I’m not saying anything. But you know. That left.', 'You took it! You took the LEFT!'], good: 'It was shorter! Forty years I’ve been saying! Come here, let me shake that hand.', bad: 'It was shorter. It was also worse. Don’t tell my wife.' },
    ],
    usual: {
      hop: 'Same rider, same napkin. I’ve laminated it.',
      talk: ['I don’t give directions any more. I give hints. There’s a hint coming up on the left.', 'My wife asked how the ride was. I said, quiet. She said, were you asleep?', 'They’ve put a new signal there. In my day we looked at each other and somebody was brave.', 'I sat in my old car yesterday. In the garage. I went nowhere and I still missed the turn.', 'The neighbour’s boy is learning to drive. I’m helping. He has asked me to stop helping.', 'You take that bend better than I did. Don’t tell anyone. Forget I told you.'],
      good: 'Ten out of ten. Fine, nine. I’m keeping one in case you get proud.', bad: 'I counted the bumps. I won’t say the number. It’s on the napkin.',
    },
  },
  zoya: {
    name: 'Zoya', from: ['pg', 'flats', 'station'], to: ['skyline', 'metro', 'bazaar'], tip: 24,
    jolt: ['And we’re back after that short break.', 'That’s my jingle ruined. Again from the top.', 'Pothole says hello, Delhi!'],
    scare: ['Live! We are very much LIVE!', 'I’m using that scream on air.'], red: 'Traffic update: it’s us. We’re the update.',
    trips: [
      { hop: 'I’m on air in nine minutes. Mind if I warm up? Good morrrning Delhi!', talk: ['The temperature is a number and I can feel every bit of it.', 'This one goes out to the man in the yellow rickshaw who is singing. Sir, don’t stop.', 'Was that funny? Be honest. No, don’t. Drive.', 'My mother listens to the show. She rings in as a caller. She gives a false name. It’s her name.'], good: 'And on time! Listen at nine. I’ll say something about a scooter.', bad: 'I’m going to be on air with helmet hair and a story. Fine. Thank you. I think.' },
      { hop: 'You’re famous! Someone rang in asking for “the scooter boy”. It was my mother.', talk: ['She wants to know if you’re eating.', 'I said I’d ask on air. I’m asking now. Delhi is waiting.', 'They’ve offered me the morning slot. It’s all ads for cement. But it’s mine.', 'Say something into this. Anything. … That was a horn. Perfect.'], good: 'Morning slot starts Monday. First song’s for you. It’s about cement.', bad: 'I’m still putting you on air. As a warning.' },
    ],
    usual: {
      hop: 'Scooter boy! You’re a segment now. Every morning, eight fifteen.',
      talk: ['They play a horn when I say your name. It isn’t even your horn. I complained.', 'A man rang in to propose to his wife. They’ve been married thirty years. He’d forgotten to ask.', 'My mother has stopped giving a false name. Now she gives mine.', 'Today’s topic is “what have you lost in a taxi?” Somebody said, eleven years.', 'I talk for four hours and then I can’t order a sandwich. I just point.', 'Listen. Bus, bell, argument, somebody singing. I could put that on air and go home.'],
      good: 'That was smoother than any song I’ve played today.', bad: 'And that, Delhi, was the traffic report. From inside the traffic.',
    },
  },
  sahil: {
    name: 'Sahil', from: ['flats', 'colony', 'akhada'], to: ['garden', 'maidan'], tip: 40,
    jolt: ['The turban! THE TURBAN!', 'My mother pressed this!', 'There are four hundred people waiting for this knee.'],
    scare: ['I haven’t even had the good part yet!', 'Not today, not today, not today!'], red: 'It’s an emergency! It’s a wedding! It’s the same thing!',
    trips: [
      { hop: 'I’m the groom! I’m meant to arrive on a horse! The horse is ASLEEP! Go, go, GO!', talk: ['Eleven weddings that horse has done this week. I don’t even blame him.', 'Is my moustache straight? It’s drawn on. Don’t tell her. She drew it.', 'What if I forget the words? There are no words? I just walk? I’ve practised words!', 'She asked for a small wedding. We cut it down to four hundred.', 'I met her in a queue. We both let the other one go first. The counter closed.'], good: 'I can hear the drums! Come and eat! I mean it! Ask for the groom!', bad: 'I’ve arrived sideways, but I’ve arrived. Come and eat. Everyone must hear this story.' },
      { hop: 'You! It’s me! The groom! I look different without the horse.', talk: ['We tell everybody about you. You get faster every time.', 'She says I still let everyone go first. We’ve missed two films.', 'The moustache is real now. It took five weeks. Feel free to notice.', 'I’m taking her sweets. No reason. That’s the whole reason.'], good: 'Here, these are from her. She says thank you for bringing me. She’s still sure.', bad: 'The sweets are a different shape. She’ll laugh. She laughs at everything. It’s why I’m here.' },
    ],
    usual: {
      hop: 'It’s me! The groom! Fine, the husband. I’m still getting used to it.',
      talk: ['We had our first argument. It was about who should say sorry first. We both won.', 'I’ve learnt one dish. She ate it with a straight face. That’s love. It’s also a skill.', 'The horse was at another wedding on our road. He looked away first.', 'Four hundred guests, and I’m still writing the thank-you notes. I’ve reached the letter D.', 'She hums when she’s working something out. I’ve started leaving crosswords around the house.', 'We’re saving for a fridge. On Saturdays we go and visit it.'],
      good: 'On time again! She’s going to think I’m a person who is on time.', bad: 'I’ll say it was windy. It’s always windy. She never asks where.',
    },
  },
  kabir: {
    name: 'Kabir', from: ['station', 'pg'], to: ['garden', 'maidan', 'skyline'], tip: 18,
    jolt: ['Aaargh! … Sorry. Reflex. I get paid for that one.', 'That’s how I’d fall, actually. Good rhythm.', 'I’ll do it again for the wide shot.'],
    scare: ['If I go, tell them I did my own stunts!', 'CUT! Cut! Oh, it’s real.'], red: 'In the film we’d have a helicopter for that.',
    trips: [
      { hop: 'I’m dying at four o’clock. I’m an extra. Don’t look so sad, it’s a good death.', talk: ['I’ve died in forty-one films. Mostly in the second half.', 'Last week I was a body. Today I’m a body with a line. The line is “No”.', 'No. … No? … NO! Which one?', 'My mother pauses the film, points at a foot and tells the neighbours it’s mine.', 'The hero and I share a birthday. He doesn’t know. I sent a card.'], good: 'I’m going to use this. The wind. The hope. Come to the premiere. Watch the left side.', bad: 'I arrive already looking dead. They’ll save on make-up. Thank you.' },
      { hop: 'They kept my line! I say “No” and then it cuts to a mountain.', talk: ['My mother has seen it six times. She says no along with me.', 'The director said I’ve got a very believable face for falling.', 'Next month I’m a waiter who LIVES. It’s a big step.', 'I may need to learn to carry a tray. You carry things. Any advice?'], good: '“Keep it level and don’t look at the soup.” That’s the character. That’s HIM.', bad: 'I’ve just learnt how not to carry a tray. That’s also research.' },
    ],
    usual: {
      hop: 'Good news. It’s a hospital scene. I’m the one who gets better.',
      talk: ['Seven takes. I got better seven times. My mother has asked for all of them.', 'The hero asked me my name today. I’d prepared for years. I said, “No.”', 'Next week I’m on a jury. I have to look as if I’ve understood. That’s range.', 'People wave at me in the market now. They don’t know why. Nor do I. We all wave.', 'I practise falling at home, on the sofa. The sofa has started to lean the other way.', 'The director says I’m the best tree he has worked with. I was a tree on Tuesday.'],
      good: 'Cut. Perfect. No notes. I’ve always wanted to say that.', bad: 'I’d like to do that one again without the road.',
    },
  },
  pillai: {
    name: 'Mrs. Pillai', from: ['colony', 'hospital'], to: ['garden', 'park', 'station'], tip: 26,
    jolt: ['Wheee! Is there another one?', 'My doctor said no salt. He didn’t say anything about this.', 'Again! No? Pity.'],
    scare: ['Oh, that was CLOSE. Very good.', 'Did you see his face? I waved.'], red: 'We went through red! At my age! Don’t tell the children.',
    trips: [
      { hop: 'I’m seventy-one and I’ve never been on one of these. Does it go fast?', talk: ['My husband said they were dangerous. He was a very careful man. He slipped on a banana. He’s fine.', 'Is this the fastest? There’s a boy on a bicycle beside us. Beat him.', 'I can feel my ears! I’d forgotten I had them on.', 'Fifty years I’ve sat in the back seat with the windows up. FIFTY.'], good: 'Again. Go around once more. No? Then tomorrow. I’ve got a list of places now.', bad: 'I’m going to have such a bruise. I’m going to show EVERYBODY.' },
      { hop: 'I bought a helmet! It’s got a flame on it. The boy said it’s for teenagers. I said, wrap it.', talk: ['My daughter found the helmet. We’ve said it’s for gardening.', 'I’m making a list. The river, the airport, the place with the big slide.', 'Do the horn. DO THE HORN.', 'You should bring your mother on this. Does she know what she’s missing?'], good: 'That’s two off the list. Call your mother, Aman. Today. Not for me. For the horn.', bad: 'The helmet works! I’ve tested it! Call your mother, tell her you’re all right.' },
      { hop: 'This is my husband. He’s going to watch. Wave, Venu! He’s not waving. He’s gripping.', talk: ['He’s bought a helmet too. He says it’s for me. It’s size large.', 'He was a pilot, you know. Forty years. He’s frightened of scooters.', 'I told him: no windows, Venu. That’s the point of it.', 'He asked if there’s a seat belt. I said yes. Me.'], good: 'He’s going to try it on Sunday. Slowly. He’ll want to file a flight plan.', bad: 'He saw that. He SAW that. He’s gone back in for the second helmet.' },
    ],
    usual: {
      hop: 'Helmet, check. List, check. Husband, in the taxi behind us. He insisted.',
      talk: ['We did the big slide. He held my bag. Then he wanted a go.', 'I put a star next to every place on the list. One of them is just a very good bench.', 'I’ve taken up whistling. It’s going badly. Listen. … You see?', 'My daughter asked who the child is in this house. Venu and I both put our hands up.', 'When I was a girl I raced a train on my bicycle. It was stopping at the station. I still won.', 'Is that a hump? Go over it. I like it when my stomach stays behind.'],
      good: 'That’s a star. I’m writing down “the road itself”.', bad: 'Wonderful! Terrible! Put it on the list twice!',
    },
  },
  tripathi: {
    name: 'Mr. Tripathi', from: ['metro', 'library'], to: ['station', 'colony'], tip: 17,
    jolt: ['One in nine. We’re on schedule.', 'That raises it to four per cent.', 'Expected. Unwelcome, but expected.'],
    scare: ['STATISTICALLY that was very rare!', 'I’d like to leave the sample!'], red: 'Eleven per cent don’t get away with that. I’m rounding down.',
    trips: [
      { hop: 'Before we begin: the chance of anything happening is two point one per cent. Proceed.', talk: ['Everybody is afraid of sharks. It’s the stairs. It has always been the stairs.', 'I’ve calculated the best day to leave the house. It was a Wednesday in 2009.', 'You’re at three per cent now. It’s the cow. The cow is a wild card.', 'My wife asked if I love her. I said, with high confidence. I slept on the sofa. Predictable.'], good: 'Nothing happened. Again. You know, that’s most of life. Nobody publishes it.', bad: 'Something happened! At last! Do you know how long I’ve been waiting for a data point?' },
      { hop: 'I told her “certainly” this time. Not “with high confidence”. Certainly.', talk: ['She dropped a cup.', 'I’ve stopped doing the numbers at breakfast. My tea is hotter.', 'I still do them for traffic. I’m not a madman.', 'What are the chances we’d meet twice? Don’t say it. … One in three hundred and six.'], good: 'Zero incidents. I’m going to round that up to a very nice day.', bad: 'I’d put that ride in the top decile. For incident.' },
    ],
    usual: {
      hop: 'We’ve now met so often that I’ve stopped calling it chance.',
      talk: ['I used the word “lovely” at work. There was a silence. Then somebody wrote it down.', 'I’ve moved to the ground floor because of the stairs. Now it’s the rug.', 'I bought a lottery ticket. I know. I KNOW. My wife chose the numbers. It was very nice.', 'That driver didn’t signal. Sixty per cent don’t. I’ve stopped taking it personally.', 'We danced in the kitchen. Risk of injury, moderate. I’d do it again.', 'By my estimate this is the good part of my day. The margin is small. It’s still this.'],
      good: 'Nothing to report. I’ll report that.', bad: 'I’m going to need a second page for that ride.',
    },
  },
  banne: {
    name: 'Maestro Karamat', from: ['bazaar', 'flats'], to: ['garden', 'park', 'colony'], tip: 25,
    jolt: ['Ah! The off-beat!', 'Dha! … No. That one was late.', 'Even the road is improvising today.'],
    scare: ['TA! Too fast, this is a slow piece!', 'That was a rest, not an ending, I hope!'], red: 'One does not rush the pause.',
    trips: [
      { hop: 'May I keep time on your shoulders? The engine is in seven.', talk: ['Dha dhin dhin dha. Your left shoulder is flat.', 'You brake on the fourth beat. Interesting. Most people brake in fear.', 'I taught for forty years. The best student was a tin roof in July.', 'Listen. Horn, horn, bell, dog. That’s a whole composition.'], good: 'And one. We land exactly on the one. Beautiful. Did you hear it? You did that.', bad: 'We arrived somewhere between two beats. It’s very modern. I didn’t like it.' },
      { hop: 'I’ve written it down. For drums, scooter and one dog.', talk: ['There’s a part for you. You don’t have to do anything. Just misfire.', 'My hands aren’t what they were. So I play slower. People say it’s deeper. It’s arthritis.', 'Horn. Now. … YES. That was the bit.', 'My father taught me on a biscuit tin. I still have the tin. The biscuits were good too.'], good: 'We play it on Sunday. You’ll hear a phut in the second half. That’s your name.', bad: 'I’ll have to rewrite the ending. Everybody falls over in this one.' },
    ],
    usual: {
      hop: 'Ah, the engine’s still in seven. I’ve brought biscuits. They’re for the rests.',
      talk: ['I have a new student. She’s six. She only plays loud. I’ve waited years for one like that.', 'Do you hear the pressure cookers? Three houses, three tempos. By eight o’clock they agree.', 'They asked me to play at a bank. A bank! They clapped on the wrong beat, but they clapped.', 'My wife says I tap in my sleep. She says the slow parts are better.', 'A good rhythm is like a good road. You only notice it when somebody digs it up.', 'The tin roof is gone. It’s concrete now. July makes no sound any more, so I hum it.'],
      good: 'We all came in together. You, me and that truck. One doesn’t get that often.', bad: 'Well. Nobody can say it lacked percussion.',
    },
  },
  dev: {
    name: 'Dev', from: ['station', 'garden'], to: ['colony', 'library', 'park'], tip: 30,
    jolt: ['… Ow.', '… I noticed that.', '… Breathing through it.'],
    scare: ['… AAH. … Excuse me.', '… The now. Too much of the now.'], red: '… That was a red one.',
    trips: [
      { hop: 'I’m on silence until Sunday. This counts as writing.', talk: ['…', '(He is smiling. You can feel it.)', '…', '(He points at a bird. It’s a good bird.)'], good: '(He bows. He tips very well. He gives a small thumbs up, which may be cheating.)', bad: '(He gets off. He breathes for a long time. He tips anyway. He is a better man than most.)' },
      { hop: 'IT’S SUNDAY! WELL, IT WAS! I HAVE SO MUCH TO SAY!', talk: ['There was a man next to me who snored in Sanskrit, I’m sure of it.', 'I thought about soup for four days. Not in a deep way. Just soup.', 'You know what I missed? Saying “hey”. Hey! HEY!', 'I found inner peace and then I lost it at the shoe rack. Someone had taken my left one.'], good: 'That was wonderful, and I heard every word I said.', bad: 'HEY! See? I’ve been saving that one up!' },
    ],
    usual: {
      hop: 'This week I may only say nice things. It’s a new course. It’s harder.',
      talk: ['That is a … that’s a very confident bus.', 'I like your elbows. Sorry. I’ve already used up the easy ones.', 'The man who took my shoe brought it back. He’d had it mended. I don’t know what to do with that.', 'I can sit still for an hour now. Then I can’t walk for ten minutes. It balances.', 'I told my boss he has a calming stapler. He’s given me the week off. It’s lovely.', 'Everything passes. Especially that rickshaw. Look at him go.'],
      good: 'Thank you. That’s not the course. I just mean it.', bad: 'What a … what a great deal of ride that was.',
    },
  },
  meher: {
    name: 'Meher', from: ['sector', 'library'], to: ['skyline', 'bharat', 'colony'], tip: 22,
    jolt: ['Seventeen! No, don’t apologise, I’m counting.', 'That one’s mine. I reported it in March. We’ve grown close.', 'Depth: spine.'],
    scare: ['That’s not a lane! That’s NOT a lane!', 'I’m going to draw a line there. A big one!'], red: 'I timed that signal. It’s a good signal. Be nice to it.',
    trips: [
      { hop: 'I’m from the roads department. Yes, that roads department. Go ahead, say it.', talk: ['I count potholes. By hand. They took away the car, because of the potholes.', 'I’ve sent forty-one files upstairs. Upstairs has a leak. The files are under it.', 'You see that patch? I did that. With two boys and a borrowed roller. At night.', 'People think a road is a thing. A road is an argument that hasn’t finished.'], good: 'Only two! You go around them like you’ve read my file. You should have my job.', bad: 'Nine! In one ride! I’m putting you down as survey equipment.' },
      { hop: 'They signed one! ONE! File twenty-three! Do you know which one it is?', talk: ['It’s the one by the sweet shop. They might even use the right tar.', 'My mother asked what I did today. I said, a hole. She said, you dug one? I said, NO.', 'Forty to go. At this rate, 2061. I’ve told my knees.', 'When it’s done I’m going to stand on it. That’s all. Just stand.'], good: 'Smooth. All of it. I’m going to go and sit on a kerb and be happy for ten minutes.', bad: 'That’s file twenty-four. Thank you for reminding me. I mean that. A bit.' },
    ],
    usual: {
      hop: 'I’ve brought my own chalk today. If I shout, slow down.',
      talk: ['I draw a circle around each one. Somebody has been adding faces. I’ve stopped rubbing them out.', 'The leak upstairs is fixed. They used my form. I’ve framed the form.', 'A man shouted “fix the road” at me today. I said, I AM. He bought me a tea.', 'They gave me a roller. My own roller. I’ve put a blanket over it for the winter.', 'I went and stood on number twenty-three again. Some people go to the hills.', 'You know what a finished road sounds like? Listen. Nothing. Isn’t it beautiful.'],
      good: 'You’ve got my whole file in your wrists. I’ll say so upstairs.', bad: 'I felt every page of my own report.',
    },
  },
  bunty: {
    name: 'Bunty', from: offices, to: ['station', 'flats', 'bazaar'], tip: 14,
    jolt: ['THAT is why you need our Silver plan.', 'Covered under section four. Falls, near falls and sighs.', 'My back! Sample claim. Very easy process.'],
    scare: ['That would’ve been a CASHLESS claim!', 'I’m the agent! I can’t also be the customer!'], red: 'Not covered! Not covered! Red is not covered!',
    trips: [
      { hop: 'Quick question. If this scooter fell off a cliff, who’d get the scooter?', talk: ['Everybody says, Bunty, not today. And then a coconut falls. Everybody calls Bunty.', 'For the price of one samosa a day you could be a very valuable corpse.', 'No pressure. I’m only saying. Tick tock. No pressure.', 'I sold a policy to my own barber. While he had the razor. That’s confidence.', 'What’s your mother’s name? No reason. Is she well? No reason.'], good: 'So smooth! I have nothing to sell you! This is terrible!', bad: 'I’ll send you the brochure. And the bill for my hip. And the brochure for the bill.' },
      { hop: 'I’ve left insurance. I sell umbrellas now. People SMILE at me.', talk: ['With insurance, everyone hopes they never need it. With umbrellas, one cloud. ONE.', 'A lady hugged me on Tuesday. I’d brought two.', 'I still do the coconut speech. It works for umbrellas also.', 'My mother says I’ve stopped looking at people like they’re stairs.'], good: 'No bumps, no rain. Look at us. Two men with nothing to worry about.', bad: 'An umbrella doesn’t help with that. I tried it. I was holding it the whole time.' },
    ],
    usual: {
      hop: 'New stock! This one folds up so small that I’ve lost nine of them.',
      talk: ['I said good morning to a stranger and he said it back. In insurance he’d have crossed the road.', 'I want rain and my neighbour’s washing wants sun. We’ve agreed on Thursdays.', 'My old boss bought one. He asked me what it excludes. I said, sir, it’s an umbrella.', 'I’m thinking about hats. Don’t tell anybody. It’s a big step.', 'A boy opened one indoors and everyone went quiet. I sold him a second one. For balance.', 'My mother used to say I was “between things”. Now she says I’m “in umbrellas”.'],
      good: 'Dry, smooth and alive. If I still had the forms I’d tear them up.', bad: 'The old me would have had you sign something back there.',
    },
  },
  ritu: {
    name: 'Ritu', from: ['library', 'pg'], to: ['career', 'metro', 'sector'], tip: 12,
    jolt: ['My certificates! They’re in ORDER!', 'Focus. Strengths: resilience.', 'I’m fine. I was going to sit like this anyway.'],
    scare: ['Where do you see yourself in five years? ALIVE!', 'Weakness: THIS!'], red: 'I’m going to tell them I’m a rule-breaker now. Thanks for that.',
    trips: [
      { hop: 'Interview in fifteen minutes. Ask me something. Anything. Be cruel.', talk: ['My greatest weakness is that I say “that’s a good question”.', 'That’s a good question. … You see?', 'I’ve ironed this shirt three times. The back is still a surprise.', 'My father packed my lunch. There’s a note in it. I can’t read it until after. I’ll cry.', 'What if they like me? I’ve only prepared for the other thing.'], good: 'I’m early. I’ve never been early. I’m going to stand there and be early at them.', bad: 'My hair has seen things. No, it’s good. It’s an icebreaker. Wish me luck.' },
      { hop: 'I GOT IT! I read the note! It said “you already did it”! I cried on a stapler!', talk: ['I’ve got a desk. It’s got a drawer. It’s got a KEY.', 'They asked my weakness. I said, scooters.', 'My father has told the entire bus. Not a figure of speech. He was on a bus.', 'First salary, I’m buying him shoes. He’ll say, why. Then he’ll wear them in the house.'], good: 'You’re a lucky scooter. I’m putting that in my memoir. Chapter one.', bad: 'I don’t even care! I’ve got a DRAWER!' },
    ],
    usual: {
      hop: 'I’ve got a meeting. MY meeting. I’m the one who booked the room!',
      talk: ['People come to borrow my stapler. I say “of course”, like a queen.', 'Someone called me ma’am. I looked behind me. There was a wall.', 'Dad wore the shoes to the bus stop. He told the driver the price. The wrong price. A higher one.', 'There’s a new girl starting today. I’ve put a note in her drawer. “You already did it.”', 'My weakness now is biscuits at four o’clock. I’d say it in any interview.', 'I ironed the back of the shirt as well. Nobody will ever see it. I know it’s there.'],
      good: 'Hair, fine. Papers, in order. You should be on my CV.', bad: 'It’s all right. There’s a comb in the drawer. I’ve got a DRAWER.',
    },
  },
  gopal: {
    name: 'Gopal and the clock', from: ['bazaar', 'station'], to: homes, tip: 20,
    jolt: ['BONG.', 'BONG. Sorry. It does that.', 'It just struck fourteen.'],
    scare: ['BONG BONG BONG!', 'Hold on! Not you, the clock!'], red: 'It says we had four more seconds. It’s wrong. It’s always wrong.',
    trips: [
      { hop: 'It’s a grandfather clock. It’s not my grandfather’s. It’s A grandfather’s. Can we both fit?', talk: ['I went to buy a lemon squeezer. I want that on record.', 'My wife said, bring something useful. It tells the time. That’s a use.', 'The man said it’s a hundred years old. The label says 2011. Both can be true.', 'It doesn’t tick any more. I think it’s enjoying the ride.'], good: 'Not one bong! It’s never been that quiet. She might not even look up.', bad: 'It’s started going backwards. … I like it better, actually.' },
      { hop: 'She loves it. She LOVES it. Now she wants a chair to go with it. One chair. Ha.', talk: ['It strikes thirteen at lunch. We’ve started having a second lunch.', 'The neighbours set their day by it. The whole building is forty minutes late.', 'I’ve bought the lemon squeezer also. Look. It’s been a very complete year.'], good: 'Forty minutes late, and early at the same time. That’s the clock for you.', bad: 'Squeezer’s fine. That’s the main thing.' },
    ],
    usual: {
      hop: 'It’s the clock again. It needed some air. Don’t ask. My wife didn’t.',
      talk: ['The clock man says there’s nothing wrong with it. He says it’s the time that’s wrong.', 'We get visitors now who come only for thirteen o’clock.', 'I oiled it. Now it ticks as if it’s got somewhere to be.', 'It stopped on Sunday. We all stood around it. Nobody knew when to eat.', 'My son does his homework by it. He’s either very late or he’s finished next week’s.', 'I looked at a second one. A small one. My wife said, “Small?” That isn’t a no.'],
      good: 'Not one bong. I think it likes you better than me.', bad: 'It just struck nineteen. We don’t have a nineteen. We’ll have to get one.',
    },
  },
} as const satisfies Record<string, Passenger>;

export type PassengerId = keyof typeof PASSENGERS;

export const isPassenger = (who: string): who is PassengerId => Object.hasOwn(PASSENGERS, who);
