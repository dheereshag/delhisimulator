import type { NeighbourId } from '../../art/gali/neighbours.ts';
import type { Outlook } from '../../life/lane.ts';

/** One line and when it fits. The first that fits and is not worn out is said. */
export interface Line { say: string; when?: (now: Now) => boolean }
export interface Now extends Outlook { minute: number; wet: boolean; dark: boolean; loan: boolean; hot: boolean; solved: number }

export interface Neighbour { name: string; hello: string; lines: readonly Line[] }

const respected = (at: number) => ({ respect }: Now): boolean => respect >= at;

/** What they are called, how they met him, and what they have been meaning to say. */
export const NEIGHBOURS: Partial<Record<NeighbourId, Neighbour>> = {
  kanta: {
    name: 'Kanta', hello: 'Number 11? The tap runs five to seven, or until it feels like it. New tenants come after everybody and before the argument.',
    lines: [
      { say: 'In this rain the tap still has its hours. Water falls on us all day and we wait for water.', when: ({ wet }) => wet },
      { say: 'I have asked for a second tap for nine years. They have sent me four letters and one calendar.' },
      { say: 'The register is not strict. I am strict. The register only remembers.' },
      { say: 'You leave at eight, you come back at eight. Eat something in between, it is allowed.' },
      { say: 'I put your bucket ahead by one. If anybody asks, you were born early.', when: respected(45) },
      { say: 'My son has three taps in his kitchen now. He rings me to complain about the pressure.' },
    ],
  },
  qadir: {
    name: 'Qadir', hello: 'New tenant. Forty-inch chest, thirty-nine on Mondays. I do not need the tape.',
    lines: [
      { say: 'They sell my jackets in a shop with a doorman. I asked him what it costs. He asked me to use the other door.' },
      { say: 'A straight seam is only a curved one that has been talked to.' },
      { say: 'Your left cuff is coming away. Bring it tonight. I cannot sleep, knowing.' },
      { say: 'My eyes are sixty-one. My hands never asked how old they were.' },
      { say: 'When you get that good job, come here first. I will cut you something they cannot price.', when: respected(45) },
    ],
  },
  ramphal: {
    name: 'Ramphal', hello: 'This is Curly. She was here before the houses. Walk around her, not behind her.',
    lines: [
      { say: 'The council says dairies must leave the city. She has asked me what a city is.' },
      { say: 'She gives eight litres. On the days you sneeze near her, six.' },
      { say: 'Good for the skin, this smell. Look at mine. No, do not look at mine.' },
      { say: 'She likes you. She has not stood on you once.', when: respected(20) },
      { say: 'Rain is the only day she thinks this lane was built correctly.', when: ({ wet }) => wet },
    ],
  },
  harbans: {
    name: 'Harbans', hello: 'Ticket? Inner lane to main road, one rupee. Pass-holders may smile.',
    lines: [
      { say: 'Thirty-one years on the 47A. I still stand up when a chair turns left.' },
      { say: 'I kept the change of half this city. They think I forgot. I was waiting for them to ask nicely.' },
      { say: 'Mind the step. There is no step. It keeps people awake.' },
      { say: 'My wife took the early bus. I tell her chair about the day. It has never once interrupted, so I know it is not her.', when: respected(20) },
      { say: 'Standing passengers move inside, please. You are the standing passengers.' },
    ],
  },
  shabnam: {
    name: 'Shabnam', hello: 'If it rings, I sell it. If it does not, I mend it. If it does both, please step back.',
    lines: [
      { say: 'Everybody’s secrets pass through here and all I ever read is the serial number.' },
      { say: 'The shutter is measured. It is three feet wide. I have never owned anything three feet wide.', when: ({ loan }) => loan },
      { say: 'He said it fell in water. It smells of lentils. I wrote water.' },
      { say: 'I learned from videos, on a phone I was fixing, before the owner came back for it.' },
      { say: 'Your charger is a danger to the building. Bring it. No charge. That was the joke, bring it.' },
    ],
  },
  pinky: {
    name: 'Pinky', hello: 'It is my bat. So I open the batting, I am the umpire, and I decide when it is dark.',
    lines: [
      { say: 'If it hits Kanta’s door it is four. If Kanta comes out it is lunch.' },
      { say: 'Boys say girls cannot bowl. I said come and stand there. Nobody is standing there.' },
      { say: 'When I play for the country I will thank the drain. It took the first thirty balls.' },
      { say: 'You bat like somebody who pays rent.', when: respected(20) },
      { say: 'We need eleven girls. We have three, and Curly.', when: respected(45) },
    ],
  },
  baldev: {
    name: 'Baldev', hello: 'Paper is nine rupees a kilo. Books are also nine. That is what is wrong with everything.',
    lines: [
      { say: 'I read each one before I weigh it. The dictionary took two winters.' },
      { say: 'Somebody sold me a diary once. I gave it back to his daughter. She weighed it in her hand like I do.' },
      { say: 'A man who sells his books first and his bottles last is having a hard year. I pay him extra by mistake.' },
      { say: 'Iron remembers what it was. Give it a hammer and it argues.' },
      { say: 'Their school has one book for four of them. I have four hundred. It is only arithmetic.', when: ({ minute, sunday }) => !sunday && minute >= 1130 && minute < 1210 },
      { say: 'You look like chapter six. It gets better in nine.', when: respected(20) },
    ],
  },
  lovely: {
    name: 'Lovely', hello: 'Eyebrows eighty, bridal nine thousand, advice free and not optional.',
    lines: [
      { say: 'I have three girls learning upstairs. By winter they will open against me. I have already chosen their curtains.' },
      { say: 'Your hair is making a statement. I am not in a position to say what it is stating.' },
      { say: 'A bride cries at four and is photographed at five. That hour is my whole profession.' },
      { say: 'The pink one is electric. It makes no sound, so I shout for it.' },
      { say: 'I walked out of one house with a comb and a hair dryer. Look. Two floors.', when: respected(45) },
    ],
  },
  ashok: {
    name: 'Ashok', hello: 'My brother built one floor. So I built one floor. It is not a competition, but mine has a window.',
    lines: [
      { say: 'Tell Alok his pipe is dripping on my side. Do not say I noticed.' },
      { say: 'We have not spoken since the summer. He makes the tea, I leave the cup. It is not speaking.' },
      { say: 'His roof takes my sun from two till four. I have it written down.' },
      { say: 'He had the fever. I sat on the stairs all night, on my side.', when: respected(20) },
    ],
  },
  alok: {
    name: 'Alok', hello: 'Welcome, welcome. That door is my brother’s. This one is the good one.',
    lines: [
      { say: 'Tell Ashok I have fixed the pipe. Tell him it was never dripping.' },
      { say: 'He bought a red scooter, so I had to buy a blue one. I do not even like going out.' },
      { say: 'Our mother moves her bed into the lane every May, exactly in the middle. She measured it.' },
      { say: 'He takes two sugars. I put three when he looks tired. He thinks it is the tea.', when: respected(20) },
    ],
  },
  leela: {
    name: 'Leela', hello: 'Night duty. If you see me walking with my eyes shut, I know the way. Do not help.',
    lines: [
      { say: 'Forty beds, two of us, one chair. We take turns being the one who is not tired.' },
      { say: 'Whoever sounded that horn under my window at noon, I will be the one finding your vein some day.' },
      { say: 'A man of ninety asked me to dance at three in the morning. I had four minutes. We used three.' },
      { say: 'If you have a fever, knock. Do not be polite about it. Polite people come in too late.', when: respected(20) },
    ],
  },
  firoz: {
    name: 'Firoz', hello: 'Six seats, no smoke, no sound. The instalments make the sound.',
    lines: [
      { say: 'She charges till five. I dream in percentages.' },
      { say: 'Day thirty, last instalment. After that I am going to drive past the finance office. Twice.', when: ({ day }) => day < 30 },
      { say: 'It is mine. All of it. I washed it this morning and it felt different under the cloth.', when: ({ day }) => day >= 30 },
      { say: 'A car tried to come in here once. It is a planter now. No, really, ask Kanta.' },
    ],
  },
  omprakash: {
    name: 'Om Prakash', hello: 'I knock the stick so that thieves know I am coming. It is only manners.',
    lines: [
      { say: 'Twenty-six years I kept the lights on in a mill. Now there is no mill, and I still look up.' },
      { say: 'Four wires here are live, nine are somebody’s, and one I put there myself so that I would know.' },
      { say: 'That lamp in the narrow part has been dead since the winter. I have the bulb. I do not have the ladder.', when: ({ dark }) => dark },
      { say: 'Everything that has ever gone wrong in this lane went wrong at ten past three.' },
      { say: 'Go and sleep. I am paid to be the one who cannot.', when: ({ dark }) => dark },
    ],
  },
  presser: {
    name: 'Munna', hello: 'Shirts six, trousers eight. The creases I put in are guaranteed. The ones you put in are yours.',
    lines: [
      { say: 'I know everybody’s job by the collar. Yours says email.' },
      { say: 'Four kilos of iron and one kilo of coal. My arm is two sizes ahead of the other one.' },
      { say: 'He sends a white shirt every Monday and it has not been worn. It is a hard thing, looking for work.' },
    ],
  },
  barber: {
    name: 'Salim', hello: 'One mirror, one chair, one style. People come back, so it must be the style.',
    lines: [
      { say: 'The mirror is a little kind. I paid extra for that.' },
      { say: 'Politics is during the shave. Then you cannot answer, and we both enjoy it.' },
      { say: 'Who cut this last time? No, do not say. We are a small profession.' },
      { say: 'Short here, long there. It is called a mistake until the third customer asks for it.' },
    ],
  },
  rekha: {
    name: 'Rekha', hello: 'Supervisor. Helmets that side, questions this side. The board says one week. I did not write the board.',
    lines: [
      { say: 'My people do not go down that hole. The machine goes down. I signed for that, twice.' },
      { say: 'Everybody wants a clean drain and nobody wants to stand next to it.' },
      { say: 'Fourteen years ago they told me to make the tea. I drank it, and then I read the plans.' },
      { say: 'Under this lane there is a brick arch older than the city hall. We are going around it. It has earned that.' },
    ],
  },
  gudiya: { name: 'Gudiya', hello: 'I am six and three quarters. I am the wicketkeeper because I am near the ground.', lines: [{ say: 'You have a big bag. Is it full of important?' }, { say: 'I can count to a hundred but I stop at forty because I get hungry.' }, { say: 'Your scooter is sad. I drew it a smile underneath.' }] },
  sonu: { name: 'Sonu', hello: 'I am out. I was not out. But I am out.', lines: [{ say: 'My father says you go to an office. What do you do when it is your turn?' }, { say: 'If the ball goes in the drain, it is whoever is new. That is you.' }, { say: 'Pinky bowls so fast that my hand said no.' }] },
};

export function lineFor(who: NeighbourId, now: Now, turn: number): string | null {
  const found = NEIGHBOURS[who]?.lines.filter(({ when }) => when?.(now) ?? true) ?? [];
  // Whatever fits only today goes first, and then they take turns.
  const special = found.filter(({ when }) => when);
  return (turn === 0 && special.length ? special[now.day % special.length] : found[(now.day + turn) % Math.max(1, found.length)])?.say ?? null;
}

type Remarks = Partial<Record<NeighbourId, readonly string[]>>;

/** What is said to somebody going past, who did not ask. */
export const PASSING: Record<'walking' | 'riding' | 'pushing', Remarks> = {
  walking: {
    kanta: ['Did you eat?', 'You have a button open. No, the other one.', 'Take a jacket. I do not care what the sky says.'],
    qadir: ['That collar is trying to leave you.', 'Shoulders back. The shirt is doing all the work.'],
    harbans: ['Next stop, the water tap. Mind the drain on alighting.', 'Hold on, please. The lane is about to turn.', 'Full bus, full bus. Oh, it is only you.'],
    lovely: ['Darling, that is not a hairstyle, that is a decision you slept on.', 'Two minutes, a comb, no charge. Think about it at the red light.'],
    ramphal: ['She was asking about you. In her way.'],
    shabnam: ['Your phone is at nine per cent. I can feel it from here.', 'If it is slow, turn it off and on. If it is still slow, turn yourself off and on.'],
    ashok: ['You did not see my brother. If you did, he is well. If you see him.'], alok: ['If Ashok asks, I am out. If he does not ask, tell him I am out.'],
    baldev: ['Chapter seven today, I think. Go on.', 'If they print it at your office, bring me the waste.'],
    presser: ['That crease is not one of mine.'], barber: ['Growing it, or only not cutting it?'], firoz: ['Sector five, sector five! Oh. You have legs. Good for you.'],
    omprakash: ['All quiet. I made sure, and then I made sure again.'], pinky: ['Think fast! No, it is a tennis ball, you can think slowly.'], gudiya: ['I saw you first!'],
  },
  riding: {
    kanta: ['Slowly! There are knees here!', 'Feet down, feet down. This is not the highway.'],
    qadir: ['Left a little. Your other left. There, you have two fingers to spare.', 'My mirror! No? No. Very good. Go on.'],
    harbans: ['Bus coming through! Small bus!', 'Overtaking on the left, sir? In a lane with only one side?'],
    lovely: ['If you touch my pink one, you marry it.'], ramphal: ['Do not use the horn. She will answer.'],
    ashok: ['Mind the red one!'], alok: ['Mind the blue one! The red one is up to you!'], presser: ['Sparks this side, trousers that side. Straight down the middle!'],
    baldev: ['Nine rupees a kilo for that scooter. Ten if you keep looking at me instead of the road.'], barber: ['Not while I am shaving! He moves, I move, everybody loses.'],
    firoz: ['Two fingers this side, three fingers that side. You are through. I would have charged you.'], omprakash: ['Helmet. Good. Go on, then.'], pinky: ['Do a wheelie! Do NOT do a wheelie, Kanta is looking!'], shabnam: ['Knees in!'],
  },
  pushing: {
    kanta: ['Empty again? You feed it less than you feed yourself, and that is saying something.'], harbans: ['Vehicle under tow! Passengers may walk alongside!'], qadir: ['Good for the shoulders. I will have to take your measure again.'],
    lovely: ['Push from the legs, darling. The back is for later in life.'], firoz: ['Mine has never once asked me to carry it. I am only mentioning it.'], pinky: ['Can we push? Can we push it down the hill? Is there a hill?'], baldev: ['Every scooter comes to me in the end. No hurry.'],
  },
};
