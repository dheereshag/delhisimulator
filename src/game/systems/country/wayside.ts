import { HIGHWAY, LAND, local, SPOTS } from '../../art/country/plan.ts';
import { rupees } from '../../format.ts';
import { affords, applyEffects, type Effects } from '../../life/effects.ts';
import { did, didToday } from '../../life/farm.ts';
import { tankOf } from '../../life/garage.ts';
import { advanceMinutes, fillPetrol, fuelPrice, petrolToBuy } from '../../simulation.ts';
import type { IconId } from '../../art/icons.ts';
import { BUS, busRuns } from './exits.ts';
import { spot, type Land, type Part } from './land.ts';

interface Dish { id: string; icon: IconId; label: string; minutes: number; effects: Effects; says: string }

/** The pot has been on that fire since before the highway. */
const DISHES: readonly Dish[] = [
  { id: 'lentils', icon: 'dal_rice', label: 'Lentils from the old pot · ₹70 · 20 min · +14 HP', minutes: 20, effects: { cash: -70, hp: 14, energy: 8, fun: 5 }, says: 'I have seen the bottom of the bowl. Nobody has seen the bottom of the pot.' },
  { id: 'bread', icon: 'samosa', label: 'Stuffed bread with white butter · ₹45 · 12 min · +8 HP', minutes: 12, effects: { cash: -45, hp: 8, energy: 6, fun: 4 }, says: 'The butter was the size of the bread. The bread was the size of the plate. There was no plate.' },
  { id: 'tea', icon: 'tea', label: 'Truck driver’s tea · ₹15 · 8 min · +10 energy', minutes: 8, effects: { cash: -15, energy: 10, fun: 2 }, says: 'The spoon stands up in it by itself. So do I, now.' },
];
const SHELF: readonly Dish[] = [
  { id: 'biscuits', icon: 'samosa', label: 'Glucose biscuits · ₹10 · +3 HP', minutes: 1, effects: { cash: -10, hp: 3, fun: 1 }, says: 'The picture on the packet has not aged. I have.' },
  { id: 'staples', icon: 'groceries', label: 'Flour, lentils and rice · ₹90 · +2 groceries', minutes: 3, effects: { cash: -90, groceries: 2 }, says: 'Weighed on a scale that he argued with, in my favour.' },
];
/** Lalit's margin on a cola bottle, which has to pay for the tower's hum. */
const BOTTLE = 12;
const END = LAND.w - 34;

/** Food, fuel, buses, and one shelf with everything on it. */
export function wayside(land: Land): Part {
  const { world, talk, exits } = land;
  const wheels = (): boolean => world.state.riding || world.state.pushing;
  let told = 0;

  // --- Eating ---

  function serve(title: string, dishes: readonly Dish[]): void {
    const { state } = world;
    world.menu({ title, options: dishes.map(({ id, icon, label, effects }) => ({ id, icon, label, disabled: !affords(state, effects) })) }, id => {
      const { minutes, effects, says } = dishes.find(dish => dish.id === id)!;
      const eaten = (): void => world.speak(says, 3800);
      if (minutes < 5) {
        world.apply(now => applyEffects(now, effects));
        return eaten();
      }
      // Paid first: a bill that comes at midnight finds the money already gone.
      world.pass(now => advanceMinutes(applyEffects(now, effects), minutes), eaten);
    });
  }

  spot(land, 'diner', { x: SPOTS.diner.x, y: SPOTS.diner.y + 10 }, 38, 'Order something', () => serve('Open since 1971. Closed for ten minutes in 1984.', DISHES));

  // --- Fuel ---

  spot(land, 'pump', { x: SPOTS.pump.x, y: SPOTS.pump.y + 14 }, 50, () => wheels() ? 'Fill up' : null, fuel, { riding: true });

  function fuel(): void {
    const { state } = world;
    const litres = petrolToBuy(state);
    if (litres < 0.05) return world.speak(state.balanceInr < fuelPrice('Regular') * 0.05 ? 'The pump and I looked at each other. One of us was empty.' : 'Full. The pump seemed almost disappointed.', 3000);
    world.menu({ title: `Slow petrol · ${state.petrolL.toFixed(1)} of ${tankOf(state)} l in the tank`, options: [{ id: 'petrol', label: `${litres.toFixed(2)} l · ${rupees(Math.round(litres * fuelPrice('Regular')))} · 6 min` }] }, () => {
      world.pass(now => fillPetrol(advanceMinutes(now, 6), litres), () => world.speak('The pump sighs between two litres. It has seen many roads. Mostly this one.', 3600));
    });
  }

  talk.offer(
    { who: 'lalit', icon: 'groceries', label: 'Buy something', when: () => true, run: () => serve('Everything is on one shelf. The shelf is in alphabetical order, in his alphabet.', SHELF) },
    { who: 'lalit', icon: 'petrol', label: () => `A litre of petrol in a cola bottle · ₹${Math.round(fuelPrice('Regular') + BOTTLE)}`, when: state => state.pushing && petrolToBuy(state) >= 1 && state.balanceInr >= fuelPrice('Regular') + BOTTLE, run: by => {
      world.apply(state => fillPetrol(applyEffects(state, { cash: -BOTTLE }), 1));
      talk.say(by, 'Smell it first. No, really, smell it first. We had one mistake.');
    } },
    { who: 'lalit', label: 'Stand on the stool for a signal', when: state => !didToday(state, 'stool'), run: by => {
      world.apply(state => did(applyEffects(state, { fun: 6 }), 'stool'));
      world.audio.cue('message', { volume: 0.1 });
      talk.say(by, 'Do not lean. If you lean, you get the next village, and their news is worse.');
    } },
  );

  // --- The bus ---

  spot(land, 'bus', SPOTS.busStop, 26, () => busRuns(world.state) ? `Bus to the city · ₹${BUS.fare} · ${BUS.minutes} min` : 'Wait for the bus', () => {
    if (!busRuns(world.state)) return world.speak('Last bus at 9. The crickets have taken over the shelter.', 3000);
    // Nobody is stranded out here for the price of a coconut.
    if (world.state.balanceInr < BUS.fare) world.speak('“Sit. You will pay next time. Everybody pays next time.”', 3600);
    exits.ride('city');
  });

  return {
    update(dt) {
      if ((told -= dt) > 0) return;
      const { x, y } = local(world.player);
      if (x < END || Math.abs(y - HIGHWAY.y) > 70) return;
      told = 14;
      world.speak('Jaipur is 240 kilometres that way. I have two litres and a shift tomorrow.', 3600);
    },
  };
}
