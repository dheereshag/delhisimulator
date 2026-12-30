import type { KindId } from './kinds.ts';
import type { Told } from './script.ts';

/** Something that goes wrong on one evening in three, and shows her more than the rest of it put together. */
export interface Mishap { id: string; text: string; ask: string; replies: readonly Told[]; on?: readonly KindId[] }

export const MISHAPS: readonly Mishap[] = [
  { id: 'tea', on: ['coffee', 'puri', 'walk'], text: '* The boy with the tray trips over a dog that was not there a second ago. Two teas land in your lap. He turns white.', ask: '(surprised) Oh no. Are you all right?', replies: [
    ['“I am fine. Are you?”, to the boy', ['* He nods. He is about sixteen. It is his second day.', '(warm) You asked him first.'], { comfort: 5, trust: 4 }, 'kind'],
    ['“At least it was not the soup”', ['(laugh) There is still time for the soup.'], { interest: 5, comfort: 3 }, 'kind'],
    ['“Can you not look where you are going?”', ['* The boy says sorry five times. She looks at her cup.', '(down) He had already said it.'], { comfort: -6, interest: -4 }, 'unkind'],
  ] },
  { id: 'monkey', on: ['garden', 'walk', 'kites', 'coffee'], text: '* A monkey sits down between you. It looks at her, it looks at you, and then it takes your left shoe up a tree.', ask: '(laugh) It is trying it on.', replies: [
    ['Offer it the right one as well', ['* It throws the left one at you, disgusted.', '(laugh) It does not like the cut.'], { interest: 6, comfort: 4 }],
    ['Climb up after it', ['* You get one metre off the ground. You stay there for a while. She brings you a biscuit.'], { interest: 4, comfort: 5 }],
    ['Go on with one shoe', ['(laugh) You are just going to go on? Like that? ...I like that very much.'], { comfort: 6 }],
  ] },
  { id: 'mum', text: '* Your phone rings. It is Mum. It is a video call. You press the wrong button.', ask: '* Mum can see everything. She has put on her glasses.', replies: [
    ['“Mum, this is a friend of mine”', ['Mum: Is she eating? Move the telephone. A bit lower. What IS that? Is that all that she has got?', '(laugh) Hello! It is very good!'], { trust: 4, comfort: 4 }],
    ['“The line is very bad, Mum”', ['Mum: I can see you moving your mouth, Aman. You are doing it yourself.', '(laugh) Kshhh. Hello? Kshhh.'], { interest: 6, comfort: 3 }],
    ['“I will ring you back in an hour”', ['Mum: One hour. I will be sitting here.', '(smile) You will really ring back, won’t you?', '> She really will be sitting there.'], { trust: 6 }],
  ] },
  { id: 'cut', text: '* The power goes. All of it: the lamps, the fans, the music. Somebody says “oh” in the dark, and four hundred other people say it too.', ask: '* For a second nobody can see anything. Her sleeve is still next to yours.', replies: [
    ['Say nothing at all', ['* One after the other people hold up their phones, like stars that have to be switched on first.', '(warm) I hope that they take their time with it.'], { comfort: 7 }],
    ['“Everybody hold on to your own dinner”', ['* A stranger in the dark says: “Too late.”', '(laugh) That was MINE!'], { interest: 5, comfort: 4 }],
    ['Hold up your phone so that the cook can see', ['* He goes on frying. He gives you both one extra, without a word.', '(smile) You did that before you even looked for me. I noticed. I liked it.'], { trust: 6, comfort: 2 }, 'kind'],
  ] },
  { id: 'band', on: ['ride', 'walk', 'rain', 'coffee', 'puri'], text: '* A wedding band turns into the road, twenty men in red, and will not fit past you. The trombone gets you to hold his trombone while he does up his shoe.', ask: '(laugh) Now you belong to them.', replies: [
    ['Blow into it, once', ['* It is the sound of a cow being told bad news. The entire band stops, and then applauds.', '(laugh) AGAIN!'], { interest: 7, comfort: 3 }],
    ['Hold it very respectfully', ['* You stand there like a museum. The groom salutes you from his horse. You salute back.'], { comfort: 5, trust: 2 }],
    ['Give it to her', ['* She plays four clear notes. You look at her. “School orchestra,” she says. “We do not talk about it.”'], { interest: 5, comfort: 5 }],
  ] },
  { id: 'bill', on: ['coffee', 'puri', 'books', 'museum', 'film'], text: '* The bill comes. There are four teas on it that nobody drank, and a “table charge”. You are sitting on a wall.', ask: '(smile) How do we do this? The bill, I mean. And the wall.', replies: [
    ['“Half each? I will take the odd rupee”', ['(smile) Half each. You may keep the rupee. You have earned it with the wall.'], { trust: 5, comfort: 3 }],
    ['“You pay this one, I pay the next one”', ['(smile) The next one. That was neatly done.'], { interest: 5, comfort: 2 }],
    ['“Let me get it tonight. I would like to”', ['(calm) All right. And I get it next time, and you do not argue.', '> I will not argue.'], { comfort: 3 }],
  ] },
  { id: 'uncle', text: '* A man you have never seen before sits down at your table. “Do not mind me,” he says. “When is the wedding?”', ask: '(surprised) ...Do you know him?', replies: [
    ['“We came for the bread, sir. Do you want some?”', ['* He does. He stays for ten minutes and tells you about his knee. He leaves without his hat.', '(laugh) I miss him already.'], { comfort: 6, trust: 2 }, 'kind'],
    ['“Yours or ours?”', ['* “MINE was in 1974!” he says, and shows you a photograph. She has very kind eyes. He puts it away again carefully.'], { interest: 6, comfort: 3 }],
    ['“We are not at that bus stop yet”', ['(warm) That was a good answer. For him, and for me.'], { trust: 6 }],
  ] },
  { id: 'goat', on: ['village', 'garden', 'books', 'walk'], text: '* A goat has eaten your map, your receipt and the last third of your sleeve. It has a bell. It seems to be an official.', ask: '(laugh) It is looking at your other sleeve.', replies: [
    ['Give it the other sleeve, so that they match', ['(laugh) FASHION!'], { interest: 7, comfort: 3 }],
    ['Find out whom it belongs to', ['* It belongs to a girl of eight, who apologises to you for ever. You buy a cucumber from her. The goat eats it.', '(smile) That was well solved.'], { trust: 6, comfort: 3 }, 'kind'],
    ['Run', ['* Goats like it when you run. You learn that now.', '(laugh) LEFT! NO! YOUR LEFT!'], { interest: 5, comfort: 5 }],
  ] },
  { id: 'driver', on: ['ride', 'rain', 'museum', 'party'], text: '* The rickshaw driver has lost his way. He has been going round the same roundabout for ten minutes, and he is too proud to say so.', ask: '* She has noticed it. You have noticed it. A policeman waves to you for the third time.', replies: [
    ['“Could you show us that statue once more?”', ['* He is so relieved that he tells you the statue’s entire life. Then, very casually, he asks somebody the way.', '(warm) That was so elegant. He will never know.'], { trust: 6, comfort: 5 }, 'kind'],
    ['“I think that we are lost. So am I, always”', ['* He laughs until he has to stop. All three of you ask a woman with onions.'], { comfort: 7, trust: 3 }, 'kind'],
    ['“I am not paying for this”', ['* It gets very quiet in the rickshaw. She gives him double when you get out.', '(away) He was ashamed. You could have seen it from behind.'], { interest: -5, comfort: -5 }, 'unkind'],
  ] },
];

/** Picks one that fits, and that did not happen last time. */
export function mishapFor(kind: KindId, before: readonly string[], roll: number): Mishap {
  const fits = MISHAPS.filter(({ on, id }) => (!on || on.includes(kind)) && !before.includes(id));
  const all = fits.length ? fits : MISHAPS.filter(({ on }) => !on || on.includes(kind));
  return all[Math.floor(roll * all.length) % all.length];
}
