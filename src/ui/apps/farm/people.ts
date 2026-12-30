import { SPOTS } from '../../../game/art/country/plan.ts';
import { met } from '../../../game/life/farm.ts';
import { chapterFor } from '../../../game/systems/country/talk.ts';
import { KNOWN, postOf, villager, type Who } from '../../../game/systems/country/cast.ts';
import type { SimState } from '../../../game/types.ts';
import { el } from '../../dom.ts';
import { note } from './kit.ts';

const PLACES: ReadonlyArray<readonly [keyof typeof SPOTS, string]> = [
  ['diner', 'at the diner'], ['bittu', 'by the slow petrol pump'], ['kiln', 'at the brick kiln'], ['busStop', 'by the bus shelter'], ['accountant', 'by the land records'], ['grocery', 'at Lalit Stores'], ['shrines', 'by the shared wall'], ['council', 'outside the council'],
  ['school', 'at the school'], ['square', 'in the square'], ['handPump', 'at the hand pump'], ['dharampal', 'at home'], ['kamla', 'at home'], ['dairy', 'at the dairy'], ['well', 'by the well'], ['press', 'by the cane press'], ['pit', 'at the wrestling pit'], ['market', 'on the market ground'], ['gate', 'by your fence'], ['canal', 'down at the canal'],
];

function whereabouts(state: SimState, who: Who): string {
  const post = postOf(state, who);
  if (!post) return 'indoors now';
  const [nearest] = PLACES.map(([id, words]) => [Math.hypot(SPOTS[id].x - post.x, SPOTS[id].y - post.y), words] as const).sort(([a], [b]) => a - b);
  return nearest[1];
}

function person(state: SimState, who: Who): HTMLElement {
  const { name, about } = villager(who);
  const news = chapterFor(state, who) !== null;
  return el('li', '', el('strong', '', name), el('span', '', whereabouts(state, who)), el('small', '', about + '.'), news && el('em', '', 'Has something to tell you'));
}

export function peoplePage({ state }: { state: SimState }): HTMLElement {
  const known = KNOWN.filter(who => met(state, who));
  const rest = KNOWN.length - known.length;
  return el('div', '',
    el('h2', '', 'People', el('small', '', known.length ? 'And where they are at this hour' : '')),
    known.length > 0 && el('ul', 'farm-people', ...known.map(who => person(state, who))),
    rest > 0 && note(`${rest} ${rest === 1 ? 'person' : 'people'} out there you have not said good morning to. They have noticed.`));
}
