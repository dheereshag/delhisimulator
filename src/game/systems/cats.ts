import type Phaser from 'phaser';
import { CAT_IDS, catKnown, housemate, type CatId } from '../life/cats.ts';
import { inPicture } from '../view.ts';
import { Care, type Company } from './cats/care.ts';
import type { Cat } from './cats/cat.ts';
import { apart } from './cats/ground.ts';
import { HomeCat } from './cats/home.ts';
import { Stray } from './cats/stray.ts';
import type { Point, System, World } from './world.ts';

const REACH = 25;
const SMELLS = 150;
const NOWHERE = -9999;
/** Seconds between two looks for dogs, and between two meows. */
const LOOK = 0.5;
const QUIET = 45;

type Image = Phaser.GameObjects.Image;

const isDog = ({ texture, frame }: Image): boolean => {
  const name = String(frame?.name ?? '');
  return name.startsWith('dog-') || (!!texture?.key.startsWith('dog-') && !/sack|bowl/.test(texture.key));
};

/** The dogs in sight that are on their feet. One that lies there since morning is furniture. */
function dogsAfoot(scene: Phaser.Scene, before: WeakMap<Image, Point>): Image[] {
  return (scene.children.list as Image[]).filter(isDog).filter(dog => {
    const last = before.get(dog);
    before.set(dog, { x: dog.x, y: dog.y });
    return dog.visible && !!last && apart(last, dog) > 2;
  });
}

const nearest = <T>(all: readonly T[], to: Point, where: (one: T) => Point): T | null =>
  all.reduce<T | null>((best, one) => !best || apart(where(one), to) < apart(where(best), to) ? one : best, null);

/** Cats: eight on their own account, and perhaps one on his. */
export function createCats(world: World): System {
  let strays: Stray[] = [];
  let home: HomeCat;
  let care: Care;
  let dogs: Image[] = [];
  const steps = new WeakMap<Image, Point>();
  let look = 0;
  let quiet = 0;
  let near: { id: CatId; company: Company } | null = null;
  const at = { x: NOWHERE, y: NOWHERE };

  const outdoors = (): Stray[] => strays.filter(({ id }) => id !== housemate(world.state));

  function find(): typeof near {
    const { player } = world;
    if (!player.visible) return null;
    const lodger = home.near(player, REACH);
    if (lodger) return { id: lodger.id, company: { cat: lodger.cat, hold: busy => home.hold(busy), after: () => {} } };
    const stray = nearest(outdoors().filter(({ cat, held }) => cat.image.visible && !held), player, ({ cat }) => cat);
    if (!stray || apart(stray.cat, player) > REACH) return null;
    return { id: stray.id, company: { cat: stray.cat, hold: busy => stray.hold(busy), after: () => stray.befriend() } };
  }

  /** Milk is never a private matter. */
  function gather(saucer: Cat): void {
    outdoors().filter(({ cat, held }) => cat !== saucer && !held && cat.image.visible && cat.lift === 0 && apart(cat, saucer) < SMELLS)
      .forEach(({ cat }, i) => cat.go({ x: saucer.x + (i % 2 ? 24 : -24), y: saucer.y + 4 }, { run: true }));
  }

  function meow(dt: number): void {
    quiet -= dt;
    if (!near || quiet > 0 || !world.free) return;
    quiet = QUIET;
    if (catKnown(world.state, near.id).trust > 0) world.audio.cue('meow', { volume: 0.07, rate: 1.05 });
  }

  function update(dt: number): void {
    look -= dt;
    if (look <= 0) [look, dogs] = [LOOK, dogsAfoot(world.scene, steps)];
    const view = world.scene.cameras.main.worldView;
    const lodger = housemate(world.state);
    for (const stray of strays) {
      const seen = stray.id !== lodger && inPicture(view, stray.cat, 60);
      stray.update(dt, seen, seen ? nearest(dogs.filter(({ visible }) => visible), stray.cat, dog => dog) : null);
    }
    home.update(dt);
    near = find();
    [at.x, at.y] = near ? [near.company.cat.x, near.company.cat.y] : [NOWHERE, NOWHERE];
    meow(dt);
  }

  return {
    create() {
      care = new Care(world);
      care.onFood = gather;
      strays = CAT_IDS.map(id => new Stray(world, id));
      home = new HomeCat(world);
      world.addSpot({ id: 'cat', at, radius: REACH + 4, prompt: () => near ? care.prompt(near.id) : null, use: () => { if (near) care.use(near.id, near.company); } });
    },
    update,
    destroy() {
      for (const stray of strays) stray.destroy();
      home.destroy();
    },
  };
}
