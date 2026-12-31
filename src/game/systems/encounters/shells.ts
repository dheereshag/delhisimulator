import type { Stage } from './stage.ts';

const CUPS = ['cupA', 'cupB', 'cupC'] as const;
const SPACE = 16;
const SWAPS = 7;
const places = { left: -SPACE, middle: 0, right: SPACE } as const;
type Place = keyof typeof places;

export const cupTable = {
  table: { art: 'cup-table', x: 0, y: 0, solid: true },
  egg: { art: 'egg', x: 0, y: -18 }, cupA: { art: 'cup', x: -SPACE, y: -18 }, cupB: { art: 'cup', x: 0, y: -18 }, cupC: { art: 'cup', x: SPACE, y: -18 },
} as const;

/** Shows the egg, puts the middle cup over it, and moves the cups about, a little faster each time. */
export function shuffle(stage: Stage, quickness: number, then: (egg: Place) => void): void {
  const { things, at, world: { audio, state } } = stage;
  const top = at.y - 17;
  const order: Array<typeof CUPS[number]> = [...CUPS];
  for (const [i, cup] of CUPS.entries()) things[cup].setPosition(at.x + (i - 1) * SPACE, top).setDepth(at.y + 1);
  things.egg.setPosition(at.x, top).setDepth(at.y + 0.5).setVisible(true);
  things.cupB.setY(top - 13);
  stage.task('Watch the egg', 'It is under one of them. Keep looking');

  let [age, swap]: [number, number] = [0, -1];
  let pair: readonly [number, number] = [0, 1];
  stage.every(dt => {
    age += dt;
    // First a good look at it, then the lid.
    if (age < 1.7) return false;
    if (age < 2) return void things.cupB.setY(Math.round(top - 13 * (2 - age) / 0.3));
    const length = Math.max(0.3, 0.62 - swap * 0.05) / quickness;
    if (swap < 0 || age - 2 > length) {
      if (swap >= 0) [order[pair[0]], order[pair[1]]] = [order[pair[1]], order[pair[0]]];
      things.egg.setVisible(false);
      swap++;
      age = 2;
      audio.cue('whoosh', { volume: 0.06, rate: 1.3 });
      pair = ([[0, 1], [1, 2], [0, 2]] as const)[(swap * 5 + state.day * 3 + Math.floor(swap / 2)) % 3];
    }
    const way = Math.min(1, (age - 2) / length);
    for (const [i, cup] of order.entries()) things[cup].setPosition(at.x + (i - 1) * SPACE, top);
    if (swap >= SWAPS) {
      stage.task(null);
      then((Object.keys(places) as Place[])[order.indexOf('cupB')]);
      return true;
    }
    const [a, b] = pair;
    const bend = Math.round(Math.sin(way * Math.PI) * 4);
    things[order[a]].setPosition(Math.round(at.x + (a + (b - a) * way - 1) * SPACE), top + bend).setDepth(at.y + 2);
    things[order[b]].setPosition(Math.round(at.x + (b + (a - b) * way - 1) * SPACE), top - bend).setDepth(at.y + 1);
    return false;
  });
}

/** Lifts every cup, so that nobody has to take anybody’s word for it. */
export function reveal({ things, at }: Stage, egg: Place): void {
  things.egg.setPosition(at.x + places[egg], at.y - 17).setVisible(true);
  for (const cup of CUPS) things[cup].setY(at.y - 30);
}
