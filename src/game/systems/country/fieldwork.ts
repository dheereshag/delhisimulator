import { SHED, STRIP, STRIPS } from '../../art/country/plan.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { CROP_IDS, did, didToday, farmOf, leased, mine, patchFarm, type CropId } from '../../life/farm.ts';
import { canSow, coverage, CROPS, daysUntilSowing, fairPrice, harvest, inStore, phaseOf, ripeOn, sacksFrom, thirsty } from '../../life/farm/crops.ts';
import { LEASE, lease } from '../../life/farm/plot.ts';
import { advanceMinutes } from '../../simulation.ts';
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

/** His two strips, and whatever they want from him today. */
export function fieldwork(land: Land, tractor: Tractor): Part {
  const { world, works, stage: { fields } } = land;
  const strip = (i: number) => farmOf(world.state).strips[i];
  const phase = (i: number) => phaseOf(strip(i), world.state.day);

  function prompt(i: number): string | null {
    const { state } = world;
    if (state.riding || state.pushing) return null;
    if (!leased(state)) return 'Look at the field';
    const now = strip(i);
    switch (phase(i)) {
      case 'bare': return now.furrows.length ? 'Plough the other half' : 'Plough the strip';
      case 'ploughed': return 'Sow the strip';
      case 'growing': return thirsty(now, state.day) ? `Water the ${CROPS[now.crop!].name.toLowerCase()}` : `Look at the ${CROPS[now.crop!].name.toLowerCase()}`;
      default: return `Harvest the ${CROPS[now.crop!].name.toLowerCase()}`;
    }
  }

  function use(i: number): void {
    const { state } = world;
    if (!leased(state)) return world.speak('Somebody’s field, and nobody’s crop. I should ask under the big tree in the square.', 3600);
    if (state.life.needs.energy < 8) return world.speak('My arms have gone home without me. Tomorrow.', 2800);
    switch (phase(i)) {
      case 'bare': return plough(i);
      case 'ploughed': return chooseSeed(i);
      case 'growing': return thirsty(strip(i), state.day) ? works.start(watering(world, i)) : admire(i);
      default: return cut(i);
    }
  }

  function plough(i: number): void {
    tractor.borrow(true);
    works.start(ploughing(world, fields, i, () => tractor.borrow(false)));
  }

  const seedLine = (id: CropId): string => {
    const { name, seed, days: grows, sacks, pickings } = CROPS[id];
    const wait = daysUntilSowing(world.state.day, id);
    if (wait) return `${name} · in ${days(wait)}`;
    return `${name} · ₹${seed} · ripe in ${days(grows)} · up to ${sacks * pickings} sacks at ₹${fairPrice(world.state.day, id)}`;
  };

  function chooseSeed(i: number): void {
    const options: MenuOption[] = CROP_IDS.map(id => ({ id, label: seedLine(id), disabled: !canSow(world.state.day, id) || world.state.balanceInr < CROPS[id].seed }));
    world.menu({ title: 'Which seed goes in?', options }, id => works.start(sowing(world, fields, i, id as CropId)));
  }

  function admire(i: number): void {
    const now = strip(i);
    const left = ripeOn(now) - world.state.day;
    const bald = coverage(now) < 0.7 ? ' Bald in places. So was my grandfather.' : '';
    world.speak(`${days(left)} to go.${bald}`, 3000);
    if (farmOf(world.state).scarecrow || now.pickings) return;
    world.menu({ title: `${CROPS[now.crop!].name} · ${days(left)} to go`, options: [{ id: 'scarecrow', label: 'Put up a scarecrow · ₹120 · no more crows', disabled: !affords(world.state, SCARECROW) }] }, () => {
      world.apply(state => patchFarm(applyEffects(state, SCARECROW), { scarecrow: true }));
      world.speak('My old office shirt. It never looked this employed on me.', 3600);
    });
  }

  function cut(i: number): void {
    const { state } = world;
    const now = strip(i);
    const best = sacksFrom(now, state.day);
    const options: MenuOption[] = [
      { id: 'sickle', label: `Cut it by hand · up to ${best} sacks` },
      { id: 'machine', label: `Hire the machine · ₹${MACHINE.price} · 30 min · ${sacksFrom(now, state.day, MACHINE.hands)} sacks`, disabled: state.balanceInr < MACHINE.price },
    ];
    if (!didToday(state, 'birds') && !farmOf(state).scarecrow) options.unshift({ id: 'birds', label: 'Chase the crows first · none come tonight' });
    world.menu({ title: `${CROPS[now.crop!].name}, ready to cut`, options }, id => {
      if (id === 'birds') return works.start(scaring(world, i));
      if (id === 'sickle') return works.start(harvesting(world, fields, i));
      // Paid first: a bill that comes at midnight finds the money already gone.
      world.pass(next => advanceMinutes(did(harvest(applyEffects(next, { cash: -MACHINE.price, fun: 2 }), i, MACHINE.hands), 'harvest'), MACHINE.minutes), () => world.speak('It took twelve minutes, and it did not look up once.', 3200));
    });
  }

  for (const [i, top] of STRIPS.entries()) spot(land, 'strip-' + i, { x: STRIP.x + STRIP.w - 8, y: top + 24 }, 26, () => prompt(i), () => use(i));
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
