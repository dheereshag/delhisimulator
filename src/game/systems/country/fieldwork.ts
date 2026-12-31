import { PLACES } from '../../art/country/acres.ts';
import { SHED, STRIP } from '../../art/country/plan.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { CROP_IDS, did, didToday, farmOf, mine, patchFarm, stripOf, works as mayWork, type CropId } from '../../life/farm.ts';
import { canSow, coverage, CROPS, daysUntilSowing, fairPrice, harvest, inStore, phaseOf, ripeOn, sacksFrom } from '../../life/farm/crops.ts';
import { fieldName } from '../../life/farm/acres.ts';
import { nextTurn } from '../../life/farm/gear.ts';
import { LEASE, lease } from '../../life/farm/plot.ts';
import { addWater, comfort, drain, feel, missing, moisture, soilAt, thirsty } from '../../life/farm/soil.ts';
import { litresCarried, useWater } from '../../life/farm/water.ts';
import { advanceMinutes, takeTime } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import { spot, type Land, type Part } from './land.ts';
import type { Tractor } from './tractor.ts';
import { scaring } from './work/birds.ts';
import { harvesting } from './work/harvest.ts';
import { ploughing } from './work/plough.ts';
import { sowing } from './work/sow.ts';
import { watering } from './work/water.ts';

const SCARECROW = { cash: -120, fun: 6 } as const;
/** The machine does the whole strip while he drinks tea, and is as careful as a machine. */
const MACHINE = { price: 60, hands: 0.55, minutes: 30 } as const;
const days = (n: number): string => n === 1 ? '1 day' : `${n} days`;

/** His strips, and whatever they want from him today. */
export function fieldwork(land: Land, tractor: Tractor): Part {
  const { world, works, stage: { fields } } = land;
  const strip = (i: number) => stripOf(world.state, i);
  const phase = (i: number) => phaseOf(strip(i), world.state.day);

  function prompt(i: number): string | null {
    const { state } = world;
    if (state.riding || state.pushing) return null;
    if (!mayWork(state, PLACES[i].acre)) return 'Look at the field';
    const now = strip(i);
    switch (phase(i)) {
      case 'bare': return now.furrows.length ? 'Plough the other half' : 'Plough the strip';
      case 'ploughed': return 'Sow the strip';
      case 'growing': return `${thirsty(state, i) ? 'Water' : feel(state, i) === 'soaked' ? 'Drain' : 'Look at'} the ${CROPS[now.crop!].name.toLowerCase()}`;
      default: return `Harvest the ${CROPS[now.crop!].name.toLowerCase()}`;
    }
  }

  function use(i: number): void {
    const { state } = world;
    const { acre } = PLACES[i];
    if (!mayWork(state, acre)) return world.speak(acre === 'plot' ? 'Somebody’s field, and nobody’s crop. I should ask under the big tree in the square.' : `${fieldName(acre)}. Not mine. There is a board that says what it would take.`, 3600);
    if (state.life.needs.energy < 8) return world.speak('My arms have gone home without me. Tomorrow.', 2800);
    switch (phase(i)) {
      case 'bare': return plough(i);
      case 'ploughed': return chooseSeed(i);
      case 'growing': return tend(i);
      default: return cut(i);
    }
  }

  // --- Water ---

  const canalLine = (i: number): MenuOption => {
    const { state } = world;
    const wait = nextTurn(state.day, PLACES[i].acre);
    return { id: 'canal', icon: 'farm-spade', label: wait ? `Open the canal · our turn is ${wait === 1 ? 'tomorrow' : `in ${wait} days`}` : 'Open the canal with the spade · free · our turn today', disabled: wait > 0 };
  };

  /** What can be done for a strip that is growing, most useful first. */
  function care(i: number): MenuOption[] {
    const { state } = world;
    const [now, carried] = [feel(state, i), litresCarried(state)];
    const options: MenuOption[] = [];
    if (now === 'soaked') options.push({ id: 'drain', icon: 'farm-spade', label: 'Cut the bank and let the water out · 5 min' });
    if (carried > 1) options.push({ id: 'buckets', icon: 'buckets', label: `Pour out the buckets · ${Math.round(carried)} l` });
    if (now !== 'soaked') options.push(canalLine(i));
    if (carried <= 1 && thirsty(state, i)) options.push({ id: 'none', icon: 'buckets', label: 'By hand · two buckets from any well, 30 l', disabled: true });
    if (!farmOf(state).scarecrow && !strip(i).pickings) options.push({ id: 'scarecrow', label: 'Put up a scarecrow · ₹120 · no more crows', disabled: !affords(state, SCARECROW) });
    return options;
  }

  const FEELS = { dry: 'It is drooping', thirsty: 'It wants water today', good: 'It is content', soaked: 'Its feet are too wet' } as const;

  function tend(i: number): void {
    const { state } = world;
    const now = strip(i);
    const left = ripeOn(now) - state.day;
    const litres = Math.round(missing(state, i, comfort(i, state)));
    const bald = coverage(now) < 0.7 ? ' Bald in places. So was my grandfather.' : '';
    const title = `${CROPS[now.crop!].name}, ${days(left)} to go. Ground ${Math.round(moisture(state, i) * 100)}% wet. ${FEELS[feel(state, i)]}${litres > 5 ? `: ${litres} l would do` : ''}.${bald}`;
    world.menu({ title, options: care(i) }, id => {
      if (id === 'canal') return works.start(watering(world, i));
      if (id === 'buckets') return pourOut(i);
      if (id === 'drain') return letOut(i);
      world.apply(next => patchFarm(applyEffects(next, SCARECROW), { scarecrow: true }));
      world.speak('My old office shirt. It never looked this employed on me.', 3600);
    }, { cancel: 'Only look' });
  }

  function pourOut(i: number): void {
    const litres = litresCarried(world.state);
    world.apply(state => takeTime(useWater(addWater(state, i, litres), litres), 2, { energy: -1, fun: 2, xp: { fitness: 3 } }));
    world.audio.cue('pour', { volume: 0.16 });
    fields.grow();
    splash();
    const still = missing(world.state, i, comfort(i, world.state));
    world.speak(still > 5 ? `Gone in a second. It would like that ${Math.ceil(still / litres)} more times.` : 'That will do. It nodded. It was the wind, but it nodded.', 3200);
  }

  function splash(): void {
    const { player: { x, y }, scene } = world;
    const drops = scene.add.graphics().setDepth(y + 20).fillStyle(0xbfe4ee);
    for (let n = 0; n < 26; n++) drops.fillRect(x - 26 + (n * 17) % 52, y - 10 + (n * 11) % 22, 2, 2);
    scene.tweens.add({ targets: drops, y: 8, alpha: 0, duration: 520, onComplete: () => drops.destroy() });
  }

  function letOut(i: number): void {
    land.hands.start({ work: { verb: 'turns', count: 6 }, done: () => {
      world.apply(state => takeTime(drain(state, i), 5, { energy: -2, xp: { fitness: 4 } }));
      world.audio.cue('splash', { volume: 0.18 });
      fields.grow();
      world.speak('It has gone to the neighbour. He has been praying for rain, so somebody will be pleased.', 3600);
    } });
  }

  function plough(i: number): void {
    tractor.borrow(true);
    works.start(ploughing(world, fields, i, () => tractor.borrow(false)));
  }

  const seedLine = (id: CropId): string => {
    const { name, seed, days: grows, sacks, pickings, litres } = CROPS[id];
    const wait = daysUntilSowing(world.state.day, id);
    if (wait) return `${name} · in ${days(wait)}`;
    return `${name} · ₹${seed} · ${days(grows)} · ${litres} l a day · up to ${sacks * pickings} sacks at ₹${fairPrice(world.state.day, id)}`;
  };

  function chooseSeed(i: number): void {
    const { state } = world;
    // What can go in today, and the two that come next. Ten lines of seed is a shop, not a choice.
    const now = CROP_IDS.filter(id => canSow(state.day, id));
    const soon = CROP_IDS.filter(id => !canSow(state.day, id)).sort((a, b) => daysUntilSowing(state.day, a) - daysUntilSowing(state.day, b)).slice(0, 2);
    const options: MenuOption[] = [...now, ...soon].map(id => ({ id, label: seedLine(id), disabled: !canSow(state.day, id) || state.balanceInr < CROPS[id].seed }));
    world.menu({ title: `Which seed goes in? This is ${soilAt(i).name.toLowerCase()}. ${soilAt(i).about}.`, options }, id => works.start(sowing(world, fields, i, id as CropId)));
  }

  function cut(i: number): void {
    const { state } = world;
    const now = strip(i);
    const best = sacksFrom(now, state.day, 1, soilAt(i).yields);
    const options: MenuOption[] = [
      { id: 'sickle', label: `Cut it by hand · up to ${best} sacks` },
      { id: 'machine', label: `Hire the machine · ₹${MACHINE.price} · 30 min · ${sacksFrom(now, state.day, MACHINE.hands, soilAt(i).yields)} sacks`, disabled: state.balanceInr < MACHINE.price },
    ];
    if (!didToday(state, 'birds') && !farmOf(state).scarecrow) options.unshift({ id: 'birds', label: 'Chase the crows first · none come tonight' });
    world.menu({ title: `${CROPS[now.crop!].name}, ready to cut`, options }, id => {
      if (id === 'birds') return works.start(scaring(world, i));
      if (id === 'sickle') return works.start(harvesting(world, fields, i));
      // Paid first: a bill that comes at midnight finds the money already gone.
      world.pass(next => advanceMinutes(did(harvest(applyEffects(next, { cash: -MACHINE.price, fun: 2 }), i, MACHINE.hands), 'harvest'), MACHINE.minutes), () => world.speak('It took twelve minutes, and it did not look up once.', 3200));
    });
  }

  for (const [i, { x, y }] of PLACES.entries()) spot(land, 'strip-' + i, { x: x + STRIP.w - 8, y: y + 24 }, 26, () => prompt(i), () => use(i));
  spot(land, 'shed', { x: SHED.x + 22, y: SHED.y + 8 }, 26, () => inStore(world.state) ? 'Look into the shed' : null, () => {
    const { store } = farmOf(world.state);
    world.speak(CROP_IDS.filter(id => store[id]).map(id => `${store[id]} sacks of ${CROPS[id].name.toLowerCase()}`).join(', ') + '. Queenie can take them to Sweetwell.', 3800);
  });

  land.talk.offer({
    who: 'dharampal', icon: 'farm',
    when: state => !mine(state) && farmOf(state).plot.leasedUntil < state.day,
    label: state => `Rent his two strips · ₹${LEASE.price} for ${LEASE.days} days${state.balanceInr < LEASE.price ? ' · not enough cash' : ''}`,
    run: by => {
      if (world.state.balanceInr < LEASE.price) return land.talk.say(by, 'Six hundred. For fifty-six days. The field will still be there when you have it. It has been there since the ice.');
      world.apply(lease);
      land.talk.say(by, 'Done. Two strips, one tractor, no advice. Well. Some advice. The field is at the west end, and her name is Queenie.');
      world.toast('Two strips of your own', { text: 'Plough at the west end of Yellowfield. Queenie does the pulling.', tone: 'good' });
    },
  });
  return {};
}
