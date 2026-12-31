import type { SkyNeed } from './rules.ts';
import type { CallerId } from './callers.ts';
import type { District } from '../respect.ts';

/** What he can see of a mission before he says yes, and everything about it that is not a scene. */
export interface Plan {
  title: string;
  caller: CallerId;
  /** What is said on the telephone: the matter, the money, and what else there is to know. */
  call: readonly string[];
  /** Where it begins, in words. */
  where: string;
  minutes: number;
  pay: number;
  district: District;
  /** The verb, once, for the phone. */
  hands: string;
  /** Not before this day. */
  from: number;
  /** The hours in which they ring. */
  hours: readonly [from: number, to: number];
  respect?: readonly [district: District, atLeast: number];
  /** These have to be behind him. */
  after?: readonly string[];
  sky?: SkyNeed;
  /** What anybody can see afterwards, in one line, by how it ended. */
  leaves: string;
  echo: Echo;
  /** Endings that count for or against him in an arc: 1 for kindness, -1 for the short way. */
  lean: Readonly<Record<string, number>>;
}

export interface Echo {
  after: number;
  /** Who is standing where, and what they say, by the choice he made. `any` is for all others. */
  by: string;
  name: string;
  lines: Readonly<Record<string, string>>;
  cash?: number;
  respect?: number;
}

const DAYTIME = [9, 18] as const;

export const MISSIONS = {
  chairs: {
    title: 'Six Chairs, One Scooter', caller: 'raghu', where: 'Raghu’s tea stall', minutes: 5, pay: 250, district: 'market', hands: 'Ride so that nothing falls', from: 2, hours: DAYTIME,
    call: ['“The school function is at five, in the children’s park. Six chairs have to get there. The van has gone to a wedding.”', '“Two hundred and fifty. And the headmistress will know your name, which she uses like a ruler.”'],
    leaves: 'A stool at the tea stall with your name on it',
    echo: { after: 3, by: 'schoolgirl', name: 'A soprano', respect: 5, lines: { any: 'You are the chair man. I sang from the blue one. It wobbled on the high note, and now that is how the song goes.' } }, lean: { left: 1, took: 0 },
  },
  form: {
    title: 'Form 11-B', caller: 'savitri', where: 'The Permit House', minutes: 5, pay: 200, district: 'permit', hands: 'Copies, stamps and a counter before the shutter', from: 4, hours: [10, 15.5],
    call: ['“A widow’s pension needs Form 11-B, in three copies, with four stamps, before the shutter comes down. I know the way. I no longer have the knees.”', '“Two hundred, and I will teach you to read a queue.”'],
    leaves: 'A framed Form 11-B on the Permit House wall',
    echo: { after: 5, by: 'visitorWoman', name: 'Mrs. Rawat', respect: 6, lines: { any: 'The pension came. I read the envelope four times before I opened it. My husband would have said, three was enough.' } }, lean: { asked: 1, lifted: 0, paid: -1 },
  },
  reverse: {
    title: 'The Reverse', caller: 'imran', where: 'The mouth of Lane No. 9', minutes: 4, pay: 220, district: 'lane', hands: 'Hold your nerve and read his wheels', from: 3, hours: [10, 21],
    call: ['“A goods carrier is standing in the mouth of your lane, and forty dinners are standing behind it. He says I should reverse. I say he should. We have been saying it for an hour.”', '“Two hundred and twenty. You live there. Be a wall.”'],
    leaves: 'A mirror on the corner, so that nobody meets there again',
    echo: { after: 12, by: 'buyer', name: 'The driver', lines: { held: 'You. The lane. I told my wife about your face. She said, find that man, he could stand in a bank.', gave: 'You went back for me that day. Nobody goes back. I have been going back ever since, it is terrible for business.' } }, lean: { gave: 1, held: 0 },
  },
  fridge: {
    title: 'Fourth Floor, No Lift', caller: 'raghu', where: 'Yamuna Apartments', minutes: 5, pay: 200, district: 'market', hands: 'Climb in step, and rest on the landings', from: 5, hours: DAYTIME, after: ['chairs'],
    call: ['“My cousin has bought a fridge. It is at Yamuna Apartments, at the bottom. He lives at the top. The lift has a notice on it from last year.”', '“Two hundred. Rohit is already there. He has brought gloves and no plan.”'],
    leaves: 'A fridge on the fourth floor, and ice for anybody who knocks',
    echo: { after: 4, by: 'uncleSweater', name: 'Somebody from the fourth floor', respect: 4, lines: { sold: 'The fridge hums at night. I hum back. Four floors come up for ice, and stay.', carried: 'Cold water. For life, my wife says. She has never said that about anything.' } }, lean: { sold: 1, carried: 0 },
  },
  list: {
    title: 'The List', caller: 'priya', where: 'The print shop at the tech park gate', minutes: 5, pay: 0, district: 'offices', hands: 'Cross while nobody is looking', from: 9, hours: [17, 21], after: ['chairs'],
    call: ['“They are printing a list of names tonight, and not in the office, because the office printer tells everybody.”', '“I do not want to change it. I only want to know before I am told. There is no money in it. There is me, owing you one.”'],
    leaves: 'Priya’s plant, on your side of the desk now',
    echo: { after: 7, by: 'priya', name: 'Priya', respect: 6, lines: { told: 'I had a week to be angry before I had to be polite. That was a present. I have two offers, and I start on the first.', silent: 'I found out on the Friday, with everybody. You knew, didn’t you. It’s all right. It is nearly all right.' } }, lean: { told: 1, silent: -1 },
  },
  friday: {
    title: 'Friday, Please', caller: 'guddi', where: 'The footpath at the tech park', minutes: 4, pay: 0, district: 'offices', hands: 'Keep step, and ask between two calls', from: 7, hours: [16, 20.5],
    call: ['“My admission day is on Friday. They want a guardian with a signature and shoes. Mum has the signature.”', '“Your boss walks round the tech park every evening with his telephone. Ask him then. He says yes to people who can keep up.”'],
    leaves: 'A college notice with a small face in the back row',
    echo: { after: 6, by: 'guddi', name: 'Guddi', lines: { shared: 'You did half of it by telephone, from a stairwell. I got in. The other half was me.', took: 'You came in the good shirt. I got in. Mum has told the whole train.' } }, lean: { shared: 1, took: 0 },
  },
  bus: {
    title: 'Five of Seven', caller: 'dharampal', where: 'The square in Yellowfield', minutes: 5, pay: 150, district: 'village', hands: 'Knock on the right door first', from: 10, hours: [7, 17], respect: ['village', 10],
    call: ['“The company will send a night bus to Yellowfield if five of seven households promise to ride it. Everyone wants the bus. Nobody wants to want it first.”', '“A hundred and fifty, and lunch, and you will not get away from the lunch.”'],
    leaves: 'A bus shelter in the village, with a light in it',
    echo: { after: 9, by: 'student', name: 'The student from Yellowfield', respect: 8, lines: { any: 'I take the ten o’clock back from my class now. There are eleven of us. We do not talk. It is the best part of the day.' } }, lean: { mended: 1, without: 0, alone: 0 },
  },
  metres: {
    title: 'Four Metres Short', caller: 'savitri', where: 'The ring road footpath, north-west', minutes: 5, pay: 250, district: 'permit', hands: 'Walk a straight line and count', from: 9, hours: DAYTIME, after: ['form'],
    call: ['“A footpath was paid for by the metre. I should like to know how many metres of it exist.”', '“Two hundred and fifty. Wear the shoes you trust.”'],
    leaves: 'The missing piece of footpath, a slightly different grey',
    echo: { after: 7, by: 'sareeCardigan', name: 'Savitri', respect: 8, lines: { open: 'They asked who signed it. I stood up. It is a strange thing to be proud of, your own knees.', quiet: 'They built the four metres. Nobody asked who signed. I keep waiting to be asked.' } }, lean: { open: 1, quiet: -1 },
  },
  weddings: {
    title: 'Two Weddings', caller: 'farida', where: 'Pavilion Garden', minutes: 5, pay: 400, district: 'market', hands: 'Carry the trays between the drips', from: 8, hours: [15, 21], respect: ['market', 15],
    call: ['“Two weddings, one garden, one surname. Both tents leak and my waiters have gone to dance.”', '“Four hundred. Trays go from the van to the big tent. The sweets must be dry. The guests are already not.”'],
    leaves: 'One long string of lights between two trees',
    echo: { after: 8, by: 'partyGirl', name: 'A cousin Kapoor', respect: 5, lines: { merged: 'We have the same photographs, both families. In every one of them somebody does not know who they are dancing with.', swapped: 'Nobody ever noticed. My aunt says the sweets were better than she had ordered. She says it often.' } }, lean: { merged: 1, swapped: 0 },
  },
  buyer: {
    title: 'The Other Buyer', caller: 'bittu', where: 'Outside Yamuna Apartments', minutes: 4, pay: 300, district: 'market', hands: 'Watch his hands and answer in time', from: 8, hours: DAYTIME, after: ['fridge'],
    call: ['“Brother, you have a face that has money behind it. There is a nice couple and a nice flat. I need another buyer, to stand there, wanting it.”', '“Three hundred and a plate of dumplings. It is not a lie. You would like a flat.”'],
    leaves: 'A sale board with one honest line at the bottom',
    echo: { after: 5, by: 'khanna', name: 'The husband', respect: 5, lines: { warned: 'You told us about the wall. We took the one next door. There is damp in it as well, but we were introduced.', played: 'We bought it. The wall breathes. You wanted it so much, we thought that you knew something.' } }, lean: { warned: 1, played: -1 },
  },
  fuse: {
    title: 'One Fuse', caller: 'raghu', where: 'Lane No. 9, after dark', minutes: 4, pay: 150, district: 'lane', hands: 'Search by torch, then hold the pole steady', from: 5, hours: [18.75, 22],
    call: ['“Half the lane has no light. The other half has no light either, but quieter. There is a box on the pole and an old fuse somewhere in the shops.”', '“A hundred and fifty from the collection. Bring a torch. Yours has batteries, I have seen it.”'],
    leaves: 'A lamp on the pole that was never there before',
    echo: { after: 4, by: 'nurse', name: 'The clinic nurse', respect: 5, lines: { clinic: 'Nineteen boxes of vaccine, still cold. Nobody will thank you, so I came to.', inner: 'The baby slept. The clinic lost the box. I am not angry. I have been told to say that slowly.' } }, lean: { clinic: 1, inner: 1 },
  },
  shirt: {
    title: 'Interview, Shirt Pending', caller: 'dsouza', where: 'The bus stop on the main road', minutes: 5, pay: 0, district: 'offices', hands: 'Keep a clean shirt clean', from: 15, hours: [9.5, 17], respect: ['offices', 20], after: ['reverse'],
    call: ['“I have a room, a panel and forty minutes. They like people who arrive as they left the house.”', '“It is by the tech park gate. It rained on that road, or something did. Wear the good shirt.”'],
    leaves: 'Your card on Ms. D’Souza’s board',
    echo: { after: 6, by: 'agent', name: 'Ms. D’Souza', respect: 6, lines: { honest: 'They still talk about you. Not the answers. The counting, and that you said so.', joked: 'They still tell your joke about the shirt. It has grown, and now it happened to one of them.', bluffed: 'They have asked twice about your shirt. I said that it was a brand.' } }, lean: { honest: 1, joked: 0, bluffed: -1 },
  },
  kilos: {
    title: 'Twenty-Three Kilos', caller: 'leela', where: 'The scrap dealer’s scale in the lane', minutes: 4, pay: 200, district: 'lane', hands: 'Pack a life by weight', from: 11, hours: [8, 19], respect: ['lane', 20], after: ['fuse'],
    call: ['“My flight is tonight. The airline takes twenty-three kilos. My relatives have brought thirty, and each of them is watching.”', '“Two hundred. I can hold a patient’s hand. I cannot hold my aunt’s.”'],
    leaves: 'A postcard on the hostel door',
    echo: { after: 10, by: 'postcard', name: 'Leela', respect: 6, lines: { refused: 'A postcard from Leela. “It snowed. I ate the pickle in one week. You said no to that parcel so politely, I use it here every day.”', opened: 'A postcard from Leela. “It snowed. The parcel was his mother’s medicine after all. He rang me and cried. I ate the pickle.”' } }, lean: { refused: 0, opened: 1 },
  },
  umbrella: {
    title: 'An Umbrella for One', caller: 'farida', where: 'The bus shelter on the main road', minutes: 4, pay: 0, district: 'market', hands: 'Match her step and share the cover', from: 6, hours: [16, 21.5], sky: 'wet',
    call: ['“There is somebody at the bus shelter without an umbrella, and she has been kind to my brides. You are nearer than I am, and you own one. I have seen it. It is small.”', '“There is no pay. There is weather.”'],
    leaves: 'An umbrella on the shelter hook, for whoever is next',
    echo: { after: 3, by: 'traveller', name: 'The swimming teacher', respect: 3, lines: { any: 'I hung an umbrella in the shelter. It is a rule now. Take it to the station, bring it back dry.' } }, lean: { listened: 1, goodnight: 1 },
  },
  guddi: {
    title: 'Guddi Inspects the City', caller: 'guddi', where: 'The metro station', minutes: 5, pay: 0, district: 'lane', hands: 'Find one small face in a crowd', from: 13, hours: [9, 17], after: ['friday'],
    call: ['“I am on the train. I am nearly there. I was going to tell you, and then I was on the train.”', '“You wrote that the flat has a balcony. I have told everybody. I would like to stand on it.”'],
    leaves: 'A drawing on the lane wall, with a balcony in it',
    echo: { after: 5, by: 'girl', name: 'Guddi', lines: { confessed: 'I drew your window. I put a balcony on it anyway. It is what you were looking at.', toured: 'I knew the whole time. The landlord of that flat waved at you like a stranger. It was a very good tour.' } }, lean: { confessed: 1, toured: 0 },
  },
  buffalo: {
    title: 'The Buffalo Clause', caller: 'dharampal', where: 'The far field in Yellowfield', minutes: 4, pay: 250, district: 'village', hands: 'Stand where she would rather not be', from: 12, hours: [7, 17], after: ['bus'],
    call: ['“The Duchess has sat down in the wrong field, and the surveyor says that whoever’s buffalo sits there owns it. It is in the law, or he would like it to be.”', '“Two hundred and fifty. She does not follow. She only leaves.”'],
    leaves: 'An old well, open again, with a rope on it',
    echo: { after: 6, by: 'gardener', name: 'A man with two buckets', respect: 6, lines: { shared: 'Four families draw from that well now. The Duchess visits. She thinks that it was her idea, and it was.', kept: 'Dharampal has put a lid on the well, and a lock on the lid. The Duchess sits on it.' } }, lean: { shared: 1, kept: -1 },
  },
  logout: {
    title: 'Log Out at Seven', caller: 'imran', where: 'The Food Street kerb', minutes: 5, pay: 100, district: 'market', hands: 'Lead without losing the last one', from: 16, hours: [16, 20.5], after: ['reverse', 'shirt'],
    call: ['“They have cut the rate again, by a rupee, with a smiling face next to it. Tonight at seven we log out, all of us, and ride to the station, slowly.”', '“Somebody has to go in front who does not mind being looked at. A hundred for fuel, from the hat.”'],
    leaves: 'A riders’ bench, and ₹10 more on every order for four weeks',
    echo: { after: 5, by: 'guard', name: 'Imran', respect: 6, lines: { medicine: 'The company wrote to us. It used the word “heard”. My mother has framed worse.', stayed: 'The company wrote to us. So did the man who waited for his medicine. I have answered the second one.' } }, lean: { medicine: 1, stayed: 0 },
  },
  tickets: {
    title: 'Three Tickets', caller: 'savitri', where: 'The bench at the Permit House', minutes: 4, pay: 0, district: 'permit', hands: 'Match the photograph to the truth', from: 14, hours: [10, 16], after: ['metres'],
    call: ['“Three traffic tickets have your number on them. I have read them. Two of them are not very good tickets.”', '“Come with whatever you have kept. People throw away the only paper that loves them.”'],
    leaves: 'A corrected line in the register, in red',
    echo: { after: 5, by: 'sareeCardigan', name: 'Savitri', respect: 5, lines: { owned: 'You could have fought the third one. The bench remembers that sort of thing, and so do I.', fought: 'They cancelled all three. I have been thinking about the third.' } }, lean: { owned: 1, fought: -1 },
  },
  election: {
    title: 'Gate Elections', caller: 'aunty', where: 'Your gate in Lane No. 9', minutes: 5, pay: 200, district: 'lane', hands: 'Straighten posters, calm a loudspeaker, count', from: 17, hours: [9, 18.5], after: ['buyer'],
    call: ['“I am standing for the residents’ committee, against Mishra. My posters are crooked and his are straight. People will read something into that.”', '“Two hundred. And you will count the votes, because you are the only one who has not asked for anything.”'],
    leaves: 'The winning poster, which nobody will ever take down',
    echo: { after: 6, by: 'uncle', name: 'Mishra uncle', respect: 6, lines: { water: 'An extra hour of water. I voted against it. I have never been so clean.', parking: 'Lines on the ground, for scooters. I voted against it. I have parked between them twice, to see.' } }, lean: { water: 1, parking: 0 },
  },
  registry: {
    title: 'Registry Day', caller: 'aunty', where: 'The Permit House', minutes: 6, pay: 300, district: 'lane', hands: 'Four counters before half past three', from: 20, hours: [10, 14], after: ['election', 'form'],
    call: ['“The house is still in my husband’s name. He has been dead for nine years, and he still gets the letters.”', '“Today it is to be put in mine. There are four counters. I have brought the file, sandwiches, and you.”'],
    leaves: 'A brass plate at the gate, with her name on it',
    echo: { after: 5, by: 'sareeRed', name: 'Sushma aunty', respect: 8, lines: { clean: 'I polish the plate on Sundays. I tell people it is the monsoon. It is January.', paid: 'The plate is very nice. I sometimes think about the last counter. We had all the papers.' } }, lean: { clean: 1, paid: -1 },
  },
} as const satisfies Record<string, Plan>;

export type MissionId = keyof typeof MISSIONS;
export const MISSION_IDS = Object.keys(MISSIONS) as MissionId[];
export const planOf = (id: MissionId): Plan => MISSIONS[id];
export const isMission = (id: string): id is MissionId => Object.hasOwn(MISSIONS, id);
