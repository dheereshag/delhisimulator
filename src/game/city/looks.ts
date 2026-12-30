import type { Point } from '../systems/world.ts';
import type { SimState } from '../types.ts';
import type { Hours } from './cast.ts';

type Moment = Pick<SimState, 'day' | 'minuteOfDay'>;

/** Something that repays a second glance, and what he says about it. */
export interface Look {
  id: string;
  name: string;
  x: number;
  y: number;
  /** What people say about it before he has found it. */
  hint: string;
  line: string;
  on?: 'sunday' | 'weekdays';
  hours?: Hours;
}

type Rumour = Pick<Look, 'id' | 'x' | 'y' | 'hint'>;

export const LOOKS: readonly Look[] = [
  {
    id: 'stuck-kite', name: 'the kite in the tree', x: 488, y: 1326, hint: 'Something with a tail is stuck in a tree at the cricket ground.',
    line: 'Stuck since January. It has the best view of the match and no way to clap.',
  },
  {
    id: 'gali-gate', name: 'the locked gate', x: 627, y: 1036, hint: 'Somebody practises scales behind a gate near the tea stall.',
    line: 'Always locked, and always somebody practising inside. The wrong note is in the same place every day.',
  },
  {
    id: 'khanna', name: 'Mr Khanna’s window', x: 716, y: 1256, hint: 'One house by the cricket ground buys a lot of glass.',
    line: 'Three panes are new. The fourth one looks nervous.',
  },
  {
    id: 'pillar', name: 'metro pillar 648', x: 1380, y: 570, hint: 'One pillar east of the metro station is half the colony’s address.',
    line: 'Pillar 648. Half of Uttam Nagar gives this as its address.',
  },
  {
    id: 'milestone', name: 'the milestone', x: 1194, y: 668, hint: 'Delhi starts at a small stone near the north crossing.',
    line: 'Delhi, 0 kilometres. So this is it, then.',
  },
  {
    id: 'phone-booth', name: 'the phone booth', x: 872, y: 830, hint: 'There is still a phone with its own door, near the kids park.',
    line: 'People stood in line here to say four things quickly. I have unlimited calls and I say “busy”.',
  },
  {
    id: 'scaffold', name: 'the building site', x: 722, y: 1866, hint: 'Phase two is ready soon. It is worth seeing how soon.',
    line: 'Phase two, ready soon. The board has been repainted more often than the building.',
  },
  {
    id: 'sale-board', name: 'the sale board', x: 988, y: 1902, hint: 'Somebody is selling a morning kitchen at Yamuna Apartments.',
    line: 'Third floor, morning light in the kitchen. I have already decided where the kettle goes.',
  },
  {
    id: 'tower', name: 'the water tower', x: 442, y: 1432, hint: 'Every set of directions on the west side starts with one tall thing.',
    line: 'A hundred thousand litres up there. The tap at home has not heard about this.',
  },
  {
    id: 'plaque', name: 'the plaque', x: 1248, y: 1222, hint: 'The garden has a label that nobody reads.',
    line: 'Built around 1490. Nobody is sure for whom. Imagine this much garden and no name on the bill.',
  },
  {
    id: 'ambassador', name: 'the old Ambassador', x: 1202, y: 1568, hint: 'A minister’s old car has retired to the avenue.',
    line: 'It once drove a minister. Now it drives a family of squirrels.',
  },
  {
    id: 'letterbox', name: 'the letterbox', x: 1210, y: 1458, hint: 'One red letterbox is still waiting on the avenue.',
    line: 'Next collection, 4 PM. It does not say which year. I should write to Mum anyway.',
  },
  {
    id: 'broken-wall', name: 'the gap in the wall', x: 606, y: 1512, hint: 'Near the water tower, people have made a gate of their own.',
    line: 'The gate is ten steps away. Everybody uses the hole.',
  },
  {
    id: 'hoarding', name: 'the hoarding', x: 1004, y: 1506, hint: 'A very big promise stands over the avenue.',
    line: '“Ten minutes. Brings it in forty.” An honest advertisement, at last.',
  },
  {
    id: 'nursery', name: 'the nursery sign', x: 1610, y: 1040, hint: 'The nursery in the east has a sign for confused parents.',
    line: '“Plants only.” Too many parents came with a birth certificate and a two-year-old.',
  },
  {
    id: 'banyan', name: 'the banyan', x: 1500, y: 1850, hint: 'Down south there is a tree older than the argument under it.',
    line: 'Older than the road, the colony and the argument under it.',
  },
  {
    id: 'bazaar-frames', name: 'the empty frames', x: 1242, y: 760, on: 'weekdays', hint: 'The Sunday bazaar looks odd on any other day.',
    line: 'Six days a week it is a parking dispute. On Sunday it is a bazaar.',
  },
  {
    id: 'two-plates', name: 'the couple, briefly', x: 1226, y: 1352, on: 'sunday', hours: [17.5, 19.5], hint: 'On Sunday evenings, one bench in the garden is taken.',
    line: 'Two plates of dumplings and one blue bag. I am walking faster now.',
  },
];

const PREFIX = 'look:';
export const lookId = (id: string): string => PREFIX + id;

/** The wall and the cat count too, but have a page of their own. */
const OTHERS: readonly Rumour[] = [
  { id: 'wall', x: 520, y: 1034, hint: 'A wall west of the tea stall has news, in chalk.' },
  { id: 'cat', x: 1104, y: 1400, hint: 'One cat has a different office every day.' },
];
export const LOOKS_IN_ALL = LOOKS.length + OTHERS.length;

export const noticed = ({ learned }: Pick<SimState, 'learned'>): number => learned.filter(id => id.startsWith(PREFIX)).length;

export function onShow({ on, hours }: Look, { day, minuteOfDay }: Moment): boolean {
  if (on && (on === 'sunday') !== (day % 7 === 0)) return false;
  return !hours || (minuteOfDay >= hours[0] * 60 && minuteOfDay < hours[1] * 60);
}

/** What people say about the nearest thing he has not found yet. */
export function rumour({ learned }: Pick<SimState, 'learned'>, { x, y }: Point): string | null {
  const away = (thing: Rumour): number => Math.hypot(thing.x - x, thing.y - y);
  const left = [...LOOKS, ...OTHERS].filter(({ id }) => !learned.includes(lookId(id)));
  return left.length ? left.reduce((best, thing) => away(thing) < away(best) ? thing : best).hint : null;
}
