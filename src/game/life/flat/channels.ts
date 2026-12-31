import { festivalOn, nextFestival, seasonOf, weekday, type SeasonId } from '../../calendar.ts';
import { apology, forecastFor, SEASON_LINES } from '../../forecast.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, type WeatherKind } from '../../weather.ts';
import { itemOf } from '../flat.ts';
import { dealOf, dealt, priceOf, saleOn } from './shop.ts';

export type Scene = 'news' | 'cricket' | 'soap' | 'shop' | 'nature' | 'kitchen' | 'fish';
export interface Programme { channel: Scene; name: string; title: string; lines: readonly string[] }

const pick = <T>(from: readonly T[], day: number, salt: number): T => from[Math.floor(dayRoll(day, salt) * from.length)];
const inWords = (days: number): string => days === 1 ? 'tomorrow' : `in ${days} days`;

const HEADLINES = [
  'The flyover will open next month, says the man who said so last month.',
  'A cow has been elected chair of a housing society. Turnout was high.',
  'Onion prices rise. Onions could not be reached for comment.',
  'The committee on delays has asked for more time.',
  'A rickshaw driver used the meter today. Police are looking into it.',
  'Scientists confirm that the other queue is faster.',
  'The river has been declared clean by somebody who was standing far away.',
  'A pothole on the Ring Road is ten years old today. Residents have brought a cake.',
  'The new app to report broken apps is not working.',
  'Two weddings used the same band last night. Neither has noticed.',
  'A man has found the end of a queue. He would like to remain anonymous.',
  'The monkey who took the minister’s file has returned it. It was signed.',
  'Experts agree that it will either rain or not. The panel has been asked to stay on.',
  'The lift in the Department of Lifts is out of order.',
] as const;

const SKIES: Record<WeatherKind, string> = {
  smog: 'smog', haze: 'hazy', clear: 'clear', fog: 'fog until ten', rain: 'showers', storm: 'heavy rain', heat: 'very hot', dust: 'a dust storm', cloudy: 'grey',
};

function news({ day }: SimState): Programme {
  const { kind, high, low, sure } = forecastFor(day, day + 1);
  const sorry = apology(day);
  const festival = festivalOn(day);
  return { channel: 'news', name: 'Capital 24', title: festival ? `${festival.name}, live, from a balcony` : 'The nine o’clock news, all day', lines: [
    pick(HEADLINES, day, 84),
    `Tomorrow: ${SKIES[kind]}, ${low}° to ${high}°. We are ${sure}% sure, which is a lot for us.`,
    sorry ?? SEASON_LINES[seasonOf(day).id],
    festival ? 'Our reporter has been given sweets and can no longer be understood.' : `${nextFestival(day).festival.name} is ${inWords(nextFestival(day).inDays)}. Shops say hurry. Shops always say hurry.`,
  ] };
}

const SIDES = ['Uttam Nagar Lions', 'Rohini Rockets', 'Okhla Bearings', 'Saket Society', 'Shahdara Express', 'Dwarka Sector 9'] as const;
const OVERS = [
  ['He has left that one alone. It has not left him alone.', 'Bowled. He is looking at the pitch. The pitch is looking away.'],
  ['Up in the air, two men under it, both of them polite. Dropped.', 'They are blaming the sun. It is a night match.'],
  ['Six. Into the car park. Somebody’s car alarm is appealing.', 'The ball has been returned by a gentleman who would like to talk about his windscreen.'],
  ['The umpire has raised one finger. It is not clear at whom.', 'The batter is asking for a second opinion. He is asking his mother. She is in row four.'],
  ['Hit straight up. Three men are shouting “mine”. It is nobody’s.', 'The captain has clapped once. In this team that is an insult.'],
  ['There is a kite on the pitch. Play stops until its owner has been found.', 'He is nine. He has asked for a signature and got eleven.'],
  ['And that is a run out, by a distance you could rent.', 'They both called “yes”. They were both talking to somebody else.'],
] as const;

function cricket({ day }: SimState): Programme {
  const at = Math.floor(dayRoll(day, 85) * SIDES.length);
  const [home, away] = [SIDES[at], SIDES[(at + 1 + Math.floor(dayRoll(day, 86) * (SIDES.length - 1))) % SIDES.length]];
  const runs = 110 + Math.floor(dayRoll(day, 87) * 90);
  const league = festivalOn(day)?.id === 'league';
  return { channel: 'cricket', name: 'Pavilion TV', title: league ? 'Street Cup final, build-up to the build-up' : `${home} against ${away}`, lines: [
    `${away} need ${8 + runs % 23} from the last over. The experts have used up their words and are only pointing.`,
    ...pick(OVERS, day, 88),
    seasonOf(day).id === 'monsoon' ? 'Rain has stopped play. The covers are on. A dog is on the covers.' : `${dayRoll(day, 89) < 0.5 ? home : away} win. A man in the crowd is crying. It is not clear that he has a team.`,
  ] };
}

/** The House of Nine Keys: nobody has ever seen the first episode. */
const EPISODES: readonly (readonly [title: string, ...lines: string[]])[] = [
  ['The ninth key', 'Grandmother has nine keys on her belt. This morning there are eight.', 'Everybody turns around, one after the other. Twice.', 'The cook is smiling. The cook never smiles.'],
  ['He is alive', 'Ranvir, who drowned in episode 212, is standing in the doorway. He is dry.', 'His wife has remarried. Her new husband is also called Ranvir.', 'Thunder. It is ten in the morning.'],
  ['The wrong tea', 'Somebody has put salt in the tea. The camera goes very close to the cup.', '“Who made this?” asks the uncle. The music knows. We do not.', 'It was the good daughter-in-law, by mistake. She confesses for eleven minutes.'],
  ['The twin', 'It was not Ranvir. It was his twin, Karanvir, who has a moustache.', 'The moustache falls off.', 'It was Ranvir.'],
  ['A letter', 'A letter comes. It lies on the table for the whole episode.', 'Everybody walks past it and looks.', 'It is the electricity bill. It is a very large electricity bill.'],
  ['The slap', 'The slap lasts four minutes, from three sides.', 'In the last minute he catches her hand.', 'There is a ring on it. It is the ninth key’s ring.'],
  ['Memory', 'The aunt has fallen down one stair and remembers nothing.', 'She is happier. She is kind to the cook.', 'The family votes on whether to tell her.'],
  ['The safe', 'Nine keys, one safe. They open it at last.', 'Inside is another, smaller safe.', 'Grandmother laughs until the credits.'],
  ['The portrait', 'The portrait of Grandfather has been hung the other way round.', 'On the back it says: “Look behind the other one.” There is no other one.', 'There is now. The uncle has bought six.'],
  ['The blind date', 'Ranvir’s mother has chosen a girl for him. The girl has chosen a lawyer.', 'They have dinner. He is allergic to it. It is love.', 'His wife is waiter number two.'],
  ['The court', 'The house goes to court. The house wins.', '“I object,” says everybody, one after the other, standing up slowly.', 'The judge has the ninth key around his neck. He does not know what it is.'],
  ['The power cut', 'It is dark for the whole episode. You can hear bangles.', 'Somebody says, “I have always known.” Nobody says who.', 'The light comes back. Everybody is standing somewhere else.'],
  ['The wedding that stops', '“This wedding cannot take place,” says a voice at the door.', 'It is the caterer. There is no gas.', 'They marry hungry. It is the best episode this year.'],
];

function soap({ day }: SimState): Programme {
  const [title, ...lines] = EPISODES[day % EPISODES.length];
  return { channel: 'soap', name: 'Star Family', title: `The House of Nine Keys, episode ${1840 + day}: ${title}`, lines: weekday(day) === 'Sun' ? [...lines, 'Tomorrow the same, but slower.'] : lines };
}

function shop(state: SimState): Programme {
  const deal = dealOf(state);
  const sale = saleOn(state.day);
  const offer = deal && `Only today: ${itemOf(deal).label.toLowerCase()} for ${rupees(priceOf(state, deal).now)}, and not ${rupees(priceOf(state, deal).was)}.`;
  return { channel: 'shop', name: 'Buy Now', title: 'It is not a sales programme, it is a family', lines: [
    offer || (dealt(state) ? 'Today’s offer is gone. Somebody bought it. We think of him often.' : 'We have sold you everything. We do not know what to do with our hands.'),
    '“I used to be sad,” says a man in a studio. “Then I telephoned.”',
    sale ? `${sale.name}: ${Math.round(sale.off * 100)}% off everything. ${sale.words}` : 'There are three left. There were three left on Monday.',
  ] };
}

const ANIMALS: Record<SeasonId, readonly string[]> = {
  smog: ['The house lizard. He came in for the winter and has not mentioned rent.', 'He watches the bulb as others watch the sea.', 'A moth. He considers it. He has eaten. He lets it go, this once.'],
  winter: ['The street dog in January turns four times before he lies down. Science says once is enough.', 'He has chosen the warm bonnet of a stranger’s car.', 'The stranger is late for work. He waits. So would you.'],
  spring: ['The pigeon builds her nest: two twigs and confidence.', 'It is on somebody’s air conditioner. It is always on somebody’s air conditioner.', 'The male brings a third twig. It is a pen.'],
  summer: ['At 44 degrees the water buffalo does the only sensible thing.', 'She will be in the pond until October.', 'We asked for an interview. She breathed out.'],
  monsoon: ['After the first rain ten thousand frogs come out to sing about it.', 'Each believes that he is the soloist.', 'The heron has come for the concert. The heron has come for dinner.'],
};

const nature = ({ day }: SimState): Programme => ({ channel: 'nature', name: 'Planet, quietly', title: 'Animals Who Live Here Too', lines: ANIMALS[seasonOf(day).id] });

const RECIPES = [
  ['Rice in one pot', 'Today: rice. “Rice is a conversation,” says Chef Mohini. She does not let it speak.', 'Two cups of water to one of rice. She uses three and talks about her mother.', 'Do not lift the lid. She lifts the lid. We cut to the advertisement.'],
  ['An aubergine, for people who say no', 'It goes straight on the flame until it looks like a mistake.', 'Then you peel off the mistake.', 'Her husband, who says no to aubergine, has had thirds.'],
  ['Pickle in thirty days', '“Leave it in the sun for a month,” says Chef Mohini. She takes out one she made earlier. It is from 2011.', 'The studio has gone quiet. Everybody is given a spoon.', 'The cameraman has asked for his mother.'],
  ['A soup for people with a cold', 'Ginger, pepper, and as much garlic as your family allows.', '“If you can smell it you did not need it,” says Chef Mohini.', 'The cameraman can smell it now. The cameraman is crying.'],
  ['Birthday cake without an oven', 'In a pressure cooker, without the whistle. Nobody may ask how it works.', 'She waits. We all wait. This is live.', 'It has come out. It leans a little. So did the birthday boy, she says.'],
  ['Six things to do with one potato', 'Five of them are chips.', 'The sixth one is a secret, and she does it with her back to us.', 'Forty people work in this studio. There was one potato.'],
  ['Left-over bread', 'Yesterday’s bread, an onion, a chilli, and nobody watching.', '“This is not a recipe,” she says. “This is Tuesday.”', 'Eleven thousand people have written in for it.'],
] as const;

function kitchen({ day }: SimState): Programme {
  const [title, ...lines] = pick(RECIPES, day, 80);
  return { channel: 'kitchen', name: 'Lid On', title, lines };
}

const fish = (): Programme => ({ channel: 'fish', name: 'Channel 7', title: 'Fish', lines: ['A tank. Four fish. No sound.', 'One of them goes behind the castle.', 'It comes out on the other side. That is the whole programme, and you have never felt better.'] });

const GUIDE = [news, cricket, soap, shop, nature, kitchen, fish] as const;

/** Everything that is on today. */
export const programmes = (state: SimState): Programme[] => GUIDE.map(programme => programme(state));
