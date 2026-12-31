import { rupees } from '../../../format.ts';
import { affords, applyEffects, type Effects } from '../../../life/effects.ts';
import { CROP_IDS, did, didToday, farmOf, mine } from '../../../life/farm.ts';
import { buyHen, HEN } from '../../../life/farm/beasts.ts';
import { canSow, CROPS } from '../../../life/farm/crops.ts';
import { fairOpen, marketOpen } from '../../../life/farm/market.ts';
import type { SimState } from '../../../types.ts';
import { spot, type Land } from '../land.ts';

interface Ware { id: string; label: string; effects: Effects; says: string; once?: string; when?: (state: SimState) => boolean }
interface Stall { id: string; x: number; y: number; prompt: string; title: string; open: (state: SimState) => boolean; wares: readonly Ware[] }

const STALLS: readonly Stall[] = [
  {
    id: 'vegetables', x: 1872, y: 770, prompt: 'Vegetable stall', title: 'All of it was in the ground this morning.', open: marketOpen,
    wares: [
      { id: 'groceries', label: 'A full bag · ₹90 · +3 groceries', effects: { cash: -90, groceries: 3 }, says: 'He threw in a handful of coriander. Nobody has ever been charged for coriander.' },
      { id: 'carrots', label: 'One carrot, washed at the pump · ₹5 · +2 HP', effects: { cash: -5, hp: 2, fun: 2 }, says: 'So that is what they are supposed to taste of.', once: 'carrot' },
    ],
  },
  {
    id: 'spirals', x: 1936, y: 770, prompt: 'Syrup spirals', title: 'Hot. No, hotter than that.', open: state => marketOpen(state) || fairOpen(state),
    wares: [
      { id: 'spirals', label: 'A plate · ₹30 · +10 fun', effects: { cash: -30, fun: 10, hp: 1 }, says: 'My fingers are stuck together and I have no complaints.', once: 'spirals' },
      { id: 'bag', label: 'A paper bag for the ride home · ₹50 · +4 HP', effects: { cash: -50, hp: 4, fun: 4 }, says: 'It will not see the ride home.' },
    ],
  },
  {
    id: 'seeds', x: 2032, y: 770, prompt: 'Seed stall', title: 'I sell seeds. What comes up is between you and the sky.', open: marketOpen,
    wares: [{ id: 'mustard', label: 'Ask what goes into the ground this month', effects: {}, says: '' }],
  },
  {
    id: 'tools', x: 1896, y: 862, prompt: 'Tools, and a crate of hens', title: 'The hens are not part of the display. They got in.', open: marketOpen,
    wares: [{ id: 'hen', label: `A hen · ${rupees(HEN.price)} · an egg every other day`, effects: { cash: -HEN.price }, says: 'She looked at me all the way through the bargaining. I think that she won.', when: state => mine(state) && farmOf(state).beasts.hens < HEN.most }],
  },
  {
    id: 'toys', x: 1996, y: 896, prompt: 'Toy stall', title: 'Tin frogs. They jump. Not where you want.', open: fairOpen,
    wares: [{ id: 'gift', label: 'A tin frog · ₹40 · +8 fun', effects: { cash: -40, fun: 8 }, says: 'It jumped into the bangles. We have both apologised.', once: 'frog' }],
  },
];

/** The second plate of the day is only sugar, and the menu says so. */
const again = (label: string): string => label.replace(/ · \+\d+ fun/, ' · no fun twice');

/** What is spread out on cloths at Sweetwell, and what it costs. */
export function stalls({ world }: Pick<Land, 'world'>): void {
  function browse({ title, wares }: Stall): void {
    const { state } = world;
    const options = wares.filter(({ when }) => when?.(state) ?? true).map(({ id, label, effects, once }) => ({ id, label: once && didToday(state, once) ? again(label) : label, disabled: !affords(state, effects) }));
    world.menu({ title, options }, id => buy(wares.find(ware => ware.id === id)!));
  }

  function buy({ id, effects, says, once }: Ware): void {
    if (id === 'hen') world.apply(buyHen);
    else world.apply(state => applyEffects(once ? did(state, once) : state, once && didToday(state, once) ? { ...effects, fun: 0 } : effects));
    world.audio.cue(effects.cash ? 'coin' : 'tap', { volume: 0.15 });
    world.speak(says || sowingAdvice(), 3800);
  }

  function sowingAdvice(): string {
    const now = CROP_IDS.filter(id => canSow(world.state.day, id)).map(id => CROPS[id].name.toLowerCase());
    return now.length ? `This month: ${now.join(' or ')}. He says it as if it were classified.` : 'Nothing at all this month. He recommends a nap.';
  }

  for (const stall of STALLS) spot({ world }, 'stall-' + stall.id, stall, 24, () => stall.open(world.state) ? stall.prompt : null, () => browse(stall));
}
