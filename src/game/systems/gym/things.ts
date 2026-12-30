import { place, THINGS, type ThingId } from '../../art/gym/plan.ts';
import { rupees } from '../../format.ts';
import type { HouseId } from '../../life/gym.ts';
import { canEat, eatAt, foodAt } from '../../life/gym/food.ts';
import { didToday, patchGym, standing, sweep } from '../../life/gym/membership.ts';
import { nextPlate, PLATES, weigh } from '../../life/gym/plates.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Spot, World } from '../world.ts';

const TOWEL: Record<HouseId, string> = { popular: 'Take the clean rag', fittown: 'Borrow a towel', twentyfour: 'Take a towel' };

/** What is on the desk, the wall and the shelf. */
export class Things {
  private readonly spots: Spot[] = [];

  constructor(private readonly world: World, private readonly house: HouseId) {
    this.put('desk', 'Membership', 30, () => this.desk());
    this.put('board', 'The board', 24, () => this.sheet('board'));
    this.put('food', house === 'twentyfour' ? 'The juice bar' : 'Something to eat', 26, () => this.eat());
    this.put('towels', () => world.state.life.gym.towel ? null : TOWEL[house], 26, () => this.towel());
    this.put('scale', () => nextPlate(world.state) < 0 || didToday(world.state, 'weigh') ? null : 'Weigh a plate', 24, () => this.weigh());
  }

  private put(id: ThingId, prompt: Spot['prompt'], radius: number, use: () => void): void {
    const at = THINGS[this.house][id];
    if (at) this.spots.push(this.world.addSpot({ id: `gym:thing:${id}`, prompt, radius, at: place(at), use }));
  }

  private sheet(view: 'desk' | 'board'): void {
    this.world.hud({ type: 'gym', view, house: this.house });
  }

  desk = (): void => {
    const { world, house } = this;
    if (house !== 'popular' || standing(world.state, house) !== 'none' || didToday(world.state, 'sweep')) return this.sheet('desk');
    world.menu({ title: 'A price list, a cash tin and a broom.', options: [
      { id: 'desk', label: 'Read the price list', icon: 'gym-book' }, { id: 'sweep', label: 'Sweep the floor · 20 min · today is free', icon: 'gym-towel' },
    ] }, id => {
      if (id === 'desk') return this.sheet('desk');
      world.pass(state => sweep(advanceMinutes(state, 20)), () => world.speak('Swept. Mostly rust, one bolt, and somebody’s Monday.'));
    });
  };

  private eat(): void {
    const { world, house } = this;
    const dishes = foodAt(world.state, house);
    const options = dishes.map((dish): MenuOption => ({
      id: dish.id, label: `${dish.name} · ${rupees(dish.price)} · ${dish.minutes} min · +${dish.hp} HP`, icon: ICONS[dish.id], disabled: !canEat(world.state, dish),
    }));
    world.menu({ title: house === 'popular' ? 'A pan, a kettle, and Hari’s handwriting.' : house === 'fittown' ? 'Next to the big tub there is a small bowl of bananas.' : 'Everything is behind glass, and lit.', options }, id => {
      const dish = dishes.find(one => one.id === id)!;
      world.pass(state => eatAt(state, dish), () => {
        world.audio.cue(['eggs', 'banana', 'tub'].includes(id) ? 'crunch' : 'slurp', { volume: 0.08 });
        world.float(`+${dish.hp} HP`);
        world.speak(dish.word);
      });
    });
  }

  private towel(): void {
    this.world.apply(state => patchGym(state, { towel: true }));
    this.world.audio.cue('pop', { volume: 0.06, rate: 0.8 });
    this.world.speak('Over the shoulder. Now I wipe as I go.');
  }

  private weigh(): void {
    const { world } = this;
    const i = nextPlate(world.state);
    const { weighs, guesses, word } = PLATES[i];
    world.menu({ title: 'It says 20. You hold it for a moment. What does it really weigh?', options: guesses.map(kg => ({ id: String(kg), label: `${kg} kg`, icon: 'gym-bar' as const })) }, id => {
      world.apply(state => weigh(state, Number(id)));
      world.audio.cue('clank', { volume: 0.1, rate: 0.8 });
      const left = PLATES.length - 1 - i;
      world.toast(`${weighs} kg, says the scale`, {
        text: `${word} ${left ? `${left} more to weigh.` : 'Hari has chalked the real numbers on all of them. The bar will hang straight now.'}`,
        tone: Number(id) === weighs ? 'good' : 'info', icon: 'gym-bar',
      });
    });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}

const ICONS: Record<string, MenuOption['icon']> = { eggs: 'gym-egg', tea: 'tea', shake: 'gym-shake', tub: 'gym-shake', banana: 'gym-banana', orange: 'gym-shake', leaf: 'gym-water' };
