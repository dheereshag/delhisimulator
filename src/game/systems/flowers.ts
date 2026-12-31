import { FLOWERS, flowersOf, glassWilt, HANDFUL, mayTie, takeOut, throwAway, tie, wilt, worthGiving, type Kind } from '../life/flowers.ts';
import type { MenuOption } from '../types.ts';
import { Glass } from './flowers/glass.ts';
import { Hand } from './flowers/hand.ts';
import { Offering } from './flowers/offer.ts';
import { Places } from './flowers/places.ts';
import { Plants } from './flowers/plants.ts';
import { onFoot } from './leisure/kit.ts';
import type { System, World } from './world.ts';

const KEY = 'keydown-B';
const AGE = ['fresh', 'on the last day', 'over'] as const;

/** Flowers: picked, carried, given away, laid down, and kept in a tea glass. */
export function createFlowers(world: World): System {
  let plants: Plants;
  let hand: Hand;
  let glass: Glass;

  function picked(kind: Kind, first: boolean): void {
    world.float(FLOWERS[kind].name, 'good');
    if (first) world.speak(FLOWERS[kind].first, 3800);
    const { bunch, known } = flowersOf(world.state);
    if (first && known.length === 1) world.toast('Flowers in your hand', { text: 'Give one to somebody you know. B looks at them.', tone: 'good', icon: 'flower-bunch' });
    else if (bunch.length === HANDFUL) world.speak('Nine. My hand is now officially a vase.', 3000);
  }

  // --- A look at what he has ---

  /** One line for each kind, by how many and how long they have. */
  function lines(): MenuOption[] {
    const { state } = world;
    const { bunch } = flowersOf(state);
    return [...new Set(bunch.map(({ kind }) => kind))].map(kind => {
      const these = bunch.filter(one => one.kind === kind);
      const best = Math.min(...these.map(one => wilt(one, state.day))) as 0 | 1 | 2;
      return { id: kind, label: `${FLOWERS[kind].name} · ${these.length}, ${AGE[best]}`, icon: `flower-${kind}` };
    });
  }

  function deeds(): MenuOption[] {
    const { state } = world;
    const { bunch, glass: standing } = flowersOf(state);
    const fresh = worthGiving(state).length;
    return [
      ...(mayTie(state) ? [{ id: 'tie', label: 'Tie them into a bunch', icon: 'flower-bunch' as const }] : []),
      ...(glass.atHome && fresh && !standing.length ? [{ id: 'water', label: 'Put them in water' }] : []),
      ...(glass.atHome && standing.length && glassWilt(state) < 2 ? [{ id: 'out', label: 'Take the ones in the glass along' }] : []),
      ...(fresh < bunch.length ? [{ id: 'dry', label: 'Drop the ones that are over' }] : []),
    ];
  }

  function look(): void {
    const { state } = world;
    if (!world.free || !onFoot(state) || state.menu) return;
    const options = [...lines(), ...deeds()];
    if (!options.length) return;
    world.menu({ title: flowersOf(state).tied ? 'One bunch, tied by an engineer.' : 'What I have in my hand', options }, choose, { cancel: 'Fine' });
  }

  function choose(id: string): void {
    if (id === 'water') return glass.fill();
    if (id === 'tie') {
      world.apply(tie);
      return world.speak('A string, a knot, and it is a present.', 2800);
    }
    if (id === 'out' || id === 'dry') return world.apply(id === 'out' ? takeOut : throwAway);
    world.speak(FLOWERS[id as Kind].first, 3600);
  }

  /** The last fresh one has gone over while he was carrying it. */
  function wither(day: number): void {
    const { state } = world;
    if (state.day === day || !flowersOf(state).bunch.length || worthGiving(state).length) return;
    world.apply(now => throwAway(now, true));
    world.toast('The flowers are over', { text: 'I put them under a tree. They will know somebody there.', icon: 'flower-bunch' });
  }

  return {
    create() {
      plants = new Plants(world, picked);
      hand = new Hand(world);
      glass = new Glass(world);
      new Places(world, new Offering(world));
      world.scene.input.keyboard!.on(KEY, look);
    },
    update(dt) {
      plants.update(dt);
      glass.update();
    },
    time: ({ day }) => wither(day),
    destroy() {
      world.scene.input.keyboard?.off(KEY, look);
      hand.destroy();
    },
  };
}
