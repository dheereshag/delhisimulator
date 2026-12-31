import type { ItemId } from '../../life/flat.ts';
import type { Find } from '../../life/flat/pastimes.ts';

export const pick = <T>(lines: readonly T[]): T => lines[Math.floor(Math.random() * lines.length)];

/** What he says when a thing is standing where it belongs. Short, because he is out of breath. */
export const FIRST_WORDS: Partial<Record<ItemId, string>> = {
  photos: 'Ten pegs. Now I have to go somewhere.', almanac: 'The cow approves of March.', cricketer: 'I was there. In spirit. On a roof.', poster: 'Romance. In Switzerland. In room 11.',
  mirror: 'Ah. That is what everybody else has been looking at.', plant: 'Welcome. The light is bad and the company is me.',
  'curtains-indigo': 'The wall outside has never looked so mysterious.', 'curtains-mustard': 'It is sunny. It is raining, but it is sunny.',
  'paint-sun': 'It smells of paint and good decisions.', 'paint-sky': 'More sky than the window. I have won something.', 'paint-rose': 'I will not explain this to anybody.', 'paint-lime': 'White. For now.',
  broom: 'You and me against the city.', 'sheet-elephants': 'Forty. No. Thirty-nine.', 'sheet-check': 'I will sleep like a picnic.', rug: 'Goodbye, Portugal.',
  beanbag: 'It has made a noise like a disappointed aunt.', lino: 'Teak. Do not look closely. Teak.', mattress: 'My back has asked who this is.', wardrobe: 'My shirts have a door. I have a man with doors.',
  shade: 'It was a police station. Now it is an evening.', lamp: 'One page of light.', fairylights: 'Every night is somebody’s wedding.',
  kettle: 'Two minutes. Raghu must never know.', cooker: 'Three whistles. COUNT them. Yes, Mum.', stove: 'Rice AND lentils. At once. Who am I?', fridge: 'It hums. I hum back.',
  geyser: 'Hot water, and it is mine.', cooler: 'Here it comes. Here comes the sea.', tv: 'Seven channels. Let us see what everybody has been crying about.', inverter: 'Let them cut it. Let them try.',
  bookshelf: 'I am a man with a library. It has twelve books in it.', guitar: 'Hello. I am sorry about what is coming.', desk: 'A drawer. I will put later into it.', pc: 'It has lights inside. Nobody knows why.',
};

/** Said by whoever carried it up. */
export const COURIERS = [
  'Parcel, room 11. Sign with your finger. It will look like a snake, everybody’s does.',
  'I rang three times. It was the house next door. Here.',
  'Heavy, no? It was lighter at the bottom of the stairs.',
  'Give me five stars, sir. My mother checks.',
  'The box is bent. The box came bent. We are all a bit bent.',
  'The map said you live in the river.',
  'It says “do not bend”. I want you to know that I read that afterwards.',
  'Third floor? Ground floor? Oh. I like this street.',
  'My shift ended at two. My shift ends every day at two. Look at me.',
] as const;

/** The box goes back to the door as soon as he leaves without it. */
export const PUT_BACK = ['It can wait outside the door. It has waited this long.', 'I am not taking a box for a walk.', 'Later. Boxes keep.'] as const;

/** Through a wall as thick as a biscuit, by time of day. */
export const VOICES: Record<'morning' | 'day' | 'evening' | 'night', readonly string[]> = {
  morning: ['Who has taken my slipper? One. Who takes one?', 'Get up. Get UP. It is nearly seven. It is six.', 'There is soap in the tea. Why is there soap in the tea?', 'Mummy, he is breathing on my bread.', 'Where is the other sock? No. The OTHER other sock.', 'He says he has a stomach ache. He says it every Monday.'],
  day: ['No, madam, I do not want a credit card. I want a nap.', 'The leak? The building calls it a feature.', 'And I said to her. No. Listen. And I SAID to her.', 'Who puts a wardrobe in front of a door? Oh. It was us.', 'I am on hold. They are playing the song again. I know the song now.', 'It is not gossip if I was there. I was nearly there.'],
  evening: ['That was three whistles. That was FOUR.', 'He is out! No. He is not out. Who is out?', 'Turn it down, the boy next door is studying. Is he studying?', 'If you eat that now, what will you eat then?', 'She has opened the letter. I told you. Do not talk, she is opening it.', 'Homework first. What do you mean, there is none? There has never been none.', 'I only asked how old she is. That is a normal question.', 'You always say five minutes. Say a real number.'],
  night: ['Did you lock it? Did you check that you locked it?', 'You are snoring. I am not asleep. Then who is snoring?', 'Goodnight. Goodnight. Goodnight. Yes, goodnight.', 'What was that? That was the fridge. We do not have a fridge.', 'Are you awake? No? I was thinking about the balcony. We should have one.'],
};

export const FINDS: Record<Find, string> = {
  '': 'Dust, one ant, and somebody’s hair. Not mine.', coin: 'There was money under there. So that is what a bank is.',
  button: 'A button. It has been looking for me too.', bead: 'A glass bead. Somebody’s necklace has been one short for years.', ticket: 'A cinema ticket from 1998. Row C. I hope it was good.',
};

export const COMBED = ['That side has its own opinion. Fine.', 'Good. Now nobody look at it.', 'I look like my own passport.', 'Presentable. From the left.'] as const;

/** What the plant has to say for itself, by size. */
export const GROWN = [
  '', 'A second leaf. I have told nobody. I would like to tell somebody.', 'It has found the window frame. It has plans.', 'It has reached the top. Without a ladder, without asking.',
  'It is crossing over. Do not look down.', 'It has come down the other side. A whole journey, and it never left the room.', 'All the way round. The window is wearing it.',
] as const;

export const RESTED = ['Nothing happened. It was excellent.', 'I thought about something. It went away.', 'Somewhere a phone rang. It was not my problem.'] as const;
