import { dwellingOf } from '../art/homes/plan.ts';
import { cosiness, isItem, itemOf } from '../life/flat.ts';
import { NEIGHBOURS, played, SONGS, TIERS, tierOf } from '../life/flat/guitar.ts';
import { readPage, watch } from '../life/flat/pastimes.ts';
import { forgetLost, order, orderOnLoan, use } from '../life/flat/shop.ts';
import { handIn } from '../life/flat/typing.ts';
import type { SimState } from '../types.ts';
import { Hands } from './gali/hands.ts';
import { Deeds } from './home/deeds.ts';
import { Delivery } from './home/delivery.ts';
import { Dirt } from './home/dirt.ts';
import { Furnishings } from './home/furnish.ts';
import { ROOM_101, type FixtureId } from './home/layout.ts';
import { HomeLight } from './home/light.ts';
import { SmallLife } from './home/smallLife.ts';
import type { System, World } from './world.ts';

const CHANNELS = ['news', 'cricket', 'soap', 'shop', 'nature', 'kitchen', 'fish'];
/** More minutes at once than this, and he was asleep or away. */
const JUMP = 45;
/** Milliseconds from the alarm to the first thought. */
const WAKING = 900;

/** His own four walls, and everything he has put between them. */
export function createHome(world: World): System {
  const layout = dwellingOf(world.state.life.property.home)?.layout ?? ROOM_101;
  let furniture: Furnishings;
  let dirt: Dirt;
  let light: HomeLight;
  let small: SmallLife;
  let hands: Hands;
  let deeds: Deeds;
  let delivery: Delivery;
  let shown: unknown[] = [];

  /** Belongings, haircuts, postcards and the bank all change what the room looks like. */
  function refresh(): void {
    const { life } = world.state;
    const now = [life.flat, life.loans, life.outings.postcards, life.body.look];
    if (now.every((part, i) => part === shown[i])) return;
    shown = now;
    furniture.refresh();
    small.settle();
    delivery.refresh();
  }

  /** The thing that has just come out of the box, if it stands by itself. */
  function settled(id: string): ReturnType<Furnishings['get']> {
    refresh();
    return furniture.get(id as FixtureId);
  }

  function strum(arg = ''): void {
    const [song, score] = arg.split(' ');
    const { state, tierUp, song: next, best } = played(world.state, song, Number(score));
    world.apply(() => state);
    if (tierUp) world.toast(TIERS[tierOf(state)].name, { text: TIERS[tierOf(state)].learnt, tone: 'gold', icon: 'guitar' });
    if (next) world.toast('A new song', { text: `${next.title}. ${next.about}`, tone: 'good', icon: 'guitar' });
    else if (best && !tierUp) world.toast('Your best so far', { text: SONGS.find(({ id }) => id === song)?.title, tone: 'good', icon: 'guitar' });
  }

  /** They wait until he has put it down. They always have something to say. */
  function review(): void {
    const lines = NEIGHBOURS[tierOf(world.state)];
    world.scene.time.delayedCall(700, () => world.shout(lines[world.state.life.flat.guitar.practice % lines.length], layout.neighbour, 'Through the wall', 3600));
  }

  /** What the walls have done for him overnight. Said once the screen is light again. */
  function goodMorning(before: SimState): void {
    const { state } = world;
    const fun = cosiness(state);
    if (state.day === before.day || state.phase !== 'alarm' || state.zone !== 'room' || !fun) return;
    world.scene.time.delayedCall(WAKING, () => world.float(`+${fun} Fun · your room`));
  }

  function buy(change: (state: SimState) => SimState): void {
    const before = world.state.life.flat;
    world.apply(change);
    if (world.state.life.flat !== before) world.audio.cue('coin', { volume: 0.1 });
  }

  /** Puts up other curtains, or paints the scooter back. */
  function choose(id: string): void {
    if (!isItem(id)) return;
    world.apply(state => use(state, id));
    refresh();
    if (itemOf(id).part !== 'scooter') return;
    if (world.state.riding) world.dress();
    else if (!world.state.pushing) world.park(world.scooter.x, world.scooter.y);
  }

  const COMMANDS: Record<string, (arg: string) => void> = {
    'home:buy': id => { if (isItem(id)) buy(state => order(state, id)); },
    'home:loan': (arg) => {
      const [id, weeks] = arg.split(' ');
      if (isItem(id)) buy(state => orderOnLoan(state, id, Number(weeks)));
    },
    'home:use': choose,
    'home:strum': strum,
    'home:strummed': review,
    'home:typed': (arg) => {
      const [mended, slips, seconds] = arg.split(' ').map(Number);
      world.apply(state => handIn(state, mended, slips, seconds));
    },
    'home:read': page => world.apply(state => readPage(state, page)),
    'home:tune': channel => light.play(CHANNELS.indexOf(channel) + 1),
    'home:watch': channel => world.apply(state => watch(state, channel)),
    'home:up': () => deeds.getUp(),
  };

  return {
    create() {
      shown = [];
      furniture = new Furnishings(world, layout);
      dirt = new Dirt(world);
      small = new SmallLife(world, layout, furniture, dirt);
      light = new HomeLight(world, furniture, layout);
      hands = new Hands(world);
      deeds = new Deeds(world, layout, furniture, hands, dirt, small);
      delivery = new Delivery(world, layout, hands, dirt, settled);
      refresh();
    },
    update(dt) {
      hands.update(dt);
      deeds.update();
      delivery.settle();
      refresh();
      furniture.update();
      light.update(dt);
      small.update(dt, light.dark);
      delivery.update(dt);
    },
    time(before) {
      const { state } = world;
      if ((state.day - before.day) * 1440 + state.minuteOfDay - before.minuteOfDay > JUMP) hands.drop();
      if (forgetLost(state) !== state) world.apply(forgetLost);
      delivery.time();
      goodMorning(before);
      small.settle();
    },
    light(day) {
      if (light) light.dark = 1 - day * (world.state.devices.curtainsOpen ? 1 : 0.6);
    },
    command(action, arg = '') {
      if (!Object.hasOwn(COMMANDS, action)) return false;
      COMMANDS[action](arg);
      return true;
    },
    destroy() {
      deeds.destroy();
      delivery.destroy();
      furniture.destroy();
    },
  };
}
