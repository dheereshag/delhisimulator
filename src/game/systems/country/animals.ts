import { place, POND, SHED } from '../../art/country/plan.ts';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday, farmOf, mine } from '../../life/farm.ts';
import { BUFFALO, buffaloFed, buyBuffalo, buyHen, calfDue, collectEggs, eggsToday, feed, HEN, kicked, litres, milk, milked, milkingTime, MILKING, nameCalf, waterHens, waterHer, waters } from '../../life/farm/beasts.ts';
import { has } from '../../life/farm/house.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Point } from '../world.ts';
import { Figure } from './figure.ts';
import { spot, type Land, type Part } from './land.ts';
import { milking } from './work/milk.ts';

const STALL = { x: SHED.x + 52, y: SHED.y + 6 } as const;
const COOP = { x: 244, y: 928 } as const;
const HELP = { price: 30, minutes: 25 } as const;
const OPINIONS = [
  'She looked at me the way you look at a late bus.', 'She has thought about it, and the answer is no. I had not asked yet.', 'Madam does not like the new hat. I am not wearing a hat.',
  'She breathed out, slowly, at the whole of my career.', 'I told her about my week. She lay down in the middle of Tuesday.', 'She has moved four centimetres towards me since the winter. We do not talk about it.',
] as const;
const CALF_NAMES = [['Thursday', 'She came on a different day'], ['Pothole', 'She was where nobody expected one'], ['Little Madam', 'It was only a matter of time']] as const;

/** Moves about inside a rectangle, on nobody's orders. */
interface Rover { figure: Figure; area: readonly [x: number, y: number, w: number, h: number]; speed: number; next: number; rests: readonly number[]; when: () => boolean }

/** A buffalo with opinions, hens with a schedule, and dogs without one. */
export function animals(land: Land): Part {
  const { world, works, talk } = land;
  const beasts = () => farmOf(world.state).beasts;
  const daytime = (): boolean => world.state.minuteOfDay > 330 && world.state.minuteOfDay < 1170;
  const beast = (who: string, at: Point): Figure => new Figure(world, who, at, { beast: true, facing: 'right' });

  const madam = beast('madam', STALL);
  const calf = beast('calf', { x: STALL.x + 32, y: STALL.y + 2 });
  const rover = (who: string, area: Rover['area'], speed: number, rests: Rover['rests'], when: Rover['when'] = daytime): Rover =>
    ({ figure: beast(who, { x: area[0] + Math.random() * area[2], y: area[1] + Math.random() * area[3] }), area, speed, next: Math.random() * 4, rests, when });
  const rovers: Rover[] = [
    ...['hen-red', 'hen-white', 'hen-red'].map(who => rover(who, [876, 902, 66, 20], 20, [1, 2, 1])),
    ...['hen-red', 'hen-white', 'hen-red', 'hen-white'].map((who, i) => rover(who, [212, 904, 74, 30], 20, [1, 2, 1], () => daytime() && beasts().hens > i)),
    rover('dog-brown', [820, 714, 150, 80], 34, [2, 3], () => true), rover('dog-cream', [384, 214, 190, 76], 34, [2, 3], () => true), rover('goat', [1662, 712, 50, 26], 18, [2, 3]),
  ];
  const bathers = [[606, 776], [668, 804], [712, 778]].map(([x, y]) => ({ x, y, image: land.stage.piece('milk-can', { x, y }).setTexture('country-folk', 'bathing:0') }));
  let [clock, moved] = [0, 0];

  // --- Madam ---

  talk.offer(
    { who: 'salma', icon: 'buffalo', label: `Buy a buffalo · ${rupees(BUFFALO.price)}`, when: state => mine(state) && has(state, 'fence') && !farmOf(state).beasts.buffalo, run: by => {
      if (world.state.balanceInr < BUFFALO.price) return talk.say(by, 'Six thousand. She is worth nine, but she and I do not agree about mornings.');
      world.apply(buyBuffalo);
      refresh();
      talk.say(by, 'Her name is Madam. I did not give it to her, she had it when she came. She is already standing in your shed. She did not wait for us.');
      world.toast('Madam lives with you now', { text: 'By the shed. Feed her, and milk her between 4:30 and 9.', tone: 'gold' });
    } },
    { who: 'salma', icon: 'buffalo', label: `Help with the milking · ${HELP.minutes} min · ₹${HELP.price} and a glass of milk`, when: state => milkingTime(state) && !didToday(state, 'dairy'), run: () => works.start(milking(world, 'number seven', () => {}, helped)) },
    { who: 'kamla', icon: 'hen', label: `Buy a hen · ₹${HEN.price}`, when: state => mine(state) && has(state, 'fence') && farmOf(state).beasts.hens < HEN.most, run: by => {
      if (world.state.balanceInr < HEN.price) return talk.say(by, 'A hundred and fifty. The hen has asked for more, but I talked her down.');
      world.apply(buyHen);
      refresh();
      talk.say(by, 'This one is a good layer and a bad listener. The house for them is behind your shed.');
    } },
  );

  function helped(hands: number, kicks: number): void {
    world.apply(state => did(applyEffects(advanceMinutes(state, HELP.minutes), { cash: HELP.price, hp: 5, fun: 6, energy: -3 }), 'dairy'));
    talk.say(land.folk.find('salma'), kicks ? 'She liked you. When she does not like somebody, they feel it higher up.' : hands > 0.7 ? 'You have hands. Nobody in the city has told you? You have hands.' : 'Good. By the time you finished it was nearly yoghurt.');
  }

  function visit(): void {
    const { state } = world;
    if (calfDue(state)) return christen();
    const options: MenuOption[] = [{ id: 'chat', label: 'Tell her about the week' }];
    if (!buffaloFed(state)) options.unshift({ id: 'farm', label: `Fodder · ₹${BUFFALO.feed} · she will remember it`, disabled: state.balanceInr < BUFFALO.feed });
    if (waters(state, 'buffalo')) options.unshift({ id: 'water', icon: 'buckets', label: 'Water, from the bucket · she will remember it' });
    if (!milked(state)) options.unshift({ id: 'buffalo', label: milkingTime(state) ? `Milk her · ₹${MILKING.price} a litre at the dairy` : 'Milk her · mornings, 4:30 to 9', disabled: !milkingTime(state) });
    world.menu({ title: 'Madam', options }, id => (id === 'farm' ? feedHer() : id === 'water' ? giveWater() : id === 'buffalo' ? milkHer() : confide()));
  }

  function feedHer(): void {
    world.apply(feed);
    madam.stand(3);
    world.audio.cue('crunch', { volume: 0.12 });
    world.speak('She ate it as if she had been going to anyway.', 3000);
  }
  function giveWater(): void {
    world.apply(waterHer);
    madam.stand(3);
    world.audio.cue('slurp', { volume: 0.16, rate: 0.6 });
    world.speak('Fifteen litres in one breath. Then she looked into the bucket, in case there was a second one.', 3600);
  }
  function confide(): void {
    const fun = didToday(world.state, 'confide') ? 1 : 5;
    const { day } = world.state;
    world.apply(state => did(applyEffects(state, { fun }), 'confide'));
    world.audio.cue('moo', { volume: 0.12, rate: 0.9 });
    world.speak(OPINIONS[(day + moved++) % OPINIONS.length], 3800);
  }
  function milkHer(): void {
    works.start(milking(world, 'Madam', tail => madam.stand(tail ? 0 : 3), (hands, kicks) => {
      const sold = litres(world.state, hands);
      world.apply(state => {
        const after = milk(state, hands);
        return kicks ? kicked(after) : after;
      });
      world.float(`+₹${sold * MILKING.price}`, 'good');
      world.speak(kicks ? 'She kicked the pail, not me. That is a kind of friendship.' : `${sold} litres. She looked round once, to see who it was.`, 3600);
    }));
  }

  function christen(): void {
    world.menu({ title: 'There are two of them. Madam looks as if it had been your idea. What is the small one called?', options: CALF_NAMES.map(([name, why]) => ({ id: name, label: `${name} · ${why.toLowerCase()}`, icon: 'buffalo' as const })) }, name => {
      world.apply(state => nameCalf(state, name));
      refresh();
      world.audio.cue('quest', { volume: 0.2 });
      world.toast(name, { text: 'Four legs, all of them new.', tone: 'gold' });
    }, { cancel: 'Think about it' });
  }

  spot(land, 'madam', STALL, 28, () => !madam.visible ? null : calfDue(world.state) ? 'Look who is here' : 'See to Madam', visit);
  spot(land, 'calf', calf.here, 18, () => calf.visible ? `Scratch ${beasts().calf || 'the calf'}` : null, () => {
    const fun = didToday(world.state, 'calf') ? 1 : 5;
    world.apply(state => did(applyEffects(state, { fun }), 'calf'));
    world.speak('She fell over, got up and looked at the ground as if it had done that.', 3400);
  });
  spot(land, 'coop-water', { x: COOP.x, y: COOP.y + 6 }, 26, () => beasts().hens && waters(world.state, 'hens') ? 'Water the hens' : null, () => {
    world.apply(waterHens);
    world.audio.cue('pour', { volume: 0.1, rate: 1.3 });
    world.speak('They drink and look up, drink and look up, as if it had come from there.', 3200);
  }, { first: true });
  spot(land, 'coop', { x: COOP.x, y: COOP.y + 6 }, 18, () => eggsToday(world.state) ? `Collect the eggs · ${eggsToday(world.state)}` : null, () => {
    const eggs = eggsToday(world.state);
    world.apply(collectEggs);
    world.float(`+${eggs} groceries`, 'good');
    world.speak(eggs === 1 ? 'One egg. She watched me take it, and wrote down the time.' : 'Still warm. The white one says that both of them are hers.', 3200);
  });

  // --- Small lives ---

  function roam(rover: Rover, dt: number): void {
    const { figure, area: [x, y, w, h], speed, rests } = rover;
    if (!figure.visible) return;
    figure.update(dt);
    if (figure.walking || (rover.next -= dt) > 0) return;
    rover.next = 1.5 + Math.random() * 5;
    figure.stand(rests[Math.floor(Math.random() * rests.length)]);
    if (Math.random() < 0.55) figure.go({ x: x + Math.random() * w, y: y + Math.random() * h }, speed);
  }

  function bathe(dt: number): void {
    for (const [i, bather] of bathers.entries()) {
      const drift = Math.sin(clock * 0.11 + i * 2) * 16;
      const at = place({ x: Math.max(POND[0] + 24, bather.x + drift), y: bather.y + Math.sin(clock * 0.9 + i) * 0.8 });
      bather.image.setPosition(at.x, at.y).setFlipX(Math.cos(clock * 0.11 + i * 2) < 0).setFrame(`bathing:${(clock + i * 1.7) % 4.3 < 0.2 ? 1 : (clock + i * 2.3) % 6 < 0.4 ? 2 : 0}`);
    }
    if (Math.floor(clock / 5) !== Math.floor((clock - dt) / 5) && madam.visible) madam.stand(madam.pose === 3 ? 2 : 3);
  }

  function refresh(): void {
    const { state } = world;
    madam.show(beasts().buffalo > 0);
    calf.show(beasts().calfOn > 0);
    for (const { figure, when } of rovers) figure.show(when());
    for (const { image } of bathers) image.setVisible(state.minuteOfDay > 570 && state.minuteOfDay < 1110);
  }

  refresh();
  return {
    refresh,
    update(dt) {
      clock += dt;
      for (const rover of rovers) roam(rover, dt);
      bathe(dt);
    },
  };
}
