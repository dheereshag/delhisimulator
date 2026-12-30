import type { SimState } from '../../types.ts';
import { planOf, type MissionId } from './catalogue.ts';

export type Ending = 'kind' | 'plain' | 'sharp';

/** A longer story made of missions, which ends as he has been, not as he says that he is. */
export interface Arc {
  title: string;
  about: string;
  missions: readonly MissionId[];
  endings: Readonly<Record<Ending, { title: string; lines: readonly string[] }>>;
}

export const ARCS = {
  trust: {
    title: 'The Signature', about: 'Savitri, and the things that she signed', missions: ['form', 'metres', 'tickets'],
    endings: {
      kind: { title: 'She signs once more', lines: ['Savitri has been asked to sit at a window again, on Tuesdays, without pay. People bring her their files before they bring them to the clerks.', '“I read them to the end,” she says. “It is all anybody ever wanted. You could have told me that at the start.” I could not have. She had to walk it.'] },
      plain: { title: 'A clean desk', lines: ['Savitri has thrown away eleven thousand carbon copies. She kept nine.', '“You were useful,” she says, which from her is a medal. She has given you her stapler. It still works. It has opinions.'] },
      sharp: { title: 'The drawer', lines: ['Everything was settled quickly and nobody asked. Savitri has put the papers in a drawer and the key in another drawer.', '“It is how I did it as well,” she says. She does not say it to hurt you. You wish that she had.'] },
    },
  },
  ambition: {
    title: 'The Good Shirt', about: 'How far up, and in whose company', missions: ['reverse', 'friday', 'shirt', 'logout'],
    endings: {
      kind: { title: 'He goes in front', lines: ['Ms. D’Souza rang. A firm wants somebody who “brings people along”. She read that out twice, because nobody had ever filled in the box.', 'Imran says the shirt suits you now. It has a stain from the interview road that will not come out. You have stopped trying.'] },
      plain: { title: 'On the list', lines: ['You are on Ms. D’Souza’s list, in ink. When something opens, it opens to you third or fourth.', '“That is where the good ones are,” she says. “The first two always say yes to everything.”'] },
      sharp: { title: 'A very clean shirt', lines: ['The shirt has never looked better. People at the tech park nod at it.', 'Imran nods as well, from across the road. He used to cross it.'] },
    },
  },
  home: {
    title: 'An Address', about: 'Who lives where, and who says so', missions: ['fridge', 'buyer', 'guddi', 'election', 'registry'],
    endings: {
      kind: { title: 'Somebody’s house', lines: ['Sushma aunty has written a list of who gets a key if she locks herself out. There are three names on it. The second one is yours.', 'Guddi has corrected the drawing. The balcony is gone, and there are eleven people at the gate. You counted. One of them is waving.'] },
      plain: { title: 'Room 11', lines: ['The letters come to Sushma aunty now, in her own name. She opens all of them, even the ones from the water board.', 'Yours still say Room 11. The postman has stopped asking which house.'] },
      sharp: { title: 'Four walls', lines: ['Everybody has the paper that they wanted. The couple has the flat, aunty has the plate, and you have been paid.', 'It is a quiet evening in the lane. You notice that you are listening for somebody to knock.'] },
    },
  },
} as const satisfies Record<string, Arc>;

export type ArcId = keyof typeof ARCS;
export const ARC_IDS = Object.keys(ARCS) as ArcId[];
export const arcOf = (id: MissionId): ArcId | null => ARC_IDS.find(arc => (ARCS[arc].missions as readonly MissionId[]).includes(id)) ?? null;

/** How it came out, or null while some of it is still ahead. */
export function endingOf({ life: { missions: { done } } }: SimState, arc: ArcId): Ending | null {
  const { missions } = ARCS[arc];
  if (!missions.every(id => done[id])) return null;
  const sum = missions.reduce((total, id) => total + (planOf(id).lean[done[id].choice] ?? 0), 0);
  return sum >= 2 ? 'kind' : sum < 0 ? 'sharp' : 'plain';
}
