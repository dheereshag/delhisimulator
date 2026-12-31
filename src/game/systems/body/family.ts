import { buildOf, faceOf, type BuildId } from '../../life/body.ts';
import { HEIGHTS, SKINS } from '../../life/look.ts';
import type { SimState } from '../../types.ts';

export type Message = readonly [from: string, text: string];
type Topic = readonly [when: (state: SimState) => boolean, messages: readonly Message[]];

const skin = (state: SimState): number => state.life.body.look.skin;
const height = (state: SimState): number => state.life.body.look.height;
const built = (...builds: BuildId[]) => (state: SimState): boolean => builds.includes(buildOf(state));

/** Aunt Rekha looks at him the way the matrimonial page does. She is never right, and never has the last word. */
const TOPICS: readonly Topic[] = [
  [() => true, [
    ['Aunt Rekha', 'I have written a marriage advert for him. Tall, fair, well settled.'],
    ['Guddi', 'Which boy is this?'],
    ['Aunt Rekha', 'The one we can afford to print.'],
    ['Mum', 'I crossed out fair and wrote kind. It costs the same.'],
  ]],
  [state => skin(state) < 5, [
    ['Aunt Rekha', 'There is a cream. My neighbour’s son went two shades lighter in a week.'],
    ['Guddi', 'He had the flu, aunty.'],
    ['Mum', 'My son is exactly the colour I made him. Keep the cream.'],
  ]],
  [state => height(state) === 0, [
    ['Aunt Rekha', 'He should hang from a door frame. Ten minutes a day, and he will grow.'],
    ['Mum', 'He reaches everything I ever asked him for.'],
  ]],
  [state => skin(state) > SKINS.length - 3, [
    ['Aunt Rekha', 'Such fair skin. He gets it from our side.'],
    ['Guddi', 'He also returns phone calls. Ask who he gets that from.'],
  ]],
  [state => height(state) === HEIGHTS.length - 1, [
    ['Aunt Rekha', 'Tall boys are in demand this season.'],
    ['Guddi', 'So are onions.'],
  ]],
  [built('soft', 'sturdy', 'big'), [
    ['Uncle Prakash', 'I saw the photo. He has filled out.'],
    ['Mum', 'He has become thin. Look at the photo again.'],
    ['Uncle Prakash', 'He has become thin.'],
  ]],
  [built('lean'), [
    ['Uncle Prakash', 'In the photo I took him for the curtain rod.'],
    ['Guddi', 'He carried your fridge up two floors, uncle. You held the door.'],
  ]],
  [state => height(state) < HEIGHTS.length - 1, [
    ['Aunt Rekha', 'The Mehtas want a boy of five foot ten at least.'],
    ['Mum', 'Then the Mehtas want a ladder.'],
  ]],
  [() => true, [
    ['Aunt Rekha', 'The advert has a line for complexion. What do I write?'],
    ['Guddi', 'Write yes.'],
  ]],
  [({ life: { body } }) => body.look.glasses !== 'none', [
    ['Aunt Rekha', 'Take the glasses off in the photo. We’ll say they are only for reading.'],
    ['Mum', 'They are only for seeing.'],
  ]],
  [state => ['beard', 'full'].includes(faceOf(state)), [
    ['Aunt Rekha', 'What is that on his face?'],
    ['Guddi', 'A beard, aunty. We checked.'],
    ['Aunt Rekha', 'Is it staying?'],
    ['Mum', 'His grandfather’s stayed for fifty years.'],
  ]],
  [() => true, [
    ['Aunt Rekha', 'The Kapoors asked for a photo of him.'],
    ['Mum', 'Send the one where he is laughing.'],
    ['Aunt Rekha', 'You can’t see his face in that one.'],
    ['Mum', 'You can see him in it.'],
  ]],
];

/** They start on him on the fourth day, and get back to it about once a week. */
const [FIRST, EVERY] = [4, 6];

/** What the family group has to say this morning, if it is one of those mornings. */
export function familyTalk(state: SimState): readonly Message[] | null {
  if (state.day % EVERY !== FIRST) return null;
  const topics = TOPICS.filter(([when]) => when(state));
  return topics[Math.floor(state.day / EVERY) % topics.length][1];
}
