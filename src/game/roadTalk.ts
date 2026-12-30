import type { KindId } from './drivers.ts';
import type { LitterKind } from './knockables.ts';

/** Who sits behind the wheel, by kind of vehicle and by paint where that tells them apart. */
const DRIVERS: Record<KindId, readonly string[]> = {
  car: ['Mr Verma', 'Mrs Kapoor', 'Learner, day 3', 'Taxi driver', 'Office cab'],
  auto: ['Prakash, rickshaw driver', 'Shyam, rickshaw driver'],
  motorbike: ['Bunty and a friend', 'Family of three'],
  bus: ['Bus conductor', 'Bus conductor'],
  truck: ['Balwinder', 'The boy who washes the truck'],
  rickshaw: ['Salim, e-rickshaw', 'Mohan, e-rickshaw'],
  bicycle: ['Milkman'],
  cart: ['Man with a cart'],
};

const HIT: Record<KindId, readonly string[]> = {
  car: [
    'I have paid for four months of this car! Out of sixty!', 'I washed it this morning. By hand. With shampoo.', 'My insurance man is my brother-in-law. Do you know what that means?',
    'Son, is this a road or your bathroom?', 'That bumper has seen three owners and no respect.', 'I got the last dent removed yesterday!',
    'Never mind the car. Are you hurt?', 'You hit me while I was signalling! Nobody signals! I was the only one!',
  ],
  auto: [
    'Now the meter will really not work!', 'There was a whole road. You chose me.', 'Scratch number forty-one. I keep count.',
    'I have three wheels, you have two. Who should move?', 'You drive like you want my job.', 'Sit, brother, drink some water. Then we shout.',
  ],
  motorbike: [
    'Careful! There are three of us to injure!', 'Bro. Bro. Bro.', 'My mother is on this bike!', 'You made me spill dinner.', 'One of us is holding a cake!',
  ],
  bus: [
    'Forty people felt that. None of them liked it.', 'If you want a ticket, get in! Do not knock!', 'The bus did not notice. I noticed on its behalf.',
    'Move to the back, please! Not you.', 'Are you all right? The timetable is not, but it never was.',
  ],
  truck: [
    'It says HORN PLEASE. Horn. Not head.', 'Son, I carry fourteen tonnes. You carry a lunch box.', 'KEEP DISTANCE is also written there. In red.',
    'My truck thinks you were a mosquito.', 'Eleven days since I saw my kids. Please do not make it twelve.',
  ],
  rickshaw: [
    'The battery is low and so is my patience.', 'Six passengers, and every one of them a witness.', 'Slowly, slowly, it is only plastic!', 'My daughter chose this colour. Mind the colour.',
  ],
  bicycle: ['Forty litres of milk, and now half of it is butter.', 'I was cycling before your scooter had paint.', 'Even I have brakes. Both of them.'],
  cart: ['Those were export quality!', 'I have no engine, no horn and no words for you.', 'I walk at four kilometres an hour. How did you not see me coming?'],
};

/** Said when he is in their way. */
const HELD_UP: readonly string[] = [
  'Make way, please! Make way! WAY!', 'Are you parking or meditating?', 'The light will not get any greener!', 'Move, hero, the film is over.',
  'Some of us have a shift to be late for!', 'Is it your father’s road? Not mine either. So move.', 'Take your time. I only have a job, a wife and a kettle on.',
  'Admire the city from the footpath, brother!', 'My tea is getting cold two districts away!', 'Left, right, anything. Just choose.',
  'I was young when this jam started.', 'Is your scooter all right? Need a push?',
];

/** Said after somebody was nearly shaved. */
const BRUSHED: readonly string[] = [
  'Mirror! Mind the mirror!', 'One coat of paint between us!', 'Your scooter tickled my car!', 'I saw my whole life. It was mostly traffic.',
  'Give me your mother’s number! I have complaints!', 'Somebody is waiting for you at home! Slow down!',
];

const NUDGED: readonly string[] = [
  'Hey! The road is over there.', 'I have knees, you know. Had.', 'Slowly, son. The office will still be there.', 'At least ring a bell!',
  'I am walking here. It is allowed.',
];

/** What Aman tells himself after a hole. The road does not answer. */
const HOLES: readonly string[] = [
  'That pothole has its own postcode.', 'My spine just filed a complaint.', 'Under repair since I was in school.', 'Something fell off. I will not look.',
  'They filled this one before the last election. With water.', 'I think I saw the metro down there.', 'Dad could ride this road with a cup of tea in one hand.',
];

const SMASHED: Record<LitterKind, readonly string[]> = {
  cone: ['Orange is a provocative colour.', 'City property. So, nobody’s.', 'That cone had been there since 2010.'],
  bucket: ['Somebody’s bath just left without them.', 'I kicked the bucket. Not like that.'],
  box: ['Fragile, it said. It was right.', 'I handled that like any courier company.'],
  matka: ['A thousand years of pottery, one of me.', 'Clay to clay.', 'Sorry. Send the bill to the municipality.', 'Mum keeps water in one of those. I heard her sigh from here.'],
  stool: ['Four legs and still no balance.', 'Best plastic in Delhi. It flew like an eagle.'],
  football: ['Goal. The stadium is on its feet. I am the stadium.', 'I nearly made the school team. The team disagreed.'],
  tyre: ['Run free, brother.', 'A tyre without a scooter meets a scooter without a brain.'],
};

const pick = (lines: readonly string[], roll: number): string => lines[Math.floor(roll * lines.length) % lines.length];

export const driverName = (kind: KindId, paint: number): string => DRIVERS[kind][paint % DRIVERS[kind].length];

export const hitLine = (kind: KindId, roll: number): string => pick(HIT[kind], roll);
export const heldUpLine = (roll: number): string => pick(HELD_UP, roll);
export const brushedLine = (roll: number): string => pick(BRUSHED, roll);
export const nudgedLine = (roll: number): string => pick(NUDGED, roll);
export const holeLine = (roll: number): string => pick(HOLES, roll);
export const smashLine = (kind: LitterKind, roll: number): string => pick(SMASHED[kind], roll);

/** How each horn is spelt, and how high and how loud it is. */
export const HORNS: Record<KindId, { sounds: readonly string[]; rate: number; volume: number }> = {
  car: { sounds: ['Peep', 'Peep peep', 'Piiip'], rate: 1.1, volume: 0.04 },
  auto: { sounds: ['Pip pip', 'Pipipip', 'Meep'], rate: 1.55, volume: 0.032 },
  motorbike: { sounds: ['Beep', 'Bip bip bip'], rate: 1.75, volume: 0.028 },
  bus: { sounds: ['POM POM', 'BAAAAM'], rate: 0.68, volume: 0.055 },
  truck: { sounds: ['POOOOM', 'BAAARP'], rate: 0.56, volume: 0.06 },
  rickshaw: { sounds: ['Meep', 'Tee tee'], rate: 2, volume: 0.026 },
  bicycle: { sounds: ['Tring tring'], rate: 1, volume: 0.05 },
  cart: { sounds: ['Make way!'], rate: 1, volume: 0 },
};

/** Seven notes, as playing speeds of one honk, and when each starts in seconds. */
export const MUSICAL_HORN: ReadonlyArray<readonly [at: number, rate: number]> = [
  [0, 1.6], [0.2, 1.2], [0.3, 1.2], [0.4, 1.34], [0.6, 1.2], [0.98, 1.51], [1.18, 1.6],
];
